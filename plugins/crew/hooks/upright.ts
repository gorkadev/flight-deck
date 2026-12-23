import { BANG, CHECK, CUP, HARD_HAT, HEART, LAPTOP, NOTE, QUESTION, SLIDE_WIDTH, SPRITE_HEIGHT, STAR, Z } from './sprites'
import { besideOf } from './stage'
import type { Stage } from './stage'

/**
 * A character with two arms and two legs, on 11 by 12 pixels with its eyes over columns 3 and 7. Its
 * art is enough to act like the penguin; `drawBody` is there for one that acts in its own way.
 */
export type BodyArt = {
  /** Rows 0 to 2. */
  hat: readonly string[]
  /** The same while he flies, with his flying eyes on. */
  flyingHat: readonly string[]
  /** Rows 3 to 5. */
  eyes: Record<'open' | 'shut' | 'happy' | 'goggles', readonly string[]>
  /** Drawn on open eyes, so that they can look around. */
  pupil: { color: string; height: number }
  /** Rows 6 to 10; the first two move with the head. */
  torso: readonly string[]
  /** Row 11. */
  feet: Record<'stand' | 'left' | 'right' | 'none', string>
  limbs: string
  /** The color of the loose end of his scarf, if he wears one. */
  scarf?: string
}

/** What acting like the penguin takes on top. */
export type UprightArt = BodyArt & {
  /** On his belly, facing right: 14 by 6. */
  sliding: readonly string[]
  /** On the keyboard. */
  hands: string
}

const CONFETTI = ['R', 'G', 'C', 'P', 'N', 'Y'] as const

export type Look = {
  eyes: keyof BodyArt['eyes']
  /** Where the pupils point, -1 to 1 each way. */
  gaze: readonly [number, number]
  wings: 'down' | 'up' | 'out' | 'none'
  feet: keyof BodyArt['feet']
  lift: number
  sway: number
  squash: boolean
}

const STANDING: Look = { eyes: 'open', gaze: [0, 0], wings: 'down', feet: 'stand', lift: 0, sway: 0, squash: false }

/** How he looks at this frame of his act. */
export function lookOf ({ act, t, isFacingLeft }: Stage): Look {
  const ahead = isFacingLeft ? -1 : 1
  const beat = Math.floor(t / 2) % 2 === 0

  switch (act) {
    case 'walk': {
      const isLeft = Math.floor(t / 3) % 2 === 0
      return { ...STANDING, gaze: [ahead, 0], feet: isLeft ? 'left' : 'right', lift: isLeft ? 1 : 0, wings: isLeft ? 'out' : 'down' }
    }
    case 'fly': {
      if (t < 8) return { ...STANDING, eyes: 'goggles', squash: t > 4 } // goggles down, crouch
      if (t < 26) {
        const height = Math.min(4, Math.floor((t - 8) / 2))
        return { ...STANDING, eyes: 'goggles', wings: t % 2 === 0 ? 'up' : 'out', feet: 'none', lift: height, sway: t > 18 ? (t % 2 ? 1 : -1) : 0 }
      }
      if (t < 29) return { ...STANDING, gaze: [0, -1], wings: 'up', feet: 'none', lift: 4 - (t - 26) } // looks down: ah
      if (t < 31) return { ...STANDING, gaze: [0, 1], wings: 'up', lift: 1 }
      return { ...STANDING, eyes: 'shut', squash: true, sway: t < 40 ? Math.round(Math.sin(t)) : 0 }
    }
    case 'dance': {
      const side = Math.floor(t / 4) % 2 === 0 ? 1 : -1
      return { ...STANDING, eyes: 'happy', sway: side, wings: beat ? 'up' : 'out', feet: side > 0 ? 'left' : 'right', lift: beat ? 1 : 0 }
    }
    case 'type':
      // Now and then he looks up, as if thinking.
      return { ...STANDING, gaze: t % 45 > 36 ? [1, -1] : [Math.floor(t / 6) % 3 - 1, 1], wings: 'none', lift: 0 }
    case 'coffee':
      return { ...STANDING, eyes: t > 12 && t < 24 ? 'happy' : 'open', gaze: [1, 1], wings: 'none' }
    case 'celebrate':
    case 'hop': {
      const arc = [0, 2, 3, 4, 4, 3, 2, 0][t % 8]!
      return { ...STANDING, eyes: 'happy', wings: arc > 1 ? 'up' : 'out', feet: arc > 0 ? 'none' : 'stand', lift: t > 40 ? 0 : arc, squash: arc === 0 }
    }
    case 'oops':
      return { ...STANDING, gaze: [t % 4 < 2 ? -1 : 1, 0], wings: 'up', lift: t < 4 ? 3 : 0, sway: t > 4 && t < 16 ? (t % 2 ? 1 : -1) : 0 }
    case 'love':
      return { ...STANDING, eyes: 'happy', wings: beat ? 'out' : 'down', sway: Math.floor(t / 4) % 2 }
    case 'pass':
      return { ...STANDING, eyes: 'happy', wings: 'up', lift: t < 12 ? [0, 2, 3, 3, 2, 0][Math.floor(t / 2)]! : 0 }
    case 'full':
      // Holding back the paperwork.
      return { ...STANDING, gaze: [Math.floor(t / 8) % 2 === 0 ? -1 : 1, 0], wings: 'out', sway: t > 40 ? (t % 2 ? 1 : 0) : 0, squash: t > 40 }
    case 'wait': {
      // Down at the prompt, up at you, and a foot that will not stay still.
      const isBlinking = t >= 28 && t < 31
      return { ...STANDING, eyes: isBlinking ? 'shut' : 'open', gaze: [0, t < 14 ? 1 : 0], feet: Math.floor(t / 3) % 2 === 0 ? 'stand' : 'left' }
    }
    case 'sleep':
      return { ...STANDING, eyes: 'shut', feet: 'none', lift: -1, squash: t % 30 > 15 }
    default: {
      const isBlinking = t % 23 === 11 || t % 23 === 12
      const gaze = ([[ahead, 0], [0, 0], [-ahead, 0], [0, 1]] as const)[Math.floor(t / 10) % 4]!
      return { ...STANDING, eyes: isBlinking ? 'shut' : 'open', gaze }
    }
  }
}

