import { portfolioGraphPlugin } from "../../tools/portfolio-graph.mjs";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [portfolioGraphPlugin(), react()],
  test: { include: ["tests/**/*.test.ts"] },
  build: { chunkSizeWarningLimit: 1100 },
});
