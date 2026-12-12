import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import CameraDeck from './CameraDeck.jsx'
import { createTown } from './engine/town.js'
import { createPlayer } from './engine/player.js'
import { createCanvasBridge } from './engine/bridge.js'
import { APS, ISOS, SHS, ZOOMS, LENSES, FILMS, SCENES } from './data.js'

// Three.js scene setup
function ThreeScene({ bridgeRef, cameraRef, playerRef, townRef }) {
  const { scene, gl, camera, size } = useThree()

  useEffect(() => {
    // Create town
    const town = createTown(scene)
    townRef.current = town

    // Set camera position to player start
    camera.position.copy(town.playerStart)
    camera.lookAt(town.playerStart.x, town.playerStart.y, town.playerStart.z + 1)

    // Create player controller
    const player = createPlayer(camera, gl.domElement, scene)
    playerRef.current = player

    // Create bridge
    const bridge = createCanvasBridge(gl, scene, camera)
    bridgeRef.current = bridge

    // Handle resize
    const handleResize = () => {
      gl.setSize(window.innerWidth, window.innerHeight, false)
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      player.dispose()
      town.dispose()
      bridge.dispose()
    }
  }, [scene, gl, camera])

  // Animation loop
  useFrame((state, delta) => {
    if (playerRef.current) {
      playerRef.current.update()
    }
    if (bridgeRef.current) {
      bridgeRef.current.renderFrame()
    }
  })

  return null
}

const DEFAULT_SETTINGS = {
  scene: 'lake',
  lens: 'kit',
  film: 'none',
  ai: 7,      // f/5.6
  si: 3,      // 1/125
  ii: 0,      // ISO 100
  ec: 6,      // 0 EV
  zi: 2,      // 35mm
  pt: SCENES.lake.fp,
}

