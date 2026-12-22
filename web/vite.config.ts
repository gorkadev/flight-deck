import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
      // The page runs the mod's own animation code, not a copy.
      "@wingman": resolve(import.meta.dirname, "../plugins/wingman/hooks"),
    },
  },
  server: { fs: { allow: [".."] } },
})
