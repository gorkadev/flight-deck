# flight-deck web

The site for flight-deck: React, Vite and shadcn/ui on ui-sdk. The home page shows both mods at work;
`/playground` plays every trick. The crew is drawn with the mod's own code in
`../plugins/crew/hooks`, so a change to a pet shows here too.

The logo is `public/favicon.svg`: an artificial horizon with Claude Code's prompt for a plane.

```bash
bun install
bun run dev
bun run test
bun run build
```
