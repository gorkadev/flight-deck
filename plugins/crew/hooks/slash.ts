import { BANG, CUP, HEART, NOTE, SLIDE_WIDTH, SPRITE_HEIGHT, STAR, Z } from './sprites'
import { besideOf, through } from './stage'
import type { Stage } from './stage'
import { drawBody, lookOf } from './upright'
import type { BodyArt, Look } from './upright'

/** A nod to shadcn/ui: a card on legs, two slashes for antennae and a button on its belly. */
export const SLASH: BodyArt = {
  hat: [
    '.......W...',
    '......W..W.',
    '.....W..W..',
  ],
  flyingHat: [
    '...........',
    '........WW.',
    '.....WWW...',
  ],
  eyes: {
    open: ['.AAAAAAAAA.', '.AXXXXXXXA.', '.AXXXXXXXA.'],
    shut: ['.AAAAAAAAA.', '.AXXXXXXXA.', '.AWWWXWWWA.'],
    happy: ['.AAAAAAAAA.', '.AXWXXXWXA.', '.AWXXXXXWA.'],
    goggles: ['.AAAAAAAAA.', '.WCCCWCCCW.', '.WCCCWCCCW.'],
  },
  pupil: { color: 'W', height: 2 },
  torso: [
    '.AXXXXXXXA.',
    '.AXXXXXXXA.',
    '.AXXIIIXXA.',
    '.AXXXXXXXA.',
    '.AAAAAAAAA.',
  ],
  feet: {
    stand: '..EE...EE..',
    left: '..EE.......',
    right: '.......EE..',
    none: '...........',
  },
  limbs: 'A',
}

/** Outlined, to show over anything; its tip is at 1, 1. */
const CURSOR = ['KK.....', 'KWK....', 'KWWK...', 'KWWWK..', 'KWWWWK.', 'KWWKKK.', 'KKKK...']
const SUN = ['..G..', '.GGG.', 'GGGGG', '.GGG.', '..G..']
const MOON = ['.CC..', 'CC...', 'CC...', 'CCC.C', '.CCC.']
const BIG_HEART = ['RR.RR', 'RRRRR', '.RRR.']
/** Folded into the handle of a slider, facing right, antennae swept back. */
const THUMB = [
  '.W..W.........',
  '..W..W........',
  '..AAAAAAAAAAA.',
  '..AXXXXXXXXXA.',
  '..AXXXXWXXWXA.',
  '..AXXXXWXXWXA.',
  '..AXXXXXXXXXA.',
  '..AAAAAAAAAAA.',
]
/** A switch, a checkbox, a slider and a badge. */
const COMPONENTS = [
  ['NNWW', 'NNWW'],
  ['III', 'IWI', 'III'],
  ['PPWLL'],
  ['GGGG', 'GGGG'],
]
/** The order it is put together in: frame, surface, face, button, feet. */
const LAYERS = ['A', 'X', 'W', 'I', 'E', 'Y']
const JUMP = [0, 2, 3, 4, 4, 3, 2, 0]

/** The rows of the card, from the top of the antennae: its frame is at 3 and 10. */
const topOf = (stage: Stage, lift = 0) => stage.height - SPRITE_HEIGHT - lift

function recolored (stage: Stage, colors: Record<string, string>) {
  return through(stage, (x, y, color) => stage.dot(x, y, colors[color] ?? color))
}

