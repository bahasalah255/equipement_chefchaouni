import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'

const CHAPTER_LENGTH = 0.21
const CHAPTER_START = CHAPTER_LENGTH * 3
const CHAPTER_END = CHAPTER_LENGTH * 4
const ROD_LENGTH = 2.2

function clamp01(value) {
  return Math.min(1, Math.max(0, value))
}

function smoothstep(start, end, value) {
  const amount = clamp01((value - start) / (end - start))
  return amount * amount * (3 - 2 * amount)
}

function createCoatingGeometry(compact) {
  const geometry = new THREE.CylinderGeometry(0.05, 0.05, ROD_LENGTH, compact ? 24 : 48, 8)
  const positions = geometry.attributes.position

  for (let index = 0; index < positions.count; index += 1) {
    const y = positions.getY(index)
    if (y < -1.075) {
      const x = positions.getX(index)
      const z = positions.getZ(index)
      const noise = Math.sin(x * 813 + z * 491 + index * 2.17) * 0.009
      positions.setY(index, y + noise)
      positions.setX(index, x * (1 + noise * 1.8))
      positions.setZ(index, z * (1 + noise * 1.8))
    }
  }

  geometry.computeVertexNormals()
  return geometry
}

function createCoatingTextures() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const context = canvas.getContext('2d')
  if (!context) return null

  context.fillStyle = '#aaa9a1'
  context.fillRect(0, 0, canvas.width, canvas.height)
  for (let index = 0; index < 3200; index += 1) {
    const x = (index * 73) % canvas.width
    const y = (index * 151) % canvas.height
    const shade = 118 + ((index * 29) % 76)
    context.globalAlpha = 0.12 + ((index * 17) % 24) / 100
    context.fillStyle = `rgb(${shade}, ${shade}, ${shade - 4})`
    context.fillRect(x, y, 1 + (index % 2), 1)
  }
  for (let index = 0; index < 40; index += 1) {
    const x = (index * 61) % canvas.width
    context.globalAlpha = 0.08 + (index % 4) * 0.025
    context.strokeStyle = index % 2 ? '#f0eee7' : '#696b68'
    context.lineWidth = 1 + (index % 2)
    context.beginPath()
    context.moveTo(x, 0)
    context.lineTo(x + ((index % 5) - 2) * 3, canvas.height)
    context.stroke()
  }
  context.globalAlpha = 1

  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.RepeatWrapping
  map.repeat.set(2, 1)
  const bumpMap = new THREE.CanvasTexture(canvas)
  bumpMap.colorSpace = THREE.NoColorSpace
  bumpMap.wrapS = THREE.RepeatWrapping
  bumpMap.wrapT = THREE.RepeatWrapping
  bumpMap.repeat.set(2, 1)
  return { map, bumpMap }
}

