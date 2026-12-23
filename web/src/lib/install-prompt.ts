export const MODS = ["crew", "waypoint"] as const
export type Mod = (typeof MODS)[number]

/** The readme shows it too, for both mods. */
export function promptFor(mods: readonly Mod[]) {
  return `Install ${mods.join(" and ")} for Claude Code, from the flight-deck marketplace (github.com/gorkadev/flight-deck). Run:

claude plugin marketplace add gorkadev/flight-deck
${mods.map((mod) => `claude plugin install ${mod}@flight-deck`).join("\n")}

When it is done, tell me to start a new session to see it, and that /plugin → Marketplaces → flight-deck → Enable auto-update keeps it up to date.`
}
