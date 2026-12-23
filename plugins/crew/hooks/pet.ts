import type { PetProps, Trick } from '../types'
import { CHARACTERS } from './characters'
import { playInSnow } from './snowman'
import { SLIDE_WIDTH, SPRITE_HEIGHT, SPRITE_WIDTH } from './sprites'
import { createStage } from './stage'
import type { Grid } from './stage'

/** What he can be doing: the tricks, and standing about. */
export type Act = Trick | 'idle'

/** A rectangle of cells he may not paint over. */
export type Taken = { x: number; y: number; columns: number; rows: number }

export type Pet = {
  act: Act
  /** Frames into the act. */
  t: number
  /** Left edge of the sprite, in pixels; `from` and `to` are the ends of a walk or a slide. */
  x: number
  from: number
  to: number
  isFacingLeft: boolean
  /** Frames since anything happened; enough of them and he nods off. */
  quiet: number
  lastCue: number
  /** What you told him by clicking or asking; on `auto`, he ducks and rises by himself. */
  wish: 'auto' | 'up' | 'down'
  /** Ducked, with only his head out, and how many pixels he has sunk so far. */
  isDown: boolean
  depth: number
  /** Whether he is over some text, and for how many frames that has not changed. */
  isOverText: boolean
  held: number
  /** Picked up, on the end of the pointer. */
  isHeld: boolean
  /** Frames left for a second click to make it a double one. */
  clickLeft: number
  random: () => number
}

/** A step of the animation; the rates below are in these. */
export const FRAME_MS = 100
export const REGION_COLUMNS = 34
export const REGION_ROWS = 8
export const SLEEP_AFTER = 1800
/** A minute after Claude is done, it is your turn, and he lets you know. */
export const WAIT_AFTER = 600

/** Pixels left of him when ducked, whoever he is: two rows. */
const PEEK = 4
const DUCK_DEPTH = SPRITE_HEIGHT - PEEK
const DUCK_STEP = 2
/** Long enough for text that is only passing by. */
const DUCK_AFTER = 20
const RISE_AFTER = 10
const DOUBLE_CLICK_FRAMES = 4

const LENGTH: Record<Exclude<Act, 'walk' | 'slide'>, number> = {
  idle: 40,
  fly: 46,
  dance: 48,
  type: 90,
  coffee: 34,
  celebrate: 44,
  hop: 12,
  oops: 26,
  love: 22,
  sleep: 60,
  pass: 34,
  full: 64,
  wait: 40,
  secret: 190,
  snowman: 200,
}

/** Per choice of what to do next while idle: now and then, and never on demand. */
const SECRET_ODDS = 0.01
const SNOWMAN_ODDS = 0.02

/** Acts he leaves at once to step aside from text; the others get `DUCK_AFTER` frames, enough for a short trick. */
const SETTLED: readonly Act[] = ['idle', 'sleep', 'type', 'coffee', 'full', 'wait']
/** What he gets up to with nothing to do. */
const IDLE_TRICKS: readonly Act[] = ['walk', 'walk', 'slide', 'fly', 'dance', 'idle', 'idle']
const CLICK_TRICKS: readonly Trick[] = ['love', 'fly', 'dance', 'slide']

export function createPet (columns: number, lastCue: number, random: () => number = Math.random): Pet {
  const x = Math.max(0, columns - SPRITE_WIDTH - 2)
  return {
    act: 'idle', t: 0, x, from: x, to: x, isFacingLeft: true, quiet: 0, lastCue,
    wish: 'auto', isDown: false, depth: 0, isOverText: false, held: 0, isHeld: false, clickLeft: 0, random,
  }
}

function pick<T> (random: () => number, items: readonly T[]): T {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))]!
}

const widthOf = (act: Act) => (act === 'slide' ? SLIDE_WIDTH : SPRITE_WIDTH)

/** Whether text sits where he would stand. */
function isCovered (x: number, rows: number, taken: readonly Taken[]) {
  const top = rows - SPRITE_HEIGHT / 2
  return taken.some(r => r.x < x + SPRITE_WIDTH && r.x + r.columns > x && r.y < rows && r.y + r.rows > top)
}

