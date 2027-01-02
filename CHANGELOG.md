# Changelog

## [Unreleased]

### Added
- German, Brazilian Portuguese (`pt`) and Italian: interface, public site (landing page slugs, titles, descriptions, `hreflang`, `llms.txt`), Keycloak login pages and e-mails, OTP e-mails, D&D 5e (2014) ruleset texts (seed version 40) and Storybook. The three languages are offered in the language selectors and saved as the account language; older release notes are shown in English, and Codex content stays in French, English and Spanish (FR-profile-language-preference)
- Parity test of the messages of every supported locale (keys, ICU arguments, tags) and completeness test of the ruleset labels

### Fixed
- Missing background texts in the English and Spanish messages
- The Keycloak login pages now declare the language they are displayed in (`lang` attribute)

## [2.12.2] - 15-12-2026

### Fixed
- Fixed the referral link losing its code: the profile link `/{locale}?ref=CODE` lands on the public home, which now keeps the code on the device for the first login, like the app shell (FR-public-site)
- Fixed quick links of another space showing after a space switch: a late answer of the previous list request no longer replaces the list of the new space (FR-sidebar-quick-links)
- Fixed `GET /user/me` answering 500 (`E11000 duplicate key`) when two requests reach the first connection of an account at once: the second one now reuses the account created by the first, and the first-connection effects (name normalization, verification e-mail) still run once (FR-user-email-verification)
- E2E suite aligned with the ruleset-driven builder flow (choices, overview, class options, spell counts that block « Suivant »), Stripe billing country and app toasts covering « Payer »; the referee now arrives through the public home; mobile breadcrumb toggle and the profile page wait no longer stuck on a `/user/me` cut by the SSO redirect

### Changed
- E2E: scenarios that send a real e-mail (Keycloak registration, « E-mail » step of the verification gate) need Mailpit or the new `E2E_EMAIL` mailbox (`+` aliases, one per account) and are skipped otherwise; every other test account keeps a fictitious, already verified address

### Versions
- Web client 2.12.2; session 1.8.0; adventure 2.12.1; gateway 2.7.0; media 1.2.3; payment 1.3.1; admin 1.4.0

## [2.12.1] - 15-12-2026

### Fixed
- Fixed the payment service crashing at startup (`Cannot find module '.prisma/client/default'`): the production image now ships the Prisma client generated at build time, which the production-only `npm ci` does not produce
- E2E suite aligned with v2.12.0: sign-in starts from `/{locale}/welcome` (the locale root is now the public home), test accounts created without the `VERIFY_EMAIL` default action, registration goes through the e-mail verification screen, and selectors follow the new UI (blank-sheet creation choices, field help buttons, profile switches, newsletter opt-out confirmation, « Déplacer » offered with a single group)

### Versions
- Web client 2.12.1; session 1.8.0; adventure 2.12.0; gateway 2.7.0; media 1.2.3; payment 1.3.1; admin 1.4.0

## [2.12.0] - 14-12-2026

### Added
- Public site in the web client, served on the single domain `chariot.tools`: home, legal pages and character builder landing pages, rendered on the server, indexable (sitemap, hreflang, `robots.txt`, `llms.txt`) and translated in `fr`, `en` and `es`; replaces the separate landing page and the `app.chariot.tools` domain (FR-public-site)
- Character builder without an account: guest sheet protected by Cloudflare Turnstile, PDF download, and the sheet is saved to the account at sign-in (FR-character-builder-guest); PostHog analytics loaded only after consent
- Ruleset-driven character builder: generic engine fed by the `dnd5e-2014` ruleset (13 classes, subclasses, races, backgrounds, equipment, spells), imported with `npm run ruleset:import`; the builder is the recommended choice of the creation dialog (FR-ruleset-character-builder)
- Level-up as a draft: prepare, edit and validate the next level from the sheet with the builder; the builder answers are stored on the character (FR-character-level-up-draft)
- Encounter builder (beta): pick monsters from the community library within an encounter budget and create the NPCs of a group in one go (FR-group-npc-encounter-builder)
- "?" help on every character sheet and builder field (business meaning and technical rules), with a profile preference enabled by default (FR-character-field-help)
- Light theme: Dark / Light / System preference in the profile, also applied to the Keycloak pages and the PDF export
- E-mail verification: new accounts verify their address at registration, existing accounts go through a blocking account gate (resend with a 60 s cooldown); the API refuses unverified accounts (`403 EMAIL_NOT_VERIFIED`) (FR-user-email-verification)
- Newsletter consent: opt-in at registration and in the profile, mandatory reason on opt-out, consent included in the profile export (FR-profile-gdpr)
- Admin user directory (`/users`): Keycloak identity merged with the Chariot account, search, filters, last login and last activity, CSV export of newsletter subscribers (FR-admin-user-directory); session and payment drill-downs in the admin KPIs
- Session launch roster stored at launch (`session_launch_members`) for the admin KPIs
- Pull to refresh on touch screens; monster quantity in the community library selection queue
- Data scripts in the adventure service: `users:names-cleanup` and `users:email-verification-reset` (dry run by default, `--apply`)

