import './App.css'
import { Download, ImageDown, RefreshCw, Shuffle, Sparkles, Upload } from 'lucide-react'
import type { ChangeEvent } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'

type ParticleShape = 'nebula' | 'vortex' | 'shell'

type ParticleSettings = {
  count: number
  radius: number
  spin: number
  turbulence: number
  size: number
  opacity: number
  seed: number
  palette: string
  shape: ParticleShape
}

type Palette = {
  name: string
  swatches: [string, string, string]
}

const palettes: Palette[] = [
  { name: 'Solar Glass', swatches: ['#f6d365', '#fda085', '#7bdff2'] },
  { name: 'Mineral Bloom', swatches: ['#a7f3d0', '#f4a261', '#e9c46a'] },
  { name: 'Signal Moss', swatches: ['#b8f2e6', '#aed581', '#ffb703'] },
  { name: 'Coral Static', swatches: ['#ff9f8a', '#f8edeb', '#74c0fc'] },
]

const initialSettings: ParticleSettings = {
  count: 7200,
  radius: 7.2,
  spin: 0.62,
  turbulence: 0.74,
  size: 0.038,
  opacity: 0.92,
  seed: 43821,
  palette: palettes[0].name,
  shape: 'nebula',
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

function normalizeSettings(input: unknown): ParticleSettings {
  const source = typeof input === 'object' && input ? input as Partial<ParticleSettings> : {}
  const shape = source.shape && ['nebula', 'vortex', 'shell'].includes(source.shape) ? source.shape : initialSettings.shape
  const palette = palettes.some((item) => item.name === source.palette) ? source.palette! : initialSettings.palette

  return {
    count: clamp(Number(source.count) || initialSettings.count, 1800, 14000),
    radius: clamp(Number(source.radius) || initialSettings.radius, 3, 11),
    spin: clamp(Number(source.spin) || initialSettings.spin, 0, 1.8),
    turbulence: clamp(Number(source.turbulence) || initialSettings.turbulence, 0, 1.6),
    size: clamp(Number(source.size) || initialSettings.size, 0.012, 0.09),
    opacity: clamp(Number(source.opacity) || initialSettings.opacity, 0.35, 1),
    seed: Math.round(clamp(Number(source.seed) || initialSettings.seed, 1, 99999)),
    palette,
    shape,
  }
}

function createRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state += 0x6d2b79f5
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

function getPalette(settings: ParticleSettings) {
  return palettes.find((item) => item.name === settings.palette) ?? palettes[0]
}

function buildParticleGeometry(settings: ParticleSettings) {
  const random = createRandom(settings.seed)
  const palette = getPalette(settings).swatches.map((color) => new THREE.Color(color))
  const positions = new Float32Array(settings.count * 3)
  const colors = new Float32Array(settings.count * 3)

  for (let index = 0; index < settings.count; index += 1) {
    const offset = index * 3
    const u = random()
    const v = random()
    const w = random()
    const radius = Math.sqrt(u) * settings.radius
    const theta = v * Math.PI * 2
    let x = 0
    let y = 0
    let z = 0

    if (settings.shape === 'vortex') {
      const spiral = theta + radius * 0.78
      x = Math.cos(spiral) * radius * (0.92 + random() * 0.18)
      z = Math.sin(spiral) * radius * (0.92 + random() * 0.18)
      y = (w - 0.5) * settings.radius * 1.25 + Math.sin(radius * 1.4) * 0.38
    } else if (settings.shape === 'shell') {
      const phi = Math.acos(2 * v - 1)
      const shellRadius = settings.radius * (0.42 + random() * 0.62)
      x = shellRadius * Math.sin(phi) * Math.cos(theta)
      y = shellRadius * Math.cos(phi) * 0.74
      z = shellRadius * Math.sin(phi) * Math.sin(theta)
    } else {
      const spiral = theta + radius * 0.46 + Math.sin(radius) * 0.22
      x = Math.cos(spiral) * radius
      z = Math.sin(spiral) * radius
      y = (w - 0.5) * settings.radius * 0.56 + Math.sin(theta * 3) * 0.16
    }

    positions[offset] = x + (random() - 0.5) * settings.turbulence
    positions[offset + 1] = y + (random() - 0.5) * settings.turbulence
    positions[offset + 2] = z + (random() - 0.5) * settings.turbulence

    const color = palette[index % palette.length].clone().lerp(
      palette[(index + 1) % palette.length],
      Math.min(1, radius / settings.radius),
    )
    color.offsetHSL((random() - 0.5) * 0.035, 0, (random() - 0.5) * 0.1)
    color.toArray(colors, offset)
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions.slice(), 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.computeBoundingSphere()

  return {
    geometry,
    basePositions: positions,
  }
}

type RangeControlProps = {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  format?: (value: number) => string
}

function RangeControl({ label, value, min, max, step, onChange, format }: RangeControlProps) {
  return (
    <label className="range-control">
      <span>
        <span>{label}</span>
        <strong>{format ? format(value) : value}</strong>
      </span>
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}

function App() {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const presetInputRef = useRef<HTMLInputElement | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const settingsRef = useRef<ParticleSettings>(initialSettings)
  const [settings, setSettings] = useState<ParticleSettings>(initialSettings)
  const palette = useMemo(() => getPalette(settings), [settings])

  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement) {
        return
      }

      if (event.key === '1') updateSetting('shape', 'nebula')
      if (event.key === '2') updateSetting('shape', 'vortex')
      if (event.key === '3') updateSetting('shape', 'shell')
      if (event.key.toLowerCase() === 'r') updateSetting('seed', Math.floor(Math.random() * 90000) + 10000)
      if (event.key.toLowerCase() === '0') setSettings(initialSettings)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    const container = mountRef.current
    if (!container) {
      return
    }

    const scene = new THREE.Scene()
    scene.fog = new THREE.Fog(0x090a0d, 12, 30)

    const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 90)
    camera.position.set(0, 1.6, 17)

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    })
    renderer.setClearColor(0x090a0d, 1)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    container.appendChild(renderer.domElement)
    rendererRef.current = renderer

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(8.2, 0.012, 8, 180),
      new THREE.MeshBasicMaterial({ color: 0xf6d365, transparent: true, opacity: 0.18 }),
    )
    halo.rotation.x = Math.PI / 2
    scene.add(halo)

    let current = buildParticleGeometry(settingsRef.current)
    let signature = ''
    const material = new THREE.PointsMaterial({
      size: settingsRef.current.size,
      vertexColors: true,
      transparent: true,
      opacity: settingsRef.current.opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    })
    let particles = new THREE.Points(current.geometry, material)
    scene.add(particles)

    const resize = () => {
      const width = container.clientWidth
      const height = container.clientHeight
      renderer.setSize(width, height, false)
      camera.aspect = width / Math.max(height, 1)
      camera.updateProjectionMatrix()
    }

    const observer = new ResizeObserver(resize)
    observer.observe(container)
    resize()

    let frameId = 0
    const animate = (time: number) => {
      frameId = requestAnimationFrame(animate)
      const nextSettings = settingsRef.current
      const nextSignature = `${nextSettings.count}-${nextSettings.seed}-${nextSettings.shape}-${nextSettings.palette}`

      if (signature !== nextSignature) {
        signature = nextSignature
        scene.remove(particles)
        particles.geometry.dispose()
        current = buildParticleGeometry(nextSettings)
        particles = new THREE.Points(current.geometry, material)
        scene.add(particles)
      }

      const seconds = time * 0.001
      const positionAttribute = particles.geometry.getAttribute('position') as THREE.BufferAttribute
      const positions = positionAttribute.array as Float32Array
      const base = current.basePositions

      for (let index = 0; index < nextSettings.count; index += 1) {
        const offset = index * 3
        const wave = Math.sin(seconds * 1.7 + base[offset] * 0.42 + base[offset + 2] * 0.18)
        const lift = Math.cos(seconds * 1.1 + base[offset + 2] * 0.35)
        positions[offset] = base[offset] + wave * nextSettings.turbulence * 0.08
        positions[offset + 1] = base[offset + 1] + lift * nextSettings.turbulence * 0.14
        positions[offset + 2] = base[offset + 2] + wave * nextSettings.turbulence * 0.08
      }

      positionAttribute.needsUpdate = true
      material.size = nextSettings.size
      material.opacity = nextSettings.opacity
      particles.rotation.y += nextSettings.spin * 0.0018
      particles.rotation.x = Math.sin(seconds * 0.34) * 0.12
      halo.rotation.z -= nextSettings.spin * 0.0009
      renderer.render(scene, camera)
    }

    frameId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(frameId)
      observer.disconnect()
      scene.remove(particles)
      particles.geometry.dispose()
      material.dispose()
      halo.geometry.dispose()
      ;(halo.material as THREE.Material).dispose()
      renderer.dispose()
      renderer.domElement.remove()
      rendererRef.current = null
    }
  }, [])

  const updateSetting = <Key extends keyof ParticleSettings>(key: Key, value: ParticleSettings[Key]) => {
    setSettings((current) => ({ ...current, [key]: value }))
  }

  const exportPreset = () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `aurora-preset-${settings.seed}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const importPreset = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        setSettings(normalizeSettings(JSON.parse(String(reader.result))))
      } catch {
        window.alert('This preset file could not be read.')
      }
      event.target.value = ''
    }
    reader.readAsText(file)
  }

  const exportImage = () => {
    const renderer = rendererRef.current
    if (!renderer) {
      return
    }
    const link = document.createElement('a')
    link.href = renderer.domElement.toDataURL('image/png')
    link.download = `aurora-particle-studio-${settings.seed}.png`
    link.click()
  }

  return (
    <main className="studio-shell">
      <section className="viewport" ref={mountRef} aria-label="Interactive Three.js particle preview" />

      <aside className="control-panel" aria-label="Particle editor controls">
        <div className="brand-row">
          <span className="mark" aria-hidden="true">
            <Sparkles size={18} />
          </span>
          <div>
            <p>Aurora Particle Studio</p>
            <span>Three.js nebula preset editor</span>
          </div>
        </div>

        <div className="panel-section">
          <p className="section-kicker">Shape</p>
          <div className="segmented-control">
            {(['nebula', 'vortex', 'shell'] as ParticleShape[]).map((shape) => (
              <button
                className={settings.shape === shape ? 'active' : ''}
                key={shape}
                onClick={() => updateSetting('shape', shape)}
                type="button"
              >
                {shape}
              </button>
            ))}
          </div>
        </div>

        <div className="panel-section">
          <p className="section-kicker">Palette</p>
          <div className="palette-grid">
            {palettes.map((item) => (
              <button
                className={settings.palette === item.name ? 'palette active' : 'palette'}
                key={item.name}
                onClick={() => updateSetting('palette', item.name)}
                type="button"
              >
                <span>
                  {item.swatches.map((swatch) => (
                    <i key={swatch} style={{ background: swatch }} />
                  ))}
                </span>
                {item.name}
              </button>
            ))}
          </div>
        </div>

        <div className="panel-section">
          <RangeControl
            label="Particles"
            value={settings.count}
            min={1800}
            max={14000}
            step={200}
            onChange={(value) => updateSetting('count', value)}
          />
          <RangeControl
            label="Radius"
            value={settings.radius}
            min={3}
            max={11}
            step={0.1}
            onChange={(value) => updateSetting('radius', value)}
            format={(value) => value.toFixed(1)}
          />
          <RangeControl
            label="Turbulence"
            value={settings.turbulence}
            min={0}
            max={1.6}
            step={0.01}
            onChange={(value) => updateSetting('turbulence', value)}
            format={(value) => value.toFixed(2)}
          />
          <RangeControl
            label="Spin"
            value={settings.spin}
            min={0}
            max={1.8}
            step={0.01}
            onChange={(value) => updateSetting('spin', value)}
            format={(value) => value.toFixed(2)}
          />
          <RangeControl
            label="Point size"
            value={settings.size}
            min={0.012}
            max={0.09}
            step={0.002}
            onChange={(value) => updateSetting('size', value)}
            format={(value) => value.toFixed(3)}
          />
          <RangeControl
            label="Opacity"
            value={settings.opacity}
            min={0.35}
            max={1}
            step={0.01}
            onChange={(value) => updateSetting('opacity', value)}
            format={(value) => `${Math.round(value * 100)}%`}
          />
        </div>

        <div className="action-grid">
          <button type="button" onClick={() => updateSetting('seed', Math.floor(Math.random() * 90000) + 10000)}>
            <Shuffle size={16} />
            Reroll
          </button>
          <button type="button" onClick={() => setSettings(initialSettings)}>
            <RefreshCw size={16} />
            Reset
          </button>
          <button type="button" onClick={exportPreset}>
            <Download size={16} />
            Preset
          </button>
          <button type="button" onClick={() => presetInputRef.current?.click()}>
            <Upload size={16} />
            Import
          </button>
          <button type="button" onClick={exportImage}>
            <ImageDown size={16} />
            PNG
          </button>
          <input ref={presetInputRef} className="hidden-input" type="file" accept="application/json,.json" onChange={importPreset} />
        </div>
      </aside>

      <div className="readout" aria-label="Current particle setup">
        <span>{palette.name}</span>
        <strong>{settings.count.toLocaleString()} points</strong>
        <span>seed {settings.seed}</span>
      </div>
    </main>
  )
}

export default App
