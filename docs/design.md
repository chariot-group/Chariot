# Design Rules Baseline - Chariot Frontend

This document formalizes the design baseline observed in the frontend (`services/web/client/src`).  
It first describes the current state (observable facts), then defines governance rules for future UI changes.

## 1. Scope and Analysis Sources

- Main source: `services/web/client/src/` (pages, components, UI primitives, global styles)
- Token file: `services/web/client/src/app/(app)/[locale]/globals.css`
- Core primitives: `components/ui/*` (notably `button`, `tabs`, `sidebar`, `card`, `input`)
- High-density UI domains: Character, Sidebar, Welcome, Profile, Initiative Tracker

## 2. Visual System (Tokens, Colors, Radius)

## 2.1 Global Theme

Single source of truth: every token value (colors, hovers, opacity curve, radius, breakpoints) is defined in `services/web/client/src/app/(app)/[locale]/globals.css` (`:root` for the dark theme, `:root[data-theme="light"]` for the light theme, `@theme inline` for the Tailwind mapping). This document names tokens and their roles only; it never copies their values (section 8, rule 9).

The project relies on a dark theme (default) with a plain background color (no background image); a light theme overrides the same tokens (section 2.1.2):

- Global background: `--background`
- Main text: `--foreground`
- Card/popover surface: `--card` / `--popover`
- Primary color: `--primary` (Chariot violet)
- Primary light: `--primary-light` (violet for text and icons, `text-primary-light`). In dark it is lighter than `--primary`: the fill is dark enough for its light label (4.5:1 at rest and on hover, FR-frontend-button-system), which makes it too dark for text on dark surfaces. The public pages share this stylesheet (FR-public-site).
- Secondary/accent color: `--secondary` / `--accent`

Violet usage rule:

- `primary` is for **fills** only: button backgrounds, badges, selection highlight.
- Violet **text and icons** (links, loaders, accent icons, "your turn" labels, selected-row bar) MUST use `primary-light`: `primary` is unreadable as text on dark surfaces, while `primary-light` meets the contrast rule on every surface level (background up to hover).

## 2.1.1 Neutral Scale (Grays)

All neutral colors share one hue and chroma (a subtle cool tint matching the violet primary). Pure grays and differently tinted grays must not be mixed.

Surface ladder (dark to light in dark, light to darker in light, small regular steps):

| Level | Token | Usage |
| --- | --- | --- |
| 0 | `--background` | App background, dialogs, sheets |
| 1 | `--card` / `--popover` | Cards, menus (dropdown, select, popover, combobox), toasts, inactive character tabs. `--popover` aliases `--card`. |
| 2 | `--gray-middle-light` | Raised element inside a card (inputs, selects, rows) |
| 3 | `--gray` | Hover / selected / highlighted |

Borders (two levels):

- Structural borders (layout sidebar, dialogs, sheets, menus and dropdowns): `--frame`, used through the `border-frame` utility (light in dark, black in light).
  This includes region dividers that split a page or a modal into zones: page footer action bars (character sheet, combat banner), modal header/footer/side-panel dividers, list/detail split of the magic tab. The sheet footer action bar uses `border-layout-divider` (discreet in dark, `--frame` in light).
- Minor separators and default `border`: `--border`, used through `border-border` (no opacity variants). Applies to dividers between items inside a panel (form sections, tracker sub-bars, summaries). Form controls / outline buttons: `--input`. Sidebar separators: `--sidebar-border`.

Lines and text:

- Focus ring: `--ring`, `--sidebar-ring`
- Secondary text: `--muted-foreground` (meets the contrast rule on every surface level)
- Surface tokens (`gray`, `gray-middle-light`) are fills only: never use them as text color (`text-gray-middle-light` is invisible on cards); gray text uses `text-muted-foreground`
- Light gray text: `--gray-light`

Scrollbars: `--scrollbar-track`, `--scrollbar-thumb`, `--scrollbar-thumb-hover`, used through `[&::-webkit-scrollbar-track]:bg-scrollbar-track`, `[&::-webkit-scrollbar-thumb]:bg-scrollbar-thumb` and `[&::-webkit-scrollbar-thumb]:hover:bg-scrollbar-thumb-hover` (bundled as `SCROLLBAR_CLASS` in `components/ui/scrollbar.ts`).

Tailwind `gray-50` ... `gray-950` utilities are redefined in `globals.css` on the same tinted scale.

Rule: never hardcode a neutral color in a component; use these tokens so a palette change is a one-file edit in `globals.css`.

## 2.1.2 Light Theme

A light theme (FR-frontend-design, "Color theme") re-themes the app through tokens only: `:root[data-theme="light"]` in `globals.css` overrides the tokens of sections 2.1, 2.1.1 and 2.2. Views keep their classes; `data-theme` is set on `<html>` by an inline script before the first paint (preference in `localStorage`, Dark by default).

Palette intent (values in `globals.css`):

- Neutrals: pure white page, then the same tinted ladder getting darker; structural frames black.
- Violets: the same values as in dark.
- Domain colors and violets: one value per theme each, saturated, each hue still recognizable as its dark color; used for titles (3:1 on page and card surfaces) and as fills, never for small body text. White text on a colored button or tab is tolerated under 4.5:1.

Mechanics:

- `white` is the max-contrast neutral: Tailwind `--color-white` and `--white` point to `--ink` (white in dark, ink in light), so `text-white`, `bg-white`, `bg-white/10`, `border-white/20` flip on their own. `black` never changes: it is the text on bright fills.
- `text-on-white`: text on a `bg-white` fill (primary button, selected multi-select option). `static-white` (same in both themes): surfaces that must stay white (QR code, health bar track) and icons on photos.
- Domain colors and the violet: one value per theme, used for text, icons and fills alike.
- Text on a solid colored fill is `text-on-accent` for every fill (black in dark, white in light); violet buttons keep `text-primary-foreground` (white in both); the Companions tab uses `text-on-accent` like every tab. Destructive buttons use `bg-destructive-fill` (translucent red in dark, solid red in light) with `text-on-destructive` (white). Exceptions, black in both themes: text spanning a fill and a white track (health bar), text on a translucent fill (`bg-yellow/60`, reachable referral tier: white would drop under 3:1 in light).
- Colored hovers get lighter in dark and darker in light (`--{tone}-hover`).
- Tailwind palette shades used as text (`text-green-400`, `text-sky-100`…) resolve to a darker shade in light (`--text-color-*` entries in `@theme inline`). A new palette text shade MUST be added there.
- Opacity modifiers and `opacity-*` use a compensated curve in light (`--alpha-*`): translucent ink on white keeps the contrast translucent white has on dark.
- Mastery and death-save pips are inline SVG (`components/character/StatIcons.tsx`, `currentColor`) so they follow the tokens; colored icons MUST NOT be `<img>` SVG assets with hardcoded colors. Icons painted white with `brightness-0 invert` render in ink in light (`globals.css`).
- Two files mirror these tokens because they cannot read `globals.css`; a token change MUST be reported in both:
  - the PDF export palettes (`lib/characterSheetPdf/themes.ts`): React-PDF cannot read CSS variables;
  - the Keycloak login theme (`services/sso/keycloak/themes/chariot/login/resources/css/styles.css`, `:root` and `:root[data-theme="light"]`): Keycloak is a separate service. Its pages receive the theme from the app on every redirect (`chariot_theme` query parameter).

