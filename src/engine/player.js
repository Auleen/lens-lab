import * as THREE from 'three'

const PLAYER_HEIGHT = 1.7
const PLAYER_RADIUS = 0.35
const WALK_SPEED = 4.5
const RUN_SPEED = 8.0
const GRAVITY = 20
const JUMP_VELOCITY = 7
const STEP_HEIGHT = 0.5
const LOOK_SENSITIVITY = 0.002
const PITCH_LIMIT = Math.PI / 2 - 0.05

export function createPlayer(camera, domElement, scene) {
  const velocity = new THREE.Vector3()
  const direction = new THREE.Vector3()
  const euler = new THREE.Euler(0, 0, 0, 'YXZ')
  const moveState = { forward: 0, right: 0, jump: false, run: false }
  const touchState = { joystick: null, look: null }
  let canJump = false
  let prevTime = performance.now()

  // Raycasters for collision
  const downRay = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, PLAYER_HEIGHT + 0.2)
  const forwardRay = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(), 0, PLAYER_RADIUS + 0.1)

  // Get collidable objects (ground, buildings)
  const collidables = []
  scene.traverse(obj => {
    if (obj.isMesh && obj.receiveShadow) collidables.push(obj)
  })

  function getForwardVector() {
    camera.getWorldDirection(direction)
    direction.y = 0
    direction.normalize()
    return direction
  }

  function getRightVector() {
    const forward = getForwardVector()
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0))
    return right
  }

  function checkGrounded() {
    const pos = camera.position.clone()
    pos.y += 0.1
    downRay.set(pos, new THREE.Vector3(0, -1, 0))
    const hits = downRay.intersectObjects(collidables, true)
    return hits.length > 0 && hits[0].distance < PLAYER_HEIGHT * 0.6
  }

  function checkForwardCollision(moveDir) {
    const pos = camera.position.clone()
    pos.y += PLAYER_RADIUS
    forwardRay.set(pos, moveDir)
    const hits = forwardRay.intersectObjects(collidables, true)
    return hits.length > 0 && hits[0].distance < PLAYER_RADIUS + 0.1
  }

  function handleStepUp(moveDir, dt) {
    const pos = camera.position.clone()
    pos.y += STEP_HEIGHT
    forwardRay.set(pos, moveDir)
    const hits = forwardRay.intersectObjects(collidables, true)
    if (hits.length === 0 || hits[0].distance > PLAYER_RADIUS + 0.1) {
      // Can step up
      camera.position.y += STEP_HEIGHT * dt * 10
    }
  }

  function onKeyDown(e) {
    switch (e.code) {
      case 'KeyW': moveState.forward = 1; break
      case 'KeyS': moveState.forward = -1; break
      case 'KeyD': moveState.right = 1; break
      case 'KeyA': moveState.right = -1; break
      case 'ShiftLeft': moveState.run = true; break
      case 'Space': if (canJump) moveState.jump = true; break
    }
  }

  function onKeyUp(e) {
    switch (e.code) {
      case 'KeyW': if (moveState.forward === 1) moveState.forward = 0; break
      case 'KeyS': if (moveState.forward === -1) moveState.forward = 0; break
      case 'KeyD': if (moveState.right === 1) moveState.right = 0; break
      case 'KeyA': if (moveState.right === -1) moveState.right = 0; break
      case 'ShiftLeft': moveState.run = false; break
    }
  }

  // Touch joystick (left side)
  function onTouchStart(e) {
    for (const touch of e.changedTouches) {
      const x = touch.clientX
      const y = touch.clientY
      const w = window.innerWidth
      const h = window.innerHeight

      if (x < w * 0.5 && y > h * 0.3) {
        // Left side, lower portion = joystick
        touchState.joystick = { id: touch.identifier, startX: x, startY: x, currentX: x, currentY: y, baseX: x, baseY: y }
      } else if (x > w * 0.3) {
        // Right side = look
        touchState.look = { id: touch.identifier, startX: x, startY: y, lastX: x, lastY: y }
      }
    }
  }

  function onTouchMove(e) {
    e.preventDefault()
    for (const touch of e.changedTouches) {
      if (touchState.joystick && touch.identifier === touchState.joystick.id) {
        touchState.joystick.currentX = touch.clientX
        touchState.joystick.currentY = touch.clientY
        const dx = touchState.joystick.currentX - touchState.joystick.baseX
        const dy = touchState.joystick.currentY - touchState.joystick.baseY
        const maxR = 60
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist > maxR) {
          const scale = maxR / dist
          touchState.joystick.currentX = touchState.joystick.baseX + dx * scale
          touchState.joystick.currentY = touchState.joystick.baseY + dy * scale
        }
        moveState.forward = -Math.max(-1, Math.min(1, (touchState.joystick.currentY - touchState.joystick.baseY) / maxR))
        moveState.right = Math.max(-1, Math.min(1, (touchState.joystick.currentX - touchState.joystick.baseX) / maxR))
      }
      if (touchState.look && touch.identifier === touchState.look.id) {
        const dx = touch.clientX - touchState.look.lastX
        const dy = touch.clientY - touchState.look.lastY
        euler.y -= dx * LOOK_SENSITIVITY
        euler.x -= dy * LOOK_SENSITIVITY
        euler.x = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, euler.x))
        camera.quaternion.setFromEuler(euler)
        touchState.look.lastX = touch.clientX
        touchState.look.lastY = touch.clientY
      }
    }
  }

  function onTouchEnd(e) {
    for (const touch of e.changedTouches) {
      if (touchState.joystick && touch.identifier === touchState.joystick.id) {
        touchState.joystick = null
        moveState.forward = 0
        moveState.right = 0
      }
      if (touchState.look && touch.identifier === touchState.look.id) {
        touchState.look = null
      }
    }
  }

  // Pointer lock for desktop
  let pointerLocked = false
  function onClick() {
    if (!pointerLocked && window.innerWidth > 760) {
      domElement.requestPointerLock()
    }
  }

  function onPointerLockChange() {
    pointerLocked = document.pointerLockElement === domElement
  }

  function onMouseMove(e) {
    if (!pointerLocked) return
    euler.y -= e.movementX * LOOK_SENSITIVITY
    euler.x -= e.movementY * LOOK_SENSITIVITY
    euler.x = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, euler.x))
    camera.quaternion.setFromEuler(euler)
  }

  function onJumpClick(e) {
    // Only jump if tapping on right side (not joystick)
    if (e.clientX > window.innerWidth * 0.5 && canJump) {
      moveState.jump = true
    }
  }

  domElement.addEventListener('click', onClick)
  domElement.addEventListener('touchstart', onTouchStart, { passive: false })
  domElement.addEventListener('touchmove', onTouchMove, { passive: false })
  domElement.addEventListener('touchend', onTouchEnd)
  domElement.addEventListener('touchcancel', onTouchEnd)
  document.addEventListener('pointerlockchange', onPointerLockChange)
  document.addEventListener('mousemove', onMouseMove)
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  domElement.addEventListener('click', onJumpClick)

  function update() {
    const time = performance.now()
    const dt = Math.min((time - prevTime) / 1000, 0.1)
    prevTime = time

    canJump = checkGrounded()

    // Apply gravity
    velocity.y -= GRAVITY * dt

    // Jump
    if (moveState.jump && canJump) {
      velocity.y = JUMP_VELOCITY
      moveState.jump = false
    }

    // Horizontal movement
    const speed = moveState.run ? RUN_SPEED : WALK_SPEED
    const forward = getForwardVector()
    const right = getRightVector()

    const moveDir = new THREE.Vector3()
    moveDir.addScaledVector(forward, moveState.forward)
    moveDir.addScaledVector(right, moveState.right)

    if (moveDir.lengthSq() > 0) {
      moveDir.normalize()
      moveDir.multiplyScalar(speed * dt)

      // Collision check
      if (!checkForwardCollision(moveDir.clone().normalize())) {
        camera.position.add(moveDir)
      } else {
        // Try step up
        handleStepUp(moveDir.clone().normalize(), dt)
      }
    }

    // Apply vertical velocity
    camera.position.y += velocity.y * dt

    // Ground clamp
    if (camera.position.y < PLAYER_HEIGHT) {
      camera.position.y = PLAYER_HEIGHT
      velocity.y = 0
    }

    // Keep player within town bounds
    const bound = 115
    camera.position.x = Math.max(-bound, Math.min(bound, camera.position.x))
    camera.position.z = Math.max(-bound, Math.min(bound, camera.position.z))
  }

  function getJoystickState() {
    return touchState.joystick ? {
      baseX: touchState.joystick.baseX,
      baseY: touchState.joystick.baseY,
      currentX: touchState.joystick.currentX,
      currentY: touchState.joystick.currentY,
      maxR: 60,
    } : null
  }

  function dispose() {
    domElement.removeEventListener('click', onClick)
    domElement.removeEventListener('touchstart', onTouchStart)
    domElement.removeEventListener('touchmove', onTouchMove)
    domElement.removeEventListener('touchend', onTouchEnd)
    domElement.removeEventListener('touchcancel', onTouchEnd)
    document.removeEventListener('pointerlockchange', onPointerLockChange)
    document.removeEventListener('mousemove', onMouseMove)
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    domElement.removeEventListener('click', onJumpClick)
  }

  return {
    update,
    dispose,
    getPosition: () => camera.position.clone(),
    getRotation: () => euler.clone(),
    getJoystickState,
    isPointerLocked: () => pointerLocked,
  }
}