/** Assembles itself from a blueprint, and then somebody has to try the button. */
function build (stage: Stage) {
  const { t, x, dot, stamp } = stage
  if (t >= 60) {
    const isClicked = t === 72 || t === 73 || t === 80 || t === 81
    const away = Math.max(0, 70 - t)
    drawBody(SLASH, isClicked ? recolored(stage, { I: 'W' }) : stage, { eyes: t > 72 ? 'happy' : 'open', gaze: [0, 1], squash: isClicked })
    stamp(CURSOR, x + 6 + away, topOf(stage) + 7 + Math.round(away / 3))
    return
  }

  const pixels: { x: number; y: number; color: string }[] = []
  drawBody(SLASH, through(stage, (px, py, color) => pixels.push({ x: px, y: py, color })), { gaze: [Math.floor(t / 8) % 3 - 1, 0] })
  for (const pixel of pixels) {
    if (pixel.color === 'A' && (pixel.x + pixel.y + Math.floor(t / 3)) % 3 !== 0) dot(pixel.x, pixel.y, 'Q')
  }
  // What is drawn later covers what is under it, so each layer goes on whole before the next.
  const parts = LAYERS.flatMap(layer => pixels.filter(({ color }) => color === layer).sort((a, b) => b.y - a.y || a.x - b.x))
  const done = parts.slice(0, Math.ceil(parts.length * t / 56))
  for (const part of done) dot(part.x, part.y, part.color)
  const last = done.at(-1)
  if (last !== undefined && done.length < parts.length) dot(last.x, last.y, 'C')
}

/** Drinks through a straw, and it shows. */
function refill (stage: Stage) {
  const { t, x, height, dot, stamp } = stage
  const top = topOf(stage)
  const level = Math.min(6, Math.floor(t / 3))
  const isFull = t > 24
  const glass = through(stage, (px, py, color) => stage.dot(px, py, color === 'X' && py >= top + 10 - level ? 'H' : color))
  drawBody(SLASH, glass, { eyes: isFull ? 'happy' : 'open', gaze: [besideOf(stage, 4).isOnRight ? 1 : -1, 0] })

  const { isOnRight, left } = besideOf(stage, CUP[0]!.length)
  stamp(CUP, left, height - CUP.length, !isOnRight)
  const straw = isOnRight ? left + 1 : left + 2
  const mouth = isOnRight ? x + 10 : x
  for (let y = top + 7; y < height - CUP.length; y++) dot(straw, y, 'R')
  for (let i = Math.min(straw, mouth); i <= Math.max(straw, mouth); i++) dot(i, top + 7, (i + t) % 3 === 0 && !isFull ? 'H' : 'R')
  if (isFull) [0, 1, 2].forEach(i => dot(x + 2 + i + (t + i) % 2, top - (t - 24 + i) % 4 + 2, 'S'))
}

/** Raises its elevation, shadow and all, until somebody looks down. */
function elevate (stage: Stage) {
  const { t, x, height, dot, stamp } = stage
  let pose: Partial<Look>
  if (t < 8) pose = { squash: t > 4, eyes: 'goggles' }
  else if (t < 26) pose = { eyes: 'goggles', feet: 'none', lift: Math.min(4, Math.floor((t - 8) / 3)), wings: t % 6 < 3 ? 'out' : 'down' }
  else if (t < 30) pose = { gaze: [0, 1], feet: 'none', lift: 4, wings: 'up' }
  else if (t < 32) pose = { gaze: [0, -1], feet: 'none', lift: 2, wings: 'up' }
  else pose = { eyes: 'shut', squash: true, sway: t < 40 ? Math.round(Math.sin(t)) : 0 }

  const lift = pose.lift ?? 0
  if (lift > 0) {
    // The higher, the wider and the fainter.
    for (let i = 3 - lift; i <= 7 + lift; i++) if (lift < 3 || (i + 10) % 2 === 0) dot(x + i, height - 1, 'Q')
  }
  drawBody(SLASH, stage, pose)
  if (t >= 32) stamp(STAR, x + 1 + Math.round(Math.cos(t / 2) * 3), topOf(stage) - 3 + Math.round(Math.sin(t / 2)))
}

