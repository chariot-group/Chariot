# Storybook (component catalog)

Local catalog of the web client's base UI components (`services/web/client/src/components/ui/`). It is the reference for **how components are used**; [`docs/design.md`](../design.md) stays the reference for **design rules** (tokens, spacing, typography, responsive, page layouts). Governed by `FR-frontend-design` ("Component catalog").

> **Local tool only.** Storybook is committed but never deployed: no compose service, no Docker image, no deployment job, not in the CI deployment matrix.

## Run it

```bash
make storybook
# or
cd services/web/client && npm run storybook
```

Open <http://localhost:6006>. Node 22.12+ (or 24+) is recommended by Storybook; the Docker images use Node 26.

## Toolbar

- **Theme**: Dark (default) / Light. Same mechanism as the app (`data-theme` on `<html>`), same `globals.css` tokens.
- **Locale**: Français (default) / English / Español. It only changes text that comes from `next-intl` (`messages/{fr,en,es}.json`): most base components receive their text as props, so see the `Localized` story of a component.
- **Accessibility panel** (addon a11y): audits each story. Violations are informative (`a11y.test: "todo"`) and tracked in a follow-up ticket, not blocking.

## Configuration

| File | Role |
|---|---|
| `services/web/client/.storybook/main.ts` | Stories glob (`src/**/*.stories.@(ts|tsx)`), addons, framework `@storybook/nextjs-vite`, `public/` as static dir |
| `services/web/client/.storybook/preview.tsx` | Global styles, theme and locale toolbars, `NextIntlClientProvider` decorator |

The `@/` alias comes from `tsconfig.json`, as in the app.

## Writing a story

Put `Component.stories.tsx` next to the component (imports with `@/`, no relative path):

```tsx
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@/components/ui/button";

const meta = { title: "UI/Button", component: Button, tags: ["autodocs"] } satisfies Meta<typeof Button>;
export default meta;
export const Default: StoryObj<typeof meta> = { args: { children: "Button" } };
```

Show every variant and state (default, hover/focus, disabled, loading, error, long content) so the story can be used as a reference. See `button.stories.tsx`.

Creating a new base component, or changing the API or appearance of an existing one, MUST add or update its story in the same change.

## Build check

`npm run build-storybook` produces `storybook-static/` (git-ignored). It is only meant for a CI check that no story is broken; the output is never published.
