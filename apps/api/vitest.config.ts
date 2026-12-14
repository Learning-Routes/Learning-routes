import { defineConfig } from "vitest/config";

// The persistent module cache keeps an import.meta.glob's file list from an
// earlier run, so the guard in openrouter.test.ts would not see a new file.
const shared = {
  globalSetup: ["./test/db/global-setup.ts"],
  fsModuleCache: false,
  // Transformed, so the Markdown decoder gets the alias below, as in the Workers.
  server: { deps: { inline: [/decode-named-character-reference/, /micromark/, /mdast-util/] } },
};

export default defineConfig({
  // The Workers decode Markdown with HTML 4's named references (core's content/entities.ts).
  resolve: {
    alias: {
      "character-entities": new URL("../../packages/core/src/content/entities.ts", import.meta.url)
        .pathname,
    },
  },
  test: {
    ...shared,
    projects: [
      {
        test: {
          ...shared,
          name: "parallel",
          exclude: ["**/node_modules/**", "**/*.exclusive.test.ts"],
          sequence: { groupOrder: 0 },
        },
      },
      {
        test: {
          ...shared,
          name: "exclusive",
          include: ["**/*.exclusive.test.ts"],
          maxWorkers: 1,
          sequence: { groupOrder: 1 },
        },
      },
    ],
  },
});
