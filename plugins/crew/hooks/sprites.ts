/** Pixel art: one character is one pixel, a dot is see-through. Two pixels stack in a terminal cell. */
export const PALETTE: Record<string, string> = {
  B: '#5b8def', // feathers
  D: '#3f68c4', // feathers in shade
  W: '#f7f9ff', // belly, eyes
  K: '#1b1d2e', // pupils
  O: '#ffa62b', // beak, feet
  R: '#ff4f64', // scarf, hearts
  H: '#a9683c', // leather helmet
  G: '#ffd35c', // goggle frames
  C: '#8ff0ff', // goggle lenses
  Y: '#ffd000', // hard hat
  L: '#aeb6c8', // laptop
  M: '#6f7890', // laptop in shade
  P: '#ff8ad8', // confetti
  N: '#6ee787', // code, confetti
  S: '#d6dcec', // steam, z
  E: '#e4e4e7', // card feet, hands
  X: '#18181b', // card
  I: '#38bdf8', // card button
  U: '#ffd83d', // rubber
  V: '#eda71c', // rubber in shade
  J: '#ff7424', // rubber beak
  F: '#cfc4ff', // ghost
  T: '#9d8bef', // ghost in shade
  A: '#a1a1aa', // card edge, arms
  Q: '#52525b', // blueprint, skeleton, track
}

export const SPRITE_WIDTH = 11
export const SPRITE_HEIGHT = 12
/** On his belly he is longer than he is wide. */
export const SLIDE_WIDTH = 14

export const HARD_HAT = [
  '....YYY....',
  '..YYYWYYY..',
  'YYYYYYYYYYY',
]

/** Seen from behind, open on his lap. */
export const LAPTOP = [
  '.MLLLLLLLM.',
  '.MLLLWLLLM.',
  '.MLLLLLLLM.',
  'MMMMMMMMMMM',
]

export const HEART = ['R.R', 'RRR', '.R.']
export const Z = ['SSSS', '..S.', '.S..', 'SSSS']
export const BANG = ['G', 'G', 'G', '.', 'G']
export const CHECK = ['......N', '.....NN', 'N...NN.', 'NN.NN..', '.NNN...']
export const QUESTION = ['GG.', '..G', '.G.', '...', '.G.']
export const NOTE = ['.PP', '.P.', 'PP.']
export const STAR = ['.G.', 'GGG', '.G.']
export const CUP = ['WWW.', 'WWWS', 'WWW.']
