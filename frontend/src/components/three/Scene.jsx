import { useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, OrbitControls } from '@react-three/drei'
import BoltModel from './BoltModel.jsx'
import { PITCH } from './BoltModel.jsx'
import ImpactWrench from './ImpactWrench.jsx'
import SteelPlate from './SteelPlate.jsx'
import WeldingScene from './WeldingScene.jsx'
import { descentAt, hitPulseAt, rotationAt } from './tightening.js'

const CHAPTER_LENGTH = 0.21
const CHAPTER_FOUR_START = CHAPTER_LENGTH * 3

function clamp01(value) {
  return Math.min(1, Math.max(0, value))
}

function smoothstep(start, end, value) {
  const amount = clamp01((value - start) / (end - start))
  return amount * amount * (3 - 2 * amount)
}

function SceneContents({ progressRef, compact, mobile, glowElementRef, debug3d }) {
  const smoothedProgress = useRef(0)
  const warmRim = useRef()
  const boltTransition = useRef()
  const tightening = useRef({
    active: false,
    chapterProgress: 0,
    rotation: 0,
    translateY: 0,
    hover: 0,
    compression: 0,
    seatedPulse: 0,
    pulse: 0,
    boltX: 0,
    boltY: 0,
    boltZ: 0,
    baseY: 0,
    scale: 1,
    rotationX: 0,
    baseRotationY: 0,
    rotationZ: 0,
  })

  useFrame((_, delta) => {
    const rawProgress = progressRef.current
    const chapterProgress = clamp01(rawProgress / CHAPTER_LENGTH)
    const active = rawProgress >= 0 && rawProgress < CHAPTER_LENGTH
    const seat = smoothstep(0.8, 0.9, chapterProgress)
    const exitReset = smoothstep(0.97, 1, chapterProgress)
    tightening.current.active = active
    tightening.current.chapterProgress = chapterProgress
    tightening.current.rotation = active ? rotationAt(chapterProgress) : 0
    tightening.current.translateY = active
      ? descentAt(chapterProgress, PITCH) * (1 - exitReset)
      : 0
    tightening.current.hover = active
      ? 0.12 * (1 - smoothstep(0, 0.15, chapterProgress))
      : 0
    tightening.current.compression = active
      ? seat * (1 - smoothstep(0.97, 1, chapterProgress))
      : 0
    tightening.current.seatedPulse = active
      ? seat * (1 - smoothstep(0.9, 0.98, chapterProgress))
      : 0
    tightening.current.pulse = active ? hitPulseAt(chapterProgress) : 0

    smoothedProgress.current = THREE.MathUtils.damp(
      smoothedProgress.current,
      rawProgress,
      7,
      delta,
    )
    const progress = smoothedProgress.current
    const chapterFour = clamp01((progress - CHAPTER_FOUR_START) / CHAPTER_LENGTH)
    const boltExit = smoothstep(0, 0.15, chapterFour) * (1 - smoothstep(0.88, 1, chapterFour))
    if (boltTransition.current) {
      boltTransition.current.scale.setScalar(1 - boltExit * 0.995)
      boltTransition.current.position.x = -boltExit * 1.8
    }

    if (warmRim.current) {
      const weld = smoothstep(CHAPTER_FOUR_START, CHAPTER_FOUR_START + 0.05, progress)
        * (1 - smoothstep(CHAPTER_FOUR_START + 0.18, CHAPTER_FOUR_START + CHAPTER_LENGTH, progress))
      warmRim.current.intensity = 4 + weld * (compact ? 3 : 6)
    }
  })

  return (
    <>
      <ambientLight intensity={0.28} />
      <directionalLight position={[4, 5, 6]} intensity={3.1} color="#f4f7fb" />
      <pointLight position={[-3, 1, -2]} intensity={18} distance={8} color="#7eabdc" />
      <pointLight ref={warmRim} position={[3, 1, 2]} intensity={4} distance={7} color="#ff6b00" />
      <Environment preset="warehouse" environmentIntensity={0.85} />
      <group ref={boltTransition}>
        <BoltModel
          progressRef={smoothedProgress}
          compact={compact}
          mobile={mobile}
          tightenRef={tightening}
          debug3d={debug3d}
        />
      </group>
      <SteelPlate tightenRef={tightening} mobile={mobile} />
      <ImpactWrench tightenRef={tightening} compact={compact} mobile={mobile} />
      <WeldingScene
        progressRef={smoothedProgress}
        compact={compact}
        mobile={mobile}
        glowElementRef={glowElementRef}
      />
    </>
  )
}

export default function Scene({ progressRef, compact, mobile, visible, glowElementRef }) {
  const debug3d = import.meta.env.DEV
    && typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('debug3d') === '1'

  return (
    <Canvas
      aria-label="Catalogue 3D de boulonnerie et soudage"
      camera={{
        position: debug3d ? [1.55, 3.2, 9.5] : [0, 0, 6],
        fov: 35,
      }}
      dpr={compact ? [1, 1.1] : [1, 1.5]}
      frameloop={visible ? 'always' : 'never'}
      gl={{ alpha: true, antialias: !compact, powerPreference: compact ? 'low-power' : 'high-performance' }}
      onCreated={({ gl }) => gl.setClearColor('#071526', 0)}
    >
      <SceneContents
        progressRef={progressRef}
        compact={compact}
        mobile={mobile}
        glowElementRef={glowElementRef}
        debug3d={debug3d}
      />
      {debug3d && (
        <>
          <OrbitControls
            makeDefault
            target={[1.55, 0.65, 0]}
            enableDamping
            minDistance={4}
            maxDistance={18}
          />
          <axesHelper args={[2]} position={[1.55, 0.65, 0]} />
        </>
      )}
    </Canvas>
  )
}
