import type { ClientModule, ClientSurface, RenderNode } from 'claude-code'

import type { PetProps } from '../types'
import { createPet, draw, FRAME_MS, poke, REGION_COLUMNS, REGION_ROWS, step } from './pet'
import type { Pet } from './pet'
import type { Grid } from './stage'
import { PALETTE } from './sprites'

type Live = { pet: Pet; props: PetProps; shown: string }

const lives = new WeakMap<object, Live>()

type Run = { text: string; color?: string; backgroundColor?: string }

/** The text beneath shows through a plain space, and not through this one. */
const OPAQUE = '\u00a0'

/** Two pixels to a cell. He covers the text beneath, his gaps and a cell of air at each side included. */
export function toRuns (grid: Grid): Run[][] {
  const lines: Run[][] = []
  for (let y = 0; y < grid.length; y += 2) {
    const runs: Run[] = []
    const isDrawn = (x: number) => (grid[y]![x] ?? grid[y + 1]![x]) !== undefined
    grid[y]!.forEach((upper, x) => {
      const top = upper === undefined ? undefined : PALETTE[upper]
      const under = grid[y + 1]![x]
      const bottom = under === undefined ? undefined : PALETTE[under]

      const isBeside = isDrawn(x - 1) || isDrawn(x + 1)
      const isGap = isDrawn(x - 2) && isDrawn(x + 2)
      let cell: Run = { text: isBeside || isGap ? OPAQUE : ' ' }
      if (top !== undefined && top === bottom) cell = { text: '█', color: top }
      else if (top !== undefined) cell = { text: '▀', color: top, backgroundColor: bottom }
      else if (bottom !== undefined) cell = { text: '▄', color: bottom }

      const last = runs.at(-1)
      if (last !== undefined && last.color === cell.color && last.backgroundColor === cell.backgroundColor) last.text += cell.text
      else runs.push(cell)
    })
    lines.push(runs)
  }
  return lines
}

function sizeOf (surface: ClientSurface<number>) {
  return { columns: surface.columns || REGION_COLUMNS, rows: surface.rows || REGION_ROWS }
}

function frameOf (live: Live, surface: ClientSurface<number>) {
  const { columns, rows } = sizeOf(surface)
  return toRuns(draw(live.pet, live.props, columns, rows))
}

function begin (props: PetProps, surface: ClientSurface<number>): Live {
  // A cue from before he was drawn is old news.
  const live: Live = { pet: createPet(sizeOf(surface).columns, props.cue?.id ?? 0), props, shown: '' }
  lives.set(surface, live)

  let frame = 0
  surface.every(FRAME_MS, () => {
    // Nobody is looking, or they asked for stillness: he waits, and reacts once they are back.
    if (!surface.isWindowFocused || surface.isMotionReduced) return
    const { columns, rows } = sizeOf(surface)
    step(live.pet, live.props, columns, rows, surface.beneath)
    if (JSON.stringify(frameOf(live, surface)) !== live.shown) surface.setState(++frame)
  })
  surface.onPointer(e => {
    const { columns, rows } = sizeOf(surface)
    const isOnHim = e.x >= live.pet.x && e.x < live.pet.x + 11 && e.y >= rows - 6
    if (e.type === 'down' && isOnHim) poke(live.pet, columns)
  })
  return live
}

const Crew: ClientModule<PetProps, number> = (props, surface) => {
  const live = lives.get(surface) ?? begin(props, surface)
  live.props = props

  const { Box, Text } = surface.elements
  const lines = frameOf(live, surface)
  live.shown = JSON.stringify(lines)
  const children: RenderNode[] = lines.map(runs => (
    <Box>
      {runs.map(({ text, ...style }) => <Text {...style}>{text}</Text>)}
    </Box>
  ))
  return <Box flexDirection="column">{children}</Box>
}

export default Crew
