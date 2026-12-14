import { defineConfig } from "vitest/config";

export default defineConfig({
  // The Workers decode Markdown with HTML 4's named references (src/content/entities.ts); so do the tests.
  resolve: {
    alias: { "character-entities": new URL("./src/content/entities.ts", import.meta.url).pathname },
  },
  test: {
    // Transformed, so the alias reaches the import inside it.
    server: { deps: { inline: [/decode-named-character-reference/, /micromark/, /mdast-util/] } },
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.d.ts"],
      // Floors that only rise (Platform STEP 1 §4.4): the measured value rounded
      // down, never below 90. Measured 28 October 2026: lines 96.48%, branches 91.06%.
      thresholds: { lines: 96, branches: 91 },
    },
  },
});
