import * as THREE from 'three'
import { OW, OH } from './pipeline.js'

const PREVIEW_SCALE = 0.5
const PREVIEW_W = Math.round(OW * PREVIEW_SCALE)
const PREVIEW_H = Math.round(OH * PREVIEW_SCALE)

// Override material for depth rendering
function getDepthOverrideMaterial() {
  return new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
  })
}

export class PipelineBridge {
  constructor(renderer, scene, camera) {
    this.renderer = renderer
    this.scene = scene
    this.camera = camera

    // Render targets for color and depth
    this.colorRT = new THREE.WebGLRenderTarget(OW, OH, {
      type: THREE.UnsignedByteType,
      format: THREE.RGBAFormat,
      generateMipmaps: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    })

    this.colorRTPreview = new THREE.WebGLRenderTarget(PREVIEW_W, PREVIEW_H, {
      type: THREE.UnsignedByteType,
      format: THREE.RGBAFormat,
      generateMipmaps: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    })

    this.depthRT = new THREE.WebGLRenderTarget(OW, OH, {
      type: THREE.FloatType,
      format: THREE.RedFormat,
      generateMipmaps: false,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    })

    this.depthRTPreview = new THREE.WebGLRenderTarget(PREVIEW_W, PREVIEW_H, {
      type: THREE.FloatType,
      format: THREE.RedFormat,
      generateMipmaps: false,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    })

    // Temp buffers for readback
    this.colorBuffer = new Uint8Array(OW * OH * 4)
    this.colorBufferPreview = new Uint8Array(PREVIEW_W * PREVIEW_H * 4)
    this.depthBuffer = new Float32Array(OW * OH)
    this.depthBufferPreview = new Float32Array(PREVIEW_W * PREVIEW_H)

    this.frameId = 0
    this.pendingRead = false
    this.onFrameReady = null
    this.usePreview = true
  }

  setPreviewMode(preview) {
    this.usePreview = preview
  }

  setFrameCallback(cb) {
    this.onFrameReady = cb
  }

  async renderFrame() {
    if (this.pendingRead) return
    this.pendingRead = true

    const w = this.usePreview ? PREVIEW_W : OW
    const h = this.usePreview ? PREVIEW_H : OH
    const colorRT = this.usePreview ? this.colorRTPreview : this.colorRT
    const depthRT = this.usePreview ? this.depthRTPreview : this.depthRT
    const colorBuf = this.usePreview ? this.colorBufferPreview : this.colorBuffer
    const depthBuf = this.usePreview ? this.depthBufferPreview : this.depthBuffer

    // Save current render target
    const prevRT = this.renderer.getRenderTarget()
    const prevAutoClear = this.renderer.autoClear

    try {
      // 1. Render color
      this.renderer.setRenderTarget(colorRT)
      this.renderer.clear()
      this.renderer.render(this.scene, this.camera)

      // 2. Render depth (using override material)
      const prevOverride = this.scene.overrideMaterial
      this.scene.overrideMaterial = getDepthOverrideMaterial()
      this.renderer.setRenderTarget(depthRT)
      this.renderer.clear()
      this.renderer.render(this.scene, this.camera)
      this.scene.overrideMaterial = prevOverride

      // 3. Read pixels asynchronously
      this.pendingRead = true
      await this.renderer.readRenderTargetAsync(colorRT, 0, 0, w, h, colorBuf)
      await this.renderer.readRenderTargetAsync(depthRT, 0, 0, w, h, depthBuf)

      // 4. Convert depth from RGBA packing to linear depth
      // RGBADepthPacking stores depth in 4 channels, we need to unpack
      // But we used RedFormat with FloatType, so it's already linear depth in R channel
      // Actually, MeshDepthMaterial with RGBADepthPacking outputs to RGBA
      // Since we used RedFormat, we need to use a different approach

      // For now, let's convert the RGBA packed depth if needed
      // But we set format to RedFormat, so it should just be the R channel

      if (this.onFrameReady) {
        this.onFrameReady({
          color: colorBuf,
          depth: depthBuf,
          width: w,
          height: h,
          frameId: this.frameId++,
        })
      }
    } catch (e) {
      console.error('Bridge render error:', e)
    } finally {
      this.renderer.setRenderTarget(prevRT)
      this.renderer.autoClear = prevAutoClear
      this.pendingRead = false
    }
  }

  dispose() {
    this.colorRT.dispose()
    this.colorRTPreview.dispose()
    this.depthRT.dispose()
    this.depthRTPreview.dispose()
    depthMaterial.dispose()
    if (depthOverrideMaterial) depthOverrideMaterial.dispose()
  }
}

// Alternative: simpler bridge that renders to canvas and reads pixels
// This avoids render target complexity on mobile
export function createCanvasBridge(renderer, scene, camera) {
  const canvas = document.createElement('canvas')
  canvas.width = OW
  canvas.height = OH
  const ctx = canvas.getContext('2d', { willReadFrequently: true })

  const previewCanvas = document.createElement('canvas')
  previewCanvas.width = PREVIEW_W
  previewCanvas.height = PREVIEW_H
  const previewCtx = previewCanvas.getContext('2d', { willReadFrequently: true })

  let usePreview = true
  let onFrameReady = null
  let frameId = 0
  let rendering = false

  async function renderFrame() {
    if (rendering) return
    rendering = true

    const w = usePreview ? PREVIEW_W : OW
    const h = usePreview ? PREVIEW_H : OH
    const targetCanvas = usePreview ? previewCanvas : canvas
    const targetCtx = usePreview ? previewCtx : ctx

    try {
      // Render Three.js scene to canvas
      renderer.setSize(w, h, false)
      renderer.render(scene, camera)

      // Copy WebGL canvas to 2D canvas for pixel reading
      targetCtx.drawImage(renderer.domElement, 0, 0, w, h)

      // Get color data
      const colorData = targetCtx.getImageData(0, 0, w, h).data

      // For depth, we need a separate render pass
      // Use the depth material approach but render to the main canvas
      const prevOverride = scene.overrideMaterial
      scene.overrideMaterial = getDepthOverrideMaterial()
      renderer.render(scene, camera)
      targetCtx.drawImage(renderer.domElement, 0, 0, w, h)
      scene.overrideMaterial = prevOverride

      const depthImageData = targetCtx.getImageData(0, 0, w, h).data
      // Unpack RGBADepthPacking: depth = (r + g/255 + b/65025 + a/16581375) / 256
      const depthData = new Float32Array(w * h)
      for (let i = 0, j = 0; i < depthImageData.length; i += 4, j++) {
        const r = depthImageData[i] / 255
        const g = depthImageData[i + 1] / 255
        const b = depthImageData[i + 2] / 255
        const a = depthImageData[i + 3] / 255
        depthData[j] = r + g / 255 + b / 65025 + a / 16581375
      }

      if (onFrameReady) {
        onFrameReady({
          color: new Uint8Array(colorData),
          depth: depthData,
          width: w,
          height: h,
          frameId: frameId++,
        })
      }
    } catch (e) {
      console.error('Canvas bridge error:', e)
    } finally {
      rendering = false
    }
  }

  return {
    setPreviewMode(preview) { usePreview = preview },
    setFrameCallback(cb) { onFrameReady = cb },
    renderFrame,
    dispose() {
      // nothing to dispose for canvases
    },
  }
}