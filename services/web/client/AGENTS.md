<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Component catalog (Storybook)

The mandatory workflow is in the repository root `AGENTS.md`. For any ticket in this folder:

- Before writing UI, consult the catalog: stories in `src/components/ui/*.stories.tsx` (`npm run storybook` to see them), conventions in `docs/development/STORYBOOK.md` at the repository root. Design rules stay in `docs/design.md`.
- Reuse an existing component or screen template (`UI/Templates`) rather than create an equivalent one.
- A new base component, or a change of API or appearance, adds or updates its story in the same change.
- A change to a user journey covered by `tools/e2e/` amends or adds its scenario (`docs/development/E2E_TESTING.md`).
