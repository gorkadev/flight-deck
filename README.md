![flight-deck: small mods for Claude Code, right above your prompt](.github/banner.svg)

**[Try them in your browser](https://gorkadev.com/flight-deck)**

## Install

Paste this into Claude Code:

```text
Install crew and waypoint for Claude Code, from the flight-deck marketplace (github.com/gorkadev/flight-deck). Run:

claude plugin marketplace add gorkadev/flight-deck
claude plugin install crew@flight-deck
claude plugin install waypoint@flight-deck

When it is done, tell me to start a new session to see it, and that /plugin → Marketplaces → flight-deck → Enable auto-update keeps it up to date.
```

<details>
<summary>Or do it yourself</summary>

At the prompt of a terminal session:

```text
/plugin marketplace add gorkadev/flight-deck
/plugin install crew@flight-deck
/plugin install waypoint@flight-deck
```

In the desktop app: **+** next to the prompt box, **Plugins**, **Add marketplace** with
`gorkadev/flight-deck`, then **Add plugin**.

</details>

## Mods

### [Crew](plugins/crew)

A pixel-art pet above your prompt. It works when Claude works, parties when a long turn lands and panics
when something breaks. Pick yours with `/crew`:

- `penguin`: an aviator who swears he can fly.
- `slash`: a card on legs, a nod to shadcn/ui.
- `ducky`: a rubber duck. It listens to your bugs and stares at you.
- `boo`: the ghost of deleted code.

### [Waypoint](plugins/waypoint)

The branch you are on, and whether it is a worktree, so you never type in the wrong place:

```text
⎇ main · original
⎇ feat/login · worktree
```

## Development

```bash
claude --plugin-dir plugins/crew   # try a mod live; it reloads as you edit
claude plugin test plugins/crew
```

The site is in [`web/`](web).

## License

[MIT](LICENSE)