### Changed
- Initiative tracker rendered as a single table card: fixed header and footer, scrolling rows, background-only states, death saves in the HP dialog at 0 HP, thinner mobile rows; the sheet combat footer no longer drives turns (FR-combat-initiative-tracker)
- Character sheet PDF export restyled like the app cards, with blank lines for play-time values and a `www.chariot.tools` footer link (FR-character-sheet-pdf-export)
- First and last names validated and normalized (letters, spaces, apostrophes, hyphens, 1 to 50 characters) in the API, the web client and the Keycloak registration form; usernames typed in lower case; invalid names open a blocking "irregular account" gate
- E-mails sent in the account language; Keycloak e-mails follow the design tokens with a PNG logo
- UX batch (#1537): move a character with a select and create the group on the fly, group pickers as checkbox lists, switches for every profile preference, visible pressed state of toggle buttons, no zoom on field focus on mobile, selects opening under their field on touch screens, GM space announced on space switch, space kept consistent with the page on back / forward
- Dependency updates across all services; Alpine packages upgraded in every production image (Trivy)

### Fixed
- Fixed the player sidebar staying without NPCs after a failed load until the cache was cleared
- Fixed the game master menu staying open after selecting, creating or deleting a campaign
- Fixed the game master staying on a player's sheet after the session ended
- Fixed post-login navigation racing with the account locale sync (empty `/{locale}` page)
- Fixed attribute updates through the Keycloak admin API erasing first name, last name and e-mail

### Security
- The gateway answers `404` to any path with an `internal` segment; inter-service secrets are compared in constant time; unused internal payment endpoint removed (FR-security-internal-routes)

### Deployment
- Session: the `session_launch_members` migration runs at startup
- Adventure: after deployment run `docker exec chariot-adventure-<env> ruleset-import` (the builder answers `No published ruleset` until then; seeds are embedded in the image), then `users-names-cleanup` and `users-email-verification-reset` (dry run first, then `--apply`)
- New variables: `TURNSTILE_SECRET_KEY` (adventure), `CHARIOT_EMAIL_LOGO_URL` and `CHARIOT_PRIVACY_POLICY_URL` (sso), build secrets `*_SITE_URL`, `*_POSTHOG_KEY` and `*_TURNSTILE_SITE_KEY` (web); `SHOWCASE_URL` removed (adventure, payment)
- Keycloak: `KC_HOSTNAME` is now the full public URL; `keycloak-config.sh` enables e-mail verification and the new user profile validators; add the `chariot.tools` redirect URIs and web origins to the `chariot-app` client of existing realms
- Single domain, redirected at the Cloudflare edge (no Traefik router): with the `app` and `www` records proxied, add a dynamic Redirect Rule `http.host in {"app.chariot.tools" "www.chariot.tools"}` → `concat("https://chariot.tools", http.request.uri.path)`, query string preserved, `301`; point the `chariot.tools` apex to the VPS
- Integration moves to `integ.chariot.tools`: same Cloudflare rule from the former integration app host; `FRONTEND_HOST` / `FRONTEND_URL` and the `INTEG_API_URL` / `INTEG_SITE_URL` secrets on the new host; `integ.chariot.tools` added to the `chariot-app` client redirect URIs and web origins (realm export and existing realm)

### Versions
- Web client 2.12.0; session 1.8.0; adventure 2.12.0; gateway 2.7.0; media 1.2.3; payment 1.3.0; admin 1.4.0

## [2.11.3] - 13-11-2026

### Fixed
- Fixed the character sheet being saved again when reopening edit mode right after a save: the form is reset to the saved character (no pending change, Save disabled), and the Edit and Save buttons no longer share a DOM node, so a click on Edit can no longer submit the form

### Versions
- Web client 2.11.3; session 1.7.2; adventure 2.11.0; gateway 2.6.3; media 1.2.2; payment 1.2.2; admin 1.3.2

## [2.11.2] - 13-11-2026

### Added
- Quick links can be made visible from all of a user's campaigns and/or from the player space; the sidebar lists own links first, then shared links under a "Common links" separator, with a dedicated delete confirmation
- Long rest for NPCs, for the game master's player characters outside a session, and for a whole group (context menu of an active group, the only action available in session); ticking "short rest" on an ability also ticks "long rest"
- Companions tab rework: multiple selection, search bar and refreshed layout
- Opt-in Playwright performance project (`make e2e-perf`) measuring the SSO round trip on a throttled 3G network, and a local production build of the web client (`make web-prod-local` / `make web-dev-local`)

### Changed
- Faster first load: the root layout only renders Keycloak and the auth skeleton while the app shell loads in parallel (initial JS of `/fr` ~606 → ~218 KB gzip), layout dialogs and sheet edit forms load on demand, post-login requests run in parallel and identical concurrent GETs are shared
- Lighter SSO login page: the chariot theme inlines a PatternFly subset (~235 → ~31 KB gzip) and brand SVGs are optimized; dev Keycloak caches theme resources by default (`KEYCLOAK_THEME_STATIC_MAX_AGE` / `KEYCLOAK_THEME_CACHE` to opt out)
- Same-origin API: integ/prod Traefik serves the gateway under `https://${FRONTEND_HOST}/gateway/*` (prefix stripped, cookies dropped); every API caches CORS preflights for two hours (`maxAge: 7200`)
- Bento layout of the character sheet tabs, character sheet forms reworked (multiclass picker, hit dice per class, visible damage column labels, dice notation help, shared delete buttons, spell damage typed as a dice formula such as `8d6+2`)
- Initiative tracker: the automatic initiative bonus is made explicit while entering rolls and hidden once combat starts, Tab chains initiative inputs in displayed order, and the mobile card is more readable
- Session lobby: participant cards show the character name first and use the same deterministic order for every client (GM, then join time); "Back to Session" only appears for a launched or joined session
- Hit points fields list current HP before max HP, and current HP follow max HP at full health
- Group and campaign names are limited to 50 characters on create and rename (API and dialogs, with a counter and field-level error); long names are truncated with the full name on hover
- Sidebar marks the selected campaign with a background instead of a check icon; copy buttons keep a neutral, fixed-width confirmation
- Responsive fixes: shop pricing, release notes version picker on mobile, profile identity card with a round avatar, referral tiers on mobile and tablet
- Adventure MongoDB image pinned to 8.2 (`mongo:latest` now resolves to 9.0) and mongod logs sent to stdout with Docker log rotation
- Dependency updates across all services (NestJS 12.3, Next.js 16.4.5, lucide-react, AWS SDK, …)

### Fixed
- Fixed the game master going through `/welcome` at the end of a combat: the last consulted sheet is stored without locale prefix
- Short rest always shows the recovered hit points line (+0 by default)
- Browser autofill no longer forces a light background on form fields

### Deployment
- Set `FRONTEND_HOST` in the gateway `.env`, deploy the gateway, then point `INTEG_API_URL` / `PROD_API_URL` to `<app host>/gateway` and rebuild the web client

### Versions
- Web client 2.11.2; session 1.7.2; adventure 2.11.0; gateway 2.6.3; media 1.2.2; payment 1.2.2; admin 1.3.2

## [2.11.1] - 06-11-2026

### Fixed
- Fixed the game master not receiving real-time session updates (joining players, requested tokens) until a page reload: the session gateway now waits for JWT authentication to complete before processing a socket's events, so an early `session:join` can no longer run unauthenticated
- Fixed participant names, profile pictures and characters staying empty (`...`) in the session lobby and sidebar: participants joining after the lobby opened now get their profile resolved, and failed profile lookups are retried
- Fixed the integration adventure service being unable to validate session access because `CHARIOT_SESSION_API_URL` was not injected (an error is now logged when it is missing outside dev/test)

### Versions
- Web client 2.11.1; session 1.7.1; adventure 2.10.1; gateway 2.6.2; media 1.2.1; payment 1.2.1; admin 1.3.1

## [2.11.0] - 06-11-2026

### Added
- NPCs can now be linked to a player character and shown in the player space: companion nesting in the sidebar, a companions tab on the sheet, and "Retirer" wording to unlink
- Custom effects and multiple damage entries in combat: new effect picker in the initiative tracker, synced across the session, plus multi-damage spells
- Community (codex) pages can be shared through a link or QR code, with the target preselected on arrival
- Welcome onboarding fallback pages for empty player and campaign spaces; the logo now resolves to the current space
- Playwright end-to-end scenarios tooling

### Changed
- Unified neutral theme: centralized color tokens, higher text contrast, consistent borders and scrollbars, and removal of the logo background image
- Sidebar separates the session character from out-of-session characters; groups and companion nests can be collapsed even with an active character
- Session character pickers (join dialog and lobby) follow the same order as the player sidebar
- Major dependency upgrades across all services (TypeScript 6, ESLint 10, Jest 30 on payment) and reworked Dependabot grouping

### Fixed
- Closed an IDOR on `GET /user/:id`: it now returns a public profile only, and requires a session shared by both users (new session endpoint `validate-co-participant`; deploy session before adventure and web)
- Accessible password visibility toggle on the Keycloak login theme (focus outline, `aria-pressed`)
- Restored `@nestjs/swagger` 11 on payment to unbreak `npm ci`

### Versions
- Web client 2.11.0; session 1.7.0; adventure 2.10.0; gateway 2.6.2; media 1.2.1; payment 1.2.1; admin 1.3.1

## [2.10.1] - 21-10-2026

### Changed
- Removed applicative HTTP rate limiting from the API gateway; throttling is handled at infrastructure level instead of returning HTTP 429 during heavy session sync
- Session lobby layout: session title, remaining-time timer, and participant cards share a consistent header row

### Fixed
- Fixed post-session navigation always sending users to Welcome after close, expiry, or an unavailable session: game masters stay on their campaign when already there, players return to their character or normal post-login destination, and Welcome is used only when they have no characters
- Fixed post-login destination resolution ignoring characters beyond the first group in a campaign
- Fixed intermittent session creation failures under concurrent create/join races on Postgres unique constraints
- Fixed production adventure service unable to validate session access when `CHARIOT_SESSION_API_URL` was not injected into the container

## [2.10.0] - 16-09-2026

### Added
- Added unified observability across APIs and the web client: structured logs to Loki, traces to Tempo (OTLP), and Prometheus metrics scraped locally by Grafana Alloy
- Added Grafana Alloy as the Chariot-side metrics collector (dev, integ, and prod), with authenticated remote write and local `/ready` blackbox probes
- Added `/ready` (APIs) and `/api/ready` (web) endpoints used by Alloy health probes
- Added admin Business navigation: AARRR funnel dashboard plus Adventure, Session, and Payment KPI pages
- Added session `launchedAt` timestamp so lobby-to-launch conversion and duration KPIs are accurate
- Added persistence of the admin KPI period filter (preset and chart granularity) across Business and Payment pages

### Changed
- Alloy UI is bound to localhost in development; metrics remote write is authenticated instead of accepting anonymous writes
- Web client bumped to 2.10.0; adventure 2.9.0; session 1.6.0; gateway 2.6.0; payment 1.2.0; media 1.2.0; admin 1.3.0

## [2.9.0] - 06-09-2026

### Added
- Added player character sheet PDF export (dark or light theme) from the sheet and the sidebar; NPC export is visible but disabled (coming soon)
- Added concentration tracking in the initiative tracker: set, replace, or clear a concentration spell; CON save reminder when hit points decrease
- Added in-session GM community library (grimoire) from the header: browse spells, monsters, and premade characters without leaving the session
- Added spell school filter in the community library spell search
- Added game system attribute on campaigns and characters (D&D 5e, extensible)
- Added community library game system filter on spell and monster search
- Added community library NPC search across monsters and premade player characters
- Added initiative modifier next to the initiative roll (stored total is roll + modifier)
- Added session remaining-time warning toast when 30 minutes are left
- Added removal of whole combatant groups from the initiative tracker
- Added sticky header on ability/trait edit sections
- Added automatic wheel refund when a participant leaves the lobby before launch, and a launch gate requiring deposits to match participant quota

### Changed
- Renamed Codex to community library across the product
- Session remaining-time countdown moved from the header to the session lobby; the header shows a live indicator with warning and critical tones
- Session join code and QR invite are hidden after the session is launched
- Hit point fields display max HP before current HP
- Spell-level accordion categories appear only for levels that have at least one spell
- Combat action section headings remain visible when the list is empty
- History tab appearance card sizes to its content instead of stretching to neighboring cards
- Duplicate character and group names receive a numeric suffix
- Web client bumped to 2.9.0; adventure 2.8.0; session 1.5.0

### Fixed
- Fixed nested dialogs (Codex, confirms) closing the character form on Escape: Escape now dismisses only the topmost overlay
- Fixed campaign context drifting on browser back/forward: URL campaign, sidebar groups, and open sheet stay aligned
- Fixed session character labels showing technical IDs instead of names
- Fixed GM "My Players" sidebar section during sessions
- Fixed avatar upload and media URL handling edge cases
- Fixed wheels balance display and lobby deposit progress when the roster changes
- Fixed redirect to the assigned character sheet from the session lobby
- Fixed contrast, placeholders, scroll, and add-spell UX in character forms
- Fixed post-login navigation after account switch
- Fixed pending initiative values being lost when combat starts while a field is still focused

## [2.8.0] - 26-06-2026

### Added
- Added QR code and invite links in the session lobby so players can scan or copy a link to join
- Added external quick links on campaigns: GM can add, edit, and remove custom sidebar links with icons
- Added character sheet avatar images: upload from the sheet header, displayed on sheets, initiative tracker, and session lobby
- Added profile photos: upload and display a user avatar on the profile page and in sessions
- Added new media service for secure image upload, processing, and presigned delivery (character avatars and user profile photos)
- Added ability/trait usage counters aligned with spell slots: abilities with a counter show max uses and decrement on use from the sheet view
- Added dual-range support for action reach (e.g. `24/96` ft/m)
- Added contextual help visible on all devices: info tooltips open on tap on mobile and tablet, not hover-only
- Added visual feedback at checkout when a promo code cannot be applied (expired, minimum purchase not met, not yet active, etc.)
- Added session wheel deposit bar in the redesigned session lobby

### Changed
- Session lobby moved from a full page to a modal with a complete visual redesign
- In-app navigation now uses the Next.js router instead of `window.location.href` for smoother transitions and correct locale handling
- Version number moved from the sidebar footer to the profile "What's new" section alongside release notes
- Short and long rest actions are no longer available outside an active session
- Referral section redesigned: clearer tier progress, rules, and copy-link actions for sponsor and referee
- Functional rule identifiers migrated from numeric IDs (`FR-001` …) to semantic slugs (`FR-domain-feature`) for easier maintenance
- Docker dev compose configuration adjusted to reduce local performance degradation

### Fixed
- Fixed archive group confirmation toast always appearing in English regardless of user language
- Fixed empty GM space after deleting all campaigns: user is now redirected to the player area
- Fixed ability/trait description textarea border being clipped in forms
- Fixed ability/trait counter input requiring a value: empty now means no counter (unlimited)
- Fixed history tab size fields: unit conversion and display corrected across all impacted inputs
- Fixed history tab weight fields: spinner arrows now work correctly
- Fixed action range input fields: entry issues resolved and dual-range values accepted
- Fixed Codex French spell names: "Moquerie vicieuse" → "Moquerie cruelle", "Charmer une personne" → "Charme personne", "Rire horrible de Tasha" → "Four rire de Tasha"; removed non-existent "Murmure dissonant" and "Couronne du dément" entries
- Fixed spell slot counter input requiring a value: empty now means no slot tracking for that level
- Fixed character form not pre-selecting a first class, making "add a second class" confusing
- Fixed coin input display glitch on certain viewports in character forms
- Fixed spell slot fields too narrow on mobile
- Fixed session join code input cropped on small screens
- Fixed "Close session" button hover turning text black
- Fixed "Niv." level abbreviation shown in all languages instead of the localized short label
- Fixed long participant and character names cropped on mobile in the session lobby
- Fixed character creation dialog not responsive on small screens (beta hotfix)
- Fixed session auto-closing when all players were inactive for too long (beta hotfix)
- Fixed GM unable to open player character sheets during a session ("page not found" redirect) (beta hotfix)
- Fixed promo code exploit allowing stacked discounts beyond intended limits
- Fixed promo code resolution returning unclear errors; explicit messages now shown for each failure reason

## [2.7.1] - 20-06-2026

### Fixed
- Fixed Codex spell search dialog closing when dismissing the class, language, or level filter: portaled Radix menus now render inside the dialog layer and outside-dismiss is suppressed while a filter is open (production race condition)

## [2.7.0] - 20-06-2026

### Added
- Added spell filtering by class in the magic tab
- Added spell filtering by spell level in the magic tab
- Added "Select this spell" button alongside "Cast this spell" to allow multi-spell selection before batch-adding them to a list
- Added combat quick view in the initiative tracker: tooltip showing AC, HP, and active effects per character; GM-only interaction bar; per-player character visibility restriction; user icons replacing character images; animated green halo when a character becomes visible to players; animated red halo on character death; GM-configurable character status
- Added right-click context menu actions: move, duplicate, delete, and edit on characters, groups, campaigns, and NPCs; accessible via left-swipe on touch/tablet viewports
- Added keyboard shortcuts for confirmation modals: `Enter` to confirm, `Escape` to cancel
- Added entity duplication from right-click: duplicate a group, a character within its group, a character to "My Characters", or a character to another group
- Added ability to temporarily place an allied NPC in the player group for the duration of a session
- Added token transaction history on the profile page (replaces session history): shows purchases and expenses by default, filterable by type
- Added Wheels balance in the profile popover
- Added unit preference on the profile page: choose between metric (m) and imperial (ft), with optional dual display (primary unit + converted equivalent in parentheses)
- Added unit conversion throughout the app: all distance/range fields convert between ft and m based on user preference
- Added language preference section on the profile page
- Added GDPR controls on the profile page (delete account, change password) in a dedicated "Danger zone" section
- Added in-app release notes modal: shown on first login after a new release; previous releases browsable from the modal and from the profile page; content authored in source and auto-translated
- Added referral section redesign: reduced footprint on the profile page

### Changed
- Spellcaster "Prepare spells" button is now hidden when the character has no level-1 or higher spells available
- Fixed spell reload issue in session: casting a spell no longer resets the magic tab view, keeping the just-cast spell visible
- Improved form error indicators: errors now highlight the specific fields/sections causing validation failures
- Sidebar visual refresh: reduced nested-box effect, improved spacing clarity, and unified hover states
- Profile page refactored into distinct sections (not cards) for better visual hierarchy
- Rest buttons (short and long) color corrected: no longer appear disabled; responsive layout fixed
- Session counter no longer overflows onto the logo on mobile viewport

### Fixed
- Fixed all campaigns not displaying on mobile
- Fixed session counter overflow on the logo in mobile view
- Fixed rest button colors appearing disabled (too dark)
- Fixed rest button responsive layout

## [2.6.1] - 07-06-2026

### Added
- Added free checkout flow for orders at 0 € or below the Stripe minimum charge amount (button "Obtenir gratuitement", no card payment required)
- Added "Cadeau" line in checkout recap when a positive remainder below the Stripe minimum is waived
- Added `stripe-charge.utils` and `POST /stripe/free-order` endpoint (payment service) for zero-amount orders without Stripe card payment
- Added FR-stripe-checkout (Below-Minimum and Free Checkout Orders) functional rule for below-minimum and free checkout orders
- Added player initiative input during active combat (GM-controlled visibility)
- Added bulk NPC visibility dialog in the initiative tracker
- Added `stripOidcCallbackParams` to clean Keycloak OIDC callback query params after login (web + admin)
- Added session WebSocket hardening: shared socket pool, reconnect grace period, roster merge, session-end dedup (FR-session-websocket-lifecycle)

### Changed
- `createPaymentIntent` and `updatePaymentIntent` now return `isFreeOrder` and use chargeable amount instead of raw discounted amount
- Checkout session metadata includes gift amount in total discount
- Initiative tracker: improved responsive layout, accessibility, and bulk selection UX
- Battle tab: refactored action sections (display mode, filters, update panels)
- Session participants now display usernames only (not first name + last name)
- Payment service bumped to 1.0.1; adventure 2.5.1; gateway 2.4.1; session 1.2.1; admin 1.0.1

### Fixed
- Fixed promo codes at 99–100 % being displayed in checkout but charging the full price
- Fixed promo codes at 99–100 % failing to update PaymentIntent amount (Stripe rejects amounts below minimum); order is now routed to the free-order flow instead
- Fixed Stripe Elements context error when applying a 100 % promo code (`CheckoutFreeForm` / `CheckoutPaidForm` split)
- PaymentIntent is cancelled when an order becomes non-chargeable to prevent accidental full-price payment
- Fixed footer buttons visibility in checkout
- Fixed session WebSocket regressions: double connections, false disconnect toasts on refresh, roster wipe on reconnect, duplicate session-end notices
- Fixed gateway 429 rate-limit errors during session sync
- Fixed Keycloak OIDC callback leaving stale query params in the URL
- Fixed SSO SMTP configuration for integ/prod
- Fixed character detail view edge case in session context

## [2.6.0] - 06-06-2026

### Added
- Added colored status icons with tooltips in the initiative tracker
- Added visual differentiation for group membership in the initiative tracker (color or equivalent)
- Added automatic initiative sorting in the initiative tracker
- Added minimum HP constraint in the initiative tracker (HP cannot go below 0)
- Added automatic skip for dead combatants in the initiative tracker
- Added dynamic "View Combat" / "Return to Sheet" button for players during active combat (label and destination switch based on current page)
- Added searchable effect/condition picker when adding a status effect, with optional description display and optional duration (seconds, minutes, hours, rounds, or until end of combat; 1 round = 6 seconds)
- Added effect duration display in parentheses
- Added info icon or tooltip to explain what each effect does
- Added GM choice of visible fields when showing an NPC to players (name, AC, HP, etc.)
- Added bulk initiative entry: GM can select multiple characters and enter a single initiative value for all selected
- Added support for negative initiative values
- Added senses to the player mastery category
- Added senses editing in player and NPC forms
- Added Codex integration for senses (monster preview and autofill on monster selection)
- Added character class in parentheses in the sidebar
- Added decimal support for speed values and all relevant numeric fields
- Added in-session inline editing for coins, HP, and notes without entering full edit mode
- Added automatic temporary HP handling in the out-of-form HP quick calculator
- Added sheet access while in session settings
- Added infinite quantity indicator for cantrips
- Added "Cast" button on cantrips (no-op, for UI consistency)
- Added remaining spell slots display in the cast section
- Added recharge legend at the top of the abilities and traits section when at least one ability recharges on short or long rest
- Added sort icon on the actions section to clarify sorting behavior
- Added action counts in parentheses on filter buttons: Action (n), Reaction (n), Bonus Action (n)
- Added "Add inspiration point" control in edit mode and "Use inspiration point" button in show mode
- Added icon for archived groups

### Changed
- Removed "View sheet" row in the initiative tracker; the sheet is accessible by clicking the character
- Made AC field read-only in the initiative tracker
- Reused the HP quick calculator tool in the initiative tracker
- Changed initiative icon to a more representative one
- Renamed NPC "Languages" category to "Masteries" and moved languages and senses there (aligned with player layout)
- Improved burger menu UX
- Refactored rest UX/UI
- Changed session participant display to use usernames only (not first name + last name)
- Moved player-to-character mapping from tooltip to parentheses in the GM player group
- Refactored spells UX/UI:
	- Improved visual feedback on spell cast
	- Changed "tour de magie" translation to "sorts mineurs" (cantrips)
	- Changed spell slot display to count used slots (e.g. 8/8 when 8 slots have been spent, not when 8 remain)
	- Changed selected spells styling from border to ring
- Refactored abilities and traits UX/UI:
	- Removed individual recharge tooltips when section legend is shown
	- Long ability names are no longer cropped when expanded
- Refactored actions UX/UI:
	- "Actions" is now the default sort
	- Removed tooltips when no actions, reactions, or bonus actions exist
- Changed all form icons to white to match the new background color
- Blocked death saving throws outside active sessions
- Aligned "Cast spell" button and prepared/unprepared badge on the same line
- Blocked inspiration point edits outside active sessions
- Refactored characteristics, saving throws, and skills cards to integrate into the title card like other page elements
- Made button hovers consistent:
	- Removed pink hover on black secondary buttons
	- Removed purple hover on the yellow "Return to session" button
- When a session is launched, the "Launch session" button is replaced by "Close session"
- Improved session display layout when 4 or more players are connected
- Changed "Close session" button color to red to signal a non-trivial action
- Set Codex search language default to the page language (spells and monsters)
- When searching spells/monsters with the "all languages" filter, multilingual entries now appear as separate results (one per language) instead of a single result with an inline language switcher
- Moved language selector from search results to the spell/monster preview panel
- Changed number input spinner arrows appearance

### Fixed
- Fixed session closure flow: players are now kicked out of the session when the GM closes it, with the same fluidity as session launch (they could previously still use rest actions)
- Fixed responsive layout for the HP entry menu (current, temporary, and max HP)
- Fixed visual crop of damage types and action types in forms on laptop viewport only
- Fixed responsive layout for all three action types on NPCs
- Fixed prepared spells not appearing in the magic tab for preparation-based spellcasters before saving
- Fixed prepared spell description card text color (white instead of gray)
- Fixed combat tab display breaking when adding full abilities/traits or full actions
- Fixed Codex language-based search

## [2.5.1] - 09-05-2026

### Added

### Changed

### Fixed
- Fixed prisma generate

## [2.5.0] - 08-05-2026

### Added
- Added a release ticket template
- Added a `Refacto` label
- Added a dedicated "My Players" section above groups for GMs during sessions
- Added icons to visually differentiate "My Groups" and "My Players" sections
- Added access to player sheets for GMs with permission available only during sessions
- Added real-time participant disconnect toasts visible to all session participants
- Added "Load more" button in active groups
- Added "Load more" button in archived groups
- Added "Load more" button in group characters
- Added "Load more" button in "My Characters"
- Added "Load more" button in campaigns

### Changed
- Replaced Renovate with Dependabot
- Changed CI/CD end message behavior to send notifications only when a pipeline problem occurs
- Made ticket context optional

### Fixed
- Fixed visual lag issues


## [2.4.0] - 01-05-2026

### Added
- Added a back button on the profile page
- Added a disabled state for "Join a Session" when no character exists in "My Characters", with a tooltip explaining why
- Added spell preparation support for preparation-based spellcasters
- Added prepared spell highlighting (green) and blocked casting of unprepared spells for classes that must prepare spells
- Added spell casting flow with default casting at the spell's base level and slot consumption tracking per spell level
- Added upcast support from the cast action (dropdown option), including level selection among available higher spell slots
- Added upcast constraints:
	- No upcast for cantrips (level 0 spells)
	- No upcast for level 9 spells
	- No upcast when the character has no access to higher spell levels
- Added long rest mechanics:
	- Reset all spent spell slots to 0 used
	- Reset limited-use counters (for spell and non-spell abilities)
	- Restore current HP to max HP
	- Reset temporary HP to 0
	- Reduce exhaustion by 1 when exhaustion is above 0
	- Added "Long Rest" and "Sleep and Change Prepared Spells" options for eligible spellcasters
- Added short rest mechanics:
	- Players can spend hit dice
	- Warlocks recover all spell slots
	- Abilities and traits marked as short-rest reset are restored
- Added support for limited-use counters on abilities and traits (for example Barbarian Rage, Fighter Second Wind)
- Added reset policy options on abilities and traits:
	- Reset on short rest
	- Reset on long rest
- Added a tooltip on the session timer explaining token validity (8 hours, as long as the session is not left for too long)
- Added a way to voluntarily leave a session
- Added a way to see who is currently in the session
- Added explicit session lifecycle handling to prevent being forced back into a previously active session when trying to start a new one

### Changed
- Reordered Home cards: "Join a Session" and "Create a Character"
- Updated spell deletion button placement in the add-spells UI for better usability
- Added explicit unit guidance for character size input
- Removed bold styling on selected and hovered values in mastery combobox inputs
- Updated form background gray to the new shared Tailwind color token and applied it across forms using the old gray
- Prevented exhaustion level edits outside active sessions
- Updated Chariot logo redirection behavior in GM space to keep navigation consistent with the GM context
- Improved responsive behavior for mastery combobox suggestion lists with auto-scroll into view
- Reviewed and aligned additional edge cases related to session and rest flows

### Fixed
- Fixed duplicate workspace toast notifications triggered when opening the sidebar on mobile
- Fixed profile page cropping and non-scrollable behavior on all non-large desktop viewports
- Fixed mastery combobox option click selection while preserving keyboard navigation behavior
- Fixed XP vs level warning not clearing after entering the expected value
- Fixed passive perception warning not clearing after entering the expected value
- Fixed half-proficiency and expertise labels appearing clickable without toggling their checkbox; label click now toggles the checkbox
- Fixed missing hover state on the inspiration checkbox
- Fixed mastery combobox suggestion panel opening outside the visible page area

## [2.3.5] - 26-04-2026

### Added

### Changed

### Fixed

- Fix CI to use the correct environment variables for the session service


## [2.3.4] - 26-04-2026

### Added

### Changed

### Fixed

- Fix prisma migration in session service

## [2.3.3] - 26-04-2026

### Added

### Changed

### Fixed

- Fix a deploy bug about the prisma generate in the session service that caused the service to crash when start

## [2.3.2] - 26-04-2026

### Added

### Changed

### Fixed

- Fix a bug in the session service that caused the service to crash when deployed in production mode due to a bad path for the build output file


## [2.3.1] - 26-04-2026

### Added

### Changed

### Fixed

- Fix a deploy bug about the prisma client in the session service that caused the service to crash when deployed in production mode

## [2.3.0] - 26-04-2026

### Added
- Addition of an automated deployment tool (Watch Tower)
- Add a tooltip to the spellcaster class
- Hover effects and modify the pointers
- Add the app version to the footer
- Adding a development tool (Linter)
- Session service
- Be able to access all translations via Codex

### Changed
- Make sure the exhaustion level titles are no longer bold
- Make the checkmarks in the app's dropdown menus white
- Place the icons for speed, size, initiative, AC, etc., to the left of the value
- Change the appearance of the button that expands/collapses the list of abilities and traits if that list is empty; also change the tooltip so that the button does not appear clickable (disabled)
- Ensure that when a custom spell is added, the effect type defaults to "utility" to match the first value in the list
- Resize the sidebar collapse button to fit the full width of the page
- 

### Fixed

## [2.2.2] - 10-04-2026

### Added

### Changed

### Fixed
- Submit form for codex innate spellcaster

## [2.2.1] - 10-04-2026

### Added

### Changed

### Fixed
- Fix integ banner


## [2.2.0] - 10-04-2026

### Added
- Added visual environment indicators for integration on Web (for example, red logo variant)
- Added visual environment indicators for integration on SSO (same concept as Web)
- Added visual environment indicators for integration on Keycloak
- Added a visual indicator to clearly show which workspace/space the user currently belongs to
- Added a confirmation modal when switching workspace/space
- Added reusable HP quick calculator controls for character forms(max HP, current HP, temporary HP):
	- `+` to add HP to current value
	- `-` to subtract HP from current value
	- `=` to set an exact value
- Added Challenge Rating input assistance for sub-1 values with fraction presets: `1/2`, `1/4`, `1/8`
- Added keyboard shortcuts for NPC and character forms:
	- `Enter` to submit
	- `Escape` to cancel
- Added keyboard shortcuts for delete dialogs:
	- `Enter` to confirm
	- `Escape` to cancel
- Added multiline support in textarea so `Shift+Enter` and `Ctrl+Enter` create a new line
- Added placeholders across all input fields
- Added PR checklist items for both reviewer and developer:
	- "I tested project responsiveness from my browser"
	- "I tested project responsiveness from my phone"
- Added pre-production integration checks with a target list of desktop and mobile browsers to validate releases
- Added a follow-up track to evaluate automation options for cross-browser/cross-device integration validation
- Added support for marking actions as "bonus action"
- Added support for displaying and sorting `action` vs `bonus action` in action tables
- Added support for multiple damage/healing entries per action (for example `1d6 piercing` + `1d4 poison`) as typed lists

### Changed
- Changed creation flow when no character exists in "My Characters" to allow creating a new character directly without forcing navigation through Home
- Changed ability trait creation UX to auto-expand the newly added trait and auto-scroll into view when needed
- Changed character page header layout to reduce top-area footprint and refocus attention on tab content (image placement/visibility/size adjusted)
- Changed mobile character footer layout for better usability of Edit/Save/Cancel actions
- Changed challenge rating display to use fractions instead of decimal values for sub-1 CR entries
- Changed issue template wording from "je souhaite" to "Je souhaite"
- Changed welcome page assets to use royalty-free images only
- Changed and unified LP/Chariot favicons for better browser rendering and search appearance
- Changed attack and healing bonus fields to support dynamic binding to character sheet values (similar to ability counter dynamics)
- Changed spell action usage to consume dynamic save DC and attack bonus values

### Fixed
- Fixed numeric input behavior for non-null number fields that incorrectly auto-prefill `0` and block user typing scenarios
- Fixed redirection bug after saving from non-General tabs (user should remain on current tab); validated across all player and NPC tabs
- Fixed NPC skill display issue where the correct value appeared only as form placeholder but not in rendered view
- Fixed character list filtering so characters from other workspaces/spaces are never displayed
- Fixed NPC and character validation flow for `Enter` and cancellation flow for `Escape`
- Fixed random behavior where clicking multi-collapse controls in read-only mode showed toast notifications instead of expanding content
- Fixed unique combobox fields in player/NPC update forms that opened suggestions by default without user interaction
- Fixed missing display of resistances and vulnerabilities in player and monster character sheets
- Fixed dependency-related security vulnerabilities
- Fixed NPC spellcasting model assumptions: NPCs do not require player-style spellcasting class
- Fixed monster spell slot handling for creatures using per-day spell usage (for example Green Slaad: `2/day Fear`, `1/day Fireball`) instead of player-like slot-per-level model
- Fixed Codex spellcaster monster hydration to fetch full spell list details when only spell IDs are returned by `findAll` by resolving details via `findOne`
- Improved CI performance and reliability


## [2.1.1] - 18-03-2026

### Added

### Changed

### Fixed
- Fixed visibility issues with the Edit button at the bottom of the page on mobile browsers
- Fixed display issues for certain fields in NPC view/form edit mode when the screen is split into two sections
- Fixed a bug when creating NPCs via Codex
- Fixed a bug in NPC display within the Codex creation list
- Fixed missing class field in the player character form
- Fixed sidebar name not updating after saving a player or non-player character
- Fixed input handling in combobox fields that prevented entering custom values

## [2.1.0] - 06-03-2026

### Added
- Added route to manage Stripe purchases
- Ability to create an entity from Codex
- Form for adding and modifying entities

### Changed
- Adjustment of the overall UX for better user understanding
- Optimization of development tools

### Fixed

## [2.0.0] - 07-02-2026

### Added
- Setup Next.js 15 frontend service with Tailwind CSS v4, shadcn/ui and Keycloak SSO integration
- Add Swagger API documentation with OpenAPI specification
- Add internationalization (i18n) with SSO user preference synchronization (FR, EN, ES)
- Add global error and loading pages with internationalization support
- Add contextual sidebar navigation with Redux state management
- Add welcome page with guided onboarding for new users
- Add reusable character/NPC page layout with panel system
- Add user profile page with Keycloak integration and token history
- Add character history and background display section (Player and NPC)
- Add treasure and currency display section (Player and NPC)
- Add general information display section (Player and NPC)
- Add combat information display section (Player and NPC)
- Add spellcasting and magic display section (Player and NPC)

### Changed
- Standardize Winston logger usage throughout the application
- Restructure microservices architecture: extract monitoring to separate repository and reorganize services (adventure, frontend, sso)
- Align API response format with Codex-API standard (RFC 9457 for errors)
- Add centralized API Gateway for routing, authentication, rate limiting and monitoring
- Simplify Campaign and Group schemas: remove description fields, merge main/npc into active groups
- Harmonize NPC and Player schemas: add conditions, background, treasure and inventory support
- Improve UX/UI: collapsible elements management, visual hierarchy, and mobile optimization

### Fixed

## [1.0.0] - 08-12-2025

### Added


### Changed
- Update to Tailwind V4 (#552)
- Update JWT library (#500)
- Update Stripe (#428)

### Fixed
- Docker vulnerabilities (#542)