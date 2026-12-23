import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  // Served under gorkadev.com/flight-deck, behind a Worker route of its own. Without this base the assets
  // would be requested from /assets/, outside the route, and the landing page would answer instead.
  base: "/flight-deck/",
  // Mirrors the URL path, so that Workers static assets map /flight-deck/ onto it.
  build: { outDir: "dist/flight-deck", emptyOutDir: true },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
      // The page runs the mod's own animation code, not a copy.
      "@crew": resolve(import.meta.dirname, "../plugins/crew/hooks"),
    },
  },
  server: { fs: { allow: [".."] } },
})