/** The character in a pose, without anything around it. */
export function drawBody (character: BodyArt, stage: Stage, pose: Partial<Look> = {}) {
  const { t, isFacingLeft, dot, stamp } = stage
  const look = { ...STANDING, ...pose }
  const x = stage.x + look.sway
  // Squashed, everything above the belly drops a pixel onto it.
  const top = stage.height - SPRITE_HEIGHT - look.lift
  const head = top + (look.squash ? 1 : 0)

  stamp([character.feet[look.feet]], x, top + 11)
  stamp(character.torso.slice(2), x, top + 8)
  stamp(character.torso.slice(0, 2), x, head + 6)
  stamp(character.eyes[look.eyes], x, head + 3)
  stamp(stage.isWorktree ? HARD_HAT : look.eyes === 'goggles' ? character.flyingHat : character.hat, x, head)
  if (look.eyes === 'open') {
    const [gx, gy] = look.gaze
    const { color, height: tall } = character.pupil
    for (const eye of [3, 7]) {
      for (let i = 0; i < tall; i++) dot(x + eye + gx, head + 4 + gy + i, color)
    }
  }

  // The scarf's loose end trails behind him.
  if (character.scarf !== undefined) {
    const isFlapping = Math.floor(t / 3) % 2 === 0
    const knot = isFacingLeft ? x + 9 : x + 1
    const away = isFacingLeft ? 1 : -1
    dot(knot, head + 7, character.scarf)
    dot(knot + away, head + (isFlapping ? 7 : 8), character.scarf)
  }

  for (const [edge, out] of [[x, -1], [x + 10, 1]] as const) {
    if (look.wings === 'down') [8, 9, 10].forEach(dy => dot(edge, top + dy, character.limbs))
    if (look.wings === 'out') [[0, 8], [1, 8], [1, 9], [0, 9]].forEach(([dx, dy]) => dot(edge + out * dx!, top + dy!, character.limbs))
    if (look.wings === 'up') [[0, 8], [0, 7], [1, 6], [1, 5]].forEach(([dx, dy]) => dot(edge + out * dx!, top + dy!, character.limbs))
  }
}

