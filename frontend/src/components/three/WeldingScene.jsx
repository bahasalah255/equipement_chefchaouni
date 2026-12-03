import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import ElectrodeModel from './ElectrodeModel.jsx'
import Sparks from './Sparks.jsx'

const CHAPTER_LENGTH = 0.21
const CHAPTER_START = CHAPTER_LENGTH * 3
const WHITE_HOT = [1, 0.91, 0.69]
const ORANGE_HOT = [1, 0.29, 0.035]
const RED_HOT = [0.61, 0.12, 0.035]
const COOL_STEEL = [0.12, 0.19, 0.27]
const ARC_BLUE = new THREE.Color('#bfd7ff')
const ARC_ORANGE = new THREE.Color('#ff8a2a')

function clamp01(value) {
  return Math.min(1, Math.max(0, value))
}

function smoothstep(start, end, value) {
  const amount = clamp01((value - start) / (end - start))
  return amount * amount * (3 - 2 * amount)
}

function mix(a, b, amount) {
  return a + (b - a) * amount
}

function createRadialTexture(smoke = false) {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (!context) return null

  const gradient = context.createRadialGradient(64, 64, 1, 64, 64, 64)
  if (smoke) {
    gradient.addColorStop(0, 'rgba(220, 226, 232, 0.38)')
    gradient.addColorStop(0.35, 'rgba(180, 192, 204, 0.18)')
    gradient.addColorStop(1, 'rgba(140, 154, 168, 0)')
  } else {
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)')
    gradient.addColorStop(0.16, 'rgba(219, 236, 255, 0.96)')
    gradient.addColorStop(0.42, 'rgba(120, 171, 255, 0.4)')
    gradient.addColorStop(1, 'rgba(255, 122, 35, 0)')
  }
  context.fillStyle = gradient
  context.fillRect(0, 0, 128, 128)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function createPlateTextures() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const context = canvas.getContext('2d')
  if (!context) return null

  context.fillStyle = '#555f67'
  context.fillRect(0, 0, 256, 256)
  for (let index = 0; index < 2800; index += 1) {
    const x = (index * 47) % 256
    const y = (index * 131) % 256
    const shade = 55 + ((index * 23) % 70)
    context.globalAlpha = 0.16
    context.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 8})`
    context.fillRect(x, y, 1 + (index % 4), 1)
  }
  for (let index = 0; index < 70; index += 1) {
    const y = (index * 37) % 256
    context.globalAlpha = 0.08
    context.strokeStyle = index % 2 ? '#c1c7cb' : '#1c252c'
    context.lineWidth = 1
    context.beginPath()
    context.moveTo(0, y)
    context.lineTo(256, y + ((index % 3) - 1) * 2)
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

function createBeadBumpTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (!context) return null

  context.fillStyle = '#777777'
  context.fillRect(0, 0, canvas.width, canvas.height)
  for (let row = -1; row < 9; row += 1) {
    for (let column = -1; column < 9; column += 1) {
      const x = column * 16 + (row % 2) * 8
      const y = row * 16
      context.strokeStyle = '#b6b6b6'
      context.lineWidth = 2
      context.beginPath()
      context.arc(x, y, 10, 0.12 * Math.PI, 0.88 * Math.PI)
      context.stroke()
      context.strokeStyle = '#505050'
      context.lineWidth = 1
      context.beginPath()
      context.arc(x, y + 1, 10, 0.12 * Math.PI, 0.88 * Math.PI)
      context.stroke()
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.NoColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(2, 1)
  return texture
}

function createBeadGeometry() {
  const segments = 72
  const sides = 10
  const positions = new Float32Array((segments + 1) * sides * 3)
  const colors = new Float32Array(positions.length)
  const seamU = new Float32Array((segments + 1) * sides)
  const indices = []

  for (let segment = 0; segment <= segments; segment += 1) {
    const u = segment / segments
    const ripple = 1 + Math.sin(u * Math.PI * 44) * 0.045
    for (let side = 0; side < sides; side += 1) {
      const angle = (side / sides) * Math.PI * 2
      const vertex = segment * sides + side
      const offset = vertex * 3
      positions[offset] = u
      positions[offset + 1] = Math.cos(angle) * 0.035 * ripple
      positions[offset + 2] = Math.sin(angle) * 0.024 * ripple
      seamU[vertex] = u
    }
  }

  for (let segment = 0; segment < segments; segment += 1) {
    for (let side = 0; side < sides; side += 1) {
      const next = (side + 1) % sides
      const a = segment * sides + side
      const b = (segment + 1) * sides + side
      const c = (segment + 1) * sides + next
      const d = segment * sides + next
      indices.push(a, b, d, b, c, d)
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.setAttribute('seamU', new THREE.BufferAttribute(seamU, 1))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function setBeadColor(attribute, vertex, distance, cooling) {
  let red
  let green
  let blue
  if (distance < 0.06) {
    const amount = clamp01(distance / 0.06)
    red = mix(WHITE_HOT[0], ORANGE_HOT[0], amount)
    green = mix(WHITE_HOT[1], ORANGE_HOT[1], amount)
    blue = mix(WHITE_HOT[2], ORANGE_HOT[2], amount)
  } else if (distance < 0.2) {
    const amount = clamp01((distance - 0.06) / 0.14)
    red = mix(ORANGE_HOT[0], RED_HOT[0], amount)
    green = mix(ORANGE_HOT[1], RED_HOT[1], amount)
    blue = mix(ORANGE_HOT[2], RED_HOT[2], amount)
  } else if (distance < 0.46) {
    const amount = clamp01((distance - 0.2) / 0.26)
    red = mix(RED_HOT[0], COOL_STEEL[0], amount)
    green = mix(RED_HOT[1], COOL_STEEL[1], amount)
    blue = mix(RED_HOT[2], COOL_STEEL[2], amount)
  } else {
    red = COOL_STEEL[0]
    green = COOL_STEEL[1]
    blue = COOL_STEEL[2]
  }
  attribute.setXYZ(
    vertex,
    mix(red, COOL_STEEL[0], cooling),
    mix(green, COOL_STEEL[1], cooling),
    mix(blue, COOL_STEEL[2], cooling),
  )
}

export default function WeldingScene({ progressRef, compact, mobile, glowElementRef }) {
  const sceneRoot = useRef()
  const plate = useRef()
  const arc = useRef()
  const arcLight = useRef()
  const arcSprite = useRef()
  const pool = useRef()
  const poolMaterial = useRef()
  const bead = useRef()
  const beadMaterial = useRef()
  const scorch = useRef()
  const smokeRefs = useRef([])
  const beadGeometry = useMemo(() => createBeadGeometry(), [])
  const plateTextures = useMemo(() => createPlateTextures(), [])
  const beadBumpTexture = useMemo(() => createBeadBumpTexture(), [])
  const arcTexture = useMemo(() => createRadialTexture(), [])
  const smokeTexture = useMemo(() => createRadialTexture(true), [])
  const centerX = mobile ? -0.22 : 0.5
  const plateTop = mobile ? -0.35 : -1
  const plateWidth = mobile ? 0.7 : 2.6
  const seamStart = mobile ? -0.42 : -0.65
  const seamTravel = mobile ? 0.14 : 0.55
  const seamStartX = centerX + seamStart
  const sparkCount = compact ? 60 : 250

  useEffect(() => () => {
    beadGeometry.dispose()
    plateTextures?.map.dispose()
    plateTextures?.bumpMap.dispose()
    beadBumpTexture?.dispose()
    arcTexture?.dispose()
    smokeTexture?.dispose()
  }, [arcTexture, beadBumpTexture, beadGeometry, plateTextures, smokeTexture])

  useFrame((state, delta) => {
    const progress = progressRef.current
    const localProgress = (progress - CHAPTER_START) / CHAPTER_LENGTH
    if (localProgress < 0 || localProgress > 1) {
      if (sceneRoot.current) sceneRoot.current.visible = false
      if (glowElementRef?.current) glowElementRef.current.style.opacity = '0'
      return
    }

    if (!sceneRoot.current) return
    sceneRoot.current.visible = true
    const local = clamp01(localProgress)
    const plateRise = smoothstep(0.15, 0.3, local)
    const weld = smoothstep(0.3, 0.85, local)
    const arcOn = smoothstep(0.3, 0.34, local) * (1 - smoothstep(0.85, 0.9, local))
    const finish = smoothstep(0.85, 1, local)
    const elapsed = weld * 5.5
    const flickerStep = Math.floor(elapsed * (mobile ? 30 : 48))
    const noiseValue = Math.sin(flickerStep * 127.1 + 311.7) * 43758.5453
    const noise = noiseValue - Math.floor(noiseValue)
    const flicker = 0.72 + noise * 0.28
    const arcX = seamStartX + seamTravel * weld
    const arcY = plateTop + 0.025
    const exit = smoothstep(0.88, 1, local)

    sceneRoot.current.scale.setScalar(1 - exit * 0.94)
    if (plate.current) plate.current.position.set(centerX, plateTop - (1 - plateRise) * 1.4, 0)

    if (arc.current) {
      arc.current.position.set(arcX, arcY, 0.1)
      arc.current.visible = arcOn > 0.01
      arc.current.scale.setScalar((0.72 + flicker * 0.28) * Math.max(0.01, arcOn))
    }
    if (arcSprite.current) {
      arcSprite.current.position.set(arcX, arcY, 0.12)
      arcSprite.current.visible = arcOn > 0.01
      arcSprite.current.scale.setScalar((0.38 + flicker * 0.16) * Math.max(0.01, arcOn))
      arcSprite.current.material.opacity = arcOn * (0.72 + flicker * 0.22)
    }
    if (arcLight.current) {
      arcLight.current.position.set(arcX, arcY + 0.06, 0.12)
      arcLight.current.intensity = arcOn * (7 + flicker * 5)
      arcLight.current.color.copy(ARC_BLUE).lerp(ARC_ORANGE, noise * 0.38)
    }
    if (pool.current) pool.current.position.set(arcX, plateTop + 0.009, 0.08)
    if (poolMaterial.current) poolMaterial.current.opacity = arcOn * 0.52
    if (scorch.current) {
      scorch.current.position.set(seamStartX + seamTravel * weld * 0.5, plateTop + 0.003, 0.015)
      scorch.current.scale.set(Math.max(0.001, seamTravel * weld), 1, 1)
      scorch.current.visible = weld > 0.005
    }
    if (bead.current) {
      bead.current.position.set(seamStartX, plateTop + 0.024, 0)
      bead.current.scale.set(Math.max(0.001, seamTravel * weld), 1, 1)
      bead.current.visible = weld > 0.005
    }
    if (beadMaterial.current) beadMaterial.current.emissiveIntensity = 0.08 + arcOn * 0.42

    const seamU = beadGeometry.getAttribute('seamU')
    const beadColors = beadGeometry.getAttribute('color')
    for (let vertex = 0; vertex < seamU.count; vertex += 1) {
      setBeadColor(beadColors, vertex, Math.max(0, weld - seamU.getX(vertex)), finish)
    }
    beadColors.needsUpdate = true

    const smokeCycle = (elapsed * 0.35) % 1
    for (let index = 0; index < smokeRefs.current.length; index += 1) {
      const smoke = smokeRefs.current[index]
      if (!smoke) continue
      const phase = (smokeCycle + index / 8) % 1
      smoke.position.set(
        arcX + Math.sin(index * 2.4) * 0.08,
        plateTop + 0.12 + phase * 0.54,
        0.16 + index * 0.002,
      )
      smoke.scale.set(0.19 + phase * 0.12, 0.24 + phase * 0.22, 1)
      smoke.material.opacity = arcOn * 0.13 * (1 - phase)
      smoke.visible = arcOn > 0.01
    }

    if (glowElementRef?.current) {
      glowElementRef.current.style.opacity = String(arcOn * (0.025 + flicker * 0.07))
    }

    const dolly = smoothstep(0.3, 0.85, local) * (1 - finish)
    state.camera.position.z = THREE.MathUtils.damp(state.camera.position.z, 5.37 - dolly * 0.35, 3, delta)
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, -0.24, 3, delta)
    state.camera.lookAt(0, 0, 0)
    const shake = arcOn * 0.002
    state.camera.rotation.z = Math.sin(elapsed * 17.3) * shake
  })

  return (
    <group ref={sceneRoot} visible={false}>
      <group ref={plate}>
        <mesh position={[0, -0.075, 0]}>
          <boxGeometry args={[plateWidth, 0.15, mobile ? 0.72 : 1.05]} />
          <meshStandardMaterial
            color="#707a82"
            map={plateTextures?.map || undefined}
            bumpMap={plateTextures?.bumpMap || undefined}
            bumpScale={0.018}
            metalness={0.88}
            roughness={0.38}
          />
        </mesh>
      </group>

      <mesh ref={scorch} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1, 0.2]} />
        <meshBasicMaterial color="#542f25" transparent opacity={0.4} depthWrite={false} />
      </mesh>

      <mesh ref={bead} geometry={beadGeometry}>
        <meshStandardMaterial
          ref={beadMaterial}
          vertexColors
          bumpMap={beadBumpTexture || undefined}
          bumpScale={0.009}
          color="#ffffff"
          emissive="#ff4c12"
          emissiveIntensity={0.08}
          metalness={0.74}
          roughness={0.42}
        />
      </mesh>

      <mesh ref={pool} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.14, compact ? 16 : 28]} />
        <meshBasicMaterial
          ref={poolMaterial}
          color="#ff6b12"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <ElectrodeModel
        progressRef={progressRef}
        compact={compact}
        mobile={mobile}
        centerX={centerX}
        plateTop={plateTop}
        seamStart={seamStart}
        seamTravel={seamTravel}
      />
      <Sparks
        progressRef={progressRef}
        count={sparkCount}
        seamStartX={seamStartX}
        seamTravel={seamTravel}
        plateTop={plateTop}
      />

      <mesh ref={arc} visible={false}>
        <sphereGeometry args={[0.055, compact ? 8 : 12, compact ? 8 : 12]} />
        <meshBasicMaterial
          color="#dcecff"
          transparent
          opacity={0.95}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <sprite ref={arcSprite} visible={false}>
        <spriteMaterial
          map={arcTexture || undefined}
          color="#e5efff"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>
      <pointLight ref={arcLight} intensity={0} distance={2.2} decay={2} color="#bfd7ff" />

      {!mobile && Array.from({ length: 8 }, (_, index) => (
        <sprite
          key={index}
          ref={(sprite) => { smokeRefs.current[index] = sprite }}
          visible={false}
        >
          <spriteMaterial
            map={smokeTexture || undefined}
            color="#aeb8c2"
            transparent
            opacity={0}
            depthWrite={false}
          />
        </sprite>
      ))}
    </group>
  )
}
