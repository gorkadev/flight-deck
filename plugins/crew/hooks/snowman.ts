import type { PetName } from '../types'
import type { Act } from './pet'
import { HEART, NOTE, SPRITE_HEIGHT, SPRITE_WIDTH } from './sprites'
import { through } from './stage'
import type { Stage } from './stage'

/** The Christmas scene: they all build the same snowman, and each gets rid of it in its own way. */
const HAT = ['.....RRW...', '....RRR....', '...RRRRR...']
const HEAD = ['...WWWWW...', '...WKWKW...', '...WWWJJJ..', '....WWW....', '...RRRRR...']
const CHEST = ['H..WWWWRL.H', '.HWWKWWLLH.']
const BASE = ['..WWWWWWL..', '.WWWWWWWLL.', '.WWWKWWWLL.', '.WWWWWWWLL.', '..WWWWWLL..']
const SNOWMAN = [...HAT, ...HEAD, ...CHEST, ...BASE]
/** The head again, in his size. */
const MASK = [
  '......RRW..',
  '....RRRR...',
  '..RRRRRRR..',
  '.WWWWWWWWW.',
  '.WWKWWWKWW.',
  '.WWKWWWKWW.',
  '.WWWWJJJJJ.',
  '.WWWWWWWWW.',
  '..WWWWWWW..',
]
const LEFT = 2
/** Where one stands to work on it. */
const NEAR = LEFT + SPRITE_WIDTH + 1

const ENDS = 92
const LEAVES = 176

type Pixel = { x: number; y: number; color: string }

const PIXELS: readonly Pixel[] = SNOWMAN.flatMap((line, y) =>
  [...line].flatMap((color, x) => (color === '.' ? [] : [{ x, y, color }])))

/** The same for the same `i` every time, from 0 to 1: a frame has to come out alike each time it is drawn. */
const chance = (i: number) => (i * 73 + i * i * 31) % 97 / 97
const between = (from: number, to: number, progress: number) => Math.round(from + (to - from) * Math.min(1, Math.max(0, progress)))

type Scene = {
  stage: Stage
  /** Frames into the ending. */
  t: number
  near: number
  /** The far end, for a run-up. */
  post: number
  /** The pet doing one of its own acts, anywhere. */
  pose: (act: Act, t: number, x: number, how?: { isFacingLeft?: boolean; isMoving?: boolean; lift?: number }) => void
  walk: (from: number, to: number, progress: number) => void
}

const topOf = (stage: Stage) => stage.height - SNOWMAN.length

/** Blows it to bits, that fall and melt. */
function burst (stage: Stage, since: number, push: number) {
  PIXELS.forEach(({ x, y, color }, i) => {
    if (since > 14 + chance(i) * 26) return
    const speed = push + (chance(i + 11) - 0.5) * 2.4
    const fall = -(0.5 + chance(i + 29) * 1.1) * since + 0.1 * since * since
    stage.dot(LEFT + x + speed * Math.min(since, 14), Math.min(stage.height - 1, topOf(stage) + y + fall), color)
  })
}

/** A strike, on his belly. The head has the last word. */
function strike ({ stage, t, near, post, pose, walk }: Scene) {
  const hitAt = 28
  if (t < hitAt) stage.stamp(SNOWMAN, LEFT, topOf(stage))
  else burst(stage, t - hitAt, -0.1)

  if (t < 14) walk(near, post, t / 14)
  else if (t < 20) pose('idle', 0, post)
  else if (t < 42) pose('slide', t - 20, between(post, 0, (t - 20) / 18), { isMoving: t < 38 })
  else {
    const thrown = Math.max(0, t - 66)
    pose(thrown > 0 ? 'hop' : 'idle', thrown > 0 ? thrown % 12 : 0, 0)
    const landing = Math.min(0, (t - 52) * 2)
    const top = stage.height - SPRITE_HEIGHT - 2 + landing
    // It lands on him, and stays until he shakes it off.
    stage.stamp(MASK, thrown * 2 + (thrown === 0 && t > 56 ? Math.floor(t / 2) % 2 : 0), top - thrown + Math.round(thrown * thrown * 0.2))
  }
}