Rule: never use a literal color or a `bg-white` + `text-black` pair in a component; use the tokens above so both themes stay one-file edits.

## 2.2 Recurring Custom Palette

Domain colors defined in `globals.css` and reused through custom utilities: `--blue`, `--green`, `--red`, `--pink`, `--yellow`, `--white`, `--gray`, `--gray-middle-light`, `--gray-light`, `--purple`.

Dedicated utility classes exist for these colors: `bg-*`, `text-*` (for example `.blue`, `.pink`), and `border-*`.

## 2.3 Observed Color Semantics

- Character tabs and actions:
  - General: `blue`
  - Battle: `red` (white text)
  - Magic: `pink`
  - Inventory: `yellow`
  - History: `green`
- Neutral/surface states:
  - Card and panel backgrounds: `bg-card`, `bg-gray-middle-light`
  - Inactive/neutral states: grays (`bg-gray`, gray variants, transparency)
- Danger/error states:
  - `destructive` and `red` for critical actions

## 2.4 Border Radius and Shape Language

The design system is strongly rounded:

- Root variable: `--radius` (`globals.css`)
- Buttons: radius owned by `buttonVariants` (FR-frontend-button-system), slightly rounder for `lg` than for `default` / `sm` (Player / GM selector included)
- Tabs trigger: same radius as buttons (`components/ui/tabs.tsx`)
- Business cards and badges: `rounded-[15px]` to `rounded-[30px]`
- Pill-shaped controls: `rounded-full`

Implicit rule: prefer strongly rounded corners over square edges.

## 2.5 Public Pages Color (FR-public-site)

The public home page carries the app's domain colors so it matches the colorful app, through the shared tone maps of `components/public/home/publicTones.tsx` (tokens only, both themes):

- Hero: « D&D 5e » in the title is `text-primary-light`, on one line; no light glow on any section. The calls to action keep FR-frontend-button-system (`primary` white, `secondary`).
- No icon tile (`bg-{tone}/15` round tile holding an icon) on the public home page: it reads as generated (decision 2026-12-10). Color comes from typography and small marks instead.
- Key features: the joined tab panel of the character sheet tabs (`CharacterTabs`: `rounded-[13px] border-[0.5px] border-frame bg-card`, `border-l-[0.5px]` dividers), the selected tab filled with the feature's color and `text-on-accent`, except the violet one, which keeps `text-primary-foreground` like violet buttons (black on violet is 3.6:1 in dark, decision 2026-12-11; `TONE_ON_FILL` in `publicTones.tsx`), the others `text-white` on transparent; never numbers (the features are not steps); the autoplay progress bar is `bg-current` on the selected tab. The pause / play button sits at the right end of the tab bar line. From `lg` the screenshot is on the left and the key point cards stack on its right. The decorative browser frame takes the Chariot tokens (frame `--background`, toolbar and active tab `--card`, address bar `--gray-middle-light`, text `--foreground` / `--muted-foreground`, dividers `--border`), and the screenshot sits on a few pixels of `bg-background` padding. Key point cards are plain Chariot cards (no border, surface one step above the section) with a short `font-semibold` title and one muted sentence. Every feature shows an app screenshot (no stand-in); a mobile crop may be taller when the screen needs it (the session lobby). Colors keep the app meaning: builder `primary`, sheets `blue`, live sessions `pink`, combat `red`, community library `yellow`.
- Persona switch (GM / Player): same pill as the key features tabs; its icon keeps its color (`yellow` GM, `text-primary-light` Player, decision 2026-12-11) whether selected or not.
- « What's new » highlights: a small dot in the section color (`size-1.5 rounded-full`), no check icon.
- Alignment (decision 2026-12-11): every home section, the footer included, sits in one shared container (`PUBLIC_CONTAINER_CLASS`: `max-w-7xl mx-auto px-4 sm:px-6 md:px-8`), so their left edges line up. Sections are left-aligned (titles, text, lists, toggles), at every width; only the hero, « Payez uniquement lorsque vous jouez » (how it works) and the final call to action are centered. Inside a card, pricing cards keep their centered content.
- Section titles: a short colored bar under each left-aligned `h2` (`SectionAccent`, `aria-hidden`), a different tone from one section to the next; centered titles have no bar.
- Credibility strip: one colored bullet per item.
- Surfaces (decision 2026-12-11): sections and the footer have no border, only their alternating surface tells them apart; cards are the `Card` primitive without border. Sections alternate `bg-background` and `bg-card` (opaque, never `/50`, no `border-y`); a card sits one step above its section on the ladder (§2.1.1): `bg-card` on `bg-background`, `bg-gray-middle-light` on `bg-card` (`PublicCard surface`). No `border-white/*` nor translucent `bg-card/*` on the public pages.
- Section order and surfaces (decision 2026-12-11): sections alternate down to the footer. Hero `background`, credibility strip + key features `card`, personas `background`, how it works + pricing `card` (one pricing block, cards on `gray-middle-light`), what's new `background`, FAQ `card`, final call to action `background`, footer `card`: the last section never shares the footer surface.
- FAQ: the open question shows the section tone on its chevron and on a short bar at its left (`before:` pseudo-element, `w-1 rounded-full`); the « Nous contacter » icon takes the same tone. Question and answer text stay neutral.
- Final call to action: no card, directly on its `bg-background` section (never the footer surface), centered; a few title words in `text-primary-light` (same accent as the hero), muted text, buttons `primary` + `secondary` (FR-frontend-button-system). No violet fill, no gradient, no glow.
- How it works (« Payez uniquement lorsque vous jouez »): no step number on the cards (decision 2026-12-11).
- Language selector (header): the app `LocaleSelect` (`components/LocaleSelect.tsx`, shared with the profile preferences): `Select` trigger showing the current flag + language name, menu listing every supported language with its flag (`ProfilePage.languages`).
- Mobile menu (burger, below `xl`): left `Sheet` sized like the app mobile sidebar (`w-72`, `p-0`, `border-frame`), three zones: logo header, section links as menu rows (`menuItemClassName` + `menuItemIconClassName` from `menu-styles`: `rounded-[10px]`, `hover:bg-white/10`, muted leading icon), footer pinned at the bottom (`mt-auto`, `bg-card`, like `SidebarFooter`) with the `LocaleSelect` and the account buttons full width (`primary` main action last, `secondary` login).
- Color is decoration only: titles and body text stay `text-white` / muted, the meaning is always carried by the text.

## 3. Spacing (Padding, Margin, Gaps)

## 3.1 Dominant Scale

A compact Tailwind scale is used most frequently:

- `px-2`, `px-3`, `px-4`, `px-5`, `px-6`, `px-8`, `px-10`
- `py-1.5`, `py-2`, `py-2.5`, `py-3`, `py-4`, `py-5`, `py-8`
- `gap-1`, `gap-2`, `gap-3`, `gap-4`, `gap-6`, `gap-8`
- Frequent margins: `mt-1`, `mb-2/4/6/8`, `mx-auto`

## 3.2 Observed Layout Patterns

- Horizontal page containers:
  - Mobile: `px-2` or `px-3/4`
  - Tablet: `sm:px-6`
  - Desktop: `md:px-8`, sometimes `md:px-10`
