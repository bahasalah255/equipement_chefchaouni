import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { HEX_ORIENTATION, HEX_SIZE } from './BoltModel.jsx'
import { HIT_COUNT, TIGHTEN_END, TIGHTEN_START } from './tightening.js'

const SOCKET_RADIUS = HEX_SIZE * 1.12
const SOCKET_TOP = 0.74
const SOCKET_BOTTOM = -0.2
const HEX_CAVITY_RADIUS = HEX_SIZE + 0.025
const INNER_BOTTOM_RADIUS = 0.65
const INNER_TOP_RADIUS = 0.53
const HEX_CAVITY_DEPTH = 0.44

function createSocketShell() {
  const topOuterRadius = SOCKET_RADIUS * 0.92
  const points = [
    new THREE.Vector2(INNER_BOTTOM_RADIUS, SOCKET_BOTTOM),
    new THREE.Vector2(SOCKET_RADIUS, SOCKET_BOTTOM),
    new THREE.Vector2(SOCKET_RADIUS, SOCKET_BOTTOM + 0.12),
    new THREE.Vector2(topOuterRadius, SOCKET_TOP),
    new THREE.Vector2(INNER_TOP_RADIUS, SOCKET_TOP),
    new THREE.Vector2(INNER_BOTTOM_RADIUS, SOCKET_BOTTOM + HEX_CAVITY_DEPTH),
    new THREE.Vector2(INNER_BOTTOM_RADIUS, SOCKET_BOTTOM),
  ]
  return new THREE.LatheGeometry(points, 64)
}

function createHexCavityGeometry() {
  const shape = new THREE.Shape()
  shape.absarc(0, 0, INNER_BOTTOM_RADIUS, 0, Math.PI * 2, false)

  const hole = new THREE.Path()
  for (let index = 0; index < 6; index += 1) {
    const angle = HEX_ORIENTATION - (index / 6) * Math.PI * 2
    const x = Math.cos(angle) * HEX_CAVITY_RADIUS
    const y = Math.sin(angle) * HEX_CAVITY_RADIUS
    if (index === 0) hole.moveTo(x, y)
    else hole.lineTo(x, y)
  }
  hole.closePath()
  shape.holes.push(hole)

  const geometry = new THREE.ExtrudeGeometry(shape, {
    bevelEnabled: false,
    curveSegments: 32,
    depth: HEX_CAVITY_DEPTH,
    steps: 1,
  })
  geometry.rotateX(Math.PI / 2)
  geometry.translate(0, SOCKET_BOTTOM + HEX_CAVITY_DEPTH, 0)
  return geometry
}

function createSquareDriveCap() {
  const shape = new THREE.Shape()
  shape.absarc(0, 0, INNER_TOP_RADIUS, 0, Math.PI * 2, false)
  const hole = new THREE.Path()
  const halfSide = 0.085
  hole.moveTo(-halfSide, -halfSide)
  hole.lineTo(-halfSide, halfSide)
  hole.lineTo(halfSide, halfSide)
  hole.lineTo(halfSide, -halfSide)
  hole.closePath()
  shape.holes.push(hole)

  const depth = 0.08
  const geometry = new THREE.ExtrudeGeometry(shape, {
    bevelEnabled: false,
    curveSegments: 32,
    depth,
    steps: 1,
  })
  geometry.rotateX(Math.PI / 2)
  geometry.translate(0, SOCKET_TOP, 0)
  return geometry
}

