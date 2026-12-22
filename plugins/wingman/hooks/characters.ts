import type { PetName } from '../types'
import { drawDucky } from './ducky'
import { drawSlash, SLASH } from './slash'
import type { Stage } from './stage'
import { drawUpright } from './upright'
import type { UprightArt } from './upright'

/**
 * How a character acts out a frame. `pet.ts` decides what happens, when and for how long; how it looks
 * is up to each character. Standing, it is `SPRITE_WIDTH` wide; sliding, `SLIDE_WIDTH`.
 */
export type Character = (stage: Stage) => void

const penguin: UprightArt = {
  hat: [
    '...HHHHH...',
    '..HHHHHHH..',
    '.HGCCGCCGH.',
  ],
  flyingHat: [
    '...HHHHH...',
    '..HHHHHHH..',
    '.HHHHHHHHH.',
  ],
  eyes: {
    open: ['.BWWWBWWWB.', '.BWWWBWWWB.', '.BWWWOWWWB.'],
    shut: ['.BBBBBBBBB.', '.BBBBBBBBB.', '.BKKKOKKKB.'],
    happy: ['.BWWWBWWWB.', '.BWKWBWKWB.', '.BKWKOKWKB.'],
    goggles: ['.GGGGGGGGG.', '.GCCCGCCCG.', '.GGGGOGGGG.'],
  },
  pupil: { color: 'K', height: 1 },
  torso: [
    '.BBBOOOBBB.',
    '..RRRRRRR..',
    '.BBWWWWWBD.',
    '.BWWWWWWWD.',
    '.BWWWWWWWD.',
  ],
  feet: {
    stand: '..OOO.OOO..',
    left: '..OOO......',
    right: '......OOO..',
    none: '...BDDDB...',
  },
  sliding: [
    '........HHHH..',
    '.......HHHHHH.',
    '..BBBBBHGCCG..',
    '.BBBBBRBBWKWB.',
    'OBDDDBRBBWWOOO',
    'OWWWWWRWBBBB..',
  ],
  limbs: 'D',
  hands: 'B',
  scarf: 'R',
}

/** The ones that share a body. */
export const BODIES = { penguin, slash: SLASH }

export const CHARACTERS: Record<PetName, Character> = {
  penguin: stage => drawUpright(penguin, stage),
  slash: drawSlash,
  ducky: drawDucky,
}

export const PET_NAMES = Object.keys(CHARACTERS) as PetName[]