- Scrollable regions:
  - `overflow-y-auto` with custom scrollbar styling (`::-webkit-scrollbar`)
  - recurring `pr-2` to prevent content from sitting under the scrollbar
  - Exception: navigation lists and bars hide their scrollbar with the `scrollbar-none` utility (`globals.css`); wheel, touch and keyboard scrolling still work. Applies to the layout sidebar, the character sheet tab bar and the community library result list.
- Grids:
  - Welcome/Profile: `grid-cols-1`, then `xl:grid-cols-2` or `xl:grid-cols-3`
  - Character General tab: bento grid 2 / 4 / 12 columns (section 5.3.1)

## 3.3 Vertical Rhythm

- Typical structure:
  - Section header (`h1/h2`)
  - Subtitle or metadata
  - Card/list content
  - Right-aligned action footer
- Vertical spacing increases with breakpoints (`pt-*`, `pb-*`, `sm:`, `md:`, `lg:`).

## 4. Typography and Sizing

The app font is Inter Tight, loaded once by `lib/fonts.ts` and exposed through the `--font-sans` token.

An invalid field shows the `destructive` border on `aria-invalid`, in addition to its error message.

## 4.1 Observed Text Hierarchy

- Page titles: `text-xl` to `text-3xl`
- Section subtitles: `text-lg`, `text-xl`, `font-bold`
- Main body text: `text-sm` / `text-base`
- Secondary/meta text: `text-xs`, with opacity variants (`text-white/70`, `text-white/55`)

## 4.2 Responsive Typography Pattern

Frequent pattern:

- `text-xs sm:text-sm md:text-base` (buttons, labels, items)
- `text-base sm:text-lg md:text-xl` (intermediate titles)
- `text-2xl sm:text-3xl` (main titles)

## 5. Core Primitives and Structural Components

## 5.1 Button

All buttons go through `components/ui/button.tsx` (`Button`, or `buttonVariants` for links and custom triggers such as the Player / GM selector). Rule: FR-frontend-button-system. Consumers set layout (`w-full`, `flex-1`, `min-w-0`, padding tweaks) but never the fill, text color, hover, height or radius.

Main types:

| Type | Props | Rest | Hover | Usage |
| --- | --- | --- | --- | --- |
| Primary white | `variant="primary"` | `bg-white` + `border-frame`, `text-black` | `bg-gray-300` (slightly darker) | Main action of a screen, sheet footer « Modifier le personnage » / « Sauvegarder », sidebar create buttons, active segmented option |
| Primary colored | `variant="accent"` + `tone` | domain color, `text-black` | `bg-{tone}-hover` (lighter) | Color-coded context: sheet creation submit (tab tone), sidebar session action, combat turn controls |
| Primary violet | default (`accent` + `tone="violet"`) | `bg-primary`, `text-primary-foreground` | `bg-primary-hover` (lighter) | Dialog validations, welcome / shop calls to action. Only colored tone with light text |
| Secondary | `variant="secondary"` | `bg-gray-middle-light` + `border-input`, `text-white` | `bg-gray` (lighter) | Alternative actions: cancel, export, back, inactive segmented option |

Hover tokens (`--{tone}-hover`, `--primary-hover`) live in `globals.css` (`color-mix` with white), so a palette change stays a one-file edit. Every hover has a `disabled:hover:` reset.

Utility types (minority): `ghost` (transparent, `hover:bg-white/10`), `link`, `destructive`, `destructive-quiet` (small dismiss cross inside another control, e.g. end of concentration: inherits the surrounding color, red on hover), `overlay` (icon button over an image, white in both themes), icon-only sizes.

Sizes:

Height, radius, label and icon size of each size are defined in `buttonVariants` (`components/ui/button.tsx`):

- `lg`: tallest, slightly rounder, larger label and icon (sidebar session action)
- `default`: create character, dialog and sheet footers
- `sm`: dense toolbars and rows
- `icon` / `icon-sm` / `icon-lg`: square, matching the height and radius of the text size
- `multiline`: grows with a label that wraps (welcome call to action)

`shape="pill"` rounds a button fully, next to pill controls (features autoplay toggle). Screens never override a button's fill, height or radius locally (split buttons excepted).

Content and alignment:

- Centered by default; `align="start"` left-aligns (sidebar create buttons)
- Optional icon on the **left** of the label only (`gap-2`, `gap-3` in `lg`); the only trailing glyphs allowed are a menu disclosure chevron and the forward arrow of a "next" action
- Focus: `focus-visible:ring-2 ring-ring ring-offset-2 ring-offset-background` on every type

Toggles (`aria-pressed`), never a violet fill:

- Segmented selector (one option among a few: Player / GM, attack ability suggestion, codex preview language): active = `primary`, inactive = `secondary`
- Segmented tabs of dialogs (session community library, concentration spell) share `segmentedTabsListClassName` / `segmentedTabsTriggerClassName` (`ui/tabs.tsx`): same active `primary` look
- Segmented selector also covers one-answer suggestion chips (character builder suggestions): the chosen chip is `primary`
- On/off filter toggle (Action / Bonus action / Reaction priority, prepared spells edit mode, tracker selection modes, « AUTO » ability bonus of a damage line): `secondary` + `toggleButtonPressedClassName` when pressed (`border-frame bg-white/15 font-semibold text-white`)
- A pressed state is always visible: a button with `aria-pressed` never looks the same pressed and not pressed

Two-state controls (FR-frontend-button-system, decision 2026-12-10):

- `Switch` (`components/ui/switch.tsx`): a setting applied at once, e.g. the Profile preferences (field help, newsletter, release notes); switch first, then its label (`text-sm font-medium`), like the field help switch
- Registration form (Keycloak theme): the newsletter and field help choices are switches too (native checkbox, `role="switch"`, same look as `Switch`)
- `Checkbox` (`components/ui/checkbox.tsx`): an option saved with a form or confirmed in a dialog, or the selection of items in a list (tracker rows, filters, multi-select)
- Toggle button (`aria-pressed`): toolbar filters / modes and segmented choices only (above)

## 5.2 Tabs

Tabs rely on Radix plus design overrides:

- Trigger: styles owned by `components/ui/tabs.tsx` (button radius, compact padding, small label, responsive scaling where needed)
- Active tab is color-coded by domain (blue/red/pink/yellow/green)
- Inactive tab uses gray styling

## 5.2.1 Character Sheet Tabs (Button Group)

The character sheet tab bar (General, Battle, Magic, Inventory, History) is one joined button group, not separate pills:

- Frame: `rounded-[13px] border-[0.5px] border-frame bg-card overflow-hidden` (hairline structural border, kept thin so it does not stand out), no gap between triggers
- Triggers: square inner corners, `border-l-[0.5px] border-frame` dividers (none on the first), `py-1.5`
- Active trigger: domain color fill (section 2.3) with `text-on-accent` on every tab, Battle and Companions included; inactive: transparent, white text, `hover:bg-white/10`
- Focus: keyboard only (`focus-visible`), drawn inside the trigger (`ring-2 ring-inset ring-ring`); no outline on mouse click. Chromium can still report `:focus-visible` on a click that follows a key press, so the ring is also hidden while `<html data-input-modality="pointer">` (`lib/inputModality.ts`, set by `InputModalitySync`); the divider keeps `border-frame` on focus
- Error state (FR-form-field-validation): inset `ring-red/80` plus the alert icon (never color alone)
- Mobile: the group scrolls horizontally inside a `scrollbar-none` wrapper; the rounded frame (`w-max`) scrolls with the tabs, so the rounded ends stay on the first (General) and last (History) tabs. Never put `overflow-x-auto` on the frame itself. Because the scrollbar is hidden, `useHorizontalWheelScroll` maps the vertical mouse wheel to horizontal scrolling; touch, trackpad and keyboard focus scroll natively.

