import { BANG, CHECK, HEART, NOTE, SLIDE_WIDTH, SPRITE_WIDTH, STAR, Z } from './sprites'
import { besideOf, through } from './stage'
import type { Stage } from './stage'

/**
 * A rubber duck: no legs, no wings, no intention of helping. It listens to your bugs, bathes in your
 * coffee and stares. Drawn from the side, facing right, 11 by 11.
 */
const HEADS = {
  open: ['....UUUU...', '...UUUUUU..', '...UUUWKU..', '...UUUKKUJJ', '...UUUUUUJJ', '....UUUUU..'],
  shut: ['....UUUU...', '...UUUUUU..', '...UUUUUU..', '...UUKKKUJJ', '...UUUUUUJJ', '....UUUUU..'],
  happy: ['....UUUU...', '...UUUUUU..', '...UUUKUU..', '...UUKUKUJJ', '...UUUUUUJJ', '....UUUUU..'],
  // Looking right at you.
  stare: ['....UUUUU..', '...UUUUUUU.', '...UKUUUKU.', '...UKJJJKU.', '...UUJJJUU.', '....UUUUU..'],
  squint: ['....UUUUU..', '...UUUUUUU.', '...UUUUUUU.', '...KKJJJKK.', '...UUJJJUU.', '....UUUUU..'],
}
const BODY = ['U...UUUUUU.', 'UUUUUUUUUUU', 'UUUVVVUUUUU', 'UUUUVVUUUUU', '.VVVVVVVVV.']
const HEIGHT = HEADS.open.length + BODY.length

/** White: a yellow one would not show on it. */
const HELMET = ['....WWWWW..', '..WWWWWWWWW']
const PARTY_HAT = ['......R....', '.....PCP...', '....PPCPP..']
const PROPELLER = [
  ['...RRRRRRR.', '......L....'],
  ['.....RRR...', '......L....'],
]

/** Big enough to bathe in; the handle is on the right. */
const MUG = [
  'BHHHHHHHHHB..',
  'BBBBBBBBBBBBB',
  'BBBWBWBBBBB.B',
  'BBBWWWBBBBB.B',
  'BBBBWBBBBBBBB',
  'BBBBBBBBBBB..',
  '.DDDDDDDDD...',
]
const BUBBLE = [
  '.LLLLLLLL.',
  'LXXXXXXXXL',
  'LXXXXXXXXL',
  'LXXXXXXXXL',
  'LXXXXXXXXL',
  'LXXXXXXXXL',
  '.LLLLLLLL.',
]
/** What you are telling it, line by line. */
const CODE = ['PP.NNN', '.CC.GG', '.NNNN.']
const BULB = ['.GGG.', 'GGWGG', 'GGGGG', '.GGG.', '.LLL.', '..L..']
const SOAP = [['C'], ['.C.', 'C.C', '.C.'], ['.CC.', 'CW.C', 'C..C', '.CC.']]

type Pose = {
  head?: keyof typeof HEADS
  x?: number
  lift?: number
  /** Pressed down: the head sinks into the body. */
  isSquashed?: boolean
  isFacingLeft?: boolean
  hat?: readonly string[]
}

/** Draws the duck and answers where the top of its head is. */
function drawDuck (stage: Stage, pose: Pose = {}) {
  const { stamp } = stage
  const x = pose.x ?? stage.x
  const isMirrored = pose.isFacingLeft ?? stage.isFacingLeft
  const top = stage.height - HEIGHT - (pose.lift ?? 0)
  const head = top + (pose.isSquashed ? 1 : 0)

  stamp(BODY, x, top + HEADS.open.length, isMirrored)
  stamp(HEADS[pose.head ?? 'open'], x, head, isMirrored)
  if (stage.isWorktree) stamp(HELMET, x, head - 1, isMirrored)
  else if (pose.hat !== undefined) stamp(pose.hat, x, head - pose.hat.length, isMirrored)
  return head
}

