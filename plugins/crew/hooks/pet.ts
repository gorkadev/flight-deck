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
  random: () => number
}

/** A step of the animation; the rates below are in these. */
export const FRAME_MS = 100
export const REGION_COLUMNS = 34
export const REGION_ROWS = 8
export const SLEEP_AFTER = 1800
/** A minute after Claude is done, it is your turn, and he lets you know. */
export const WAIT_AFTER = 600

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

/** Acts he leaves to step aside from text; a short trick is played out where he stands. */
const SETTLED: readonly Act[] = ['idle', 'sleep', 'type', 'coffee', 'full', 'wait']
/** What he gets up to with nothing to do. */
const IDLE_TRICKS: readonly Act[] = ['walk', 'walk', 'slide', 'fly', 'dance', 'idle', 'idle']
const CLICK_TRICKS: readonly Trick[] = ['love', 'fly', 'dance', 'slide']

export function createPet (columns: number, lastCue: number, random: () => number = Math.random): Pet {
  const x = Math.max(0, columns - SPRITE_WIDTH - 2)
  return { act: 'idle', t: 0, x, from: x, to: x, isFacingLeft: true, quiet: 0, lastCue, random }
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

/** Moves him on by one frame. */
export function step (pet: Pet, props: PetProps, columns: number, rows: number, taken: readonly Taken[]) {
  pet.t += 1
  pet.quiet = props.isWorking ? 0 : pet.quiet + 1
  pet.x = Math.min(pet.x, Math.max(0, columns - widthOf(pet.act)))

  const { cue } = props
  if (cue !== null && cue.id !== pet.lastCue) {
    pet.lastCue = cue.id
    pet.quiet = cue.trick === 'sleep' ? SLEEP_AFTER : 0
    return start(pet, cue.trick, columns)
  }

  // A walk is let finish: it may be the one that gets him out of the way of some text.
  if (props.isWorking && (pet.act === 'idle' || pet.act === 'sleep')) return start(pet, 'type', columns)

  if (isTravelling(pet)) {
    const progress = Math.min(1, pet.t / Math.max(1, lengthOf(pet) - (pet.act === 'slide' ? 8 : 0)))
    pet.x = Math.round(pet.from + (pet.to - pet.from) * progress)
  } else if (SETTLED.includes(pet.act) && isCovered(pet.x, rows, taken)) {
    const spot = findFreeSpot(pet.x, columns, rows, taken)
    if (spot !== undefined && spot !== pet.x) return start(pet, 'walk', columns, spot)
  }

  if (pet.t >= lengthOf(pet)) start(pet, choose(pet, props), columns)
}

/** Someone poked him. */
export function poke (pet: Pet, columns: number) {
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
  return grid
}
