import type { PetName } from '../types'
import { drawBoo } from './boo'
import { drawDucky } from './ducky'
import { drawPenguin, PENGUIN } from './penguin'
import { drawSlash, SLASH } from './slash'
import type { Stage } from './stage'

/**
 * How a character acts out a frame. `pet.ts` decides what happens, when and for how long; how it looks
 * is up to each character. Standing, it is `SPRITE_WIDTH` wide; sliding, `SLIDE_WIDTH`.
 */
export type Character = (stage: Stage) => void

/** The ones that share a body. */
export const BODIES = { penguin: PENGUIN, slash: SLASH }

export const CHARACTERS: Record<PetName, Character> = {
  penguin: drawPenguin,
  slash: drawSlash,
  ducky: drawDucky,
  boo: drawBoo,
}

export const PET_NAMES = Object.keys(CHARACTERS) as PetName[]
