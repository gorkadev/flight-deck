# flight-deck

Instruments for the [Claude Code](https://claude.com/claude-code) cockpit: small mods that keep the
things you need in view, right beside the prompt.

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

### Install

At the prompt of a terminal session:

```
/plugin install waypoint --marketplace gorkadev/flight-deck
```

Answer `y` to add the marketplace, then pick a scope. From a shell:

```bash
claude plugin install waypoint --marketplace gorkadev/flight-deck
```

In the desktop app, click **+** next to the prompt box, then **Plugins**, **Add marketplace** with
`gorkadev/flight-deck`, then **Add plugin**.

### Where it shows

The row above the prompt is drawn in the terminal and in local desktop sessions. Other surfaces do
not draw it.

### Sharing a row with context-meter

Waypoint works on its own. With
[context-meter](https://github.com/midudev/better-claude) installed, it can also sit on the same row
instead of adding one of its own:

```
⎇ master · original                                    context 20%
```

Only the plugin listed first can join the other's row, and a new install goes last. To share the row,
move `"waypoint@flight-deck": true` to the top of `enabledPlugins` in `~/.claude/settings.json` and
start a new session.

## Development

```bash
claude plugin test plugins/waypoint
claude plugin validate plugins/waypoint
```

## License

[MIT](LICENSE)
