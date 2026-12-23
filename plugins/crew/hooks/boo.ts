import { PENGUIN } from './penguin'
import { BANG, CHECK, CUP, HARD_HAT, HEART, NOTE, SPRITE_HEIGHT, SPRITE_WIDTH, Z } from './sprites'
import { besideOf, through } from './stage'
import type { Stage } from './stage'
import { drawBody } from './upright'

/**
 * The ghost of deleted code. It floats, things go through it, and it is the only one here that can
 * really fly, which it finds rather dull.
 */
const SHEET = [
  '...FFFFF...',
  '..FFFFFFF..',
  '.FFFFFFFFF.',
  '.FFFFFFFFF.',
  '.FFFFFFFFF.',
  '.FFFFFFFFF.',
  '.FFFFFFFFF.',
  '.FFFFFFFFT.',
  '.FFFFFFFFT.',
  '.FFFFFFFTT.',
  '.FFFFFFFTT.',
]
const HEMS = ['.FF.FFF.TT.', '.F.FFF.FFT.']
const HEAP = ['...FFFFF...', '.FFFFFFFFT.', 'FFKKFFFKKFT', 'FFFFFFFFFTT']
const LITTLE = ['.FFF.', 'FKFKF', 'FFFFF', 'F.F.F']
const LITTLE_COLORS = ['P', 'N', 'C', 'G']
const BOO = ['TT..TTT.TTT', 'T.T.T.T.T.T', 'TT..T.T.T.T', 'T.T.T.T.T.T', 'TT..TTT.TTT']
const HOURGLASS = [
  ['LLLLL', '.GGG.', '..G..', '.L.L.', 'LLLLL'],
  ['LLLLL', '.L.L.', '..G..', '.GGG.', 'LLLLL'],
]
const HALO = ['..GGGGGGG..']
const TOKENS = ['NNN', 'PP', 'CCC', 'GG']

type Pose = {
  eyes?: 'open' | 'shut' | 'happy' | 'wide'
  gaze?: readonly [number, number]
  mouth?: 'none' | 'small' | 'open'
  arms?: 'down' | 'up' | 'out'
  x?: number
  lift?: number
  /** Sees through it: every other pixel is gone. */
  isFaint?: boolean
  isBlushing?: boolean
}

/** How high it hovers when it is doing nothing about it. */
const hover = (t: number) => 1 + Math.round((Math.sin(t / 5) + 1) / 2)

/** Draws the ghost and answers where its top is. */
function drawGhost (stage: Stage, pose: Pose = {}) {
  const { t } = stage
  const { eyes = 'open', gaze = [0, 0], mouth = 'none', arms = 'down', isFaint = false } = pose
  const x = pose.x ?? stage.x
  const top = stage.height - SPRITE_HEIGHT - (pose.lift ?? hover(t))
  const cloth = isFaint ? through(stage, (px, py, color) => { if ((px + py) % 2 === 0) stage.dot(px, py, color) }) : stage

  cloth.stamp([...SHEET, HEMS[Math.floor(t / 4) % 2]!], x, top)
  for (const [edge, out] of [[x, -1], [x + 10, 1]] as const) {
    if (arms === 'down') cloth.dot(edge, top + 8, 'T')
    if (arms === 'out') [[0, 7], [1, 7]].forEach(([dx, dy]) => cloth.dot(edge + out * dx!, top + dy!, 'T'))
    if (arms === 'up') [[0, 6], [0, 5], [1, 4]].forEach(([dx, dy]) => cloth.dot(edge + out * dx!, top + dy!, 'T'))
  }

  const [gx, gy] = gaze
  for (const eye of [x + 3, x + 7]) {
    if (eyes === 'shut') [-1, 0, 1].forEach(dx => stage.dot(eye + dx, top + 5, 'K'))
    else if (eyes === 'happy') [[-1, 5], [0, 4], [1, 5]].forEach(([dx, dy]) => stage.dot(eye + dx!, top + dy!, 'K'))
    else {
      const tall = eyes === 'wide' ? 3 : 2
      for (let i = 0; i < tall; i++) stage.dot(eye + gx, top + 4 + gy + i, 'K')
    }
  }
  if (mouth !== 'none') stage.dot(x + 5 + gx, top + 7, 'K')
  if (mouth === 'open') [[0, 8], [1, 7], [1, 8]].forEach(([dx, dy]) => stage.dot(x + 5 + gx + dx!, top + dy!, 'K'))
  if (pose.isBlushing) [x + 2, x + 8].forEach(cheek => stage.dot(cheek, top + 6, 'P'))
  // It has nothing to rest on, so it follows a little behind.
  if (stage.isWorktree) stage.stamp(HARD_HAT, x, top - 1 - Math.floor(t / 6) % 2)
  return top
}

