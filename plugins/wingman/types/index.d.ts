export type Trick =
  | 'walk' | 'slide' | 'fly' | 'dance' | 'type' | 'coffee' | 'celebrate' | 'hop' | 'oops' | 'love' | 'sleep'

export type PetName = 'penguin' | 'slash' | 'ducky'

/** One thing that just happened; a new `id` is what makes the pet react. */
export type Cue = { id: number; trick: Trick }

export type PetProps = { pet: PetName; isWorking: boolean; isWorktree: boolean; cue: Cue | null }

declare module 'claude-code' {
  interface PluginState {
    'wingman': { cue: Cue | null; isWorktree: boolean; pet: PetName }
  }
}
