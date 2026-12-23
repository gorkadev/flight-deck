import type { Act, Pet } from './pet'
import { SPRITE_WIDTH } from './sprites'

/** Pixels by row; undefined is see-through. */
export type Grid = (string | undefined)[][]

/** One frame for a character to draw itself on, with what it is doing. */
export type Stage = {
  act: Act
  /** Frames into the act. */
  t: number
  /** Left edge of the character. */
  x: number
  isFacingLeft: boolean
  /** On its way somewhere, in a walk or a slide, or carried there. */
  isMoving: boolean
  /** Only the top of the character will show. */
  isDucked: boolean
  isWorktree: boolean
  columns: number
  height: number
  dot: (x: number, y: number, color: string) => void
  stamp: (art: readonly string[], x: number, y: number, isMirrored?: boolean) => void
}

type Dot = Stage['dot']

function stampWith (dot: Dot): Stage['stamp'] {
  return (art, x, y, isMirrored = false) => {
    art.forEach((line, dy) => {
      const cells = isMirrored ? [...line].reverse() : [...line]
      cells.forEach((color, dx) => { if (color !== '.') dot(x + dx, y + dy, color) })
    })
  }
}

/** The same stage with every pixel going through `dot`, to recolor, move or collect what is drawn. */
export function through (stage: Stage, dot: Dot): Stage {
  return { ...stage, dot, stamp: stampWith(dot) }
}

/** Where something that wide fits beside the character: on its right if there is room. */
export function besideOf ({ x, columns }: Stage, width: number) {
  const isOnRight = x + SPRITE_WIDTH + 1 + width <= columns
  return { isOnRight, left: isOnRight ? x + SPRITE_WIDTH + 1 : x - 1 - width }
}

export function createStage (pet: Pet, isWorktree: boolean, columns: number, height: number): { grid: Grid; stage: Stage } {
  const grid: Grid = Array.from({ length: height }, () => Array<string | undefined>(columns).fill(undefined))
  const dot = (x: number, y: number, color: string) => {
    const row = grid[Math.round(y)]
    if (row !== undefined && x >= 0 && x < columns) row[Math.round(x)] = color
  }
  const { act, t, x, isFacingLeft } = pet
  return { grid, stage: { act, t, x, isFacingLeft, isMoving: pet.isHeld || pet.x !== pet.to, isDucked: pet.depth > 0, isWorktree, columns, height, dot, stamp: stampWith(dot) } }
}
