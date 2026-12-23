# Crew

A crew of pixel-art pets. One of them stands right above the prompt: pick yours, and it is remembered.

- `/crew penguin`: an aviator who swears he can fly.
- `/crew slash`: a card on legs, a nod to shadcn/ui. It builds itself while Claude works, loses its
  border when something fails and sleeps as a skeleton.
- `/crew ducky`: a rubber duck. No legs, no wings, no intention of helping: it listens to your bug
  while Claude works, bathes in your coffee and stares at you.
- `/crew boo`: the ghost of deleted code. It eats dead code, coffee goes right through it, and it is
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
| You click it | ducks, with only its head out; click again and it is back |
| You double-click it | shows off |
| You drag it along the prompt | kicks until you let go |
| You are in a git worktree | wears a hard hat |

It takes no rows from the session. When there is text where it stands, it steps aside if there is room,
and ducks after two seconds if there is not, until the text is gone. If even its head is in the way,
`/crew hide` puts it away for the session and `/crew show` brings it back. It rests while the window
is out of focus, and only moves to get out of the way if you asked for reduced motion.

Ask for a trick with `/crew <trick>`: `walk`, `slide`, `fly`, `dance`, `type`, `coffee`,
`celebrate`, `hop`, `oops`, `love`, `sleep`, `pass`, `full` or `wait`. It never calls the model.

Tests count as passed when a known test runner says so in its output, not by its exit code alone.

It is drawn in the terminal's fullscreen layout, where there is room for it.

To add a pet, register it in [`characters.ts`](hooks/characters.ts). With arms and legs,
its art is enough: it moves like the penguin. To act in its own way, it draws its own frames, as
[`slash.ts`](hooks/slash.ts) and [`ducky.ts`](hooks/ducky.ts) do.

## Install

See the [flight-deck readme](../../README.md#install).
