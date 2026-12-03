import { useRef } from 'react'
import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import Socket from './Socket.jsx'
import { HIT_COUNT, TIGHTEN_END, TIGHTEN_START } from './tightening.js'

const TOOL_AXIS_YAW = Math.PI / 2 - (70 * Math.PI) / 180

function clamp01(value) {
  return Math.min(1, Math.max(0, value))
}

function smoothstep(start, end, value) {
  const amount = clamp01((value - start) / (end - start))
  return amount * amount * (3 - 2 * amount)
}

export default function ImpactWrench({ tightenRef, compact, mobile }) {
  const root = useRef()
  const toolOrigin = useRef()
  const housing = useRef()
  const drive = useRef()
  const trigger = useRef()
  const noseLight = useRef()
  const noseMaterial = useRef()
  const impactLight = useRef()

  useFrame(() => {
    if (!root.current) return
    const tighten = tightenRef.current
    root.current.visible = tighten.active
    if (!tighten.active) return

    const progress = tighten.chapterProgress
    const intro = smoothstep(0, 0.15, progress)
    const engagement = smoothstep(0.15, 0.3, progress)
    const exit = smoothstep(0.9, 1, progress)
    const approach = progress < 0.15
      ? 0.55 * (1 - intro)
      : progress < 0.3
        ? 0.2 * (1 - engagement) + Math.sin(engagement * Math.PI * 2) * 0.018 * (1 - engagement)
        : 0

    root.current.position.set(tighten.boltX, tighten.boltY, tighten.boltZ)
    root.current.rotation.set(tighten.rotationX, tighten.baseRotationY, tighten.rotationZ)
    root.current.scale.setScalar(tighten.scale)
    if (toolOrigin.current) {
      toolOrigin.current.position.set(
        0.25 * (1 - intro) + exit * 0.65,
        0.97 + approach + exit * 0.72,
        -0.025,
      )
      toolOrigin.current.rotation.y = TOOL_AXIS_YAW
    }

    const hit = tighten.pulse
    const progressInHits = clamp01((progress - TIGHTEN_START) / (TIGHTEN_END - TIGHTEN_START)) * HIT_COUNT
    const hitIndex = Math.round(progressInHits)
    const noiseX = Math.sin(hitIndex * 19.17 + 0.41) * 0.004 * hit
    const noiseZ = Math.sin(hitIndex * 31.83 + 0.72) * 0.004 * hit
    const noiseRotation = Math.sin(hitIndex * 13.21 + 0.13) * 0.004 * hit
    if (housing.current) {
      housing.current.position.set(noiseX, 0, noiseZ)
      housing.current.rotation.set(noiseRotation, 0, -noiseRotation * 0.7)
    }
    if (drive.current) {
      drive.current.position.set(-noiseX * 0.6, 0, noiseZ * 0.6)
      drive.current.rotation.y = tighten.rotation - TOOL_AXIS_YAW + noiseRotation
      drive.current.rotation.x = noiseRotation * 0.35
    }
    if (trigger.current) trigger.current.position.y = 1.05 - hit * 0.02

    const motorOn = smoothstep(TIGHTEN_START - 0.02, TIGHTEN_START + 0.02, progress)
      * (1 - smoothstep(TIGHTEN_END + 0.04, TIGHTEN_END + 0.11, progress))
    if (noseLight.current) noseLight.current.intensity = motorOn * 1.15
    if (noseMaterial.current) noseMaterial.current.emissiveIntensity = 0.2 + motorOn * 1.5
    if (impactLight.current) impactLight.current.intensity = hit * 1.2
  })

  return (
    <group ref={root} visible={false}>
      <group ref={toolOrigin}>
        <group ref={housing}>
          <mesh position={[0, 1.48, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <capsuleGeometry args={[0.36, 0.88, compact ? 4 : 8, compact ? 8 : 16]} />
            <meshPhysicalMaterial color="#2b2f36" metalness={0.28} roughness={0.72} clearcoat={0.35} />
          </mesh>
          <mesh position={[0, 1.29, 0.355]}>
            <boxGeometry args={[1.28, 0.018, 0.014]} />
            <meshBasicMaterial color="#ff6b00" toneMapped={false} />
          </mesh>
          <mesh position={[0, 1.25, 0.354]}>
            <boxGeometry args={[1.12, 0.012, 0.012]} />
            <meshStandardMaterial color="#9ca7ae" metalness={0.95} roughness={0.2} />
          </mesh>
          {[-0.36, -0.18, 0, 0.18, 0.36].map((x) => (
            <mesh key={x} position={[x, 1.48, 0.354]}>
              <boxGeometry args={[0.055, 0.016, 0.01]} />
              <meshStandardMaterial color="#171b20" metalness={0.12} roughness={0.78} />
            </mesh>
          ))}

          <mesh position={[0, 1.03, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 0.35, compact ? 24 : 40]} />
            <meshPhysicalMaterial color="#707a82" metalness={0.9} roughness={0.3} clearcoat={0.25} />
          </mesh>
          {[0.9, 0.99, 1.08].map((height) => (
            <mesh key={height} position={[0, height, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.302, 0.012, 6, compact ? 24 : 40]} />
              <meshPhysicalMaterial color="#aeb8bf" metalness={0.98} roughness={0.22} />
            </mesh>
          ))}

          <group position={[0.83, 0.56, 0]} rotation={[0, 0, Math.PI - 0.18]}>
            <mesh>
              <capsuleGeometry args={[0.15, 0.6, compact ? 4 : 8, compact ? 8 : 12]} />
              <meshStandardMaterial color="#30353b" metalness={0.08} roughness={0.9} />
            </mesh>
            <mesh position={[0, 0, 0.136]}>
              <capsuleGeometry args={[0.038, 0.46, 3, 8]} />
              <meshBasicMaterial color="#ff6b00" toneMapped={false} />
            </mesh>
          </group>

          <mesh ref={trigger} position={[0.52, 1.05, 0.31]}>
            <RoundedBox args={[0.12, 0.19, 0.04]} radius={0.018} smoothness={2}>
              <meshStandardMaterial color="#ff6b00" roughness={0.5} />
            </RoundedBox>
          </mesh>

          <RoundedBox position={[1.02, -0.06, 0]} args={[0.6, 0.3, 0.5]} radius={0.055} smoothness={3}>
            <meshPhysicalMaterial color="#30363d" metalness={0.14} roughness={0.78} clearcoat={0.2} />
          </RoundedBox>
          <RoundedBox position={[1.02, -0.06, 0.258]} args={[0.38, 0.13, 0.018]} radius={0.012} smoothness={2}>
            <meshBasicMaterial color="#ff6b00" toneMapped={false} />
          </RoundedBox>
          {[-0.1, 0, 0.1].map((offset) => (
            <mesh key={offset} position={[1.02 + offset, -0.06, 0.272]}>
              <boxGeometry args={[0.045, 0.022, 0.008]} />
              <meshStandardMaterial color="#d7e8d1" emissive="#78aa75" emissiveIntensity={0.45} />
            </mesh>
          ))}

          <mesh position={[0, 0.81, 0]}>
            <sphereGeometry args={[0.03, compact ? 8 : 12, compact ? 8 : 12]} />
            <meshStandardMaterial
              ref={noseMaterial}
              color="#ffffff"
              emissive="#ffe8be"
              emissiveIntensity={0.2}
              toneMapped={false}
            />
          </mesh>
          <pointLight ref={noseLight} position={[0, 0.81, 0.34]} intensity={0} distance={1.4} color="#fff1d2" />
        </group>

        <group ref={drive}>
          <mesh position={[0, 0.78, 0]}>
            <boxGeometry args={[0.12, 0.18, 0.12]} />
            <meshStandardMaterial color="#c2cbd1" metalness={1} roughness={0.22} />
          </mesh>
          <Socket tightenRef={tightenRef} compact={compact} mobile={mobile} />
        </group>
        <pointLight ref={impactLight} position={[0, -0.02, 0.28]} intensity={0} distance={1.25} color="#ff8a2a" />
      </group>
    </group>
  )
}
