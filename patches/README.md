# Patches to dependencies

## zod

zod puts its error messages in 64 languages behind `z.core.locales` and `z.locales`. Every
module that passes the `z` namespace around as a value (the MCP SDK does) keeps all of them in
the bundle: about 260 KiB raw, 39 KiB gzip, in the MCP and agent Workers. Learning Routes only
uses zod's default English messages, which the schemas import directly, so the patch replaces
both namespaces with an empty object in the ESM build. The type declarations are unchanged:
`z.locales.*` still type-checks but is empty at run time, so never call it.

When Dependabot moves zod, pnpm refuses to install until the patch is moved too:

1. `pnpm patch zod@<new version> --edit-dir /tmp/zod-patch`
2. In `v4/core/index.js` and `v4/classic/external.js`, replace
   `export * as locales from "../locales/index.js";` with `export const locales = {};`
3. `pnpm patch-commit /tmp/zod-patch`, then delete the old patch file.
4. Check the Worker sizes with a `wrangler deploy --dry-run` of each config in apps/api.
