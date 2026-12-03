export const HIT_COUNT = 7
export const TIGHTEN_START = 0.3
export const TIGHTEN_END = 0.8

const TURN = Math.PI * 2
const HIT_WINDOW = 0.28

function clamp01(value) {
  return Math.min(1, Math.max(0, value))
}

function smoothstep(start, end, value) {
  const amount = clamp01((value - start) / (end - start))
  return amount * amount * (3 - 2 * amount)
}

function tighteningProgress(progress) {
  return clamp01((progress - TIGHTEN_START) / (TIGHTEN_END - TIGHTEN_START))
}

export function rotationAt(progress) {
  const hitPosition = tighteningProgress(progress) * HIT_COUNT
  if (hitPosition >= HIT_COUNT) return TURN

  const completedHits = Math.floor(hitPosition)
  const hitPhase = hitPosition - completedHits
  const easedHit = smoothstep(0, HIT_WINDOW, hitPhase)
  return ((completedHits + easedHit) / HIT_COUNT) * TURN
}

export function descentAt(progress, pitch) {
  return (rotationAt(progress) * pitch) / TURN
}

export function hitPulseAt(progress) {
  if (progress < TIGHTEN_START) return 0
  if (progress > TIGHTEN_END + 0.02) return 0
  if (progress > TIGHTEN_END) {
    return 1 - smoothstep(TIGHTEN_END, TIGHTEN_END + 0.02, progress)
  }

  const normalized = tighteningProgress(progress)
  const hitPosition = normalized * HIT_COUNT
  const distanceToHit = Math.min(hitPosition - Math.floor(hitPosition), Math.ceil(hitPosition) - hitPosition)
  return 1 - smoothstep(0, HIT_WINDOW, distanceToHit)
}
