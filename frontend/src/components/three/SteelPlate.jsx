import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'

const PLATE_SIZE = 3.2
const PLATE_THICKNESS = 0.12
const SHAFT_HOLE_RADIUS = 0.39
const CORNER_HOLE_RADIUS = 0.07

function createPlateGeometry() {
  const half = PLATE_SIZE / 2
  const shape = new THREE.Shape()
  shape.moveTo(-half, -half)
  shape.lineTo(half, -half)
  shape.lineTo(half, half)
  shape.lineTo(-half, half)
  shape.closePath()

  const holes = [
    [0, 0, SHAFT_HOLE_RADIUS],
    [-1.34, -1.34, CORNER_HOLE_RADIUS],
    [1.34, -1.34, CORNER_HOLE_RADIUS],
    [1.34, 1.34, CORNER_HOLE_RADIUS],
    [-1.34, 1.34, CORNER_HOLE_RADIUS],
  ]
  holes.forEach(([x, y, radius]) => {
    const hole = new THREE.Path()
    hole.absarc(x, y, radius, 0, Math.PI * 2, true)
    shape.holes.push(hole)
  })

  const geometry = new THREE.ExtrudeGeometry(shape, {
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.018,
    bevelThickness: 0.012,
    curveSegments: 32,
    depth: PLATE_THICKNESS,
    steps: 1,
  })
  geometry.rotateX(Math.PI / 2)
  geometry.translate(0, PLATE_THICKNESS / 2, 0)
  return geometry
}

function createBrushedSteelTextures() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const context = canvas.getContext('2d')
  if (!context) return null

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  for (let index = 0; index < 2200; index += 1) {
    const y = (index * 47) % canvas.height
    const x = (index * 83) % canvas.width
    const shade = 185 + ((index * 31) % 71)
    context.globalAlpha = 0.12
    context.fillStyle = `rgb(${shade}, ${shade}, ${shade})`
    context.fillRect(x, y, 4 + (index % 32), 1)
  }
  context.globalAlpha = 1

  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.RepeatWrapping
  map.repeat.set(2, 2)

  const roughnessMap = new THREE.CanvasTexture(canvas)
  roughnessMap.colorSpace = THREE.NoColorSpace
  roughnessMap.wrapS = THREE.RepeatWrapping
  roughnessMap.wrapT = THREE.RepeatWrapping
  roughnessMap.repeat.set(2, 2)
  return { map, roughnessMap }
}

function createSoftShadowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (!context) return null

  const gradient = context.createRadialGradient(64, 64, 8, 64, 64, 64)
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0.46)')
  gradient.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)')
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(canvas)
}

export default function SteelPlate({ tightenRef }) {
  const plate = useRef()
  const material = useRef()
  const glowMaterial = useRef()
  const textures = useMemo(() => createBrushedSteelTextures(), [])
  const shadowTexture = useMemo(() => createSoftShadowTexture(), [])
  const geometry = useMemo(() => createPlateGeometry(), [])

  useEffect(() => () => {
    textures?.map.dispose()
    textures?.roughnessMap.dispose()
    shadowTexture?.dispose()
    geometry.dispose()
  }, [geometry, shadowTexture, textures])

  useFrame(() => {
    if (!plate.current || !material.current) return
    const tighten = tightenRef.current
    if (!tighten.active) {
      plate.current.visible = false
      return
    }

    plate.current.visible = true
    plate.current.position.set(tighten.boltX, tighten.baseY, tighten.boltZ)
    plate.current.rotation.set(tighten.rotationX, tighten.baseRotationY, tighten.rotationZ)
    plate.current.scale.setScalar(tighten.scale)
    const visibility = 1 - THREE.MathUtils.smoothstep(tighten.chapterProgress, 0.95, 1)
    material.current.opacity = visibility
    if (glowMaterial.current) glowMaterial.current.opacity = 0.16 * visibility
  })

  return (
    <group ref={plate} visible={false}>
      <group position={[0, 0.65, 0]}>
        <mesh position={[0, -0.095, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[3.9, 3.9, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={shadowTexture || undefined}
            transparent
            opacity={0.55}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>

        <mesh geometry={geometry} receiveShadow>
          <meshStandardMaterial
            ref={material}
            color="#6b7280"
            map={textures?.map || undefined}
            roughnessMap={textures?.roughnessMap || undefined}
            metalness={0.62}
            roughness={0.45}
            transparent
            opacity={0}
          />
        </mesh>

        <mesh position={[0, PLATE_THICKNESS / 2 + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[SHAFT_HOLE_RADIUS, 0.014, 8, 64]} />
          <meshStandardMaterial color="#b4bdc4" metalness={0.92} roughness={0.28} />
        </mesh>

        <mesh position={[0, PLATE_THICKNESS / 2 + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.46, 0.035, 8, 48]} />
          <meshBasicMaterial
            ref={glowMaterial}
            color="#ff6b00"
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  )
}