/** You explain the bug, it listens, and then you see it yourself. */
function debug (stage: Stage) {
  const { t, stamp, dot } = stage
  const { isOnRight, left } = besideOf(stage, BUBBLE[0]!.length)
  const isFacingLeft = !isOnRight

  if (t >= 68) {
    const isLit = t > 72 || t % 2 === 0
    drawDuck(stage, { head: 'happy', isFacingLeft, lift: t < 72 ? 2 : 0 })
    if (isLit) stamp(BULB, left + 3, 2)
    return
  }
  const isJudging = t % 34 > 24
  const isNodding = !isJudging && t % 12 > 8
  drawDuck(stage, { head: isJudging ? (t % 34 > 30 ? 'squint' : 'stare') : 'open', isSquashed: isNodding, isFacingLeft })

  stamp(BUBBLE, left, 1)
  dot(isOnRight ? left : left + 9, 8, 'L')
  // Typed out a pixel at a time, then the next page.
  const typed = t % 34
  CODE.forEach((line, row) => {
    [...line].forEach((color, i) => {
      if (color !== '.' && row * line.length + i < typed) dot(left + 2 + i, 2 + row * 2, color)
    })
  })
  if (typed > 18 && typed % 4 < 2) dot(left + 8, 6, 'W')
}

/** It is a bath duck, after all. */
function bathe (stage: Stage) {
  const { t, x, height, columns, stamp, dot } = stage
  const isMirrored = x + MUG[0]!.length > columns
  const isBlissful = t > 8 && t < 28
  drawDuck(stage, { head: isBlissful ? 'happy' : 'open', lift: 3 + (Math.floor(t / 4) % 2) })
  stamp(MUG, isMirrored ? x - 2 : x, height - MUG.length, isMirrored)
  for (const [i, column] of [-1, 11].entries()) {
    const age = (Math.floor(t / 2) + i * 3) % 6
    dot(x + column + (age % 2), height - MUG.length - 1 - age, 'S')
  }
}

/** Borrowed technology: it has no wings. */
function fly (stage: Stage) {
  const { t, x, height, stamp } = stage
  const blades = PROPELLER[t % 2]!
  if (t < 8) return drawDuck(stage, { hat: PROPELLER[Math.floor(t / 4) % 2], isSquashed: t > 4 })
  if (t < 26) {
    const isShaking = t > 18
    return drawDuck(stage, { hat: blades, lift: Math.min(3, Math.floor((t - 8) / 3)), x: x + (isShaking ? (t % 2 ? 1 : -1) : 0) })
  }
  // The propeller goes on without it.
  if (t < 31) {
    if (t < 29) stamp(blades, x + (t - 26) * 3, 0)
    return drawDuck(stage, { head: 'stare', lift: t < 29 ? 3 : 1 })
  }
  drawDuck(stage, { head: 'squint', isSquashed: true })
  const turn = t / 2
  stamp(STAR, x + 5 + Math.round(Math.cos(turn) * 6), height - HEIGHT - 3 + Math.round(Math.sin(turn)))
}

/** Floats across in a puddle it brought along. */
function float (stage: Stage) {
  const { t, x, isFacingLeft, isMoving, height, dot } = stage
  drawDuck(stage, { x: x + 1, lift: Math.floor(t / 4) % 2 })
  for (let i = 0; i < SLIDE_WIDTH; i++) {
    dot(x + i, height - 1, 'B')
    if ((i + (isFacingLeft ? t : -t) + 1000) % 5 < 2) dot(x + i, height - 2, 'C')
  }
  if (isMoving) {
    const tail = isFacingLeft ? x + SLIDE_WIDTH : x - 1
    const back = isFacingLeft ? 1 : -1
    dot(tail + back * (t % 3), height - 2 - (t % 3), 'C')
  }
}