/** Tries it in every variant, and then uninstalls it. */
function restyle ({ stage, t, near, pose }: Scene) {
  const isEdge = ({ x, y }: Pixel) => [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => (SNOWMAN[y + dy!]?.[x + dx!] ?? '.') === '.')
  const variants: ((pixel: Pixel) => string | undefined)[] = [
    ({ color }) => color,
    pixel => (isEdge(pixel) ? 'A' : undefined),
    ({ color }) => ({ W: 'R', L: 'R', R: 'W' })[color] ?? color,
    ({ color }) => ({ W: 'X', L: 'Q', K: 'W' })[color] ?? color,
    pixel => (isEdge(pixel) ? 'I' : 'N'),
    ({ color }) => color,
  ]
  const falling = t - 54
  const paint = variants[Math.min(variants.length - 1, Math.floor(t / 9))]!
  const heights = new Map<number, number>()
  for (const pixel of [...PIXELS].sort((a, b) => b.y - a.y)) {
    const color = paint(pixel)
    if (color === undefined) continue
    let y = topOf(stage) + pixel.y
    if (falling > 0) {
      const i = pixel.y * SPRITE_WIDTH + pixel.x
      if (falling > 8 + chance(i) * 20) continue
      // Every column piles up on its own.
      const pile = heights.get(pixel.x) ?? 0
      heights.set(pixel.x, pile + 1)
      y = Math.min(stage.height - 1 - Math.floor(pile / 3), y + falling * falling * 0.12)
    }
    stage.dot(LEFT + pixel.x, y, color)
  }
  if (falling < 0) pose('type', t, near)
  else pose('oops', Math.min(25, falling), near)
}

/** Looks at it. Nobody can take that for long. */
function stareDown ({ stage, t, near, pose }: Scene) {
  pose('idle', 0, near)
  const melted = Math.min(1, Math.max(0, (t - 14) / 44))
  const tall = Math.round((SNOWMAN.length - HAT.length) * (1 - melted))
  const body = SNOWMAN.slice(HAT.length)
  const puddle = Math.round(melted * 7) - Math.max(0, Math.floor((t - 66) / 2))
  for (let i = -puddle; i <= puddle; i++) stage.dot(LEFT + 5 + i, stage.height - 1, 'C')
  for (let y = 0; y < tall; y++) {
    const line = body[Math.floor(y / tall * body.length)]!
    stage.stamp([line], LEFT, stage.height - tall + y)
  }
  // Sweating.
  if (t > 4 && tall > 3) stage.dot(LEFT + 9, stage.height - tall + 1 + t % 5, 'C')
  if (t < 78) stage.stamp(HAT, LEFT, stage.height - tall - HAT.length - (tall === 0 ? 1 : 0))
}

/** Moves in. It is roomier than a sheet. */
function possess ({ stage, t, near, pose, walk }: Scene) {
  if (t < 14) {
    walk(near, LEFT, t / 14)
    // From behind, so it goes in rather than past.
    stage.stamp(SNOWMAN, LEFT, topOf(stage))
    return
  }
  if (t < 58) {
    const isAlive = t > 20
    const side = Math.floor(t / 4) % 2
    const haunted = through(stage, (x, y, color) => stage.dot(x, y, color === 'K' && isAlive ? 'T' : color))
    const dance = isAlive ? side : 0
    // It gathers all it has before it blows.
    const shake = t > 50 ? t % 2 : 0
    haunted.stamp(SNOWMAN, LEFT + dance * 2 + shake, topOf(stage) - (isAlive && Math.floor(t / 2) % 2 === 0 ? 1 : 0), side === 1 && isAlive)
    if (isAlive) stage.stamp(NOTE, near + 3, 9 - Math.floor(t / 2) % 9)
    return
  }
  burst(stage, t - 58, 0)
  if (t < 70) pose('hop', t - 58, LEFT)
  else pose('idle', 0, LEFT)
}

const ENDINGS: Record<PetName, { play: (scene: Scene) => void; endsAt: (near: number) => number }> = {
  penguin: { play: strike, endsAt: () => 0 },
  slash: { play: restyle, endsAt: near => near },
  ducky: { play: stareDown, endsAt: near => near },
  boo: { play: possess, endsAt: () => LEFT },
}