/** Dead code is what it lives on. */
function eatCode (stage: Stage) {
  const { t, x, stamp } = stage
  const { isOnRight } = besideOf(stage, 12)
  const out = isOnRight ? 1 : -1
  const lift = hover(t)
  const isChewing = t % 6 < 3
  drawGhost(stage, { lift, gaze: [out, 0], mouth: isChewing ? 'open' : 'small', arms: 'out' })
  TOKENS.forEach((token, i) => {
    const near = 13 - (t + i * 4) % 16
    if (near < 0) return
    stamp([token], isOnRight ? x + SPRITE_WIDTH + near : x - near - token.length, stage.height - 5 - lift)
  })
}

/** Goes down well. Goes down all the way. */
function spillCoffee (stage: Stage) {
  const { t, x, height, dot, stamp } = stage
  const isSipping = t > 6 && t < 26
  const top = drawGhost(stage, { lift: 2, eyes: isSipping ? 'happy' : 'open', gaze: [0, t >= 26 ? 1 : 0], mouth: isSipping ? 'small' : 'none', arms: 'out' })
  stamp(CUP, isSipping ? x + 7 : x + 11, top + (isSipping ? 6 : 7))
  if (isSipping) {
    for (let y = top + 8; y < height - 1; y++) if ((y - t + 60) % 3 !== 0) dot(x + 5, y, 'H')
  }
  const puddle = Math.min(5, Math.floor((t - 8) / 3))
  for (let i = -puddle; i <= puddle; i++) dot(x + 5 + i, height - 1, 'H')
}

/** A loop, half asleep. */
function fly (stage: Stage) {
  const { t, x, height, dot } = stage
  const turn = t / 46 * Math.PI * 2
  const lift = Math.round(2 - Math.cos(turn) * 2)
  const top = height - SPRITE_HEIGHT - lift
  const isOver = t > 15 && t < 31
  const looping = isOver ? through(stage, (px, py, color) => dot(px, 2 * top + SPRITE_HEIGHT - 1 - py, color)) : stage
  drawGhost(looping, { x: x + Math.round(Math.sin(turn) * 5), lift, eyes: 'shut', mouth: t % 23 > 14 ? 'open' : 'none', arms: 'out' })
}

/** Through the floor, eyes out. */
function sink (stage: Stage) {
  const { t, isFacingLeft, isMoving } = stage
  drawGhost(stage, {
    x: stage.x + 1, lift: isMoving ? Math.max(-5, -t * 2) : -2, gaze: [isFacingLeft ? -1 : 1, isMoving ? -1 : 0], eyes: isMoving ? 'open' : 'happy',
  })
}

function glide (stage: Stage) {
  const { t, x, isFacingLeft } = stage
  const ahead = isFacingLeft ? -1 : 1
  // What it leaves behind takes a moment to catch up.
  through(stage, (px, py, color) => { if ((px + py) % 2 === 0) stage.dot(px, py, color) }).stamp(SHEET.slice(2, 9), x - ahead * 3, stage.height - 10 - hover(t - 3))
  drawGhost(stage, { gaze: [ahead, 0] })
}