function ElectrodeRod({
  index,
  progressRef,
  compact,
  mobile,
  geometry,
  roughnessMap,
  centerX,
  plateTop,
  seamStart,
  seamTravel,
}) {
  const assembly = useRef()
  const coating = useRef()
  const coatingMaterial = useRef()
  const tipCrater = useRef()
  const tipMaterial = useRef()
  const emberRing = useRef()
  const modelScale = mobile ? 0.46 : 1
  const selected = index === 2
  const fanRotation = (index - 2) * 0.115

  useFrame(() => {
    if (!assembly.current) return
    const progress = progressRef.current
    if (progress < CHAPTER_START || progress > CHAPTER_END) return

    const localProgress = clamp01((progress - CHAPTER_START) / CHAPTER_LENGTH)
    const enter = smoothstep(0, 0.15, localProgress)
    const selection = smoothstep(0.15, 0.3, localProgress)
    const weld = smoothstep(0.3, 0.85, localProgress)
    const finish = smoothstep(0.85, 1, localProgress)
    const coatingScale = 1 - (selected ? weld * 0.25 : 0)
    const bottomY = ROD_LENGTH / 2 - ROD_LENGTH * coatingScale
    const targetAngle = -0.68
    const angle = selected ? fanRotation + (targetAngle - fanRotation) * selection : fanRotation
    const fanX = centerX + (index - 2) * (mobile ? 0.115 : 0.14)
    const fanY = mobile ? 0.68 : 0.22
    const fanStartX = fanX + (mobile ? 0.48 : 0.68)
    const fanStartY = fanY - (mobile ? 0.72 : 0.85)
    const entryX = fanStartX * (1 - enter) + fanX * enter
    const entryY = fanStartY * (1 - enter) + fanY * enter
    const targetTipX = centerX + seamStart + seamTravel * weld
    const tipOffsetX = -Math.sin(targetAngle) * bottomY * modelScale
    const contactX = targetTipX - tipOffsetX
    const contactY = plateTop - Math.cos(targetAngle) * bottomY * modelScale
    const selectionSlide = selected ? 0 : (index - 2) * selection * 0.34
    const fade = enter * (selected ? 1 : 1 - selection)

    assembly.current.position.x = entryX * (1 - selection) + (selected ? contactX : fanX) * selection + selectionSlide
    assembly.current.position.y = entryY * (1 - selection) + (selected ? contactY + finish * 0.28 : fanY) * selection
    assembly.current.position.z = 0.08
    assembly.current.rotation.z = angle
    assembly.current.scale.setScalar(
      modelScale * Math.max(0.015, enter * (selected ? 1 : 1 - selection * 0.985)),
    )

    if (coating.current) {
      coating.current.scale.y = coatingScale
      coating.current.position.y = ROD_LENGTH / 2 * (1 - coatingScale)
    }
    if (tipCrater.current) {
      tipCrater.current.position.y = bottomY - 0.025
      tipCrater.current.scale.setScalar(coatingScale)
    }
    if (emberRing.current) {
      emberRing.current.position.y = bottomY - 0.015
      emberRing.current.scale.setScalar(coatingScale)
    }
    if (coatingMaterial.current) coatingMaterial.current.opacity = fade
    if (tipMaterial.current) {
      const heat = selected ? (1 - finish) * weld : 0
      tipMaterial.current.emissive.setRGB(1, 0.25 + heat * 0.55, 0.035 + heat * 0.55)
      tipMaterial.current.emissiveIntensity = heat * 2.2
      tipMaterial.current.opacity = fade
    }
  })

  return (
    <group ref={assembly}>
      <mesh ref={coating} geometry={geometry}>
        <meshStandardMaterial
          ref={coatingMaterial}
          color="#c0beb5"
          map={roughnessMap?.map || undefined}
          bumpMap={roughnessMap?.bumpMap || undefined}
          bumpScale={0.018}
          roughness={0.85}
          metalness={0.05}
          transparent
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, ROD_LENGTH / 2 + 0.175, 0]}>
        <cylinderGeometry args={[0.028, 0.028, 0.35, compact ? 16 : 32]} />
        <meshStandardMaterial color="#aeb9c1" metalness={1} roughness={0.3} />
      </mesh>
      <mesh ref={tipCrater}>
        <coneGeometry args={[0.04, 0.06, compact ? 12 : 24]} />
        <meshStandardMaterial
          ref={tipMaterial}
          color="#5e5449"
          metalness={0.35}
          roughness={0.75}
          emissive="#ff6b00"
          emissiveIntensity={0}
          toneMapped={false}
          transparent
          depthWrite={false}
        />
      </mesh>
      <mesh ref={emberRing} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.043, 0.008, compact ? 5 : 8, compact ? 16 : 24]} />
        <meshStandardMaterial color="#46352c" metalness={0.3} roughness={0.8} />
      </mesh>
    </group>
  )
}

export default function ElectrodeModel({ progressRef, compact, mobile, centerX, plateTop, seamStart, seamTravel }) {
  const geometry = useMemo(() => createCoatingGeometry(compact), [compact])
  const roughnessMap = useMemo(() => createCoatingTextures(), [])

  useEffect(() => () => {
    geometry.dispose()
    roughnessMap?.map.dispose()
    roughnessMap?.bumpMap.dispose()
  }, [geometry, roughnessMap])

  return (
    <group>
      {Array.from({ length: 5 }, (_, index) => (
        <ElectrodeRod
          key={index}
          index={index}
          progressRef={progressRef}
          compact={compact}
          mobile={mobile}
          geometry={geometry}
          roughnessMap={roughnessMap}
          centerX={centerX}
          plateTop={plateTop}
          seamStart={seamStart}
          seamTravel={seamTravel}
        />
      ))}
    </group>
  )
}