export default function GameApp() {
  const [mode, setMode] = useState('walk') // 'walk' | 'camera'
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [framesLeft, setFramesLeft] = useState(36)
  const [roll, setRoll] = useState([])
  const [grid, setGrid] = useState(true)

  const bridgeRef = useRef(null)
  const cameraRef = useRef(null)
  const playerRef = useRef(null)
  const townRef = useRef(null)
  const viewfinderCanvasRef = useRef(null)

  // Bridge frame callback
  useEffect(() => {
    if (!bridgeRef.current) return
    bridgeRef.current.setFrameCallback((frame) => {
      // Update the viewfinder canvas with the bridge frame
      if (viewfinderCanvasRef.current && mode === 'camera') {
        const ctx = viewfinderCanvasRef.current.getContext('2d')
        const imgData = ctx.createImageData(frame.width, frame.height)
        imgData.data.set(frame.color)
        ctx.putImageData(imgData, 0, 0)
      }
    })
  }, [mode])

  // Sync camera FOV with lens focal length
  useEffect(() => {
    if (cameraRef.current) {
      const fl = ZOOMS[settings.zi]
      // Three.js uses vertical FOV, approximate from horizontal
      // 35mm full frame: 36x24mm, horizontal FOV = 2*atan(18/fl)
      // Vertical FOV = 2*atan(12/fl)
      const vfov = 2 * Math.atan(12 / fl) * (180 / Math.PI)
      cameraRef.current.fov = vfov
      cameraRef.current.updateProjectionMatrix()
    }
  }, [settings.zi])

  const handleSettingsChange = useCallback((partial) => {
    setSettings((s) => ({ ...s, ...partial }))
  }, [])

  const handleShoot = useCallback(() => {
    if (framesLeft <= 0) return
    if (!viewfinderCanvasRef.current) return

    // Full-res capture from bridge
    if (bridgeRef.current) {
      bridgeRef.current.setPreviewMode(false)
      bridgeRef.current.renderFrame()
      // Wait a frame then capture
      setTimeout(() => {
        const canvas = viewfinderCanvasRef.current
        const src = canvas.toDataURL('image/jpeg', 0.7)
        const F = FILMS[settings.film]
        const t = `${F.name}, f/${APS[settings.ai]}, 1/${SHS[settings.si]}, ISO ${ISOS[settings.ii]}`
        setRoll((r) => [{ src, t }, ...r].slice(0, 36))
        setFramesLeft((f) => f - 1)
        bridgeRef.current.setPreviewMode(true)
      }, 100)
    }
  }, [framesLeft, settings])

  const handleFilmChange = useCallback((film) => {
    setSettings((s) => ({ ...s, film }))
    setFramesLeft(36)
    setRoll([])
  }, [])

  const handleLensChange = useCallback((lens) => {
    const l = LENSES[lens]
    setSettings((s) => ({
      ...s,
      lens,
      ai: Math.max(s.ai, APS.findIndex((a) => a >= l.min - 0.001)),
      zi: Math.max(l.z[0], Math.min(l.z[1], s.zi)),
    }))
  }, [])

  const handleSceneChange = useCallback((scene) => {
    setSettings((s) => ({ ...s, scene, pt: SCENES[scene].fp }))
  }, [])

  const toggleMode = useCallback(() => {
    setMode((m) => (m === 'walk' ? 'camera' : 'walk'))
  }, [])

  const closeCamera = useCallback(() => {
    setMode('walk')
  }, [])

  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden', position: 'relative', touchAction: 'none' }}>
      {/* Three.js Canvas - Full Screen */}
      <Canvas
        camera={{ position: [0, 1.7, -100], fov: 60 }}
        gl={{ preserveDrawingBuffer: true, alpha: false, antialias: true, powerPreference: 'high-performance' }}
        style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 1, touchAction: 'none' }}
        onCreated={({ gl, camera }) => {
          cameraRef.current = camera
        }}
      >
        <ThreeScene
          bridgeRef={bridgeRef}
          cameraRef={cameraRef}
          playerRef={playerRef}
          townRef={townRef}
        />
      </Canvas>

      {/* Walk Mode HUD */}
      {mode === 'walk' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 5,
            pointerEvents: 'none',
            touchAction: 'none',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: 'env(safe-area-inset-top, 12px) 12px env(safe-area-inset-bottom, 12px)',
          }}
        >
          {/* Top HUD */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', pointerEvents: 'auto' }}>
            <div style={{ color: '#fff', textShadow: '0 2px 8px #000', font: '600 14px system-ui' }}>
              LENS LAB
            </div>
            <div style={{ color: '#fff', textShadow: '0 2px 8px #000', font: '600 14px system-ui', textAlign: 'right' }}>
              <div>{framesLeft > 0 ? `${framesLeft} frames` : 'Roll finished'}</div>
              <div style={{ fontSize: '12px', opacity: 0.8 }}>{FILMS[settings.film].name}</div>
            </div>
          </div>

          {/* Center crosshair */}
          <div
            style={{
              alignSelf: 'center',
              justifySelf: 'center',
              width: '28px',
              height: '28px',
              border: '2px solid rgba(255,255,255,0.9)',
              borderRadius: '50%',
              boxShadow: '0 0 8px rgba(0,0,0,0.5)',
              pointerEvents: 'none',
            }}
          />

          {/* Bottom: Shutter button to enter camera mode */}
          <button
            onClick={toggleMode}
            disabled={framesLeft <= 0}
            style={{
              alignSelf: 'center',
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              border: '0',
              background: 'radial-gradient(circle at 35% 30%, #ff7d65, #c4281f 60%, #7c140f)',
              boxShadow: '0 0 0 5px rgba(139,143,152,0.8), 0 0 0 7px #4f5259, 0 4px 12px rgba(0,0,0,0.5)',
              color: '#fff',
              font: '700 16px "Barlow Condensed", sans-serif',
              textShadow: '0 1px 2px #000',
              pointerEvents: 'auto',
              touchAction: 'manipulation',
              opacity: framesLeft > 0 ? 1 : 0.4,
            }}
            aria-label="Open camera"
          >
            {framesLeft}
          </button>
        </div>
      )}

      {/* Joystick Visualization (Walk Mode) */}
      {mode === 'walk' && playerRef.current && (
        <JoystickOverlay getJoystickState={playerRef.current.getJoystickState} />
      )}

      {/* Camera Mode Overlay */}
      {mode === 'camera' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10,
            background: 'rgba(0,0,0,0.95)',
            display: 'flex',
            flexDirection: 'column',
            animation: 'slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >

          {/* Camera Deck with custom viewfinder canvas */}
          <CameraDeck
            bridgeFrame={null} // We handle rendering manually via bridge callback
            settings={settings}
            onSettingsChange={handleSettingsChange}
            onShoot={handleShoot}
            framesLeft={framesLeft}
            roll={roll}
            film={settings.film}
            lens={settings.lens}
            scene={settings.scene}
            onFilmChange={handleFilmChange}
            onLensChange={handleLensChange}
            onSceneChange={handleSceneChange}
            grid={grid}
            onGridChange={setGrid}
          />

          {/* Close button overlay */}
          <button
            onClick={closeCamera}
            style={{
              position: 'absolute',
              top: 'env(safe-area-inset-top, 12px)',
              right: '12px',
              zIndex: 20,
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.3)',
              background: 'rgba(0,0,0,0.5)',
              color: '#fff',
              fontSize: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'auto',
            }}
            aria-label="Close camera"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  )
}

// Joystick visual overlay
function JoystickOverlay({ getJoystickState }) {
  const [state, setState] = useState(null)

  useEffect(() => {
    let animId
    const loop = () => {
      if (getJoystickState) {
        setState(getJoystickState())
      }
      animId = requestAnimationFrame(loop)
    }
    animId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(animId)
  }, [getJoystickState])

  if (!state) return null

  return (
    <div
      style={{
        position: 'fixed',
        left: state.baseX - state.maxR,
        bottom: window.innerHeight - state.baseY - state.maxR,
        width: state.maxR * 2,
        height: state.maxR * 2,
        pointerEvents: 'none',
        zIndex: 4,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          border: '2px solid rgba(255,255,255,0.3)',
          background: 'rgba(0,0,0,0.2)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: state.currentX - state.baseX + state.maxR - 20,
          top: state.currentY - state.baseY + state.maxR - 20,
          width: 40,
          height: 40,
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.6)',
          boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
          transform: 'translate(-50%, -50%)',
        }}
      />
    </div>
  )
}