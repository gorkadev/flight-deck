export type Trick =
  | 'walk' | 'slide' | 'fly' | 'dance' | 'type' | 'coffee' | 'celebrate' | 'hop' | 'oops' | 'love' | 'sleep'
  | 'pass' | 'full' | 'wait' | 'secret' | 'snowman'

export type PetName = 'penguin' | 'slash' | 'ducky' | 'boo'

/** One thing that just happened; a new `id` is what makes the pet react. */
export type Cue = {
  id: number
  trick: Trick
  /** Someone asked for it, so it is worth coming up for. */
  isAsked?: boolean
  /** It is what brought the pet back after `/crew hide`. */
  isEntrance?: boolean
}

export type PetProps = {
  pet: PetName
  isWorking: boolean
  isWorktree: boolean
  isCrowded: boolean
  isChristmas: boolean
  cue: Cue | null
}

declare module 'claude-code' {
  interface PluginState {
    'crew': { cue: Cue | null; isWorktree: boolean; isCrowded: boolean; isHidden: boolean; pet: PetName }
  }
}
