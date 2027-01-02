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
- **Locale**: Français (default) / English / Español / Deutsch / Português / Italiano, from the app's `messages/{locale}.json` and `.storybook/messages/`.
- **Accessibility panel** (addon a11y): audits each story. Violations are informative (`a11y.test: "todo"`) and tracked in a follow-up ticket, not blocking.

## Configuration

| File | Role |
|---|---|
| `services/web/client/.storybook/main.ts` | Stories glob (`src/**/*.stories.@(ts|tsx)`), addons, framework `@storybook/nextjs-vite`, `public/` as static dir |
| `services/web/client/.storybook/preview.tsx` | Global styles, theme and locale toolbars, `NextIntlClientProvider` decorator |

The `@/` alias comes from `tsconfig.json`, as in the app.

## Writing a story

Put `component.stories.tsx` next to the component (imports with `@/`, no relative path). See `field.stories.tsx`.

- **Start from the app.** Find the screens that use the component and reproduce their pattern, or render the real app component (`CharacterTabs`, `GeneralSectionCard`). No generic example that exists nowhere.
- **One page per visual component.** A thin preset wrapper (`DamageTypeInput`, `StoredUnitNumberInput`) is a variant on its component's page.
- **Always in a folder.** Titles are `UI/{folder}/{Component}`: `Foundations` (colors, typography), `Actions` (buttons), `Forms` (inputs), `Overlays` (modals, menus, tooltips), `Display` (content and loading), `Layout` (page structure), `Templates` (whole screen patterns). A new page is also linked from the introduction (`.storybook/introduction-needs.ts`).
- **No dead or escaping controls.** Buttons that close an overlay in the app close it in the story (`DialogClose`, `SheetClose`). Never `href="#"`: the preview frame opens links in the whole Storybook window.
- **No hardcoded text.** Use `useTranslations("storybook")` and add the key to `.storybook/messages/{locale}.json`.
- **Unique identifiers.** A docs page renders a story twice: build every `id`, `htmlFor` and radio `name` with `React.useId()`.
- **Phone layout.** When a screen changes on a phone, add a `Mobile` story (`globals: { viewport: { value: "mobile1" } }`).
- Show the states that exist: placeholder, filled, disabled, invalid, long content.

Creating a new base component, or changing the API or appearance of an existing one, MUST add or update its story in the same change.

## Build check

`npm run build-storybook` produces `storybook-static/` (git-ignored). The `ci-storybook` job of `.github/workflows/ci.yml` runs it on every pull request to catch broken stories; the output is discarded, never published.