/** The nearest place with nothing written behind him; undefined when there is none. */
function findFreeSpot (x: number, columns: number, rows: number, taken: readonly Taken[]) {
  const last = columns - SPRITE_WIDTH
  for (let step = 0; step <= last; step++) {
    for (const spot of [x + step, x - step]) {
      if (spot >= 0 && spot <= last && !isCovered(spot, rows, taken)) return spot
    }
  }
  return undefined
}

export function start (pet: Pet, act: Act, columns: number, to?: number) {
  pet.act = act
  pet.t = 0
  pet.from = pet.x
  pet.to = pet.x
  if (act !== 'walk' && act !== 'slide') return

  const last = Math.max(0, columns - widthOf(act))
  // Somewhere far enough to be worth the trip: the other half of the ledge.
  const far = pet.x > last / 2 ? pet.random() * (last / 3) : last - pet.random() * (last / 3)
  pet.to = Math.round(Math.min(last, Math.max(0, to ?? far)))
  if (pet.to !== pet.x) pet.isFacingLeft = pet.to < pet.x
}

const isTravelling = (pet: Pet) => pet.act === 'walk' || pet.act === 'slide'

function lengthOf (pet: Pet) {
  const distance = Math.abs(pet.to - pet.from)
  if (pet.act === 'walk') return distance * 2
  if (pet.act === 'slide') return distance + 8
  return LENGTH[pet.act as keyof typeof LENGTH]
}

/** What comes after an act that ended. */
function choose (pet: Pet, props: PetProps): Act {
  if (props.isWorking) return pet.act === 'type' && pet.random() < 0.35 ? 'coffee' : 'type'
  if (pet.quiet > SLEEP_AFTER) return 'sleep'
  if (pet.act === 'idle' && pet.random() < SECRET_ODDS) return 'secret'
  if (props.isChristmas && pet.act === 'idle' && pet.random() < SNOWMAN_ODDS) return 'snowman'
  if (props.isCrowded && pet.act !== 'full' && pet.random() < 0.6) return 'full'
  // With no cue nothing has happened yet, so nobody is waiting for you.
  if (props.cue !== null && pet.quiet > WAIT_AFTER && pet.act !== 'wait' && pet.random() < 0.6) return 'wait'
  return pet.act === 'idle' ? pick(pet.random, IDLE_TRICKS) : 'idle'
}

/** Decides whether he stands or ducks, once a frame; `isStill` skips the way there. */
export function settle (pet: Pet, columns: number, rows: number, taken: readonly Taken[], isStill = false) {
  if (pet.clickLeft > 0 && --pet.clickLeft === 0) pet.wish = pet.isDown ? 'up' : 'down'

  const isOverText = isCovered(pet.x, rows, taken)
  pet.held = isOverText === pet.isOverText ? pet.held + 1 : 0
  pet.isOverText = isOverText

  if (pet.isHeld) {
    pet.held = 0
    pet.isDown = false
  } else if (pet.wish !== 'auto') pet.isDown = pet.wish === 'down'
  else if (isOverText && pet.held >= DUCK_AFTER && findFreeSpot(pet.x, columns, rows, taken) === undefined) pet.isDown = true
  else if (!isOverText && pet.held >= RISE_AFTER) pet.isDown = false
  // Kept up over this text only; the next one is a new matter.
  if (pet.wish === 'up' && !isOverText) pet.wish = 'auto'

  if (pet.isDown && pet.act !== 'idle' && pet.act !== 'walk') start(pet, 'idle', columns)
  const goal = pet.isDown ? DUCK_DEPTH : 0
  pet.depth = isStill ? goal : pet.depth + Math.max(-DUCK_STEP, Math.min(DUCK_STEP, goal - pet.depth))
}