/** Dark, light, dark, light. */
function toggleTheme (stage: Stage) {
  const { t, stamp } = stage
  const isLight = Math.floor(t / 6) % 2 === 1
  const isUp = Math.floor(t / 2) % 2 === 0
  const lift = isUp ? 1 : 0
  const face = topOf(stage, lift) + 3
  // The antennae keep their color, to show on any background.
  const light = through(stage, (x, y, color) => {
    stage.dot(x, y, y <= face ? color : color === 'X' ? 'W' : color === 'W' ? 'X' : color)
  })
  drawBody(SLASH, isLight ? light : stage, {
    eyes: 'happy', lift, sway: isLight ? 1 : -1, wings: isUp ? 'up' : 'out', feet: isLight ? 'left' : 'right',
  })
  stamp(isLight ? SUN : MOON, besideOf(stage, 6).left + 1, isUp ? 3 : 4)
}

/** A slider, and it is the handle. */
function slide (stage: Stage) {
  const { x, isFacingLeft, columns, height, dot, stamp } = stage
  for (let i = 0; i < columns; i++) dot(i, height - 3, i < x + SLIDE_WIDTH / 2 ? 'I' : 'Q')
  stamp(THUMB, x, height - THUMB.length, isFacingLeft)
  if (stage.isWorktree) stamp(['...YYYY..', '.YYYWWYYY'], x + (isFacingLeft ? 1 : 4), height - THUMB.length, isFacingLeft)
}

/** Dragged there: it has legs, but why bother. */
function drag (stage: Stage) {
  const { t, x, isFacingLeft, isMoving, stamp } = stage
  const isSwinging = Math.floor(t / 3) % 2 === 0
  const lift = isMoving ? 2 : 0
  drawBody(SLASH, stage, { lift, gaze: [isFacingLeft ? -1 : 1, isSwinging ? 0 : -1], wings: isSwinging ? 'out' : 'down', feet: isSwinging ? 'left' : 'right' })
  stamp(CURSOR, x + 8, topOf(stage, lift) + 2)
}

/** Its frame comes off on one side. */
function breakDown (stage: Stage) {
  const { t, x, height, dot, stamp } = stage
  if (t >= 20) return drawBody(SLASH, stage, { gaze: [0, 0], squash: t < 22 })

  const { isOnRight } = besideOf(stage, 8)
  const edge = isOnRight ? x + 9 : x + 1
  const out = isOnRight ? 1 : -1
  const top = topOf(stage)
  const isLoose = t >= 4
  const broken = through(stage, (px, py, color) => {
    if (isLoose && px === edge && py >= top + 3 && py <= top + 10 && color === 'A') return
    stage.dot(px, py, color === 'A' ? 'R' : color)
  })
  drawBody(SLASH, broken, { gaze: isLoose ? [out, 1] : [0, 0], wings: 'up', sway: 0 })
  if (isLoose) {
    // Tips over from where it stood until it lies on the floor.
    const angle = Math.min(1, (t - 4) / 6) * Math.PI / 2
    for (let i = 0; i < 8; i++) dot(edge + out * (2 + Math.sin(angle) * i), height - 1 - Math.cos(angle) * i, 'R')
  }
  stamp(BANG, isOnRight ? x - 3 : x + 13, top)
}

/** Nothing to show yet: a skeleton, with its shimmer. */
function load (stage: Stage) {
  const { t, x, stamp } = stage
  const top = topOf(stage)
  const shimmer = x + (t % 20) - 4
  const skeleton = through(stage, (px, py, color) => {
    if (color === 'X' || color === 'Y') return stage.dot(px, py, color)
    stage.dot(px, py, Math.abs(px - shimmer) < 2 ? 'L' : color === 'A' ? 'A' : 'Q')
  })
  const isBreathing = t % 30 > 15
  drawBody(SLASH, skeleton, { eyes: 'shut', feet: 'none', lift: -1, squash: isBreathing })
  const age = t % 20
  if (age > 3) stamp(Z, besideOf(stage, 5).left + Math.floor(age / 10), top + 3 - Math.floor(age / 4))
}