function celebrate (stage: Stage) {
  const { t, x, height } = stage
  LITTLE_COLORS.forEach((tint, i) => {
    const away = 2 + (i > 1 ? 6 : 0)
    const jump = Math.round(Math.abs(Math.sin(t / 4 + i)) * 7)
    const little = through(stage, (px, py, color) => stage.dot(px, py, color === 'F' ? tint : color))
    little.stamp(LITTLE, i % 2 === 0 ? x + SPRITE_WIDTH + away : x - LITTLE[0]!.length - away, height - LITTLE.length - jump)
  })
  drawGhost(stage, { eyes: 'happy', mouth: 'open', arms: t % 6 < 3 ? 'up' : 'out', lift: t > 40 ? 1 : 1 + Math.round(Math.abs(Math.sin(t / 4)) * 3) })
}

/** So scared that it goes white, and then it goes. */
function vanish (stage: Stage) {
  const { t } = stage
  if (t >= 8 && t < 18) {
    // The eyes stay to see what happened.
    drawGhost(through(stage, (x, y, color) => { if (color === 'K' || color === 'Y') stage.dot(x, y, color === 'K' ? 'T' : color) }), {
      eyes: 'wide', gaze: [t % 6 < 3 ? -1 : 1, 0], lift: 2,
    })
  } else drawGhost(stage, { eyes: 'wide', mouth: 'open', arms: 'up', lift: t < 4 ? 4 : 2, isFaint: t >= 4 && t < 22 })
  if (t < 20) stage.stamp(BANG, besideOf(stage, 1).left, 4)
}

/** Holds it all in. */
function inflate (stage: Stage) {
  const { t, x, height, dot } = stage
  const strain = t > 40 ? Math.sin(t) * 0.04 : 0
  const scale = 1 + Math.min(1, t / 40) * 0.3 + strain
  const rows: (string | undefined)[][] = Array.from({ length: SPRITE_HEIGHT }, () => [])
  const copy = through(stage, (px, py, color) => {
    const row = rows[py - (height - SPRITE_HEIGHT)]
    if (row !== undefined) row[px - x + 1] = color
  })
  drawGhost({ ...copy, isWorktree: false }, { lift: 0, eyes: t > 40 ? 'wide' : 'open', gaze: [0, t > 40 ? -1 : 0], arms: 'out' })

  const width = Math.round((SPRITE_WIDTH + 2) * scale * (1 + (scale - 1) / 2))
  const tall = Math.min(height, Math.round(SPRITE_HEIGHT * scale))
  const left = x + 5 - Math.floor(width / 2)
  for (let y = 0; y < tall; y++) {
    for (let i = 0; i < width; i++) {
      const color = rows[Math.floor(y / tall * SPRITE_HEIGHT)]![Math.floor(i / width * (SPRITE_WIDTH + 2))]
      if (color !== undefined) dot(left + i, height - tall + y, color)
    }
  }
  if (stage.isWorktree) stage.stamp(HARD_HAT, x, Math.max(0, height - tall - 2))
}

/** Nobody has to know. */
function unmask (stage: Stage) {
  const { t, x, dot, stamp } = stage
  const looks = [-1, -1, 1, 1, 0][Math.floor(t / 8) % 5]!
  if (t < 40) return void drawGhost(stage, { gaze: [looks, 0], lift: t < 30 ? hover(t) : 0 })

  if (t < 122) {
    const isSeen = t >= 100
    drawBody(PENGUIN, stage, isSeen
      ? { gaze: [0, 0], wings: 'up', sway: t < 112 ? (t % 2 ? 1 : 0) : 0 }
      : t < 66 ? { eyes: 'shut' } : { eyes: t < 84 ? 'happy' : 'open', gaze: [t < 92 ? -1 : 1, 0], wings: t < 84 && t % 8 < 4 ? 'out' : 'down' })
    if (isSeen) stamp(BANG, besideOf(stage, 1).left, 5)
    else if (t >= 66) dot(x + 11, 6 + t % 6, 'C')
    const lift = t < 60 ? Math.round((t - 40) / 2) : t < 114 ? 10 : Math.max(0, 10 - (t - 114) * 2)
    // Held up over his head, with nobody behind the eyes.
    const cloth = through({ ...stage, isWorktree: false }, (px, py, color) => { if (color !== 'K' || t < 44 || t >= 118) dot(px, py, color) })
    drawGhost(cloth, { lift })
    return
  }
  const lift = t < 142 ? 1 : hover(t)
  // The feet take a little longer to remember.
  if (t < 150) stamp([PENGUIN.feet.stand], x, stage.height - 1)
  drawGhost(stage, { gaze: [t < 134 ? 0 : looks, t < 134 ? 0 : -1], mouth: t >= 142 ? 'small' : 'none', lift })
  if (t >= 142) stamp(NOTE, besideOf(stage, 3).left, 8 - Math.floor(t / 4) % 7)
}