## 5.3 Cards and Panels

- Business cards mainly use `bg-card` or `bg-gray-middle-light`
- Internal padding typically ranges from `p-3` to `p-6`
- Pronounced radius (`rounded-[15px]` or higher)
- Shadow is used selectively to reinforce visual focus (`shadow-lg`, `shadow-xl`)
- A section card holds its heading **and** its content (e.g. saving throws, skills), for PCs and NPCs alike; rows inside a card are plain rows (`rounded-[10px]`, `hover:bg-gray-middle-light/50`), never nested cards
- No tinted box inside a card (« poupée russe », decision 2026-11-13): label/value cells are **fact cells**, one style everywhere — `FACT_CELL_CLASS` (`tabContents/shared/factCell.ts`): no background, no vertical rule, no delimiter between cells (spacing only). Exception: the statistics card speeds line sits under a thin top rule (`border-t border-border`). A tint inside a card is reserved for interaction states (hover, open or selected row), pills/badges and the sticky spell group header
- Free text (history, descriptions) wraps between words: `whitespace-pre-wrap wrap-break-word`; `break-all` is forbidden on text containers

## 5.3.1 Character General Tab Bento Grid

The General tab (PC and NPC, read and edit) is one bento grid (FR-character-general-bento-layout), defined in `tabContents/general/shared/generalBentoLayout.ts`:

- Grid: `grid-cols-2` → `sm:grid-cols-4` → `xl:grid-cols-12`, one gap `gap-3 md:gap-4` on both axes
- Very large screens (`3xl` breakpoint, declared in `globals.css`): same 12 columns, wide placement instead of a page width cap. PC: Character 3 (2 rows) · Statistics 5 (2 rows) · the 4 tiles 2 × 2 (NPC has no wide override)
- PC and NPC (GM constraint, same band): tall Skills card (2 rows) with Ability scores and Saving throws right next to it — Skills as far left as possible: `xl`: Skills (8, both rows, 3-column list) then Ability scores and Saving throws stacked on its right (4), then Proficiencies full width (sections in columns); alignment / background are fact cells of the « Personnage » card and NPC passive perception a 4th statistics cell (no side tiles); tablet: half-width Skills on the left, Ability scores / Saving throws stacked on its right
- Every card is a direct grid child with a slot class (`col-span-*` / `row-span-*`); no flex columns, no duplicated mobile/desktop markup, no `order-*` or dense packing
- Grid children never use `h-fit`: they stretch to their track so a row has no visual hole
- A stretched card must not show a blank bottom: every card spreads its content over its height. Value grids (ability scores, saving throws) use `flex-1 content-evenly`; lists and label/value stacks (character, statistics, skills, proficiencies) use `flex-1 justify-between` / `flex-1 content-between`; tiles push their value / session note to the bottom (`justify-between`, `mt-auto`). Placement keeps bands balanced so the added spacing stays small
- No inner scroll on General cards, except the abilities list (read and edit) (`AbilitiesSection boundedList`: `max-h-[28rem] overflow-y-auto`, focusable `role="group"` labelled by the card heading, project scrollbar tokens)
- Read mode short values use `GeneralTile` (label on top, value pushed to the bottom); sections use `GeneralSectionCard` (region + own heading)
- `GeneralSectionCard` is a size container (`@container`): long inner lists (skills) use container variants (`@sm:grid-cols-2 @xl:grid-cols-3`) so they follow the card width, not the viewport
- Skills keep the same column steps in read and edit modes (`@sm:grid-cols-2 @xl:grid-cols-3`)
- The sheet avatar block (`MediaAvatarUpload size="sheet"`) is as wide as the avatar (`w-min`): its requirements hint wraps under the avatar instead of widening the « Personnage » card
- « Personnage » read card (`shared/CharacterIdentityCard`, FR-character-identity-card): bold name (`text-lg sm:text-xl`), muted italic nickname (only the name block sits next to the avatar), then full-width key fact cells (PC race + subrace, level + XP; NPC type + subtype; **one column below `@md` card width**, two from `@md`), secondary info muted under the value below `@md` and inline from `@md`, then PC classes as plain rows (level badge, muted subclass) pushed to the bottom; field labels are `sr-only`
- « Personnage » edit card: the name fields (`CharacterNameFields`, shared PC/NPC) sit next to the avatar under the heading, like the read-mode identity list; they stack in a narrow column and go side by side from `@sm`
- A new card MUST get a slot in every layout of `generalBentoLayout.ts` and keep the placement test (no empty cell at 2 / 4 / 12 columns) green

## 5.3.2 Character Combat Tab Bento Grid

The Combat tab reuses the General tab grid and card primitives (FR-character-battle-bento-layout), with its slots in `tabContents/battle/shared/battleBentoLayout.ts`:

- Fixed-size cards (statistics, saving throws, death saves, affinities) share the first band; unbounded lists (each action section, abilities and traits) get their own full-width band
- Action items wrap (`flex-wrap`, `grow basis-72`; edit `basis-[28rem]`): as many per row as the card width allows, and the items of the last row grow to complete it (no hole). Items are top-aligned so an expanded item grows alone
- Empty affinities show an explicit "none" line (`characterDetail.battle.noAffinities`)
- Read and edit modes: each action section's item list uses `BENTO_BOUNDED_LIST_CLASS` (shared with the abilities list): max height + inner scroll, header controls outside the scroll area, focusable `role="group"` labelled by the section heading
- List cards are paired side by side from `xl` (6 + 6); affinity values start on the label line

## 5.3.3 List Card (Actions, Abilities and Traits)

Every character list uses `tabContents/shared/listCard/ListCard` + `ListRow` (FR-character-list-card), in read and edit modes:

- One card: header (accent title, muted item count, Add in edit, expand/collapse all; optional toolbar line such as the usage-type filter or rest legend) then plain rows (`border-b`, `rounded-[10px]` hover) — never a card per item or per field
- Collapsed row: name + one muted summary line joined with `·` (action: usage · attack/DC · damage · range; ability: rest icons · remaining uses)
- Header count: small rounded badge (`bg-gray-middle-light`, `text-xs`) vertically centered on the title
- Expanded row: the open row is tinted (`bg-gray-middle-light/30`); read → description + inline definition list; edit → `ListFormSection` groups (uppercase muted `h3` + divider): actions General / Attack / Damage / Description, abilities General / Uses; damage entries one line each with labels on the first entry only
- Rows are bounded in read and edit modes (`BENTO_BOUNDED_LIST_CLASS`; edit adds `max-h-[min(40rem,70dvh)]`), header outside the scroll area; form dropdowns are portalled; invalid rows get `ring-2 ring-destructive`

## 5.3.4 Statistics Card

`tabContents/shared/StatsSummary` (FR-character-statistics-card), used by the PC and NPC statistics cards:

- Armor class, initiative and size: one `grid-cols-3` row of equal fact cells (`FACT_CELL_CLASS`, no background; a line between rows when the NPC 4-cell row wraps to 2 × 2), small uppercase muted label + bold value with a Lucide icon (`currentColor`, readable on dark surfaces)
- Speeds: spaced from the key stats row (`gap-4`), a single wrapping text line `Vitesses : icon value · icon value`, only non-zero speeds, secondary unit in muted small text
- No white pills, no "?" tooltip buttons besides the field help: the visible label carries the meaning, accessible names keep the full wording. Each fact cell label is followed by its field help button (`FieldHelp`, FR-character-field-help, decision 2026-12-09), the only « ? » allowed on the card

## 5.3.5 Character Inventory Tab Bento Grid

The Inventory tab reuses the General tab grid and `GeneralSectionCard` (FR-character-inventory-bento-layout), with its slots in `tabContents/inventory/shared/inventoryBentoLayout.ts`:

- Coins: full-width strip; read mode shows five equal fact cells on one row (`grid-cols-5`, no delimiter, no background): icon + short uppercase muted label, then the bold value (abbreviated ≥ 1 000, full value in the accessible name and an `InfoTooltip` outside session). In session, cells are buttons (background on hover only, `rounded-[10px]`, focus ring) opening the coin dialog
- Coins edit: one labelled input per line in a narrow card, one row of five from `@2xl` (card width)
- Equipment and Treasure: paired half width from `sm` (6 + 6 at `xl`); read text uses `BENTO_BOUNDED_LIST_CLASS`, empty state is a muted line; edit textareas fill the card (label `sr-only`, the heading names the field)
- In-session edit button sits at the end of the heading line (`GeneralSectionCard headerAction`)

## 5.3.6 Character History Tab Bento Grid

The History tab reuses the General tab grid and `GeneralSectionCard` (FR-character-history-bento-layout), with its slots in `tabContents/history/shared/historyBentoLayout.ts`:

- Bands at `xl`: Appearance (12, cells + description); Personality traits, Ideals, Bonds, Flaws (3 each); Allies and organizations (4) · Backstory (8). From `sm` the personality cards go two by two, the others full width
- Appearance: label/value stacked fact cells (line between rows, no background), 2 columns, 3 from `@sm`, 6 from `@3xl`; empty values show a muted `—`; the size category shows its full name next to the height (no raw tooltip). The description follows under an uppercase muted `h3` sub-heading, full card width (bounded text in read mode, textarea with visible label in edit mode)
- Text cards: `BENTO_BOUNDED_LIST_CLASS` in read mode, muted `notSpecified` line when empty; edit textareas fill the card with an `sr-only` label
- No positive `tabIndex`: tab order follows the DOM

## 5.3.7 Character Magic Tab

The Magic tab (FR-character-magic-list-card) uses the bento grid with full-width slots in `tabContents/magic/shared/spellList.ts`:

- Block selector (`SpellcastingSelector`, segmented toggle, primary white / secondary): its own grid row above the Spellcasting card, only with several blocks (edit: also when a class can be added, « Add » at the end)
- Spellcasting: compact band — key stat cells (`KeyStat`: ability, attack, DC, prepared) on one line when the width allows; edit: class, ability, DC, attack on one row (`@3xl:grid-cols-4`) with their sync hints. No slot list here
- Spells: one `ListCard` (bounded below `xl`; from `xl` `fill`: the panel (`MAGIC_TAB_PANEL_CLASS`, `flex-1`, min `28rem`) fills the sheet scroll area through the flex chain, no `dvh` calc; the grid takes the panel height with rows `auto … minmax(0,1fr)` from `magicBentoGridClass`, and the rows area fills the card and scrolls). Each level (or uses-per-day) group starts with `SpellGroupHeader`: tinted bar (`bg-gray-middle-light`), sticky at the top of the scroll area, level name in the accent color, slots on the right — read `SpellSlotsBadge` (pips + `remaining/total`, cantrips `∞`), edit the slot `total` input
- Collapsed row: name + pills `casting time` `range` `effect dice` (`ListRow` / `ListSelectRow` `metaStyle="pills"`: `rounded-full bg-gray-middle-light px-2 py-0.5 text-xs text-card-foreground/80`, wrapping); trailing concentration tag, prepared pill (`SpellPreparedPill`), delete (edit)
- Wide mode (`xl`, read and edit): Spellcasting and Spells list stacked on `xl:col-span-5` + spell detail panel `xl:col-span-7` spanning both rows (explicit `col-start` / `row-start`, selector stays full width) (`GeneralSectionCard`, spell name heading, `SpellDetails` or `SpellEditForm` scrolling inside); rows are `ListSelectRow` (`aria-pressed` buttons, trailing prepared pill / delete, error ring), selected row tinted like an open row; first spell selected by default
- Expanded row: read → `SpellDetails` (traits as a `dl` of stacked fact cells (line between rows, no background, label `text-xs` muted above a `font-semibold` value) in a `flex flex-wrap gap-2`: two `dl` lists: (1) damage first on a full line (`basis-full`, entries side by side wrapping, formula `text-sm font-semibold` + muted type pill `bg-card`) then short traits `flex-1 basis-[8.5rem]` (lines fill, no holes); (2) duration, components and healing `flex-1 basis-[8.5rem]` starting their own line, classes `basis-full` last; then a `border-t` Description section with an uppercase muted label; then in-session cast controls); edit → `SpellEditForm` (`ListFormSection`: General / Casting / Effects / Description; Effects damage lines use the action damage grid: `SpellDiceField` (`DiceInput` free text `8d6+2` with dice suggestions, error linked on blur) · damage type · delete always on one line (`grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]`, from `@2xl` `[minmax(0,10rem)_minmax(0,1fr)_auto]`), visible `text-xs` labels; healing = the same dice field alone (`max-w-40`))
- Edit keeps the list order inside a group (no re-sorting while typing); group headers and rows are siblings of one `Accordion`, so a level change moves the row without remounting it
- Add a spell (`primary`, `sm`) and Codex (`secondary`, `sm`) are both visible in the card header

## 5.3.8 Character Sheet Skeleton

The sheet loading state (FR-character-sheet-skeleton) is `character/skeleton/CharacterSheetSkeleton`, never a centered spinner:

- Same frame as `CharacterDetailView` (tab bar, scroll area, footer); tab and PC/NPC guessed from `?tab=` and the route (`characterSheetSkeletonLayout.ts`)
- Cards placed with the tab's own bento slots: a new card in a bento layout file needs its placeholder there too
- Placeholders: `Skeleton` in `bg-gray` on `bg-card`, cells as fact cells (no background, line between rows), headings tinted with the tab domain color (`/25`), active tab filled with its domain color
- `role="status"` + `aria-busy` + translated `sr-only` label; shapes `aria-hidden`, nothing focusable; `motion-reduce:animate-none` on every pulse
- Authentication loading (FR-auth-loading-skeleton): `layout/AppShellSkeleton` draws the shell (sidebar `w-64` from `md`, header box, content) and embeds `CharacterSheetSkeletonFrame` on sheet routes, so the auth and sheet skeletons are the same; the log out escape hatch sits in the profile slot

## 5.3.9 Character Companions Tab Bento Grid

The Companions tab (Player space, FR-npc-player-link) reuses the viewport bento grid, with its slots in `tabContents/companions/shared/companionsBentoLayout.ts`:

- `CharacterIdentityCard` (PJ/PNJ): name + reserved nickname band beside avatar; `IdentityFactCells` **full width below** with `denseColumns` (2-col grid). `CompanionNpcCard`: same 2-col facts **in the narrow column** beside the avatar. Both use `h-full` where the bento grid stretches rows
- With companions: liaison toolbar on its own full-width row, then one `CompanionNpcCard` per grid cell (full width below `xl`, two per row from `xl`); the list is `ul.contents` + `role="list"` so each item is a grid child
- Empty: `CompanionsEmptyState`, two `GeneralSectionCard` on one band (8 + 4 at `xl`, 2 + 2 at `sm`): explanation with the link / create-linked buttons pushed to the bottom right (none for the session GM), and examples separated by a thin line (`divide-y`, decorative icon) filling the card
- Headings use the tab violet as text: `text-primary-light` (the `purple` token is not readable as text on `bg-card`); « Créer un PNJ lié » is a `primary` (white) button like the sheet Edit button, « Lier un PNJ » stays `secondary`

## 5.3.10 Character Builder

The step-by-step builder (FR-ruleset-character-builder, `components/characterBuilder/`) uses the sheet primitives, never local frames:

- Content column: header, breadcrumb, page and footer actions sit in one column that takes the full width up to `max-w-[1520px]` (cap of the wide business pages, like the initiative tracker, §6.2; a narrower cap such as `max-w-5xl` leaves large empty bands on external screens), then is centered in `main` (`mx-auto`), its content left-aligned; the scroll area and the footer line keep the full width
- Frame: same as the sheet (`CharacterFormView`): the content scrolls (`px-4 sm:px-6 md:px-8`, project scrollbar tokens) and the actions sit in a footer bar `border-t border-frame` (Cancel `destructive` left, Previous `secondary` + Next / Continue violet `accent` right). One line on every width: below `sm` each button shares the width (`flex-1 basis-0`)
- Titles: builder `h1` `text-2xl sm:text-3xl`, page title `h2` `text-xl sm:text-2xl` (focus target on page change)
- Cards: `BuilderCard` = `GeneralSectionCard` (`Card` primitive: `rounded-[24px]`, no border, `p-4 md:px-6`, `@container`) with an `h3` accent heading `text-primary-light`, an optional muted subtitle and a header aside (counter in muted text, « Réinitialiser » and « Modifier » plain `ghost` `sm` buttons, no color override; an inert reset keeps the disabled look through `aria-disabled`; the aside is centered on the first line of the heading, never on the heading + subtitle block: a box one heading line high, `BUILDER_CARD_ASIDE_CLASS` for the card `h3`, `BUILDER_SECTION_ASIDE_CLASS` for an embedded field `h4`)
- Fields grouped in a step card: `Label` primitive; read-only sub-sections (« Capacités et traits », new class) use the `ListFormSection` heading (uppercase muted `text-xs`, `border-t` divider)
- Entry descriptions under a section title (`entryOverview` blocks, new class of `levelGains`) are body text (`text-sm md:text-base`, default foreground), not a muted subtitle; feature descriptions in rows stay muted
- Facts (details popover, overview, level gains, summary statistics): fact cells (`FACT_CELL_CLASS` + `FACT_LABEL_CLASS`), no background
- Fixed option columns (`config.columns`, e.g. alignment 3 × 3): one list below `md`, exactly n columns from `md`, full card width (a choice list never sits beside the photo: the photo column, capped at `max-w-80`, only holds the short fields that follow it)
- Option and method cards are raised interactive controls inside the card: content (control, label, hints) vertically centered even when the grid row stretches the card, `bg-gray-middle-light`, `rounded-[13px]`, hover `bg-gray` (background only, border unchanged: the light `ring` gray is the keyboard focus only), selected `bg-primary/15` + `border-primary-light`, kept on hover (`hover:bg-primary/20`, never back to the gray); disabled: dimmed, no hover (a locked chosen card stays violet) — `optionCardStateClass`; skill options keep the sheet pastille, right after the name (icon · name · pastille · « ? »: the state sits next to the name, the « ? » is always last, never between). Skills recap (`masteryList`, read-only): title + muted help sentence, rows without hover nor pointer; not mastered: icon and name `text-muted-foreground`, no pastille (`sr-only` « non maîtrisée »); mastered: name white, sources muted, blue pastille. Ability scores table (`abilityAllocation`): below `sm` ability names are the sheet abbreviations (`sr-only` full name) and the name / bonus / total / modifier columns are narrow (`w-[15%]`, `w-[13%]`), so the base score control keeps about half the width; from `sm` full names and `w-[34%]` / `w-[18%]`. Option lists are never bounded nor scrollable inside the form (no `max-h-*` + `overflow-y-auto` around a list, at any width): only the page scroll area scrolls. A computed option summary (weapon damage and attack) is one `text-xs` muted line under the name, `tabular-nums`, inside the label so it is read with the option name. « ? » details: `ghost` `icon-sm`
- Long text fields (`multiline`, e.g. personality traits): like the sheet text cards, `resize-none` (no resize handle), growing with their text from four lines (`min-h-24`)
- Breadcrumb: `ghost` `sm` buttons; the current step uses the selected-row gray (`bg-white/15`, §5.4), never a violet fill; unreachable steps keep the muted text at full opacity. Mobile toggle (decision 2026-12-05): current step icon + label (`truncate`, like its menu row), « Étape n sur N » under it in `text-xs text-muted-foreground`: `secondary`
- Overview page « Capacités et traits » (decision 2026-12-05): the sheet list rows (§5.3.3 `ListRow` in an `Accordion type="multiple"`), collapsed by default: name + muted summary line (level · via …), the full description in the expanded row (tinted open row); a feature without description is a plain row with no chevron. Level pages (`levelGains`) keep their rows open
- Chosen spells: the Magic tab row (§5.3.7), never cards: plain row (`rounded-[10px]`, `border-b border-border`, hover tint), name `text-sm sm:text-base font-semibold`, level and source as `RowPills`, out-of-range warning with an icon, edit / remove `ghost` `icon-sm` at the end; manual spell dialog: sectioned layout (`dialog-sections.ts`)
- Blocking pages on the summary: a plain error line (icon + text) with links, no tinted box

## 5.4 Menus (Dropdown, Context Menu, Select, Combobox)

Every floating menu shares one style, defined once in `components/ui/menu-styles.ts` and applied by the primitives (`dropdown-menu`, `context-menu`, `select`, `searchable-select`, `multi-select`, `combobox-input`, `tag-input`). The GM space menu of the sidebar is the visual reference.

- Surface: `bg-popover border-frame rounded-[14px] p-1.5`
- Row: `rounded-[10px] px-3 py-2 text-sm text-white`, hover and keyboard highlight `bg-white/10`
- Selected/checked row: `bg-white/15 font-medium`; check icon in white only for checkbox/radio items of the primitives. Selection rows of the GM space menu (campaigns) use the background alone, no check icon, and expose `aria-current="true"`; the selected and hover backgrounds are on the whole row (wrapper), including the touch overflow (⋮), and the campaign name always stays on one line (`truncate`, tooltip when cut)
- Leading icons: `size-4`, `text-white/60`; destructive rows: `text-destructive`, hover `bg-destructive/10`
- Separator: `mx-1 my-1 h-px bg-white/10`

