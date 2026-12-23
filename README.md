# flight-deck

Instruments for the [Claude Code](https://claude.com/claude-code) cockpit: small mods that keep the
things you need in view, right beside the prompt.

Mods, one per folder in [`plugins/`](plugins):

| Mod | What it does | Folder |
| --- | --- | --- |
| **Waypoint** | Where you are: the git branch above the prompt, and whether this is the original checkout or a worktree. | [`plugins/waypoint/`](plugins/waypoint) |
| **Wingman** | A pixel-art pet that lives above the prompt and reacts to what Claude is doing. | [`plugins/wingman/`](plugins/wingman) |

## Install

Add the marketplace once, then install the mods you want. At the prompt of a terminal session:

```text
/plugin marketplace add gorkadev/flight-deck
/plugin install waypoint@flight-deck
/plugin install wingman@flight-deck
```

From a shell:

```bash
claude plugin marketplace add gorkadev/flight-deck
claude plugin install waypoint@flight-deck
claude plugin install wingman@flight-deck
```

In the desktop app, click **+** next to the prompt box, then **Plugins**, **Add marketplace** with
`gorkadev/flight-deck`, then **Add plugin**.

To get new versions on their own, turn on auto-update: `/plugin` → **Marketplaces** → **flight-deck**
→ **Enable auto-update**.

## Waypoint

Know where you are before you type. Waypoint shows the current git branch above the prompt, and
whether this is the original checkout or a linked worktree.

```
⎇ master · original
⎇ feat/login · worktree
⎇ abc1234 (detached) · original
```

The worktree tag turns green, so working in the wrong place is hard to miss. The row follows branch
changes on its own and stays out of the way outside a git repository.

### Where it shows

The row above the prompt is drawn in the terminal and in local desktop sessions. Other surfaces do
not draw it.

### Sharing a row with context-meter

Waypoint works on its own. With
[context-meter](https://github.com/midudev/better-claude) installed, it sits on the same row
instead of adding one of its own, whichever was installed first:

```
⎇ master · original                                    context 20%
```

When the terminal is too narrow for both, each keeps its own row.

## Wingman

A pixel-art pet that stands right above the prompt. Pick yours, and it is remembered:

- `/wingman penguin`: an aviator who swears he can fly.
- `/wingman slash`: a card on legs, a nod to shadcn/ui. It builds itself while Claude works, loses its
  border when something fails and sleeps as a skeleton.
- `/wingman ducky`: a rubber duck. No legs, no wings, no intention of helping: it listens to your bug
  while Claude works, bathes in your coffee and stares at you.
- `/wingman boo`: the ghost of deleted code. It eats dead code, coffee goes right through it, and it is
  the only one that can really fly.

They all react to the same things, each in its own way:

| When | Your pet |
| --- | --- |
| Claude is working | gets to work, with coffee breaks |
| A turn ends | hops; after 20 seconds or more, it is a party |
| A tool or the turn fails | gets a fright |
| Tests pass | takes the credit |
| The context is 75% full or more | gets overwhelmed, until there is room again |
| Nothing is going on | wanders, slides, dances and tries to fly |
| A minute goes by without your answer | gets impatient |
| Three quiet minutes go by | falls asleep |
| You click it | shows off |
| You are in a git worktree | wears a hard hat |

It takes no rows from the session and never covers text: it steps aside, or stays behind it. It rests
while the window is out of focus and holds still if you asked for reduced motion.

Ask for a trick with `/wingman <trick>`: `walk`, `slide`, `fly`, `dance`, `type`, `coffee`,
`celebrate`, `hop`, `oops`, `love`, `sleep`, `pass`, `full` or `wait`. It never calls the model.

Tests count as passed when a known test runner says so in its output, not by its exit code alone.

It is drawn in the terminal's fullscreen layout, where there is room for it.

To add a pet, register it in [`characters.ts`](plugins/wingman/hooks/characters.ts). With arms and legs,
its art is enough: it moves like the penguin. To act in its own way, it draws its own frames, as
[`slash.ts`](plugins/wingman/hooks/slash.ts) and [`ducky.ts`](plugins/wingman/hooks/ducky.ts) do.

## Development

```bash
claude plugin test plugins/waypoint
claude plugin validate plugins/waypoint
claude --plugin-dir plugins/wingman   # try a mod live; it reloads as you edit
```

## License

[MIT](LICENSE)
