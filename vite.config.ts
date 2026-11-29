import { defineConfig } from "vitest/config";

// Relative base so the production build loads under a GitHub Pages project
// subpath (https://<user>.github.io/<repo>/) without a hardcoded repository name.
export default defineConfig({
  base: "./",
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 2000,
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