Consumers must not restyle menu rows or surfaces locally (sizing such as `w-*`, `max-h-*`, `z-*` is fine).

Sidebar context menus and touch overflow menus show an icon per action (FR-sidebar-context-actions). Default icons are mapped by action id in `components/layout/Sidebar/shared/sidebarActionIcons.ts`.

## 5.5 Sidebar Rows

- Selected character row: `bg-white/15` (same gray as selected menu rows), white bold text, no left bar and no label shift; hover `bg-white/10`
- Group header: no resting background (hover `bg-white/10`), label always bold, one line (`truncate`), no name tooltip on hover; the full name is the first label of the group menu (`⋮` / right-click) (FR-sidebar-context-actions). The label lines up with its characters: header `pl-1` + `size-4` chevron + `gap-2` = characters `ml-4` + `px-3` (28px)
- Create buttons (character, group): `buttonVariants({ variant: "primary", align: "start" })`, full width, icon on the **left** of the label

## 5.6 Numeric Inputs

All numeric fields use `components/ui/number-input.tsx` (`Input type="number"` delegates to it):

- `startAdornment` (icon) and `endAdornment` (unit) render inside the field
- The frame (`inputFrameClassName`) owns background, radius, focus and invalid state, so the focus frame wraps the whole field (icon + input + unit + stepper), not only the native input
- `className` styles the frame (width, height, radius, background); typography is inherited by the input
- Custom stepper without border or divider, flush against the right edge, out of the tab order (keyboard uses arrow keys)
- `StoredUnitNumberInput` and `StoredUnitFeetRangeInput` build on the same frame

## 5.7 Initiative Tracker Table

The tracker (FR-combat-initiative-tracker, Tracker Table Layout) is one table card, not a list of row cards:

- Card: `rounded-[24px] bg-card shadow-xl overflow-hidden`; zones split by `border-border` lines: header toolbar (fixed `min-h`, selection tools left, roster actions right), column headings, rows, footer. Header and footer stay on `bg-card` (level 1); the rows area is `bg-gray-middle-light` (level 2, raised rows) so the content reads apart; fields inside rows (initiative input, GM HP button) use `bg-gray` (level 3) to stay visible; row buttons keep the `secondary` type (its border outlines them)
- Spacing: zones `px-3 sm:px-5`, rows `py-3`, toolbar / headings / footer `py-3`, one column gap `gap-x-4`
- Columns: conditions `minmax(10rem, 1fr)` (one full pill + edit button always fits), group `minmax(4rem, 14rem)` (gives up width first); no tablet compaction of badges (no icon-only badges, no `…` counter, no chevron details line)
- Rows: square, `border-b border-border` between rows; a state tints the background only (`bg-blue/35` active turn, which wins over `bg-red/35` dead and `bg-yellow/30` unconscious); no ring on rows except the temporary green reveal halo (FR-tracker-combatant-reveal)
- Columns: selection · show · initiative · character · AC · HP · conditions · group; every value and heading left-aligned except the HP value, centered in its button; selection / show / initiative are narrow fixed tracks; name and group capped at 20 characters (`…`, full value in `title`)
- Avatar: `size-9 sm:size-10` round bubble before the name; without image (or hidden identity) a decorative placeholder with the same shape: `bg-gray` + Lucide `User` `text-white/40` (same fallback as `MediaAvatar`)
- Read-only initiative: plain `tabular-nums` text, no field frame; editable fields (initiative input, GM HP button) keep the field frame
- Row buttons: `secondary` icon-only (`icon-sm`), icon colors unchanged (show: green when visible); the mobile expand-details chevron is `ghost` (disclosure toggle, no box)
- Footer: three zones (`grid-cols-[1fr_auto_1fr]`): preparation status left, joined control `previous | Round N | next` centered (secondary buttons, square inner corners, dividers, the round in the middle is plain text), End combat / Cancel / Start on the right
- Leave initiative: `destructive` button, no local restyle
- Condition badges: no help icon; the badge itself is the help trigger (tooltip after 0.5 s hover, on focus, or toggled by click)
- Tracker dialogs: sectioned style shared with the codex / library dialogs (`DialogContent` `p-0 gap-0`, header `border-b border-frame`, body `px-6 py-4`, footer `border-t border-frame px-6 py-4`), from `components/ui/dialog-sections.ts`; the header holds the title only, descriptions and hints open the body; no bordered box in the body (field groups are plain `fieldset` + muted uppercase `legend`)
- Mobile toolbar: one line; the selected count shows the number alone (`sr-only` full label), action labels hidden behind icons
- Fit to screen: the page `main` is a flex column; from `min-height: 30rem` the page wrapper and the card take `min-h-0` (`TRACKER_FIT_SCREEN_CLASS`) so the card shrinks to the screen; header and footer `shrink-0`, the rows area `min-h-0 overflow-y-auto` with the project scrollbar tokens (`TRACKER_ROWS_SCROLL_CLASS`), focusable region labelled « Combattants ». The card uses `overflow-clip` so it never shrinks below its content on short screens (the page scrolls there)
- Page: `max-w-[1520px] mx-auto`; from `2xl` the wrapper also takes `my-auto` (vertical centering when shorter than the screen, no clipping when longer)
- Mobile footer (below `sm`): navigation group left (icons), End combat right with the short label
- Mobile: same card; rows become thin stacked blocks (`py-2.5`) separated by the same line; no line between the parts of one block, spacing only; collapsed line: checkbox · `size-7` avatar + name (`flex-1`) · HP button without label (`w-28`, fits `000/000` + icon) · ghost chevron; expanded: line 2 initiative / CA / group (`grid-cols-3`, muted uppercase labels), line 3 display button + condition editor (icon only, `items-center`), no active-turn pill
- Active turn scroll: the rows area scrolls (smooth, `auto` under reduced motion) so the active row is second
- Sheet combat footer (`CombatBanner`): no turn controls nor round; `border-t border-frame pt-3`, padding `px-4 sm:px-6 md:px-8` like the sheet edit footer; one line from `sm`: « your turn » (`text-primary-light`, player's turn only) · combatant strip (chips `rounded-[13px]`, names cut at 10 characters; active turn `ring-blue` (sky blue) on the avatar; the sheet on screen is the selected chip `bg-gray`; own character `text-primary-light`; others muted text) · edit actions after a `border-l border-border`; mobile: strip, then edit actions under it (each button `flex-1 basis-0` below `480px`, the export button filling its wrapper; right-aligned natural widths above); the strip keeps its scroll position across sheet navigations and only scrolls on a turn change; a chip is a link to the combatant's sheet (no stats panel); while the next sheet loads the combat footer replaces the skeleton footer (`CharacterSheetLoading`)

## 6. Responsive Baseline

## 6.1 Breakpoints Actively Used

Breakpoints observed in most UI areas:

- `sm` (>=640): first comfort step (padding, typography, icons, toasts)
- `md`: layout and density progression for tablet
- `lg`: major repositioning (Character headers, heights, footer spacing)
- `xl`: main grid switches (Welcome/Profile)
- `2xl`: marginal usage

## 6.2 Structural Responsive Behaviors

- Sidebar:
  - Desktop: visible from `md`, fixed width (`SIDEBAR_WIDTH`, `components/ui/sidebar.tsx`)
  - Mobile: sheet/overlay mode, slightly wider (`SIDEBAR_WIDTH_MOBILE`)
- Header:
  - Compact mobile padding (`px-2`) then `sm:px-4`
- Business pages:
  - Local vertical overflow handling (`overflow-y-auto`)
  - Capped content width (`max-w-*`, for example `max-w-7xl`, `max-w-[1520px]`)
- Character pages:
  - Header stacks on mobile, then reorganizes at `lg` (`lg:flex-row-reverse`)
  - Tabs are horizontally scrollable on mobile, then wrap/show fully on desktop

## 6.3 Responsive Behavior in Dense Components

- Profile:
  - Grid switches to 2 columns at `xl`
  - Buttons and text scale progressively (`sm`, `md`)
- Welcome:
  - Cards are 1-column, then 3-column at `xl`
  - CTA height adapts (`min-h-10` -> `sm:min-h-11`)
- Initiative Tracker:
  - Container padding scales (`px-3 sm:px-5 lg:px-8`)
  - Table width is constrained (`max-w-[1520px]`)

## 6.4 Overflow and Text Containment

Responsive layouts must never allow visible text or controls to escape their parent container.

- Dense rows, tables, cards, toolbars, and dialogs must define explicit min/max constraints for each column or region (`minmax(0, 1fr)`, bounded fixed columns, `max-w-full`, `min-w-0`).
- Long names, labels, translated strings, and dynamic user content must use a deliberate strategy per context:
  - `truncate` for single-line scan fields such as table cells, headers, names, groups, and compact metadata.
  - `break-words` or wrapping badges for detail panels, expanded cards, and places where complete content is more important than row height.
  - Icon-only responsive buttons with accessible names when mobile width cannot support visible labels.
- Horizontal scrolling is a last resort for intentionally wide inspection surfaces only. Primary workflows such as combat rows, forms, and action controls must reflow, truncate, or collapse details instead of creating accidental page-level horizontal scroll.
- Responsive verification must include the smallest supported mobile width and tablet widths with long translated labels and long dynamic content.

## 7. Observed Visual Accessibility Patterns

- Visible focus styling exists on interactive primitives (`focus-visible:ring-*`, `focus-visible:border-*`)
- Contrast is reinforced on active states (battle tab with white text, dark surfaces)
- ARIA attributes are used frequently in complex zones (tabs, menus, action buttons)

## 8. Design Governance Rules (for New Frontend Features)

1. Reuse existing `components/ui/*` primitives first before introducing new visual patterns.
2. Follow the existing custom palette for domain colors; avoid new hardcoded colors without an explicit decision.
3. Follow the dominant spacing scale (`2/3/4/5/6/8/10`) and keep a mobile-first approach.
4. Preserve the established typography hierarchy (`text-xs` to `text-3xl`) with progressive breakpoint scaling.
5. Preserve the rounded corner language of interactive controls (radius owned by `buttonVariants` and `tabs.tsx`).
6. For every new page/feature, explicitly define responsive behavior across `sm`, `md`, `lg`, and `xl` when relevant.
7. Prevent horizontal overflow and text escape by design: define column bounds, use `min-w-0`, apply `truncate`/wrapping intentionally, and verify long content at mobile and tablet widths.
8. If a deliberate deviation from this baseline is required, document the exception in this file before generalizing it.
9. Documentation names tokens, constants and the file that owns them; it never copies their values (hex colors, sizes, radii, breakpoints, ratios measured on a given value). The configuration file is the single source of truth, so a value change never leaves a stale document.

## 9. Frontend Accessibility Baseline (Mandatory for Every Front Ticket)

Accessibility must be considered a default requirement for all frontend work (new feature, update, or refactor impacting UI behavior).

## 9.1 Minimum Accessibility Checklist

Every frontend ticket must include, at minimum:

1. Keyboard operability:
   - All interactive elements are reachable with `Tab`.
   - Activation works with keyboard (`Enter` and/or `Space`) when relevant.
   - No keyboard trap is introduced.
2. Visible focus:
   - Every interactive control has a visible focus style (`focus-visible:*` patterns).
   - Focus remains visible on dark surfaces and high-density UI.
3. Semantic structure:
   - Proper semantic elements are used when possible (`button`, `a`, `main`, headings in logical order).
   - ARIA is added only when native semantics are insufficient.
4. Naming and ARIA:
   - Interactive controls have an accessible name (visible label or `aria-label`).
   - State attributes are present when needed (`aria-expanded`, `aria-selected`, `aria-current`, `aria-busy`, etc.).
5. Contrast and readability:
   - Text and interactive states remain readable against background colors.
   - Color is not the only channel to convey critical meaning.
6. Forms and validation:
   - Inputs are associated with labels.
   - Errors are perceivable and linked (`aria-invalid`, `aria-describedby`).
7. Dynamic UI feedback:
   - Loading and async states are communicated (`aria-busy`, status regions, or equivalent patterns).
   - Important status changes are announced accessibly where needed.

## 9.2 Expected Ticket-Level Verification

For each frontend ticket, implementation should include explicit accessibility verification before completion:

- Keyboard pass on impacted screens/components.
- Focus visibility check in all modified interactive controls.
- Screen-reader naming/state sanity check for newly added interactions.
- Quick contrast sanity check for changed color combinations.

## 9.3 Reuse First

To reduce regressions, prefer existing project primitives that already embed accessibility behavior:

- `components/ui/button.tsx`
- `components/ui/tabs.tsx`
- `components/ui/sidebar.tsx`
- `components/ui/dialog.tsx`
- `components/ui/select.tsx`
- `components/ui/input.tsx`
- `components/ui/disabled-trigger.tsx` (around any disabled button that carries an explanation: keyboard focus and tooltip)

If custom behavior is required, match the same accessibility level as these primitives.

## 10. Frontend Definition of Done (DoD) - Quick Template

Use this checklist as a completion gate for every frontend ticket.

- [ ] **Design baseline respected**: spacing, colors, typography, and responsive behavior align with this document.
- [ ] **Keyboard navigation validated**: all impacted controls are reachable and operable via keyboard.
- [ ] **Focus visibility validated**: visible focus exists on all impacted interactive elements.
- [ ] **Semantics and ARIA validated**: accessible names/states are present and coherent.
- [ ] **Form/error a11y validated** (if forms are touched): labels, error linking, and invalid states are correctly exposed.
- [ ] **Contrast sanity check done**: updated UI remains readable in its target contexts.
- [ ] **Responsive sanity check done**: behavior verified at relevant breakpoints (`sm`, `md`, `lg`, `xl` when applicable).

Recommended final note format in ticket completion:

`Frontend DoD passed: design baseline, accessibility checks, and responsive validation completed.`

## Welcome and Empty-Space Fallback Pages

The Player space fallback (`/characters`) and the Campaign fallback (`/campaigns/{id}`) share `components/layout/Welcome/FallbackLayout.tsx`: the Welcome option illustration on top (decorative, `alt=""`), then a plain text block (no card) below it, with an optional eyebrow (`text-primary-light`), one `h1`, a `text-muted-foreground` description, CTAs and an optional hint. Width is capped at `max-w-xl`; CTAs stack on mobile and sit side by side from `sm`. Primary CTA = violet accent, second CTA = `secondary`.