function celebrate (stage: Stage) {
  const { t, x, height, stamp } = stage
  // The whole library comes down.
  for (let i = 0; i < 10; i++) {
    const fall = (t * 0.6 + i * 5.9) % (height + 3) - 3
    const away = 1 + (i * 4) % 7
    stamp(COMPONENTS[Math.floor(i / 2) % COMPONENTS.length]!, i % 2 === 0 ? x + 11 + away : x - 4 - away, Math.round(fall))
  }
  const lift = t > 40 ? 0 : JUMP[t % 8]!
  drawBody(SLASH, stage, { eyes: 'happy', lift, wings: lift > 1 ? 'up' : 'out', feet: lift > 0 ? 'none' : 'stand', squash: lift === 0 })
}

/** Pressed, like the button it is. */
function press (stage: Stage) {
  const { t, x, height, dot } = stage
  const lift = t < 3 ? 0 : [2, 3, 4, 3, 2, 0, 0, 0, 0][t - 3] ?? 0
  drawBody(SLASH, t < 3 ? recolored(stage, { I: 'W' }) : stage, { eyes: 'happy', lift, squash: lift === 0 && t !== 11, wings: lift > 1 ? 'up' : 'down', feet: lift > 0 ? 'none' : 'stand' })
  for (const edge of [x - 1 - t, x + 11 + t]) if (t < 8) dot(edge, height - 1, 'I')
}

/** Liked. */
function like (stage: Stage) {
  const { t, x, stamp } = stage
  const lift = Math.floor(t / 4) % 2
  const top = topOf(stage, lift)
  drawBody(SLASH, recolored(stage, { I: 'X' }), { eyes: 'happy', lift })
  stamp(t % 6 < 3 ? BIG_HEART : HEART, x + (t % 6 < 3 ? 3 : 4), top + 7)
  stamp(HEART, besideOf(stage, 3).left, 7 - Math.floor(t / 4))
}

const TICK = ['.....W', 'W...W.', '.W.W..', '..W...']
/** Around the middle of its face, clockwise. */
const SPINNER = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]] as const

/** A checkbox, checked. */
function check (stage: Stage) {
  const { t, x, stamp } = stage
  if (t < 5 || t >= 28) return drawBody(SLASH, stage, { eyes: 'happy', squash: t < 5 })
  const lift = t < 11 ? [2, 3, 3, 2, 1, 0][t - 5]! : 0
  const top = topOf(stage, lift)
  const box = through(stage, (px, py, color) => {
    const isInside = px >= x + 2 && px <= x + 8 && py >= top + 4 && py <= top + 9
    stage.dot(px, py, isInside || color === 'A' ? 'N' : color)
  })
  drawBody(SLASH, box, { lift, wings: 'up' })
  // Ticked with a single stroke, left to right.
  stamp(TICK.map(line => [...line].map((color, i) => (i <= t - 7 ? color : '.')).join('')), x + 2, top + 5)
}

/** Its content no longer fits. */
function overflow (stage: Stage) {
  const { t, x, dot } = stage
  const top = topOf(stage)
  const { isOnRight } = besideOf(stage, 8)
  const out = isOnRight ? 1 : -1
  const isStraining = t > 36
  drawBody(SLASH, isStraining && t % 8 < 4 ? recolored(stage, { A: 'R' }) : stage, { gaze: [out, 1], wings: isStraining ? 'up' : 'out' })
  for (const [i, color] of ['L', 'I', 'L', 'P'].entries()) {
    const length = Math.min(12 - (i * 5) % 4, Math.floor(t / 3) - i)
    for (let dx = 0; dx < length; dx++) dot(x + 5 + out * (dx + 1), top + 6 + i, color)
  }
}