/** Moves him on by one frame. */
export function step (pet: Pet, props: PetProps, columns: number, rows: number, taken: readonly Taken[]) {
  pet.t += 1
  pet.quiet = props.isWorking ? 0 : pet.quiet + 1
  pet.x = Math.min(pet.x, Math.max(0, columns - widthOf(pet.act)))

  settle(pet, columns, rows, taken)
  if (pet.isHeld) return

  const { cue } = props
  if (cue !== null && cue.id !== pet.lastCue) {
    pet.lastCue = cue.id
    pet.quiet = cue.trick === 'sleep' ? SLEEP_AFTER : 0
    if (cue.isAsked) rise(pet)
    if (!pet.isDown) return start(pet, cue.trick, columns)
  }

  // A walk is let finish: it may be the one that gets him out of the way of some text.
  if (props.isWorking && !pet.isDown && (pet.act === 'idle' || pet.act === 'sleep')) return start(pet, 'type', columns)

  if (isTravelling(pet)) {
    const progress = Math.min(1, pet.t / Math.max(1, lengthOf(pet) - (pet.act === 'slide' ? 8 : 0)))
    pet.x = Math.round(pet.from + (pet.to - pet.from) * progress)
  } else if (pet.isOverText && (SETTLED.includes(pet.act) || (pet.held >= DUCK_AFTER && pet.wish !== 'up'))) {
    const spot = findFreeSpot(pet.x, columns, rows, taken)
    if (spot !== undefined && spot !== pet.x) return start(pet, 'walk', columns, spot)
  }

  if (pet.t >= lengthOf(pet)) start(pet, pet.isDown ? 'idle' : choose(pet, props), columns)
}

function rise (pet: Pet) {
  pet.wish = 'up'
  pet.isDown = false
}

/** Whether that cell of the region is on what shows of him. */
export function isOnPet (pet: Pet, x: number, y: number, rows: number) {
  return x >= pet.x && x < pet.x + SPRITE_WIDTH && y >= rows - (SPRITE_HEIGHT - pet.depth) / 2
}

/** Someone clicked him: once to duck or come back, twice for a trick. */
export function press (pet: Pet, columns: number) {
  if (pet.clickLeft === 0) {
    pet.clickLeft = DOUBLE_CLICK_FRAMES
    return
  }
  pet.clickLeft = 0
  rise(pet)
  poke(pet, columns)
}

/** Carried along the ledge: his legs keep going, and he goes nowhere by himself. */
export function carry (pet: Pet, x: number, columns: number) {
  if (!pet.isHeld) {
    pet.isHeld = true
    pet.act = 'walk'
    pet.t = 0
  }
  const next = Math.max(0, Math.min(columns - SPRITE_WIDTH, x))
  if (next !== pet.x) pet.isFacingLeft = next < pet.x
  pet.x = next
}

export function drop (pet: Pet, columns: number) {
  pet.isHeld = false
  pet.clickLeft = 0
  pet.quiet = 0
  start(pet, 'idle', columns)
}

function poke (pet: Pet, columns: number) {
  const isAsleep = pet.act === 'sleep'
  pet.quiet = 0
  start(pet, isAsleep ? 'oops' : pick(pet.random, CLICK_TRICKS), columns)
}

/** One frame, as pixels: `rows` cells high, so twice as many pixels. */
export function draw (pet: Pet, props: PetProps, columns: number, rows: number): Grid {
  const { grid, stage } = createStage(pet, props.isWorktree, columns, rows * 2)
  const character = CHARACTERS[props.pet]
  if (pet.act === 'snowman') playInSnow(stage, props.pet, character)
  else character(stage)
  if (pet.depth === 0) return grid
  // He sinks behind the prompt: what goes past the last row is not seen. Not all are as tall, nor keep
  // still, so how far is counted from the top of what is drawn.
  const height = grid.length - grid.findIndex(row => row.some(pixel => pixel !== undefined))
  const sunk = Math.max(0, Math.round((height - PEEK) * pet.depth / DUCK_DEPTH))
  const above: Grid = Array.from({ length: sunk }, () => Array<string | undefined>(columns).fill(undefined))
  return [...above, ...grid.slice(0, grid.length - sunk)]
}
