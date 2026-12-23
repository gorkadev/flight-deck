import { SPRITE_HEIGHT } from './sprites'
import type { Stage } from './stage'
import { drawBody, drawUpright } from './upright'
import type { UprightArt } from './upright'

/** An aviator who swears he can fly. */
export const PENGUIN: UprightArt = {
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

/** Him at the controls, facing right. */
const PLANE = [
  '......HHHH........',
  '.....HGCCGC.......',
  'RR...BWWKOO.......',
  'RRR..BRRRBB.......',
  'RRRRRRRRRRRRRRR.L.',
  'RRRRRRWWWWRRRRRRL.',
  '.RRRRLLLLLLLRRRRL.',
  '...RRRRRRRRRRR..L.',
  '.......M...M......',
  '......MM..MM......',
]
const PLANE_WIDTH = PLANE[0]!.length
const PARACHUTE = [
  '...RRRWWWRRR...',
  '.RRRRWWWWWRRRR.',
  'RRRRRWWWWWRRRRR',
  'L..L.......L..L',
  '.L..L.....L..L.',
  '..LL.......LL..',
]

function flyPlane (stage: Stage, progress: number, isFacingLeft: boolean) {
  const { t, columns, dot, stamp } = stage
  const travelled = progress * (columns + PLANE_WIDTH)
  const x = Math.round(isFacingLeft ? columns - travelled : travelled - PLANE_WIDTH)
  const y = 2 + Math.round(Math.sin(t / 5) * 1.5)
  // The propeller, one frame long and the next short.
  const spinning = PLANE.map((line, row) => (t % 2 === 0 && (row === 4 || row === 7) ? line.replace(/L\.$/, '..') : line))
  // Out on his belly, back on his back.
  stamp(isFacingLeft ? spinning : [...spinning].reverse(), x, y, isFacingLeft)
  for (let i = 1; i < 9; i++) {
    const behind = isFacingLeft ? x + PLANE_WIDTH + i * 2 : x - i * 2
    dot(behind, y + 5 + Math.round(Math.sin((t - i * 2) / 5)), i % 2 === 0 ? 'S' : 'L')
  }
}

/** He can fly. He was only missing the plane. */
function takeOff (stage: Stage) {
  const { t, x, columns, height, stamp } = stage
  if (t < 16) return drawBody(PENGUIN, stage, { eyes: 'goggles', wings: t % 4 < 2 ? 'up' : 'out', lift: t % 4 < 2 ? 1 : 0 })
  if (t < 36) {
    const isLeft = Math.floor(t / 2) % 2 === 0
    const away = Math.round((t - 16) / 20 * (columns + 2 - x))
    return drawBody(PENGUIN, stage, { eyes: 'goggles', sway: away, feet: isLeft ? 'left' : 'right', wings: isLeft ? 'out' : 'down' })
  }
  if (t < 46) return
  if (t < 88) return flyPlane(stage, (t - 46) / 42, true)
  if (t < 96) return
  if (t < 138) return flyPlane(stage, (t - 96) / 42, false)

  const lift = Math.max(0, Math.round((160 - t) * 0.7))
  drawBody(PENGUIN, stage, lift > 0
    ? { eyes: 'goggles', wings: 'up', feet: 'none', lift, sway: Math.round(Math.sin(t / 4)) }
    : { eyes: t < 174 ? 'shut' : 'happy', wings: t < 174 ? 'down' : 'out', squash: t < 163 })
  // The parachute lands after him, and on him.
  const drop = lift > 0 ? -lift - 4 : Math.min(7, t - 164)
  if (t < 174) stamp(lift > 0 ? PARACHUTE : PARACHUTE.slice(0, 3), x - 2, height - SPRITE_HEIGHT + drop)
}

export function drawPenguin (stage: Stage) {
  if (stage.act === 'secret') takeOff(stage)
  else drawUpright(PENGUIN, stage)
}