function createHighlightGeometry() {
  const positions = new Float32Array(3 * 2 * 3)
  const lowY = -0.04
  const highY = 0.57
  const topOuterRadius = SOCKET_RADIUS * 0.92
  for (let index = 0; index < 3; index += 1) {
    const angle = (index / 3) * Math.PI * 2 + Math.PI / 6
    const offset = index * 6
    const lowRadius = SOCKET_RADIUS * 0.99
    const highRadius = SOCKET_RADIUS - (SOCKET_RADIUS - topOuterRadius) * ((highY - SOCKET_BOTTOM) / (SOCKET_TOP - SOCKET_BOTTOM))
    positions[offset] = Math.cos(angle) * lowRadius
    positions[offset + 1] = lowY
    positions[offset + 2] = Math.sin(angle) * lowRadius
    positions[offset + 3] = Math.cos(angle) * highRadius
    positions[offset + 4] = highY
    positions[offset + 5] = Math.sin(angle) * highRadius
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  return geometry
}

function createHexEdgeGeometry() {
  const positions = new Float32Array(7 * 3)
  for (let index = 0; index < 7; index += 1) {
    const angle = HEX_ORIENTATION + (index / 6) * Math.PI * 2
    positions[index * 3] = Math.cos(angle) * HEX_SIZE
    positions[index * 3 + 1] = SOCKET_BOTTOM + 0.035
    positions[index * 3 + 2] = Math.sin(angle) * HEX_SIZE
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  return geometry
}

function createImpactTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (!context) return null

  const gradient = context.createRadialGradient(64, 64, 24, 64, 64, 62)
  gradient.addColorStop(0, 'rgba(255, 107, 0, 0)')
  gradient.addColorStop(0.55, 'rgba(255, 153, 66, 0.68)')
  gradient.addColorStop(0.72, 'rgba(255, 204, 139, 0.82)')
  gradient.addColorStop(1, 'rgba(255, 107, 0, 0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 128, 128)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function createSocketMarkingTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const context = canvas.getContext('2d')
  if (!context) return null

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.font = 'bold 62px Arial, sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillStyle = 'rgba(31, 39, 45, 0.72)'
  context.fillText('17', 256, 132)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function createDustGeometry() {
  const positions = new Float32Array(10 * 3)
  for (let index = 0; index < 10; index += 1) {
    const angle = index * 2.399963229728653
    const radius = 0.17 + (index % 3) * 0.025
    positions[index * 3] = Math.cos(angle) * radius
    positions[index * 3 + 1] = SOCKET_BOTTOM + 0.035 + (index % 2) * 0.035
    positions[index * 3 + 2] = Math.sin(angle) * radius
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  return geometry
}

export default function Socket({ tightenRef, compact, mobile }) {
  const shockwave = useRef()
  const highlightMaterial = useRef()
  const ghostMaterials = useRef([])
  const dust = useRef()
  const shellGeometry = useMemo(() => createSocketShell(), [])
  const cavityGeometry = useMemo(() => createHexCavityGeometry(), [])
  const capGeometry = useMemo(() => createSquareDriveCap(), [])
  const highlightGeometry = useMemo(() => createHighlightGeometry(), [])
  const edgeGeometry = useMemo(() => createHexEdgeGeometry(), [])
  const impactTexture = useMemo(() => createImpactTexture(), [])
  const markingTexture = useMemo(() => createSocketMarkingTexture(), [])
  const dustGeometry = useMemo(() => createDustGeometry(), [])

  useEffect(() => () => {
    shellGeometry.dispose()
    cavityGeometry.dispose()
    capGeometry.dispose()
    highlightGeometry.dispose()
    edgeGeometry.dispose()
    impactTexture?.dispose()
    markingTexture?.dispose()
    dustGeometry.dispose()
  }, [capGeometry, cavityGeometry, dustGeometry, edgeGeometry, highlightGeometry, impactTexture, markingTexture, shellGeometry])

  useFrame(() => {
    const tighten = tightenRef.current
    const pulse = tighten.active ? tighten.pulse : 0
    if (shockwave.current) {
      shockwave.current.visible = pulse > 0.01
      shockwave.current.material.opacity = pulse * 0.35
      shockwave.current.scale.setScalar(1 + (1 - pulse) * 0.6)
    }

    if (highlightMaterial.current) highlightMaterial.current.opacity = 0.28 + pulse * 0.62
    ghostMaterials.current.forEach((material, index) => {
      if (material) material.opacity = pulse * (index === 0 ? 0.12 : 0.06)
    })

    if (dust.current) {
      const progress = tighten.chapterProgress
      const hitPosition = THREE.MathUtils.clamp(
        (progress - TIGHTEN_START) / (TIGHTEN_END - TIGHTEN_START),
        0,
        1,
      ) * HIT_COUNT
      const nearestHit = Math.round(hitPosition)
      const edgeHit = nearestHit === 0 || nearestHit === HIT_COUNT
      dust.current.visible = !mobile && tighten.active && edgeHit && pulse > 0.02
      dust.current.material.opacity = pulse * 0.55
      dust.current.scale.setScalar(0.65 + pulse * 0.35)
    }
  })

  return (
    <group>
      <mesh geometry={shellGeometry}>
        <meshPhysicalMaterial
          color="#c0c8ce"
          map={markingTexture || undefined}
          metalness={1}
          roughness={0.19}
          clearcoat={0.7}
          envMapIntensity={2}
        />
      </mesh>
      <mesh geometry={cavityGeometry}>
        <meshPhysicalMaterial color="#8f9ba3" metalness={0.98} roughness={0.27} />
      </mesh>
      <mesh geometry={capGeometry}>
        <meshPhysicalMaterial color="#bcc5cb" metalness={1} roughness={0.2} clearcoat={0.6} />
      </mesh>

      <mesh position={[0, SOCKET_BOTTOM + 0.015, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[SOCKET_RADIUS - 0.012, 0.018, compact ? 6 : 8, compact ? 32 : 56]} />
        <meshPhysicalMaterial color="#dce2e6" metalness={1} roughness={0.16} />
      </mesh>

      <lineSegments geometry={highlightGeometry}>
        <lineBasicMaterial
          ref={highlightMaterial}
          color="#f4f4e8"
          transparent
          opacity={0.28}
          depthWrite={false}
        />
      </lineSegments>

      <sprite ref={shockwave} position={[0, SOCKET_BOTTOM + 0.02, 0]} visible={false} scale={1.4}>
        <spriteMaterial
          map={impactTexture || undefined}
          color="#ff9a43"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>

      {!mobile && [0, 1].map((index) => (
        <lineLoop
          key={index}
          geometry={edgeGeometry}
          rotation={[0, -((index + 1) * (Math.PI * 2 / 7)), 0]}
        >
          <lineBasicMaterial
            ref={(material) => { ghostMaterials.current[index] = material }}
            color="#ffb15e"
            transparent
            opacity={0}
            depthWrite={false}
          />
        </lineLoop>
      ))}

      <points ref={dust} geometry={dustGeometry} visible={false}>
        <pointsMaterial
          color="#ffd18a"
          size={0.028}
          sizeAttenuation
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>
    </group>
  )
}