function snow (stage: Stage) {
  const { t, columns, height, dot } = stage
  const settled = Math.min(t / 100, (196 - t) / 24)
  for (let x = 0; x < columns; x++) if (chance(x + 3) < settled) dot(x, height - 1, 'S')
  for (let i = 0; i < 9; i++) {
    const fallen = Math.floor(t * (0.4 + chance(i) * 0.3)) - i * 3
    const y = fallen % (height + 4)
    // The last ones are let reach the ground.
    if (fallen < 0 || t - y * 2 > 165) continue
    dot((i * 11 + Math.floor(fallen / (height + 4)) * 7 + Math.round(Math.sin(t / 6 + i))) % columns, y, i % 3 === 0 ? 'S' : 'W')
  }
}

/** Makes the bottom ball by pushing it along, and throws the rest on top. */
function build ({ stage, near, post, pose, walk }: Scene) {
  const { t, x, height, dot, stamp } = stage
  if (t < 12) return walk(x, post, t / 12)
  if (t < 40) {
    const progress = (t - 12) / 28
    walk(post, near, progress)
    const size = 3 + Math.round(progress * 6)
    const right = between(post, near, progress) - 2
    const middle = (size - 1) / 2
    const tall = Math.min(size, 3 + Math.round(progress * 2))
    for (let dy = 0; dy < tall; dy++) {
      const isEnd = dy === 0 || dy === tall - 1
      for (let dx = isEnd ? 1 : 0; dx < size - (isEnd ? 1 : 0); dx++) {
        // A mark that goes round with it.
        const isMark = dx === Math.round(middle + Math.cos(t / 2) * middle * 0.6) && dy === Math.round((tall - 1) / 2 - Math.sin(t / 2))
        dot(right - size + 1 + dx, height - tall + dy, isMark ? 'L' : 'W')
      }
    }
    return
  }

  const parts = [
    { art: CHEST, row: HAT.length + HEAD.length, at: 42 },
    { art: HEAD, row: HAT.length, at: 53 },
    { art: HAT, row: 0, at: 64 },
  ]
  stamp(BASE, LEFT, height - BASE.length)
  let lift = 0
  for (const { art, row, at } of parts) {
    const progress = (t - at) / 9
    if (progress < 0) continue
    const top = topOf(stage) + row
    if (progress < 1) {
      lift = Math.round(Math.sin(progress * Math.PI) * 2)
      stamp(art, between(near, LEFT, progress), Math.max(0, between(height - SPRITE_HEIGHT - 2, top, progress) - Math.round(Math.sin(progress * Math.PI) * 3)))
    } else stamp(art, LEFT, top)
  }
  pose('idle', 0, near, { lift })
  if (t >= 74) stamp(HEART, near + SPRITE_WIDTH + 2, 9 - Math.floor((t - 74) / 3))
}

export function playInSnow (stage: Stage, name: PetName, draw: (stage: Stage) => void) {
  const { t, x, columns } = stage
  const post = columns - SPRITE_WIDTH
  const near = Math.min(NEAR, post)
  const pose: Scene['pose'] = (act, frame, at, { isFacingLeft = true, isMoving = false, lift = 0 } = {}) => {
    const raised = through(stage, (px, py, color) => stage.dot(px, py - lift, color))
    draw({ ...raised, act, t: frame, x: at, isFacingLeft, isMoving })
  }
  const walk: Scene['walk'] = (from, to, progress) => {
    const isMoving = from !== to && progress < 1
    pose(isMoving ? 'walk' : 'idle', isMoving ? t : 0, between(from, to, progress), { isFacingLeft: to <= from, isMoving })
  }
  const scene: Scene = { stage, t: t - ENDS, near, post, pose, walk }
  const { play, endsAt } = ENDINGS[name]

  snow(stage)
  if (t < ENDS) build(scene)
  else if (t < LEAVES) play(scene)
  else walk(endsAt(near), x, (t - LEAVES) / 20)
}
