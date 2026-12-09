import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // Script tests copy the repository's rule cases into a sandbox and start processes;
    // with the growing case set they take several seconds on CI runners.
    testTimeout: 30_000,
  },
});
