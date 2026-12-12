import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const BUILDING_COUNT = 60
const TREE_COUNT = 80
const PROP_COUNT = 40
const TOWN_RADIUS = 120
const STREET_WIDTH = 12
const BLOCK_SIZE = 28

const rng = (seed = 12345) => {
  let s = seed | 0
  return () => {
    s = (s + 0x6D2B79F5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hash(x, y, seed = 0) {
  const r = rng(seed + x * 999983 + y * 999979)
  return r()
}

function makeBuildingGeometry() {
  const geo = new THREE.BoxGeometry(1, 1, 1)
  geo.translate(0, 0.5, 0)
  return geo
}

function makeTreeGeometry() {
  const trunk = new THREE.CylinderGeometry(0.15, 0.25, 1.2, 6)
  trunk.translate(0, 0.6, 0)
  const crown = new THREE.ConeGeometry(0.7, 2.5, 6)
  crown.translate(0, 2.0, 0)
  const geo = new THREE.BufferGeometry()
  const merged = mergeGeometries([trunk, crown])
  return merged
}

function makeLampGeometry() {
  const pole = new THREE.CylinderGeometry(0.08, 0.1, 4.5, 6)
  pole.translate(0, 2.25, 0)
  const head = new THREE.SphereGeometry(0.35, 8, 6)
  head.translate(0, 4.7, 0)
  const geo = new THREE.BufferGeometry()
  const merged = mergeGeometries([pole, head])
  return merged
}

function makeBenchGeometry() {
  const seat = new THREE.BoxGeometry(1.5, 0.1, 0.45)
  seat.translate(0, 0.45, 0)
  const back = new THREE.BoxGeometry(1.5, 0.6, 0.1)
  back.translate(0, 0.75, 0.2)
  const legs = new THREE.BoxGeometry(0.1, 0.45, 0.1)
  const geo = new THREE.BufferGeometry()
  const merged = mergeGeometries([
    seat,
    back,
    legs.clone().translate(-0.65, 0.225, -0.15),
    legs.clone().translate(0.65, 0.225, -0.15),
    legs.clone().translate(-0.65, 0.225, 0.15),
    legs.clone().translate(0.65, 0.225, 0.15),
  ])
  return merged
}

function makeSignGeometry() {
  const pole = new THREE.CylinderGeometry(0.06, 0.08, 3, 6)
  pole.translate(0, 1.5, 0)
  const board = new THREE.BoxGeometry(1.2, 0.6, 0.05)
  board.translate(0, 2.8, 0)
  const geo = new THREE.BufferGeometry()
  const merged = mergeGeometries([pole, board])
  return merged
}

export function createTown(scene) {
  const rand = rng(424242)

  // Ground
  const groundGeo = new THREE.PlaneGeometry(TOWN_RADIUS * 2, TOWN_RADIUS * 2, 64, 64)
  groundGeo.rotateX(-Math.PI / 2)
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x3a4530,
    roughness: 0.95,
    metalness: 0,
    vertexColors: true,
  })
  const pos = groundGeo.getAttribute('position')
  const colors = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const d = Math.sqrt(x * x + z * z) / TOWN_RADIUS
    const street = Math.abs(x) < STREET_WIDTH / 2 || Math.abs(z) < STREET_WIDTH / 2
    const r = street ? 0.18 : 0.22 + d * 0.05
    const g = street ? 0.18 : 0.27 + d * 0.03
    const b = street ? 0.18 : 0.15 + d * 0.02
    colors[i * 3] = r
    colors[i * 3 + 1] = g
    colors[i * 3 + 2] = b
  }
  groundGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const ground = new THREE.Mesh(groundGeo, groundMat)
  ground.receiveShadow = true
  scene.add(ground)

  // Street lines (painted)
  const lineGeo = new THREE.PlaneGeometry(TOWN_RADIUS * 2, 0.3)
  lineGeo.rotateX(-Math.PI / 2)
  const lineMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.15,
    depthWrite: false,
  })
  for (let x = -TOWN_RADIUS; x <= TOWN_RADIUS; x += BLOCK_SIZE) {
    if (Math.abs(x) > STREET_WIDTH / 2) continue
    const line = new THREE.Mesh(lineGeo, lineMat)
    line.position.set(x, 0.02, 0)
    scene.add(line)
  }
  const lineGeoZ = new THREE.PlaneGeometry(0.3, TOWN_RADIUS * 2)
  lineGeoZ.rotateX(-Math.PI / 2)
  for (let z = -TOWN_RADIUS; z <= TOWN_RADIUS; z += BLOCK_SIZE) {
    if (Math.abs(z) > STREET_WIDTH / 2) continue
    const line = new THREE.Mesh(lineGeoZ, lineMat)
    line.position.set(0, 0.02, z)
    scene.add(line)
  }

  // Building material atlas (single material, vertex colors for windows)
  const buildingGeo = makeBuildingGeometry()
  const buildingMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
    metalness: 0.05,
    vertexColors: true,
  })

  const buildingMesh = new THREE.InstancedMesh(buildingGeo, buildingMat, BUILDING_COUNT)
  buildingMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  buildingMesh.castShadow = true
  buildingMesh.receiveShadow = true
  scene.add(buildingMesh)

  const dummy = new THREE.Object3D()
  const buildingColors = new Float32Array(BUILDING_COUNT * 3)
  let bi = 0

  for (let bx = -TOWN_RADIUS + BLOCK_SIZE; bx < TOWN_RADIUS; bx += BLOCK_SIZE) {
    for (let bz = -TOWN_RADIUS + BLOCK_SIZE; bz < TOWN_RADIUS; bz += BLOCK_SIZE) {
      if (bi >= BUILDING_COUNT) break
      if (Math.abs(bx) < STREET_WIDTH || Math.abs(bz) < STREET_WIDTH) continue

      const w = 8 + rand() * 10
      const d = 8 + rand() * 10
      const h = 6 + rand() * 18
      const ox = bx + (rand() - 0.5) * (BLOCK_SIZE - w - 2)
      const oz = bz + (rand() - 0.5) * (BLOCK_SIZE - d - 2)

      dummy.position.set(ox, 0, oz)
      dummy.scale.set(w, h, d)
      dummy.updateMatrix()
      buildingMesh.setMatrixAt(bi, dummy.matrix)

      const hue = 0.05 + rand() * 0.12
      const sat = 0.15 + rand() * 0.2
      const light = 0.35 + rand() * 0.25
      const c = new THREE.Color().setHSL(hue, sat, light)
      buildingColors[bi * 3] = c.r
      buildingColors[bi * 3 + 1] = c.g
      buildingColors[bi * 3 + 2] = c.b

      bi++
    }
  }
  buildingMesh.count = bi
  buildingMesh.instanceMatrix.needsUpdate = true
  buildingMesh.geometry.setAttribute('color', new THREE.InstancedBufferAttribute(buildingColors, 3))

  // Window vertex colors baked into building geometry
  const bPos = buildingGeo.getAttribute('position')
  const bColors = new Float32Array(bPos.count * 3)
  for (let i = 0; i < bPos.count; i++) {
    const y = bPos.getY(i)
    const isWindow = y > 0.8 && y < 0.95
    if (isWindow && rand() < 0.3) {
      bColors[i * 3] = 1.0
      bColors[i * 3 + 1] = 0.95
      bColors[i * 3 + 2] = 0.7
    } else {
      bColors[i * 3] = 1
      bColors[i * 3 + 1] = 1
      bColors[i * 3 + 2] = 1
    }
  }
  buildingGeo.setAttribute('color', new THREE.BufferAttribute(bColors, 3))

  // Trees
  const treeGeo = makeTreeGeometry()
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3d2b1f, roughness: 0.9 })
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d5a2d, roughness: 0.9 })
  const treeMesh = new THREE.InstancedMesh(treeGeo, trunkMat, TREE_COUNT)
  treeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  treeMesh.castShadow = true
  treeMesh.receiveShadow = true
  scene.add(treeMesh)

  let ti = 0
  for (let i = 0; i < TREE_COUNT && ti < TREE_COUNT; i++) {
    const angle = rand() * Math.PI * 2
    const r = STREET_WIDTH + 2 + rand() * (TOWN_RADIUS - STREET_WIDTH - 4)
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r
    if (Math.abs(x) < STREET_WIDTH + 1 && Math.abs(z) < STREET_WIDTH + 1) continue

    const s = 0.7 + rand() * 0.6
    dummy.position.set(x, 0, z)
    dummy.scale.setScalar(s)
    dummy.updateMatrix()
    treeMesh.setMatrixAt(ti, dummy.matrix)
    ti++
  }
  treeMesh.count = ti
  treeMesh.instanceMatrix.needsUpdate = true

  // Street lamps
  const lampGeo = makeLampGeometry()
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a1a,
    roughness: 0.3,
    metalness: 0.7,
    emissive: 0xffcc88,
    emissiveIntensity: 0.3,
  })
  const lampMesh = new THREE.InstancedMesh(lampGeo, lampMat, PROP_COUNT)
  lampMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  lampMesh.castShadow = true
  scene.add(lampMesh)

  let li = 0
  for (let x = -TOWN_RADIUS + BLOCK_SIZE; x < TOWN_RADIUS; x += BLOCK_SIZE) {
    for (let z = -TOWN_RADIUS + BLOCK_SIZE; z < TOWN_RADIUS; z += BLOCK_SIZE) {
      if (li >= PROP_COUNT) break
      if (Math.abs(x) > STREET_WIDTH / 2 && Math.abs(z) > STREET_WIDTH / 2) continue

      const ox = x + (rand() - 0.5) * 4
      const oz = z + (rand() - 0.5) * 4

      dummy.position.set(ox, 0, oz)
      dummy.updateMatrix()
      lampMesh.setMatrixAt(li, dummy.matrix)
      li++
    }
  }
  lampMesh.count = li
  lampMesh.instanceMatrix.needsUpdate = true

  // Benches & signs mixed in remaining prop slots
  const benchGeo = makeBenchGeometry()
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.7 })
  const signGeo = makeSignGeometry()
  const signMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5 })

  const extraCount = Math.min(PROP_COUNT - li, 20)
  const benchMesh = new THREE.InstancedMesh(benchGeo, benchMat, extraCount)
  benchMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  benchMesh.castShadow = true
  scene.add(benchMesh)

  let bei = 0
  for (let i = 0; i < extraCount; i++) {
    const angle = rand() * Math.PI * 2
    const r = STREET_WIDTH + 3 + rand() * 15
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r
    if (Math.abs(x) < STREET_WIDTH + 1 && Math.abs(z) < STREET_WIDTH + 1) continue

    dummy.position.set(x, 0, z)
    dummy.rotation.y = rand() * Math.PI * 2
    dummy.updateMatrix()
    benchMesh.setMatrixAt(bei, dummy.matrix)
    bei++
  }
  benchMesh.count = bei
  benchMesh.instanceMatrix.needsUpdate = true

  // Sky dome (procedural gradient via large sphere)
  const skyGeo = new THREE.SphereGeometry(TOWN_RADIUS * 3, 32, 16)
  skyGeo.scale(-1, 1, 1)
  const skyMat = new THREE.MeshBasicMaterial({
    side: THREE.BackSide,
    depthWrite: false,
  })
  const sky = new THREE.Mesh(skyGeo, skyMat)
  scene.add(sky)

  // Update sky colors based on time of day
  function updateSky(timeOfDay = 0.5) {
    const top = new THREE.Color().setHSL(0.55, 0.6, 0.3 + timeOfDay * 0.4)
    const horizon = new THREE.Color().setHSL(0.08, 0.5, 0.5 + timeOfDay * 0.3)
    const pos = skyGeo.getAttribute('position')
    const colors = new Float32Array(pos.count * 3)
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i)
      const t = (y + TOWN_RADIUS * 3) / (TOWN_RADIUS * 6)
      const c = new THREE.Color().lerpColors(horizon, top, Math.max(0, t))
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }
    skyGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    skyMat.vertexColors = true
    skyMat.needsUpdate = true
  }
  updateSky(0.5)

  // Lighting
  const sun = new THREE.DirectionalLight(0xfff5e6, 2.5)
  sun.position.set(80, 120, 50)
  sun.castShadow = true
  sun.shadow.mapSize.width = 2048
  sun.shadow.mapSize.height = 2048
  sun.shadow.camera.near = 10
  sun.shadow.camera.far = 300
  sun.shadow.camera.left = -150
  sun.shadow.camera.right = 150
  sun.shadow.camera.top = 150
  sun.shadow.camera.bottom = -150
  sun.shadow.bias = -0.0005
  sun.shadow.normalBias = 0.02
  scene.add(sun)

  const hemi = new THREE.HemisphereLight(0x88ccff, 0x332211, 0.6)
  scene.add(hemi)

  // Ambient fill
  const ambient = new THREE.AmbientLight(0x444455, 0.4)
  scene.add(ambient)

  // Player start position (on a street)
  const playerStart = new THREE.Vector3(0, 1.7, -TOWN_RADIUS + 20)

  return {
    dispose() {
      scene.remove(ground)
      scene.remove(buildingMesh)
      scene.remove(treeMesh)
      scene.remove(lampMesh)
      scene.remove(benchMesh)
      scene.remove(sky)
      scene.remove(sun)
      scene.remove(hemi)
      scene.remove(ambient)
      buildingGeo.dispose()
      buildingMat.dispose()
      treeGeo.dispose()
      trunkMat.dispose()
      leafMat.dispose()
      lampGeo.dispose()
      lampMat.dispose()
      benchGeo.dispose()
      benchMat.dispose()
      signGeo.dispose()
      signMat.dispose()
      skyGeo.dispose()
      skyMat.dispose()
      groundGeo.dispose()
      groundMat.dispose()
      lineGeo.dispose()
      lineGeoZ.dispose()
      lineMat.dispose()
    },
    playerStart,
    updateSky,
    sun,
    timeOfDay: 0.5,
  }
}