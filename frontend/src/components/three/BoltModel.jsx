import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'

const CHAPTER_LENGTH = 0.21
const CHAPTER_TWO_START = CHAPTER_LENGTH
const CHAPTER_THREE_START = CHAPTER_LENGTH * 2
const CHAPTER_FOUR_START = CHAPTER_LENGTH * 3
const FINAL_START = CHAPTER_LENGTH * 4
export const HEX_SIZE = 0.6
export const HEX_ORIENTATION = Math.PI / 6
export const PITCH = 0.14

function clamp01(value) {
  return Math.min(1, Math.max(0, value))
}

function smoothstep(start, end, value) {
  const amount = clamp01((value - start) / (end - start))
  return amount * amount * (3 - 2 * amount)
}

function createHexHeadGeometry() {
  const depth = 0.32
  const shape = new THREE.Shape()
  for (let index = 0; index < 6; index += 1) {
    const angle = (index / 6) * Math.PI * 2 + HEX_ORIENTATION
    const x = Math.cos(angle) * HEX_SIZE
    const y = Math.sin(angle) * HEX_SIZE
    if (index === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()

  const geometry = new THREE.ExtrudeGeometry(shape, {
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    curveSegments: 1,
    depth,
    steps: 1,
  })
  geometry.translate(0, 0, -depth / 2)
  geometry.rotateX(Math.PI / 2)
  return geometry
}

function createThreadGeometry(compact) {
  const shaftRadius = 0.255
  const ridgeHeight = 0.055
  const turns = compact ? 8 : 10
  const startY = -0.84
  const pitch = PITCH
  const rings = turns * (compact ? 36 : 64)
  const profile = [
    [-0.5 * pitch, 0],
    [-0.25 * pitch, 1],
    [0.25 * pitch, 1],
    [0.5 * pitch, 0],
  ]
  const positions = new Float32Array((rings + 1) * profile.length * 3)
  const indices = []

  for (let ring = 0; ring <= rings; ring += 1) {
    const progress = ring / rings
    const angle = progress * turns * Math.PI * 2
    const centerY = startY + progress * turns * pitch
    const taper = smoothstep(0, 0.08, progress) * (1 - smoothstep(0.92, 1, progress))

    profile.forEach(([axialOffset, height], profileIndex) => {
      const radius = shaftRadius + ridgeHeight * height * taper
      const offset = (ring * profile.length + profileIndex) * 3
      positions[offset] = Math.cos(angle) * radius
      positions[offset + 1] = centerY + axialOffset
      positions[offset + 2] = Math.sin(angle) * radius
    })
  }

  for (let ring = 0; ring < rings; ring += 1) {
    for (let profileIndex = 0; profileIndex < profile.length; profileIndex += 1) {
      const nextProfile = (profileIndex + 1) % profile.length
      const a = ring * profile.length + profileIndex
      const b = (ring + 1) * profile.length + profileIndex
      const c = (ring + 1) * profile.length + nextProfile
      const d = ring * profile.length + nextProfile
      indices.push(a, b, d, b, c, d)
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function createBrushedRoughnessTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const context = canvas.getContext('2d')
  if (!context) return null

  context.fillStyle = '#bdbdbd'
  context.fillRect(0, 0, canvas.width, canvas.height)
  for (let index = 0; index < 520; index += 1) {
    const seed = (index * 37) % 256
    const x = seed
    const y = (index * 73) % 256
    const height = 5 + ((index * 19) % 34)
    context.globalAlpha = 0.12 + ((index * 11) % 32) / 100
    context.fillStyle = index % 2 === 0 ? '#343434' : '#f6f6f6'
    context.fillRect(x, y, 1, height)
  }
  context.globalAlpha = 1

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(3, 1)
  return texture
}

function createRoundedTipGeometry(compact) {
  const points = [
    new THREE.Vector2(0, -1.14),
    new THREE.Vector2(0.07, -1.135),
    new THREE.Vector2(0.15, -1.105),
    new THREE.Vector2(0.22, -1.04),
    new THREE.Vector2(0.255, -0.96),
    new THREE.Vector2(0.255, -0.88),
  ]
  return new THREE.LatheGeometry(points, compact ? 24 : 48)
}

export default function BoltModel({ progressRef, compact, mobile, tightenRef, debug3d }) {
  const bolt = useRef()
  const head = useRef()
  const washer = useRef()
  const shaft = useRef()
  const tipMaterial = useRef()
  const elapsed = useRef(0)
  const baseY = useRef(0)
  const baseRotationY = useRef(0)
  const cameraShake = useRef(0)
  const headGeometry = useMemo(() => createHexHeadGeometry(), [])
  const threadGeometry = useMemo(() => createThreadGeometry(compact), [compact])
  const roughnessMap = useMemo(() => createBrushedRoughnessTexture(), [])
  const tipGeometry = useMemo(() => createRoundedTipGeometry(compact), [compact])

  useEffect(() => () => roughnessMap?.dispose(), [roughnessMap])

  useFrame((state, delta) => {
    if (!bolt.current) return

    const tighten = tightenRef.current
    elapsed.current += delta
    const progress = progressRef.current
    const chapterTwo = smoothstep(CHAPTER_TWO_START, CHAPTER_TWO_START + CHAPTER_LENGTH, progress)
    const chapterThree = smoothstep(CHAPTER_THREE_START, CHAPTER_THREE_START + CHAPTER_LENGTH, progress)
    const chapterFour = smoothstep(CHAPTER_FOUR_START, CHAPTER_FOUR_START + CHAPTER_LENGTH, progress)
    const final = smoothstep(FINAL_START, FINAL_START + 0.065, progress)
    const chapterOne = 1 - smoothstep(CHAPTER_LENGTH * 0.94, CHAPTER_LENGTH, progress)
    const chapterTwoLocal = clamp01((progress - CHAPTER_TWO_START) / CHAPTER_LENGTH)
    const exploded = smoothstep(0.12, 0.32, chapterTwoLocal) * (1 - smoothstep(0.68, 0.9, chapterTwoLocal))
    const group = bolt.current
    const baseScale = mobile ? 0.68 : 1
    const chapterOneScale = 1 - chapterOne * (mobile ? 0.1 : 0.18)
    const modelScale = baseScale * chapterOneScale * (1 - chapterThree * 0.14) * (1 - final * (mobile ? 0.34 : 0.45))
    const chapterRotation = chapterTwo * Math.PI + chapterThree * Math.PI * 2 + chapterFour * Math.PI * 0.3
    const targetX = mobile ? 0 : 1.55 + final * 0.2
    const targetY = mobile ? 1.05 - final * 0.2 : 0

    baseRotationY.current = THREE.MathUtils.damp(
      baseRotationY.current,
      0.12 + chapterRotation + progress * 0.35,
      4.5,
      delta,
    )
    group.rotation.y = baseRotationY.current + (tighten?.active ? tighten.rotation : 0)
    group.rotation.x = THREE.MathUtils.damp(
      group.rotation.x,
      0.23 + chapterOne * 0.07 + Math.sin(elapsed.current * 0.45) * 0.025,
      3.5,
      delta,
    )
    group.rotation.z = THREE.MathUtils.damp(group.rotation.z, 0.2, 3.5, delta)
    group.position.x = THREE.MathUtils.damp(group.position.x, targetX, 4.5, delta)
    baseY.current = THREE.MathUtils.damp(
      baseY.current,
      targetY + Math.sin(elapsed.current * 1.15) * 0.035,
      3,
      delta,
    )
    group.position.y = baseY.current
      + (tighten?.active ? tighten.hover : 0)
      - (tighten?.active ? tighten.translateY : 0)
    group.scale.setScalar(THREE.MathUtils.damp(group.scale.x, modelScale, 4.5, delta))

    const tighteningFrame = tighten?.active
      ? 1 - smoothstep(0.9, 1, tighten.chapterProgress)
      : 0
    const cameraZ = 6 - chapterTwo * 0.18 - chapterThree * 0.45 + final * 0.5
      + tighteningFrame * (mobile ? 4 : 4.2)
    const cameraTargetY = -chapterThree * 0.24 + tighteningFrame * 0.65
    if (!debug3d) {
      state.camera.position.z = THREE.MathUtils.damp(state.camera.position.z, cameraZ, 3.5, delta)
      state.camera.position.y = THREE.MathUtils.damp(
        state.camera.position.y,
        cameraTargetY + tighteningFrame * cameraZ * Math.tan(Math.PI / 12),
        3.5,
        delta,
      )
      state.camera.lookAt(0, cameraTargetY, 0)
    }
    const shakePhase = Math.round(((tighten?.chapterProgress || 0) - 0.3) / 0.5 * 7)
    const shakeTarget = tighten?.active
      ? Math.sin(shakePhase * 31.7) * tighten.pulse * 0.0015
      : 0
    cameraShake.current = THREE.MathUtils.damp(cameraShake.current, debug3d ? 0 : shakeTarget, 18, delta)
    if (!debug3d) state.camera.rotation.z = cameraShake.current

    if (head.current) head.current.position.y = THREE.MathUtils.damp(head.current.position.y, 0.97 + exploded * 0.42, 7, delta)
    if (washer.current) washer.current.position.y = THREE.MathUtils.damp(washer.current.position.y, 0.77 + exploded * 0.2, 7, delta)
    if (washer.current) {
      washer.current.scale.y = 1 - (tighten?.active ? tighten.compression * 0.06 : 0)
      const material = washer.current.children[0]?.material
      if (material) material.emissiveIntensity = tighten?.active ? tighten.seatedPulse * 0.22 : 0
    }
    if (shaft.current) shaft.current.position.y = THREE.MathUtils.damp(shaft.current.position.y, -exploded * 0.22, 7, delta)

    const opacity = 1 - final * 0.5
    group.traverse((object) => {
      if (object.material) object.material.opacity = opacity
    })
    if (tipMaterial.current) tipMaterial.current.emissiveIntensity = 0.04 + chapterFour * 1.1

    if (tighten) {
      tighten.boltX = group.position.x
      tighten.boltY = group.position.y
      tighten.boltZ = group.position.z
      tighten.baseY = baseY.current
      tighten.scale = group.scale.x
      tighten.rotationX = group.rotation.x
      tighten.baseRotationY = baseRotationY.current
      tighten.rotationZ = group.rotation.z
    }
  })

  return (
    <group ref={bolt}>
      <group ref={head} position={[0, 0.97, 0]}>
        <mesh geometry={headGeometry}>
          <meshPhysicalMaterial color="#c7d0d6" metalness={1} roughness={0.28} clearcoat={0.3} transparent />
        </mesh>
      </group>

      <group ref={washer} position={[0, 0.77, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.305, 0.066, compact ? 8 : 14, compact ? 36 : 64]} />
          <meshPhysicalMaterial
            color="#ff6b00"
            emissive="#ff6b00"
            emissiveIntensity={0}
            metalness={0.6}
            roughness={0.35}
            transparent
          />
        </mesh>
      </group>

      <group ref={shaft}>
        <mesh position={[0, -0.05, 0]}>
          <cylinderGeometry args={[0.255, 0.255, 1.72, 64]} />
          <meshPhysicalMaterial
            color="#aebbc4"
            metalness={1}
            roughness={0.28}
            clearcoat={0.3}
            roughnessMap={roughnessMap || undefined}
            transparent
          />
        </mesh>
        <mesh geometry={threadGeometry}>
          <meshPhysicalMaterial color="#d2d9de" metalness={1} roughness={0.27} clearcoat={0.2} side={THREE.DoubleSide} transparent />
        </mesh>
        <mesh geometry={tipGeometry}>
          <meshPhysicalMaterial
            ref={tipMaterial}
            color="#aebbc4"
            metalness={1}
            roughness={0.28}
            emissive="#ff6b00"
            emissiveIntensity={0.04}
            transparent
          />
        </mesh>
      </group>
    </group>
  )
}
