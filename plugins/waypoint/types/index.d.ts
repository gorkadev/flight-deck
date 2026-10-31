export type Place = { branch: string; isWorktree: boolean } | null

declare module 'claude-code' {
  interface PluginState {
    'waypoint': { place: Place }
  }
}