function sleep (stage: Stage) {
  const { t, x, isFacingLeft, stamp } = stage
  const head = drawDuck(stage, { head: 'shut', isSquashed: t % 30 > 15 })
  // A bubble out of the beak, until it pops.
  const soap = SOAP[Math.floor((t % 20) / 6)]
  if (soap !== undefined) stamp(soap, isFacingLeft ? x - soap[0]!.length : x + SPRITE_WIDTH, head + 4 - Math.floor(soap.length / 2))
  const age = t % 20
  if (age > 5) stamp(Z, isFacingLeft ? x + 9 : x - 2, head + 1 - Math.floor(age / 5))
}

/** One squeak: down, up, and the air comes out. */
function squeak (stage: Stage, hat?: readonly string[]) {
  const { t, x, height, dot } = stage
  const lift = t > 40 ? 0 : [0, 1, 2, 3, 3, 2, 1, 0][t % 8]!
  drawDuck(stage, { head: 'happy', lift, isSquashed: lift === 0, hat })
  if (lift > 1) return
  for (const [edge, out] of [[x - 1, -1], [x + SPRITE_WIDTH, 1]] as const) {
    dot(edge + out, height - 4, 'G')
    dot(edge + out * 2, height - 5, 'G')
    dot(edge + out, height - 1, 'G')
    dot(edge + out * 2, height - 1, 'G')
  }
}

function celebrate (stage: Stage) {
  const { t, x, height, stamp } = stage
  // A bubble bath instead of confetti.
  for (let i = 0; i < 12; i++) {
    const rise = (t * 0.5 + i * 5.3) % (height + 4)
    const away = 1 + (i * 5) % 9
    const sway = Math.round(Math.sin((t + i * 4) / 4))
    stamp(SOAP[i % 3]!, (i % 2 === 0 ? x + SPRITE_WIDTH + away : x - 3 - away) + sway, height - rise)
  }
  squeak(stage, PARTY_HAT)
}

/** Tips over, and stays like that a moment too long. */
function capsize (stage: Stage) {
  const { t, x, isFacingLeft, height, stamp } = stage
  if (t < 4) drawDuck(stage, { head: 'stare', lift: 3 })
  else if (t < 20) {
    const isRocking = t < 14 && t % 4 < 2
    stamp([...HEADS.stare, ...BODY].reverse(), x + (isRocking ? 1 : 0), height - HEIGHT, isFacingLeft)
  } else drawDuck(stage, { head: 'squint' })
  if (t < 20) stamp(BANG, besideOf(stage, 1).left, 4)
}

const SHADES = ['...KKKKKK..', '....KK.KK..']

/** Puts its shades on. It never doubted it. */
function gloat (stage: Stage) {
  const { t, x, isFacingLeft, stamp } = stage
  const head = drawDuck(stage, { isSquashed: t > 14 && t % 8 < 4 })
  stamp(SHADES, x, Math.min(head + 2, t - 3), isFacingLeft)
  if (t > 12) stamp(CHECK, besideOf(stage, CHECK[0]!.length).left, 6)
}

/** The water rises, and it goes up with it until there is no more up. */
function flood (stage: Stage) {
  const { t, x, height, dot, stamp } = stage
  const level = Math.min(5, Math.floor(t / 7))
  const isStuck = level === 5
  drawDuck(stage, { lift: level, head: isStuck ? (t % 16 < 8 ? 'stare' : 'squint') : 'open' })
  for (let i = x - 3; i < x + SPRITE_WIDTH + 3; i++) {
    for (let y = 0; y <= level; y++) dot(i, height - 1 - y, 'B')
    dot(i, height - 2 - level, (i + t) % 5 < 2 ? 'C' : 'B')
  }
  if (isStuck) stamp(SOAP[0]!, x + 2 + (t % 7), height - 2 - t % 5)
}

/** Three dots, and a look that says it has all day. */
function judge (stage: Stage) {
  const { t, dot } = stage
  drawDuck(stage, { head: t < 12 ? 'open' : t < 32 ? 'stare' : 'squint' })
  const { left } = besideOf(stage, 5)
  for (let i = 0; i < Math.floor(t / 8) % 4; i++) dot(left + i * 2, 9, 'S')
}

