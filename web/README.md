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

It runs on <http://localhost:5173/flight-deck/>.

## Deploying

Pushing to `main` builds and deploys through GitHub Actions, or `bun run cf:deploy` by hand. The site has a
Cloudflare Worker of its own on the route `gorkadev.com/flight-deck*`, separate from the one that owns the
apex. The prefix is in `base` and `outDir` in `vite.config.ts`, in the `build` script and in `wrangler.jsonc`,
and all of them have to agree.