export function drawUpright (character: UprightArt, stage: Stage) {
  const { act, t, isFacingLeft, height, dot, stamp } = stage
  const floor = height - SPRITE_HEIGHT

  if (act === 'slide') {
    stamp(character.sliding, stage.x, height - character.sliding.length, isFacingLeft)
    // Snow kicked up behind him.
    const tail = isFacingLeft ? stage.x + SLIDE_WIDTH : stage.x - 1
    const back = isFacingLeft ? 1 : -1
    if (stage.isMoving) {
      dot(tail + back * (t % 3), height - 1 - (t % 3), 'W')
      dot(tail + back * ((t + 1) % 4), height - 1, 'C')
    }
    return
  }

  const look = lookOf(stage)
  const x = stage.x + look.sway
  const head = floor - look.lift + (look.squash ? 1 : 0)
  drawBody(character, stage, look)

  if (act === 'type') {
    const isLeftDown = t % 2 === 0
    stamp(LAPTOP, x, floor + 8)
    dot(x, floor + (isLeftDown ? 10 : 9), character.hands)
    dot(x + 10, floor + (isLeftDown ? 9 : 10), character.hands)
    // Code drifts off the screen.
    for (let i = 0; i < 3; i++) {
      const age = (t + i * 5) % 15
      dot(x + (i % 2 ? 12 : -2) + (age % 4 < 2 ? 0 : i % 2 ? 1 : -1), floor + 9 - age * 0.7, ['N', 'C', 'P'][i]!)
    }
  }
  if (act === 'coffee') {
    const isSipping = t > 12 && t < 24
    // Held out to the side, clear of his belly, then up to his mouth.
    stamp(CUP, x + (isSipping ? 7 : 10), floor + (isSipping ? 5 : 7))
    dot(x + (isSipping ? 8 : 10), floor + (isSipping ? 8 : 9), character.limbs)
    if (!isSipping) [0, 1, 2].forEach(i => dot(x + 11 + ((Math.floor(t / 3) + i) % 2), floor + 5 - i, 'S'))
  }
  if (act === 'dance') {
    const rise = Math.floor(t / 2) % 8
    stamp(NOTE, x + (t % 32 < 16 ? 13 : -5), floor + 6 - rise)
  }
  if (act === 'love') {
    stamp(HEART, x + 12, floor + 4 - Math.floor(t / 4))
    if (t > 6) stamp(HEART, x - 4, floor + 6 - Math.floor(t / 4))
  }
  if (act === 'pass' && t > 4) stamp(CHECK, besideOf(stage, 7).left, floor + 2)
  if (act === 'wait' && t >= 14) stamp(QUESTION, besideOf(stage, 3).left, floor)
  if (act === 'full') {
    const pile = Math.min(10, 2 + Math.floor(t / 4))
    for (let i = 0; i < pile; i++) {
      const lean = i > 5 ? Math.round(Math.sin(t / 3 + i / 3)) : 0
      for (const left of [stage.x - 7, stage.x + 13]) {
        for (let dx = 0; dx < 5; dx++) dot(left + lean + dx, height - 1 - i, i % 2 === 0 ? 'W' : 'L')
      }
    }
    dot(x + (Math.floor(t / 5) % 2 === 0 ? 0 : 10), head + 2 + t % 5, 'C')
  }
  if (act === 'oops' && t < 20) stamp(BANG, x + 12, head)
  if (act === 'fly' && t >= 31) {
    // Seeing stars.
    const turn = t / 2
    stamp(STAR, x + 4 + Math.round(Math.cos(turn) * 6), floor - 3 + Math.round(Math.sin(turn)))
  }
  if (act === 'sleep') {
    const age = t % 20
    if (age > 3) stamp(Z, x + 11 + Math.floor(age / 7), floor + 3 - Math.floor(age / 4))
  }
  if (act === 'celebrate') {
    for (let i = 0; i < 16; i++) {
      const fall = (t * 0.6 + i * 3.7) % height
      dot(x - 6 + ((i * 7) % 23) + Math.round(Math.sin((t + i) / 3)), fall, CONFETTI[i % CONFETTI.length]!)
    }
  }
}