const UFO = [
  '......CCCCC......',
  '.....CWCCCCC.....',
  '..MMLLLLLLLLLMM..',
  '.LLLLLLLLLLLLLLL.',
  '..MGMMGMMMGMMGM..',
]
/** They kept something, and gave it something. */
const FEELERS = ['...N...N...', '....N.N....']

/** Taken, studied and returned. It has no comment. */
function getAbducted (stage: Stage) {
  const { t, x, columns, height, dot, stamp } = stage
  const over = x - 3
  const glide = (from: number, to: number, start: number, frames: number) =>
    Math.round(from + (to - from) * Math.min(1, Math.max(0, (t - start) / frames)))
  const isTaken = t >= 70 && t < 135
  const isBeaming = (t >= 34 && t < 70) || (t >= 135 && t < 146)

  if (isBeaming) {
    for (let y = UFO.length; y < height; y++) {
      const spread = Math.floor((y - UFO.length) / 4)
      for (let i = 3 - spread; i <= 13 + spread; i++) if ((i + y + t) % 3 === 0) dot(over + i, y, 'G')
    }
  }
  if (!isTaken) {
    const lift = t < 70 ? glide(0, 12, 38, 32) : glide(12, 0, 135, 8)
    // Whatever is inside the ship is out of sight.
    const outside = through(stage, (px, py, color) => { if (!isBeaming || py >= UFO.length) dot(px, py, color) })
    const isBack = t >= 135
    drawDuck(outside, {
      head: t < 14 ? 'open' : isBack && t % 24 > 18 ? 'squint' : 'stare', lift, hat: isBack ? FEELERS : undefined, isSquashed: t >= 143 && t < 147,
    })
  }

  const lights = UFO.map(line => (Math.floor(t / 3) % 2 === 0 ? line : line.replace(/G/g, 'R')))
  if (t < 70) stamp(lights, glide(-UFO[0]!.length, over, 8, 18), 0)
  else if (t < 92) stamp(lights, glide(over, columns + 1, 72, 14), 0)
  else if (t >= 112) stamp(lights, glide(columns + 1, over, 112, 16), glide(0, -UFO.length, 148, 6))
}

export function drawDucky (stage: Stage) {
  const { act, t, stamp } = stage

  switch (act) {
    case 'walk': {
      // No legs: it rocks its way there.
      const isUp = Math.floor(t / 3) % 2 === 0
      drawDuck(stage, { lift: isUp ? 1 : 0, isSquashed: !isUp })
      return
    }
    case 'slide': return float(stage)
    case 'fly': { fly(stage); return }
    case 'type': return debug(stage)
    case 'coffee': return bathe(stage)
    case 'celebrate': return celebrate(stage)
    case 'hop': return squeak(stage)
    case 'oops': return capsize(stage)
    case 'sleep': return sleep(stage)
    case 'pass': return gloat(stage)
    case 'full': return flood(stage)
    case 'wait': return judge(stage)
    case 'secret': return getAbducted(stage)
    case 'dance': {
      const isTurned = Math.floor(t / 4) % 2 === 0
      const isUp = Math.floor(t / 2) % 2 === 0
      drawDuck(stage, { head: 'happy', isFacingLeft: isTurned, lift: isUp ? 1 : 0, isSquashed: !isUp })
      stamp(NOTE, besideOf(stage, 3).left, 8 - Math.floor(t / 2) % 8)
      return
    }
    case 'love': {
      drawDuck(stage, { head: 'happy', lift: Math.floor(t / 4) % 2 })
      const { isOnRight, left } = besideOf(stage, 3)
      stamp(HEART, left, 7 - Math.floor(t / 4))
      if (t > 6) stamp(HEART, left + (isOnRight ? 4 : -4), 10 - Math.floor(t / 3))
      return
    }
    default: {
      // A glance around, then it stares at you.
      if (t % 40 < 14) return void drawDuck(stage, { head: t === 8 || t === 9 ? 'shut' : 'open' })
      drawDuck(stage, { head: t === 27 || t === 28 ? 'squint' : 'stare' })
    }
  }
}
