import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
    // rollupActivity reads local hours (activity.ts:95); a deck about late nights
    // must be testable without the machine's clock zone disagreeing with the fixture
    env: { TZ: "UTC" },
  },
  resolve: {
    // tsconfig maps "@/*" to "./src/*" and vitest does not read tsconfig
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
});