export function drawBoo (stage: Stage) {
  const { act, t, x, height, stamp } = stage
  const glance = ([-1, 0, 1, 0] as const)[Math.floor(t / 10) % 4]!
  // Its eyes are low for peeking out, so it raises them.
  if (stage.isDucked) return void drawGhost(stage, { gaze: [glance, -2] })

  switch (act) {
    case 'walk': return glide(stage)
    case 'slide': return sink(stage)
    case 'fly': return fly(stage)
    case 'type': return eatCode(stage)
    case 'coffee': return spillCoffee(stage)
    case 'celebrate': return celebrate(stage)
    case 'oops': return vanish(stage)
    case 'full': return inflate(stage)
    case 'secret': return unmask(stage)
    case 'dance': {
      const side = Math.floor(t / 4) % 2 === 0 ? 1 : -1
      drawGhost(stage, { x: x + side * 2, eyes: 'happy', arms: side > 0 ? 'up' : 'out', lift: 1 + Math.floor(t / 2) % 2 })
      stamp(NOTE, besideOf(stage, 4).left + 1, 8 - Math.floor(t / 2) % 8)
      return
    }
    case 'hop': {
      drawGhost(stage, { eyes: 'wide', mouth: 'open', arms: 'up', lift: [0, 2, 4, 4, 3, 3, 2, 2, 2, 1, 1, 1][t] ?? 1 })
      if (t > 1) stamp(BOO, besideOf(stage, BOO[0]!.length).left, 5)
      return
    }
    case 'love': {
      drawGhost(stage, { eyes: 'happy', isBlushing: true })
      stamp(HEART, besideOf(stage, 3).left, 8 - Math.floor(t / 3))
      return
    }
    case 'pass': {
      const top = drawGhost(stage, { eyes: 'happy', arms: 'up', lift: t < 12 ? hover(t) : 1 })
      if (!stage.isWorktree) stamp(HALO, x, top - 2)
      if (t > 4) stamp(CHECK, besideOf(stage, CHECK[0]!.length).left, 6)
      return
    }
    case 'wait': {
      drawGhost(stage, { eyes: t > 32 ? 'shut' : 'open', gaze: [0, t < 14 ? 1 : 0] })
      stamp(HOURGLASS[Math.floor(t / 20) % 2]!, besideOf(stage, 5).left, 6)
      return
    }
    case 'sleep': {
      // Nobody is holding up the sheet.
      const isBreathing = t % 30 > 15
      stamp(isBreathing ? HEAP : HEAP.slice(1), x, height - (isBreathing ? 4 : 3))
      if (stage.isWorktree) stamp(HARD_HAT, x, height - 6)
      if (t % 20 > 3) stamp(Z, besideOf(stage, 5).left + Math.floor(t % 20 / 10), 7 - Math.floor(t % 20 / 4))
      return
    }
    default: {
      drawGhost(stage, { eyes: t % 23 === 11 || t % 23 === 12 ? 'shut' : 'open', gaze: [glance, 0], isFaint: t >= 32 && t < 36 })
    }
  }
}
