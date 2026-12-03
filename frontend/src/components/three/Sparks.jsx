import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'

const CHAPTER_LENGTH = 0.21
const CHAPTER_START = CHAPTER_LENGTH * 3
const WHITE = [1, 0.88, 0.57]
const GOLD = [1, 0.43, 0.055]
const AMBER = [0.58, 0.12, 0.018]

function clamp01(value) {
  return Math.min(1, Math.max(0, value))
}

function smoothstep(start, end, value) {
  const amount = clamp01((value - start) / (end - start))
  return amount * amount * (3 - 2 * amount)
}

function sample(seed) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

function writeColor(attribute, index, amount) {
  let start = WHITE
  let end = GOLD
  let blend = clamp01(amount / 0.46)
  if (amount > 0.46) {
    start = GOLD
    end = AMBER
    blend = clamp01((amount - 0.46) / 0.54)
  }
  attribute.setXYZ(
    index,
    start[0] + (end[0] - start[0]) * blend,
    start[1] + (end[1] - start[1]) * blend,
    start[2] + (end[2] - start[2]) * blend,
  )
}

export default function Sparks({ progressRef, count = 250, seamStartX, seamTravel, plateTop }) {
  const points = useRef()
  const data = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const birthTimes = new Float32Array(count)
    const lifetimes = new Float32Array(count)
    const velocities = new Float32Array(count * 3)

    for (let index = 0; index < count; index += 1) {
      birthTimes[index] = (index / count) * 5.5
      lifetimes[index] = 0.4 + sample(index + 11) * 0.7
      velocities[index * 3] = (sample(index + 29) * 2 - 1) * 1.15
      velocities[index * 3 + 1] = 1.1 + sample(index + 47) * 1.55
      velocities[index * 3 + 2] = (sample(index + 67) * 2 - 1) * 0.48
      positions[index * 3] = -100
      positions[index * 3 + 1] = -100
      positions[index * 3 + 2] = -100
      colors[index * 3] = WHITE[0]
      colors[index * 3 + 1] = WHITE[1]
      colors[index * 3 + 2] = WHITE[2]
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return { geometry, birthTimes, lifetimes, velocities }
  }, [count])

  useEffect(() => () => data.geometry.dispose(), [data])

  useFrame(() => {
    if (!points.current) return
    const progress = progressRef.current
    const localProgress = (progress - CHAPTER_START) / CHAPTER_LENGTH
    if (localProgress < 0.3 || localProgress > 0.9) {
      points.current.visible = false
      return
    }

    const local = clamp01(localProgress)
    const arcStrength = smoothstep(0.3, 0.34, local) * (1 - smoothstep(0.85, 0.9, local))
    if (arcStrength <= 0.01) {
      points.current.visible = false
      return
    }

    points.current.visible = true
    points.current.material.opacity = arcStrength * 0.9
    const weldProgress = smoothstep(0.3, 0.85, local)
    const weldTime = weldProgress * 5.5
    const positions = data.geometry.getAttribute('position')
    const colors = data.geometry.getAttribute('color')
    const gravity = 3.2

    for (let index = 0; index < count; index += 1) {
      const age = weldTime - data.birthTimes[index]
      const offset = index * 3
      const lifetime = data.lifetimes[index]
      if (age < 0 || age > lifetime) {
        positions.setXYZ(index, -100, -100, -100)
        continue
      }

      const vx = data.velocities[offset]
      const vy = data.velocities[offset + 1]
      const vz = data.velocities[offset + 2]
      const hitTime = (vy + Math.sqrt(vy * vy + gravity * 0.08)) / gravity
      const bounceAge = Math.max(0, age - hitTime)
      let height = 0.04 + vy * age - 0.5 * gravity * age * age
      if (bounceAge > 0) {
        height = 0.015 + vy * 0.28 * bounceAge - 0.5 * gravity * bounceAge * bounceAge
      }
      height = Math.max(0.012, height)
      const birthProgress = data.birthTimes[index] / 5.5
      const originX = seamStartX + seamTravel * birthProgress
      positions.setXYZ(
        index,
        originX + vx * age + bounceAge * vx * 0.18,
        plateTop + height,
        0.11 + vz * age,
      )
      writeColor(colors, index, age / lifetime)
    }

    positions.needsUpdate = true
    colors.needsUpdate = true
  })

  return (
    <points ref={points} geometry={data.geometry} frustumCulled={false} visible={false}>
      <pointsMaterial
        vertexColors
        size={0.045}
        sizeAttenuation
        transparent
        opacity={0}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  )
}