/** Pending. */
function spin (stage: Stage) {
  const { t, x, dot } = stage
  const top = topOf(stage)
  const isLoading = t >= 20
  const isPulsing = Math.floor(t / 5) % 2 === 0
  const colors = { ...(isPulsing ? { I: 'C' } : {}), ...(isLoading ? { W: 'X' } : {}) }
  const face = through(stage, (px, py, color) => stage.dot(px, py, py > top + 3 ? colors[color as 'I' | 'W'] ?? color : color))
  drawBody(SLASH, face, { gaze: [0, t < 10 ? 1 : 0] })
  if (!isLoading) return
  for (const [i, [dx, dy]] of SPINNER.entries()) {
    const age = (t - i + 80) % SPINNER.length
    dot(x + 5 + dx, top + 5 + dy, age === 0 ? 'W' : age < 3 ? 'L' : 'Q')
  }
}

const CHILD = ['....W.W', '...W.W.', 'AAAAAAA', 'AXWXWXA', 'AXXIXXA', 'AAAAAAA', '.E...E.']
const GRANDCHILD = ['W.W', 'AAA', 'AIA', 'E.E']

/** Components all the way down. */
function unpack (stage: Stage) {
  const { t, x, height, stamp } = stage
  const { isOnRight } = besideOf(stage, 12)
  const childAt = isOnRight ? x + 12 : x - 8
  const grandchildAt = isOnRight ? childAt + 8 : childAt - 4
  /** Out from `start`, back in from `end`. */
  const outOf = (start: number, end: number) => Math.max(0, Math.min(1, (t - start) / 16, (end - t) / 16))
  const child = outOf(18, 164)
  const grandchild = outOf(44, 142)
  const isDancing = t >= 62 && t < 124
  const isUp = Math.floor(t / 3) % 2 === 0
  const side = Math.floor(t / 6) % 2 === 0 ? 1 : -1
  const sway = isDancing ? side : 0
  const hop = (progress: number) => (progress > 0 && progress < 1 ? Math.round(Math.abs(Math.sin(progress * Math.PI * 2)) * 2) : isDancing && isUp ? 1 : 0)
  const place = (art: readonly string[], from: number, to: number, progress: number) => {
    stamp(art, Math.round(from + (to - from) * progress) + sway, height - art.length - hop(progress))
  }

  const isOpen = (child > 0 && child < 1) || (t >= 8 && t < 18)
  drawBody(SLASH, isOpen ? recolored(stage, { I: t % 4 < 2 ? 'C' : 'W' }) : stage, {
    eyes: isDancing || t >= 170 ? 'happy' : 'open',
    gaze: [child > 0 ? (isOnRight ? 1 : -1) : 0, 1],
    sway,
    lift: isDancing && isUp ? 1 : 0,
    wings: isDancing ? (isUp ? 'up' : 'out') : isOpen ? 'out' : 'down',
    // Full again.
    squash: t >= 166 && t < 172,
  })
  if (grandchild > 0) place(GRANDCHILD, childAt + 2, grandchildAt, grandchild)
  if (child > 0) place(CHILD, x + 2, childAt, child)
  if (isDancing) stamp(NOTE, isOnRight ? childAt + 2 : childAt + 3, 5 - Math.floor(t / 3) % 5)
  if (t >= 174) stamp(HEART, x + 4, topOf(stage) - 1 - Math.floor((t - 174) / 6))
}

export function drawSlash (stage: Stage) {
  // Antennae folded: they would be all there is to see.
  if (stage.isDucked) return drawBody({ ...SLASH, hat: [] }, stage, lookOf({ ...stage, act: 'idle' }))
  switch (stage.act) {
    case 'type': return build(stage)
    case 'coffee': return refill(stage)
    case 'fly': return elevate(stage)
    case 'dance': return toggleTheme(stage)
    case 'slide': return slide(stage)
    case 'walk': return drag(stage)
    case 'oops': return breakDown(stage)
    case 'sleep': return load(stage)
    case 'celebrate': return celebrate(stage)
    case 'hop': return press(stage)
    case 'love': return like(stage)
    case 'pass': return check(stage)
    case 'full': return overflow(stage)
    case 'wait': return spin(stage)
    case 'secret': return unpack(stage)
    default: return drawBody(SLASH, stage, lookOf(stage))
  }
}
