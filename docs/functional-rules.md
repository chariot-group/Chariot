# Functional Rules - Chariot Project

This document centralizes all functional rules for the Chariot project.  
Each rule has a unique identifier and must be tested.

## Rule identifier convention

Each rule uses a stable slug ID: `FR-{domain}-{feature}` (kebab-case, English).  
Examples: `FR-sidebar-quick-links`, `FR-character-duplicate`, `FR-session-lobby-modal`.

**Deprecated numeric IDs** (`FR-001` … `FR-038`, and any later numeric suffix such as `FR-042` / `FR-049` / `FR-050`) were migrated to slug IDs. Do not use numeric IDs in new code, comments, or rules.

**Amend before creating**: most requests refine a rule that already exists (ordering, labels, edge cases, display variants). Add a bullet or a `###` sub-section to that rule instead of a new top-level rule. A new rule is only justified for a feature in its own right — see `AGENTS.md` §4.1.

When adding a rule:

1. Choose a slug from the feature domain — do **not** use numeric IDs.
2. Search this file to confirm the slug is unique.
3. Append the new rule at the **end** of this file (reduces merge conflicts across parallel branches).
4. Sub-rules or variants SHOULD be `###` sections inside the parent rule, not separate top-level IDs.

---

## FR-logging-system: Logging System Standardization

**Rule**: Use Winston logger exclusively with NestJS injection and explicit context.

**Requirements**:

- Injection via `private readonly logger = new Logger(ClassName.name)`
- Appropriate levels: `debug`, `info`, `warn`, `error` (with stack trace)
- Log critical events: auth, startup, errors

**Prohibitions**:

- Use `console.log`, `console.error`, `console.warn`, `console.debug`
- Log passwords, complete tokens, or sensitive data

**References**: `services/adventure/api/src/logger/winston.logger.ts` | `docs/logger.md`

---

## FR-character-universal-fields: Character Universal Fields

**Rule**: All character types (Player, NPC, etc.) must include shared narrative and economic fields at the base `Character` level.

**Requirements**:

- `appearance`: age, height, weight, eyes, skin, hair, description
- `background`: personalityTraits, ideals, bonds, flaws, alliesAndOrgs, backstory
- `treasure`: cp, sp, ep, gp, pp, notes
- Exposed in Swagger on all endpoints that accept `Character` derivatives

**Prohibitions**:

- Duplicating these fields in discriminators (e.g., `Player`, `NPC`) when they already exist on `Character`

**Tests**:

- DTO validation accepts these nested structures on `CreateCharacterDto`
- Invalid types in nested DTOs are rejected

**References**:

- `services/adventure/api/src/resources/character/core/schemas/character.schema.ts`
- `services/adventure/api/src/resources/character/core/dto/create-character.dto.ts`

---

## FR-dnd-conditions: D&D Conditions Management

**Rule**: All characters must support D&D 5e standard conditions tracking. Player characters additionally support exhaustion levels.

**Requirements**:

**Standard Conditions** (boolean) - Available for ALL characters (Player & NPC):

- `blinded`: Character is blinded
- `charmed`: Character is charmed
- `deafened`: Character is deafened
- `frightened`: Character is frightened
- `grappled`: Character is grappled
- `incapacitated`: Character is incapacitated
- `invisible`: Character is invisible
- `paralyzed`: Character is paralyzed
- `petrified`: Character is petrified
- `poisoned`: Character is poisoned
- `prone`: Character is prone
- `restrained`: Character is restrained
- `stunned`: Character is stunned
- `unconscious`: Character is unconscious

**Exhaustion** (Player-specific only):

- Type: `exhaustionLevel` (integer, 0-6)
- Only available on Player characters, NOT on NPCs
- Level 0: No exhaustion (default)
- Level 1: Disadvantage on ability checks
- Level 2: Speed halved
- Level 3: Disadvantage on attack rolls and saving throws
- Level 4: Hit point maximum halved
- Level 5: Speed reduced to 0
- Level 6: Death

**Validation Rules**:

- All standard conditions default to `false`
- Standard conditions are available on both Player and NPC
- `exhaustionLevel` is ONLY available on Player schema
- `exhaustionLevel` must be an integer between 0 and 6 (inclusive)
- `exhaustionLevel` defaults to 0 for Players
- Invalid exhaustion levels must be rejected

**Prohibitions**:

- Setting exhaustion level on NPCs
- Setting exhaustion level outside 0-6 range
- Using non-boolean values for standard conditions

**Tests**:

- DTO validation accepts valid conditions structure for all characters
- Player DTO accepts exhaustionLevel
- NPC DTO does NOT accept exhaustionLevel
- Invalid exhaustion levels are rejected for Players
- Conditions can be created, updated, and retrieved
- Default values are correctly applied

**References**:

- `services/adventure/api/src/resources/character/core/schemas/conditions/conditions.schema.ts`
- `services/adventure/api/src/resources/character/core/dto/conditions/conditions.dto.ts`
- `services/adventure/api/src/resources/character/player/schemas/player.schema.ts`
- `services/adventure/api/src/resources/character/player/dto/create-player.dto.ts`

---

## FR-sidebar-navigation: Sidebar Navigation and Redux State Management

**Rule**: The web/client application must provide a contextual sidebar navigation with centralized Redux state management. The sidebar adapts its content based on user context (Player vs Game Master), which is controlled by a global state toggle, not URL patterns.

**Requirements**:

**Sidebar Structure**:

- Fixed sidebar on the left with 280px width
- Collapsible/expandable functionality stored in Redux
- User profile section at the bottom
- Context-specific navigation items that change based on current mode
- Responsive design with overlay mode on mobile
- Navigation items reference Figma design specifications

**Redux Architecture**:

- Redux Toolkit with TypeScript for complete type safety
- Three state slices:
  - `uiSlice`: UI state (sidebar collapsed state, theme preferences)
  - `userSlice`: User profile, roles, and **current context mode** (player/GM toggled via navbar button)
  - `navigationSlice`: Current route, breadcrumbs, navigation history
- Typed hooks: `useAppDispatch`, `useAppSelector` for type-safe state access
- Redux DevTools enabled in development mode only
- Memoized selectors using `createSelector` for performance

**Context Mode Management**:

- Context is **NOT** determined by URL patterns or prefixes, except for the space-owned routes below (decision 2026-12-10, #1537)
- Context mode (Player/GM) is stored in `userSlice.contextMode`
- Context switch triggered by a navbar button that dispatches Redux action
- Each route in the application is inherently either Player-accessible or GM-accessible (but without URL indication)
- Keycloak roles must validate context authorization before allowing mode switch
- Context mode persists across route changes until explicitly toggled
- **Space-owned routes**: a route that can only belong to one space sets the mode when it is displayed (link, browser back / forward, deep link, reload), so a sheet is never shown under the other space's sidebar:
  - `/{locale}/campaigns/...` → GM
  - `/{locale}/characters/{id}` without `sessionCode` → Player (with `sessionCode` it is a session view of the GM and keeps the current mode)
  - Every other route (welcome, profile, sessions, creation pages…) is neutral and keeps the current mode
- **Space change announcement**: every change of mode shows the same info toast « Vous êtes maintenant dans l'espace {space} », in both directions (GM → Player via « Joueur », Player → GM by choosing a campaign); choosing another campaign while already GM, or a mode set by a space-owned route on browser back / forward, shows no toast

**Accessibility Requirements**:

- Keyboard navigation support: Tab for focus navigation, Escape to close sidebar
- ARIA attributes: `role="navigation"`, `aria-label="Main navigation"`, `aria-expanded`, `aria-current="page"`
- Focus trap when sidebar is open in overlay mode (mobile viewport)
- WCAG AA contrast compliance (4.5:1 for normal text, 3:1 for large text)
- Screen reader announcements for context mode changes
- Visible focus indicators for all interactive elements

**SSR and Next.js Compatibility**:

- All Redux-connected components must use `'use client'` directive
- Store initialization compatible with Next.js App Router SSR
- No hydration mismatches between server and client Redux state
- Redux Provider wrapped in client component before injection in layout

**Navigation Structure** (examples based on context mode):

- Player mode: Campaigns list, Campaign groups, Battle selection, Character sheets
- GM mode: Campaign management, NPC management, Encounter builder, World settings
- Shared: User profile, Settings, Logout

**« Load more » pagination (characters without group, active / archived groups, campaigns)**:

- While a next page is loading, the « Load more » button is replaced by skeleton rows shaped like the list items (avatar circle + name bar for characters, name bar for groups and campaigns), same style as the app shell sidebar skeleton (FR-auth-loading-skeleton, `docs/design.md` §5.3.8) — never a spinner.
- A single request at a time per list: a synchronous in-flight guard ignores any further call until the whole load is over (for characters, including the linked NPCs fetch). On failure the button comes back and can be retried.

**Player space list « Vos personnages » (players + NPCs without group)**:

- The list counts as loaded only once both the players page and the player-space NPCs (unlinked NPCs without group + NPCs linked to those players) are loaded. This loaded mark is persisted with the cached list.
- If the NPC load fails or is aborted (navigation, page reload, network loss), the already loaded players stay displayed (no list error state, no blank sidebar), the list stays marked not loaded, and no cooldown or persisted cache may block a new attempt.
- A list not marked loaded is reloaded on the next page arrival (route change or app reload); it never stays frozen until the cache is cleared.
- Accessibility: the skeleton is a `role="status"` region with `aria-busy="true"` and a translated `sr-only` label (every supported locale); shapes are `aria-hidden`, not focusable, pulse disabled under `prefers-reduced-motion`. The button has a translated `aria-label`.

**Prohibitions**:

- Using global variables or React Context for navigation state (Redux is mandatory)
- Hardcoding user roles or context mode without Keycloak validation
- Detecting context from URL patterns or prefixes, outside the space-owned routes above
- Missing accessibility attributes on interactive elements
- Client-side only routing without proper SSR handling
- Using `console.log` in production code (respect FR-logging-system)

**Tests**:

- Redux slices unit tests (actions, reducers, selectors with all edge cases)
- Context mode toggle action and state updates
- Space-owned routes: nominal (campaign route → GM, player sheet route → Player), edge (browser back from a campaign to a player sheet and the reverse → mode follows the route; session view `?sessionCode=` keeps GM), guard (neutral route keeps the mode)
- Space change toast: nominal (Player → GM by choosing a campaign shows it), guard (campaign change while GM shows none)
- Sidebar component rendering in both Player and GM contexts
- Keyboard navigation and accessibility compliance
- Focus trap functionality in mobile overlay mode
- SSR hydration without Redux state mismatches
- « Load more » guard: nominal (one call → one page), edge (second call while in flight → ignored, single request), failure (request error → guard released, retry possible)
- Player space list: nominal (players + NPCs loaded → marked loaded), failure (NPC load fails → players kept, not marked loaded, reload on next page arrival), aborted (NPC request never settles before reload → persisted list not marked loaded → reloaded)

**References**:

- `services/web/client/src/store/` (Redux architecture)
- `services/web/client/src/components/layout/Sidebar/` (Sidebar components)
- `services/web/client/src/app/[locale]/layout.tsx` (Redux Provider integration)

---

## FR-characters-without-group: Player Characters Without Group

**Rule**: Player characters can be created and exist without being assigned to any group. A paginated route must be available to retrieve all player characters that are not currently assigned to any group and that were created by the authenticated user.

**Requirements**:

- Player characters can have an empty `groups` array (`[]`)
- `groups` field is optional (not required) for all character types
- A dedicated endpoint `GET /characters/players/without-group` must return paginated results of player characters with empty `groups` array created by the authenticated user
- Only player characters created by the requesting user (`createdBy` matches user's `keycloakId`) are returned
- Only player characters are returned (NPCs are excluded)
- Standard authentication and authorization rules apply
- Deleted characters (`deletedAt !== null`) are excluded from results
- Supports pagination with query parameters `page` and `offset` (defaults: page=1, offset=10)
- Returns `IPaginatedResponse` with `pagination` metadata (page, offset, totalItems)

**Validation Rules**:

- Creating a player character with `groups: []` is valid
- Creating a player character without specifying `groups` defaults to `[]`
- The route must filter by discriminator `kind: 'player'`, `groups: []`, and `createdBy: userId`
- Page parameter must be >= 1
- Offset parameter must be between 1 and 100

**Prohibitions**:

- Including NPC characters in the without-group endpoint
- Returning soft-deleted characters (`deletedAt !== null`)
- Returning characters created by other users
- Allowing group assignment validation to fail when `groups` is empty

**Tests**:

- Player can be created with empty groups array
- Player can be created without specifying groups (defaults to empty)
- Route returns paginated players with empty groups created by the authenticated user
- Route excludes players created by other users
- Route excludes NPCs
- Route excludes deleted players
- Default pagination values are applied when not provided
- Correct skip/limit calculation for different pages
- Service method correctly queries MongoDB for players without groups filtered by createdBy

**References**:

- `services/adventure/api/src/resources/character/core/schemas/character.schema.ts`
- `services/adventure/api/src/resources/character/player/player.controller.ts`
- `services/adventure/api/src/resources/character/player/player.service.ts`

---

## FR-post-auth-navigation: Post-Authentication Navigation Priority

**Rule**: Upon successful authentication, the application must automatically redirect the user to the most relevant page based on their existing data. The redirection follows a strict priority hierarchy to ensure optimal user experience.

**Priority Hierarchy**:

1. **First Priority - Characters Without Group**: If the user has at least one player character without any group assignment, redirect to that character's page
2. **Second Priority - Characters in Campaigns**: If no characters without group exist, but the user has at least one character within a campaign/group, redirect to the first character found in any campaign
3. **Fallback - Welcome Page**: If the user has no characters at all, redirect to the welcome page (`/welcome`)

**Requirements**:

- Redirection logic executes **only once** immediately after successful authentication (`authenticated === true`)
- Must check characters without group first by calling `GET /characters/players/without-group`
- If no characters without group, fetch campaigns with `GET /campaigns` and extract the first character from the first campaign's first group
- `GET /characters/players/without-group` and `GET /campaigns` MAY be issued in parallel to save a round trip on slow networks; the priority above is applied to their results unchanged, and data not needed to choose the destination MUST NOT delay the navigation (FR-web-first-load-performance)
- Redirection must preserve locale prefix in URL (e.g., `/fr/characters/...`)
- The destination locale MUST be the account locale (`preferredLocale`, FR-profile-language-preference) when set, otherwise the URL locale. The redirection therefore waits for the user record (`GET /user/me`); if that fetch fails, it MUST fall back to the URL locale instead of blocking
- On a post-auth transit path (`/`, `/{locale}`, `/auth/...`), only the post-login navigation may redirect: the account locale sync MUST NOT switch the locale there, so the two cannot race and leave the user on an empty `/{locale}` page
- Navigation must not trigger on every page load, only on the initial post-authentication event
- Must use Next.js router for navigation to maintain proper history
- Loading state should be maintained during data fetching to avoid flickering

**URL Patterns**:

- Character without group: `/{locale}/characters/{characterId}`
- Character in campaign: `/{locale}/campaigns/{campaignId}/groups/{groupId}/characters/{characterId}`
- Welcome page: `/{locale}/welcome`

**Validation Rules**:

- Only consider player characters (exclude NPCs)
- Only consider characters created by the authenticated user (`createdBy` matches `keycloakId`)
- Only consider non-deleted characters (`deletedAt === null`)
- Skip redirection if user is already on a character or campaign page

**Prohibitions**:

- Redirecting on every route change (must be post-authentication only)
- Ignoring locale prefix in redirect URLs
- Hardcoding redirect URLs without considering user data
- Causing infinite redirect loops
- Exposing navigation logic errors to the user (must fail gracefully to welcome page)

**Tests**:

- User with characters without group redirects to first character without group
- User with only characters in campaigns redirects to first character in campaign
- User with no characters redirects to welcome page
- Authenticated user already on a valid page does not get redirected
- Locale is preserved in all redirect URLs
- Navigation logic executes only once per authentication
- Account locale `en` arriving on `/fr` after SSO: a single redirect to the destination under `/en` (no intermediate `/en` root)
- Account locale sync does nothing on a transit path while post-login navigation is pending
- User record fetch fails: destination is computed with the URL locale; destination lookup fails: `/{account locale}/welcome`
- E2E (`tools/e2e/scenarios/profil/inscription.spec.ts`): an account created through the Keycloak registration page lands on the welcome page; registering with a taken username keeps the user on Keycloak with a field error

**References**:

- `services/web/client/src/providers/KeycloakProvider.tsx` - Authentication flow
- `services/web/client/src/services/CharacterService.ts` - Character data fetching
- `services/web/client/src/services/CampaignService.ts` - Campaign data fetching
- `services/web/client/src/components/PostLoginNavigator.tsx` - Post-login redirect
- `services/web/client/src/lib/postLoginNavigation.ts` - Redirect guard and locale resolution

---

## FR-user-balance-history: User Balance and Transaction History

**Rule**: Each user must have a balance tracking system linked to their Keycloak identity, with complete transaction history for audit purposes.

**Requirements**:

**User Schema**:

- `keycloakId`: UUID v4 linking to Keycloak user (required, unique)
- `balance`: Numeric value representing user's current balance (required, default: 0)
- `history`: Array of transaction records

**History Entry Structure**:

- `date`: Timestamp of the transaction (required)
- `campaignName`: Name of the campaign associated with the transaction (required)
- `value`: Numeric value of the transaction, positive or negative (required)

**Validation Rules**:

- `keycloakId` must be a valid UUID v4 format
- `keycloakId` must be unique across all users
- `balance` must be a number
- `balance` MUST NOT become negative after any debit operation
- History entries must contain all three fields: date, campaignName, value
- History is immutable once created (no updates or deletions of history entries)
- Session lobby token deposits (`session:add-token`, `session:add-tokens`) MUST be rejected server-side when `alreadyDepositedInSession + requestedAmount > user.balance`
- Session launch debits (`PUT /user/me/history`) MUST be rejected when `value > user.balance`
- Internal token credits (`POST /user/internal/tokens`) MUST carry a validated body (`userId` required, `amount` integer, strictly positive) — see FR-security-internal-routes

**Prohibitions**:

- Creating a user without a valid Keycloak ID
- Modifying `keycloakId` after user creation
- Deleting history entries
- Creating history entries without all required fields
- Allowing a session token deposit or launch debit that would make `balance` negative
- Relying on frontend-only balance checks for session token deposits

**Tests**:

- DTO validation accepts valid User structure with all fields
- Invalid Keycloak ID format is rejected
- Duplicate Keycloak ID is rejected
- History entries can be added to existing users
- Balance updates are properly tracked in history
- Default balance is 0 for new users
- `addHistory` rejects debits that would make balance negative
- Session gateway rejects token deposits when balance is insufficient

**References**:

- `services/adventure/api/src/resources/user/schemas/user.schema.ts`
- `services/adventure/api/src/resources/user/schemas/sub/history.schema.ts`
- `services/adventure/api/src/resources/user/dto/create-user.dto.ts`
- `services/adventure/api/src/resources/user/dto/history.dto.ts`

---

## FR-character-detail-view: Character Detail View Display

**Rule**: The web application must provide a detailed, tabbed view for displaying both Player and NPC characters with appropriate information differentiation and accessibility compliance.

**Requirements**:

**Page Structure**:

- Full-screen layout with tabbed navigation interface
- Fixed top section containing **only the tab navigation bar** (no identity header: no name, surname, class/level, CR/XP or « Joué par » line above the tabs), to maximize the vertical space available to tab content. Applies to both the character sheet (`CharacterDetailView`) and the creation form (`CharacterFormView`).
- Content area displaying tab-specific information
- Responsive design adapting to mobile (overlay), tablet, and desktop viewports
- Content uses the full available width of the main area; the General tab follows FR-character-general-bento-layout

**Tab Navigation System**:

- Five mandatory tabs with fixed color scheme:
  - **Général** (General): Blue accent (`bg-blue`)
  - **Combat** (Combat): Red accent (`bg-red`, white text)
  - **Magie** (Magic): Pink accent (`bg-pink`)
  - **Inventaire** (Inventory): Yellow accent (`bg-yellow`)
  - **Histoire** (History): Green accent (`bg-green`)
- Active tab stored in the `tab` URL parameter (deep-linkable; unknown or missing value → General). Switching tab (sheet and creation form) updates the URL in place with the native History API (`window.history.replaceState`, kept in sync with `useSearchParams` by Next): it MUST NOT trigger a router navigation nor any network request, so the switch is instant even on a slow network (3G). Other URL parameters are kept and no history entry is added.
- Visual indication of active tab through background color and text color
- Inactive tabs display gray background with hover state
- Tab labels must be internationalized using `next-intl` with key `characterDetail.tabs.{tabName}`

**Character Identity Summary** (reference format for surfaces that summarize a character, e.g. companion cards — not displayed above the sheet tabs):

**For Player Characters**:

- Character name (prominent display)
- Class(es) with level(s) in format: "ClassName Niv X" (e.g., "Guerrier Niv 5 / Magicien Niv 3")
- Multi-class support with "/" separator
- Group label if character belongs to a group (first group only)

**For NPC Characters**:

- Character name (prominent display)
- Challenge Rating (CR) with abbreviated label "FP" and tooltip "Facteur de puissance"
- Fractional CR display for values < 1:
  - 0.125 → "1/8"
  - 0.25 → "1/4"
  - 0.5 → "1/2"
- Experience Points (XP) in parentheses after CR
- Group label if character belongs to a group (first group only)

**Character Avatar**:

- Placeholder icon (User icon from Lucide) when no image is available
- Fixed width with consistent 4:5 aspect ratio: `w-20` (mobile), `w-24` (sm), `w-28` (md+)
- Rounded corners (`rounded-[18px]`)
- Gray background (`bg-gray`)
- Positioned in the **General** tab, inside the « Personnage » card, to the right of the character information (read mode) or of the card heading (edit mode)
- In edit mode, the avatar upload control (deferred upload until save) lives at the same place; the creation form shows no avatar (the character does not exist yet), except when the character builder hands it a photo: the form then shows that photo with the same deferred control, uploaded once the character is created (FR-ruleset-character-builder — End of the builder, Photo)
- Image crop: `object-cover object-center` (see FR-media-avatars)

**Accessibility Requirements**:

- ARIA role `tablist` on tab container with descriptive `aria-label`
- ARIA role `tab` on each tab trigger with `aria-selected` and `aria-controls` attributes
- ARIA role `tabpanel` on each content panel with corresponding `id` and `aria-labelledby`
- Keyboard navigation: Tab key for focus, arrow keys for tab switching
- Focus management: Visible focus indicators on all interactive elements (ring-2, ring-offset-2)
- Screen reader support: Appropriate ARIA attributes for no-image state
- WCAG AA compliance: Sufficient color contrast for all text elements
- Tab index management for sequential keyboard navigation

**Type Discrimination**:

- TypeScript type guard function `isPlayer()` to differentiate Player from NPC
- Type guard checks for presence of `progression` property
- Proper TypeScript typing for all props and return types

**Internationalization (i18n)**:

- All labels, tabs, and tooltips must use translation keys
- Translation namespace: `characterDetail`
- Supported languages: English (en), Spanish (es), French (fr)
- Translation keys structure:
  - `characterDetail.tabs.{general|combat|magic|inventory|history}`
  - `characterDetail.player.{level|race|class|alignment}`
  - `characterDetail.npc.{type|subtype|challengeRating|challengeRatingAbbr|alignment}`
  - `characterDetail.placeholder.noImage`

**Routing Support**:

- Two routes must display character detail view:
  - Standalone character: `/[locale]/characters/[idCharacters]`
  - Character in campaign: `/[locale]/campaigns/[idCampaign]/groups/[idGroup]/characters/[idCharacter]`
- Both routes use the same `CharacterDetailView` component
- Character data fetched via `useCharacter` hook with character ID
- Loading state displays a skeleton of the sheet, not a spinner (see FR-character-sheet-skeleton)
- Error state displays centered error message in red

**Component Architecture**:

- **CharacterDetailView**: Main component accepting `Player | NPC` prop
- **TabContentPlaceholder**: Temporary placeholder for tab content implementation
- Uses Shadcn/UI Tabs component for tab functionality
- Client-side component (`"use client"` directive)

**Prohibitions**:

- Displaying NPC-specific fields (challenge rating, XP) for Player characters
- Displaying Player-specific fields (class, level, exhaustion) for NPCs
- Hardcoding labels or text without internationalization
- Missing accessibility attributes on interactive elements
- Inconsistent color schemes across tabs
- Exposing character data without proper loading/error handling
- Creating separate components for Player and NPC views (must use discriminated union)

**Tab Content Status**:

- All five tabs currently display placeholder content
- Final tab content implementation is pending and not covered by this rule
- Placeholder displays tab name in large text with accent color

**Tests**:

- Component renders correctly with Player character data
- Component renders correctly with NPC character data
- Type guard correctly identifies Player vs NPC
- Tab switching updates active state correctly
- Tab URL builder: nominal (sets `tab`, keeps other params), edge (replaces an existing `tab`, keeps the hash), guard (no router navigation: only `history.replaceState` is called)
- Keyboard navigation works (Tab, Enter, Arrow keys)
- ARIA attributes are properly set
- Challenge rating fractions display correctly for NPCs (1/8, 1/4, 1/2)
- Multi-class display formats correctly with "/" separator
- Character without group doesn't display group label
- Loading state displays spinner
- Error state displays error message
- Translations are applied correctly for every supported locale
- Focus indicators are visible and meet WCAG standards

**References**:

- `services/web/client/src/components/character/CharacterDetailView.tsx` - Main component
- `services/web/client/src/components/character/TabContentPlaceholder.tsx` - Placeholder component
- `services/web/client/src/app/[locale]/characters/[idCharacters]/page.tsx` - Standalone route
- `services/web/client/src/app/[locale]/campaigns/[idCampaign]/groups/[idGroup]/characters/[idCharacter]/page.tsx` - Campaign route
- `services/web/client/src/types/character.ts` - TypeScript types
- `services/web/client/messages/{locale}.json` - Internationalization files

### Edit / Save Lifecycle

**Rule**: Entering edit mode MUST NEVER submit the form. A successful save MUST leave the sheet in a clean state: the form is re-baselined on the saved character, so reopening edit mode starts with no pending change.

**Requirements**:

- After a successful update, the form MUST be reset to the saved character (no pending change, **Save** disabled until the user edits a field again), and server resyncs MUST apply again.
- Clicking or pressing Enter/Space on **Edit** MUST only switch to edit mode, even right after a save; the **Edit** and **Save** controls MUST be distinct elements so a click on one can never trigger the other.
- A failed save MUST keep the user's unsaved values and stay in edit mode.

**Tests**:

- Nominal: edit a field → save → form is no longer dirty and holds the saved values.
- Edge: save → click **Edit** immediately → edit mode opens, no update request is sent, **Save** is disabled.
- Failure: update request fails → values kept, form still dirty, edit mode kept.

### Ability Counter Remaining Uses Display (formerly FR-character-ability-counter-display)

**Rule**: Abilities and traits with a counter (`hasCounter: true`, `counterMax` defined) MUST display **remaining uses** as `remaining / max`, where `remaining = counterMax - counterCurrent`, matching spell-slot visual semantics.

**Requirements**:

- Displayed counter represents remaining uses: `remaining = counterMax - counterCurrent`
- Display format: `{remaining} / {max}` (e.g. `3 / 5` when zero uses consumed out of five)
- Internal `counterCurrent` remains an ascending counter (0 → max); only display is inverted
- ARIA labels MUST also reflect remaining uses
- **Use** button stays disabled when `remaining === 0` (unchanged behavior)

**Prohibitions**:

- Change data structure (`counterCurrent`) or increment logic
- Display `counterCurrent / counterMax` (consumed uses) instead of remaining uses

**Tests**:

- Nominal: `counterCurrent: 0`, `counterMax: 3` → displays `3 / 3`
- Edge: after one use (`counterCurrent: 1`) → displays `2 / 3`
- Edge: exhausted (`counterCurrent: 3`) → displays `0 / 3` and disabled use button

**References**:

- `services/web/client/src/components/character/tabContents/shared/AbilitiesSection.tsx`
- `services/web/client/messages/{locale}.json` (`characterDetail.battle.abilityCounterShort`, `abilityUseAria`)

### Character Action Dual Range Input (formerly FR-character-action-dual-range)

**Rule**: When an action has a dual range (normal / long range), the edit UI MUST expose two distinct numeric fields while the stored value remains the canonical string `"X/Y ft."`; dual mode is detected automatically from the stored value.

**Requirements**:

- Canonical stored format for dual range: `"X/Y ft."` (e.g. `"80/320 ft."`)
- In edit mode, stored `"X/Y ft."` values render two numeric inputs (normal | long)
- A toggle switches between simple and dual range modes
- Simple → dual: existing simple value becomes normal range; long range starts empty
- Dual → simple: only normal range is kept; long range is dropped without warning
- Input respects user preferred unit (FR-measurement-units): live m ↔ ft conversion
- Visual `/` separator between the two inputs
- Accessible inputs: distinct `aria-label` for normal and long range
- Incomplete dual input (empty long range) → stored as simple range `"X ft."`
- Free-text values (`Touch`, `Self`, etc.) remain unaffected (backward compatible)

**Prohibitions**:

- Change database storage format — `range` stays a string
- Remove compatibility with existing free-text range values

**Tests**:

- Nominal: entering `24` / `96` (m) → stored `"80/320 ft."`
- Nominal: entering `9` / empty (m) → stored `"30 ft."` (simple range)
- Edge: stored `"60/120 ft."` → two inputs prefilled `18` and `36` (m)
- Edge: stored `"Touch"` → unchanged
- Edge: toggle dual → simple keeps normal range only
- Unit helpers: `parseStoredFeetDualRange("80/320 ft.")` → `[80, 320]`; `parseStoredFeetDualRange("30 ft.")` → `null`; `formatStoredFeetDualRange(80, 320)` → `"80/320 ft."`; `isStoredFeetDualRange("80/320 ft.")` → `true`

**References**:

- `services/web/client/src/utils/unit.utils.ts`
- `services/web/client/src/hooks/useStoredFeetRangeInput.ts`
- `services/web/client/src/components/ui/stored-unit-feet-range-input.tsx`
- `services/web/client/src/components/character/tabContents/battle/shared/ActionUpdateSection.tsx`

### Combat Action Section Visible When Empty (formerly FR-character-action-section-visibility)

**Rule**: On the character combat tab in read (show) mode, each action section heading MUST remain visible even when that section has zero actions, so the user can discover the section without first adding actions in edit mode.

**Requirements**:

- Player combat tab: the **Actions** heading MUST render when `actions` is empty.
- NPC combat tab: the **Actions**, **Legendary actions**, and **Lair actions** headings MUST each render even when the corresponding list is empty (same layout as edit mode).
- Empty section MUST still expose the heading as an accessible section label (`aria-labelledby`).
- Expand/collapse-all and usage-type priority controls MAY remain visible but MUST stay disabled / non-actionable when the list is empty (existing empty-shell behavior).
- Edit mode is unchanged: action sections already remain visible so the user can add items.

**Prohibitions**:

- Hiding an entire action section (heading included) solely because the list is empty in show mode.
- Rendering placeholder accordion items or fake actions to keep the heading visible.

**Tests**:

- Nominal: player with at least one action still shows heading, filters, and action cards.
- Edge: player with zero actions still shows the **Actions** heading in show mode; expand-all is disabled; no action cards.
- Edge: NPC with empty legendary and lair lists still shows those two headings in show mode.
- Failure: empty section MUST NOT omit the heading or leave an unlabeled region.

**References**:

- `services/web/client/src/components/character/tabContents/battle/shared/ActionSection.tsx`
- `services/web/client/src/components/character/tabContents/battle/view/PlayerBattleTabContent.tsx`
- `services/web/client/src/components/character/tabContents/battle/view/NPCBattleTabContent.tsx`
- `docs/functional-rules.md` — FR-character-detail-view, FR-frontend-design

### History Appearance Card Sizes to Content (formerly FR-character-history-appearance-fit)

**Rule**: On the character History tab, the Appearance card and its fields MUST size to their own content in view and edit modes; they MUST NOT stretch to match neighboring cards or sibling field height.

**Requirements**:

- Applies to the History tab Appearance region (eyes, age, skin, height, weight, hair) in both read and edit modes.
- The Appearance card height MUST follow its fields; it MUST NOT fill leftover column height from a multi-row grid span or from taller neighboring cards (traits, allies, bonds, ideals, flaws).
- Each appearance field MUST size to its own value. A long wrapping value in one field MUST NOT inflate empty vertical space inside other appearance fields of the same row.
- Long values remain fully readable: they wrap inside the field (`min-w-0`, wrap) and MUST NOT overflow the card (FR-frontend-design overflow containment).
- View mode MUST NOT truncate appearance values to keep a uniform row height.
- Edit-mode appearance controls stay compact (single-line inputs for the six identity fields); they MUST NOT grow to fill the card.
- Accessibility: existing labels, `aria-labelledby` on the Appearance region, and field-error linking remain unchanged; wrapping MUST NOT clip text or hide values from keyboard/screen-reader users.

**Prohibitions**:

- Stretching the Appearance card with full-height fill (`h-full` or equivalent) across spanned grid rows.
- Uniform grid-row stretching that leaves large empty areas inside short appearance fields.
- Truncating appearance values in view mode solely to keep sibling fields the same height.

**Tests**:

- Nominal: short values (age, height, weight plus brief eyes/skin/hair) keep the Appearance card compact; neighboring long background cards do not enlarge it.
- Edge: a long wrapping value in one appearance field (e.g. eyes or hair) grows that field only; sibling fields stay compact and the card does not overflow horizontally.
- Failure: empty or missing appearance values MUST NOT leave a stretched empty Appearance card matching the height of the two-row neighboring stack.

**References**:

- `services/web/client/src/components/character/tabContents/history/view/CharacterHistoryView.tsx`
- `services/web/client/src/components/character/tabContents/history/form/CharacterHistoryTabEdit.tsx`
- `docs/functional-rules.md` — FR-character-universal-fields, FR-character-detail-view, FR-frontend-design
- `docs/design.md` — §3 spacing, §5.3 cards, §6.4 overflow and text containment

---

## FR-user-cache-isolation: User Cache Isolation and Session Transition

**Rule**: Each user must have an isolated cache to prevent data leakage and 404 redirect loops when switching accounts or after session expiration.

**Context**: When a session expires and a user reconnects (same or different account), the frontend may attempt to access cached resources from the previous user, causing 404 errors and infinite redirect loops.

**Requirements**:

- **Cache Versioning by User**: Redux persist cache key must include the user ID (`chariot_user_${userId}`)
- **Transition State Management**: Add `userTransitioning` boolean state in `KeycloakContext` to signal user changes
- **Store Recreation**: Automatically recreate Redux store with the correct cache when user changes
- **Event-Based Communication**: Use `chariot:user-changed` custom event to signal user change from Keycloak to Redux
- **Grace Period for Redirects**: Add 500ms delay before redirecting to 404 to avoid premature redirections during cache transition
- **Loading State Respect**: Pages must not redirect while `loading` or `userTransitioning` is true

**Implementation Details**:

1. **Store Configuration**:
  - `makeStore(userId)` accepts optional userId parameter
  - `getCurrentUserId()` retrieves userId from localStorage
  - `makePersistConfig(userId)` creates user-specific persist configuration
  - `isStoreForCurrentUser(userId)` checks if current store matches userId
2. **User Change Detection** (KeycloakProvider):
  - Compare `kc.tokenParsed.sub` with stored `chariot_user_id`
  - If different, set `userTransitioning = true`
  - Dispatch `chariot:user-changed` event with new userId
  - Reset `userTransitioning = false` after 300ms
3. **Store Recreation** (ReduxProvider):
  - Listen to `chariot:user-changed` events
  - Purge old persistor
  - Create new store with new userId
  - Force re-render with updated store
4. **404 Redirect Protection**:
  - Check `loading` state before redirecting
  - Use `setTimeout` with 500ms grace period
  - Fallback to welcome page instead of generic 404 when appropriate

**Benefits**:

- ✅ Eliminates 404 redirect loops on user change
- ✅ Prevents data leakage between users
- ✅ No need to manually purge cache (automatic isolation)
- ✅ Improved UX during session transitions
- ✅ Graceful handling of expired sessions

**Prohibitions**:

- Using `window.location.href` for redirects without grace period
- Redirecting during `loading` or `userTransitioning` states
- Sharing cache between different users
- Ignoring user change events
- Hard-coding user IDs in cache keys
- Using single global cache key for all users

**Tests**:

- User A logs in → cache uses `chariot_user_${userA_id}`
- User A logs out, User B logs in → cache switches to `chariot_user_${userB_id}`
- User A's cached data is not accessible by User B
- Session expiration followed by relogin does not cause 404 loop
- `userTransitioning` state prevents premature redirects
- Store is recreated when `chariot:user-changed` event fires
- Grace period (500ms) allows cache to load before 404 redirect
- Anonymous users use `chariot_anonymous` cache key
- Multiple browser tabs maintain correct user isolation

**References**:

- `services/web/client/src/store/index.ts` - Redux store with user versioning
- `services/web/client/src/providers/KeycloakProvider.tsx` - User transition state management
- `services/web/client/src/providers/ReduxProvider.tsx` - Store recreation on user change
- `services/web/client/src/app/[locale]/profile/page.tsx` - Protected redirect example
- `services/web/client/src/app/[locale]/characters/[idCharacters]/page.tsx` - Grace period implementation
- `services/web/client/src/app/[locale]/campaigns/[idCampaign]/groups/[idGroup]/characters/[idCharacter]/page.tsx` - Grace period implementation

### User Logout Cache Purge (formerly FR-logout-cache-purge)

**Rule**: On user logout, all persisted application state (Redux Persist) must be completely purged to prevent data leakage between different user sessions.

**Context**: When a user logs out and another user logs in on the same browser/device, any persisted data from the previous user could cause:

- Permission errors (403) when the new user tries to access cached data they don't have rights to
- Data contamination between user sessions
- Security and privacy violations

**Requirements**:

- On logout action, Redux Persist state **must be purged** before the Keycloak logout redirect
- The purge operation must be awaited to ensure completion before redirect
- Purge must clear all whitelisted slices: `environment`, `campaignContext`, `sidebar`, `group`, `actionButton`, `campaign`, `character`
- Any error during purge must be logged but not block the logout process

**Expected Behavior**:

1. User clicks logout
2. Redux persisted state is purged from localStorage
3. Keycloak logout is triggered
4. User is redirected to login page
5. On new login, application starts with empty state (no cached data from previous user)

**Prohibitions**:

- Skipping the purge step during logout
- Allowing persisted state to survive across different user sessions
- Assuming cache data belongs to the current user without validation

**Tests**:

- Manual test: Logout with user A, login with user B, verify no cached data from user A remains
- Verify localStorage key `persist:chariot` is removed on logout
- Verify no 403 errors on new user login due to cached data

**References**:

- `services/web/client/src/store/index.ts` - `purgePersistedState()` function
- `services/web/client/src/providers/KeycloakProvider.tsx` - logout function with purge

---

## FR-user-password-change: User Password Change

**Rule**: Authenticated users must be able to change their password through Keycloak SSO integration with validation, error handling, and internationalization.

**Context**: Password changes require secure interaction with Keycloak Admin API. The frontend must provide a user-friendly form with validation, and the backend must handle Keycloak API errors gracefully.

**Requirements**:

**Backend API**:

- Route: `PUT /users/me/password`
- Request body: `{ currentPassword: string, newPassword: string }`
- Authentication: JWT token with Keycloak user ID
- Validation:
  - Current password is required
  - New password must be at least 8 characters
  - New password must meet Keycloak realm password policy (complexity)
- Error handling with specific error codes:
  - 400: Invalid input (validation failed)
  - 401: Current password incorrect
  - 403: New password does not meet complexity requirements
  - 500: Keycloak API error
- Winston logging (FR-logging-system):
  - `info`: Successful password change with user ID (no password logged)
  - `error`: Failed password change with error type and user ID
  - Never log passwords or tokens

**Frontend Hook**:

- Hook: `usePasswordForm()` in `src/hooks/usePasswordForm.ts`
- Form state management with react-hook-form and Zod validation
- States:
  - `isLoading`: boolean (true while submitting)
  - `error`: string | null (error message from API)
  - `success`: boolean (true after successful change)
  - `form`: react-hook-form instance
- Functions:
  - `onSubmit(data)`: Submits password change to API
  - `onReset()`: Resets form to initial state
- Zod validation schema:
  - `currentPassword`: required, non-empty string
  - `newPassword`: required, min 8 characters
  - `confirmPassword`: required, must match newPassword
- Toast notifications:
  - Success: Display translated success message
  - Error: Display translated error message based on error type
- Translated validation messages (i18n):
  - `validation.currentPasswordRequired`: "Current password is required"
  - `validation.newPasswordMin`: "Password must be at least 8 characters"
  - `validation.confirmPasswordRequired`: "Please confirm your password"
  - `validation.passwordMismatch`: "Passwords do not match"

**Keycloak Integration**:

- Backend service: `KeycloakService.changeUserPassword(keycloakId, currentPassword, newPassword)`
- API endpoint: `adminClient.users.resetPassword()` (requires valid current password verification first)
- Verify current password by attempting authentication before changing
- Handle Keycloak-specific errors:
  - Invalid current password
  - Password policy violations (complexity, history, etc.)
  - Account locked or disabled

**User Experience**:

- User remains authenticated after successful password change
- Form resets after successful submission
- Toast notification displays for 3 seconds
- Error messages are specific and actionable (not generic "failed to change password")
- Password visibility toggle for all password fields

**Security Requirements**:

- Passwords never logged in plain text
- Passwords never stored in Redux or localStorage
- No password sent in GET requests or URL parameters
- HTTPS required for all password-related requests (enforced by API)

**Benefits**:

- ✅ Secure password change through Keycloak
- ✅ User-friendly validation with clear error messages
- ✅ Internationalized error messages
- ✅ Centralized password change logic in custom hook
- ✅ No passwords leaked in logs or client-side storage

**Prohibitions**:

- Storing passwords in Redux, localStorage, or any client-side cache
- Logging passwords in Winston logs (even on error)
- Allowing password change without current password verification
- Using weak validation (less than 8 characters)
- Displaying generic error messages that don't help users
- Changing password without checking Keycloak realm policy

**Tests**:

**Backend Tests**:

- DTO validation accepts valid password change data
- DTO validation rejects invalid data (empty, too short, etc.)
- Controller returns 401 when current password is incorrect
- Controller returns 403 when new password doesn't meet policy
- Controller returns 200 and success message when password changed
- Service logs error when Keycloak API fails
- Service logs success when password changed (without password in log)

**Frontend Tests**:

- Hook validates form data with Zod schema
- Hook rejects passwords shorter than 8 characters
- Hook rejects mismatched password confirmation
- Hook calls API with correct payload
- Hook displays toast on success
- Hook displays specific error message on failure
- Hook returns react-hook-form instance

**E2E Tests (Playwright, `tools/e2e/scenarios/profil/profil.spec.ts`)**:

- Nominal: changing the password shows the success toast, empties the three fields and keeps the user signed in; Keycloak then accepts the new password and refuses the old one, and a fresh SSO login with the new password succeeds; no password appears in `localStorage`, `sessionStorage`, cookies or the URL
- Failure: a wrong current password shows `incorrectPassword` on the current-password field, sends exactly one `PUT /users/me/password` (a replayed 401 would trigger the Keycloak quick-login lockout) and leaves the password unchanged
- Failure: empty fields, a new password shorter than 8 characters and a mismatched confirmation show field errors and send no request
- Failure: a 403 policy response (simulated, no policy in the local realm) shows `complexityError` on the new-password field; the submit button is `aria-busy` and disabled while the request is pending
- Edge: the show / hide buttons toggle `aria-pressed` and the input type of the new and confirmation fields

**References**:

- `services/adventure/api/src/resources/user/dto/change-password.dto.ts` - Backend DTO
- `services/adventure/api/src/resources/user/user.controller.ts` - PUT /users/me/password route
- `services/adventure/api/src/resources/user/user.service.ts` - Password change business logic
- `services/adventure/api/src/resources/user/keycloak.service.ts` - Keycloak password change
- `services/web/client/src/hooks/usePasswordForm.ts` - Frontend password change hook
- `services/web/client/src/types/user.ts` - PasswordChangeDto type
- `services/web/client/src/services/UserService.ts` - API client method
- `services/web/client/messages/{locale}.json` - Internationalization

---

## FR-user-profile-keycloak: User Profile Update via Keycloak

**Rule**: Users must be able to update their personal information (firstName, lastName, email) through a dedicated API endpoint that synchronizes changes with Keycloak. Profile updates apply to the authenticated user only and must be traceable.

**Requirements**:

**Backend (Adventure API)**:

- Endpoint `PUT /users/me` accepts partial updates to user profile
- DTO `UpdateUserProfileDto` with optional fields: `firstName`, `lastName`, `email`
- Validation rules:
  - `firstName`: Optional string, person name rules when provided (see "Person name rules")
  - `lastName`: Optional string, person name rules when provided (see "Person name rules")
  - `email`: Optional valid email format when provided
- Updates are applied to Keycloak via `KeycloakService.updateUser(keycloakId, userData)`
- Winston logging for all update operations (success and errors) - respects FR-logging-system
- Returns updated `UserInfoDto` with all current user information
- Authentication required via Keycloak JWT Guard

**Frontend (Web Client)**:

- Hook `useProfileForm()` centralizes profile update logic
- React Hook Form with Zod resolver for client-side validation
- Zod schema validation:
  - `firstName`: Required, person name rules (see "Person name rules")
  - `lastName`: Required, person name rules (see "Person name rules")
  - `email`: Required, valid email format
- Form states: `isLoading`, `isSaving`, `error`, `success`
- Returns form instance for component integration
- Automatically loads initial data via `useUser` hook
- Function `onUpdate(data)` calls `PUT /users/me` and updates Redux cache
- Function `onCancel()` resets form to initial values
- Toast notifications (success/error) with i18n messages
- Network error handling with translated messages

**Validation Rules**:

- All field updates are optional (partial update)
- Empty strings are rejected (must be 1 character or more, or omitted); single-letter first or last names are valid
- Email format must be standard RFC 5322
- Username is **NOT** editable (immutable field)
- Avatar is **NOT** managed by this endpoint (separate feature)
- Updates are applied atomically in Keycloak

### Person name rules (firstName, lastName)

Applies to registration (Keycloak form), `PUT /users/me`, and every profile form. These rules replace the former "min 2 characters" check: single-letter first or last names exist and MUST be accepted.

- **Allowed characters**: Unicode letters (accents included), spaces, apostrophes (`'` and `’`) and hyphens (`-`). Digits and any other character are rejected.
- **Shape**: after cleanup, 1 to 50 characters; MUST start and end with a letter; no two consecutive separators (space, apostrophe, hyphen).
- **Cleanup before validation**: trim, collapse repeated whitespace to one space, Unicode NFC normalization, `’` stored as `'`.
- **Case normalization** (applied before saving, never left to the client): first letter of each word upper-case, the rest lower-case, where a word starts after a space, hyphen or apostrophe (`JEAN-pierre o'NEIL` → `Jean-Pierre O'Neil`). No exception list for particles. Exception: a word of exactly 2 letters written entirely in upper case is kept as is, as initials or an acronym (`MJ` stays `MJ`, `Jean MJ` stays `Jean MJ`), unless the value also contains an upper-case word of 3 letters or more, in which case the whole value is treated as typed in capitals and normalized (`DE LA FONTAINE` → `De La Fontaine`, `JO-ANNE` → `Jo-Anne`). A lower-case 2-letter word is normalized (`mj` → `Mj`).
- **Enforcement**: the same rules MUST be enforced in Keycloak (registration form and user profile validators) and in the Adventure API (`UpdateUserProfileDto`); the API MUST normalize before calling Keycloak and MUST return 400 with the field name on violation. The web client mirrors the rules for instant feedback (FR-form-field-validation) but is never the only check.
- **Registration case normalization**: Keycloak validators cannot transform values, so a registration that bypasses the form script is normalized by the API on the user's **first connection** (when the application user record is created): valid names are renormalized in Keycloak, invalid names are left untouched, and a Keycloak failure never blocks the connection. The registration form MUST reject invalid names with field-level errors (Keycloak validators, not only client script).
- **One source**: the rule set is defined once and shared (constant/regex) by API and client; Keycloak validators MUST be configured to the same pattern in `services/sso/keycloak/realm.yml`.

### Username rules (registration)

Keycloak stores every username in lower case. The registration form mirrors it so what the user sees is what gets saved.

- **Lower case only**: the username field of the Keycloak registration form turns every upper-case letter into lower case as it is typed or pasted (`Elvis` → `elvis`, locale-independent). The caret stays where it was; no error and no hint text are shown for upper case.
- **Enforcement**: the script is a convenience only. Without it, Keycloak still saves the username in lower case.

### Irregular account regularization (existing accounts)

- **Irregular account**: an existing user whose `firstName` or `lastName` violates the person name rules above (after safe cleanup).
- **Data cleanup (one-off script)**: a script MUST support a dry-run mode and a report. It MAY auto-fix only safe cases (case and whitespace normalization). It MUST NOT alter values that need the user's correction (digits, special characters, empty/too short). It MUST output an exportable list of irregular accounts (user id, e-mail, offending fields) for a future mailing; sending that mailing is out of scope.
- **Detection**: `GET /users/me` exposes an account status: the list of invalid fields. It is computed server-side from the current Keycloak values, not inferred from the token.
- **Gate**: while at least one condition of the account gate is unmet (irregular name, unverified e-mail, see FR-user-email-verification), the web client MUST show a single blocking modal in steps. It cannot be closed (no Escape, no backdrop click) and the application behind it is unreachable. Logout stays available.
- **Name step** (« Compte irrégulier »): explains why, shows only the offending fields pre-filled with the current values, and corrects them through `PUT /users/me`. Field-level errors follow FR-form-field-validation. On success the step disappears without reload and the gate moves to the next unmet condition, or closes.
- Accounts created after the rollout can never be irregular (rules enforced at creation); the gate does not appear for them on the name step.
- The gate applies after authentication and does not alter the post-authentication destination logic (FR-post-auth-navigation), which resumes once the gate closes. Service/internal accounts are excluded.
- Accessibility: modal with focus trap, initial focus on the first invalid field, title and description wired with `aria-labelledby`/`aria-describedby`, errors with `aria-invalid` and `aria-describedby`, usable on mobile (design baseline `docs/design.md`).

**Prohibitions**:

- Updating username via this endpoint
- Updating other users' profiles (only `user.keycloakId` from JWT)
- Bypassing Keycloak for user data persistence
- Accepting updates without authentication
- Logging sensitive data (email content is acceptable, passwords are not)
- Allowing empty or whitespace-only values for required fields in frontend form
- Missing toast feedback after save attempt

**Error Handling**:

- 400 Bad Request: Invalid data format or validation failure
- 401 Unauthorized: Missing or invalid JWT token
- 404 Not Found: User not found in Keycloak
- 500 Internal Server Error: Keycloak communication failure or unexpected error
- Frontend displays translated error messages via toast system
- Logs include full error stack trace (backend) for debugging

**Frontend Hook Behavior** (`useProfileForm`):

- Loads user data on mount via `useUser({ autoFetch: true })`
- Resets form when user data changes
- `onUpdate`: Validates → API call → Redux update → Toast → Form reset to new values
- `onCancel`: Resets form to last loaded values without API call
- `isSaving`: True during API request
- `isLoading`: True while initial user data is loading
- `error`: Contains validation or API error message
- `success`: True after successful update (resets after 3s or new action)

**TypeScript Types**:

- Backend: `UpdateUserProfileDto` (PartialType with firstName, lastName, email)
- Frontend: `UpdateUserDto` mirrors backend DTO structure
- Both use strict TypeScript without `any` types

**Internationalization (i18n)**:

- Translation namespace: `ProfilePage.editProfile`
- Required keys in `messages/{locale}.json`:
  - `editProfile.successMessage`: "Profile updated successfully"
  - `editProfile.errorMessage`: "Failed to update profile"
  - `editProfile.networkError`: "Network error. Please try again."
  - `editProfile.validationError`: "Please check the form fields"
  - `editProfile.firstName`: "First name"
  - `editProfile.lastName`: "Last name"
  - `editProfile.email`: "Email address"
  - `editProfile.save`: "Save changes"
  - `editProfile.cancel`: "Cancel"

**Tests**:

- **Backend**:
  - Unit: UserService calls KeycloakService with correct parameters
  - Unit: Validation rejects empty firstName/lastName and accepts single-letter ones
  - Unit: Validation rejects invalid email format
  - Unit: Winston logger called on success and error
  - E2E: PUT /users/me returns 401 without authentication
  - E2E: PUT /users/me returns 200 with valid data and updates Keycloak
  - E2E: PUT /users/me returns 400 with invalid data
  - E2E: Partial update (only firstName) works correctly
  - Mock: KeycloakService.updateUser is called with merged data
- **Frontend**:
  - Unit: useProfileForm validates form data with Zod
  - Unit: useProfileForm calls UserService.updateCurrentUser
  - Unit: useProfileForm updates Redux user state on success
  - Unit: useProfileForm shows success toast with i18n message
  - Unit: useProfileForm shows error toast on API failure
  - Unit: onCancel resets form to initial values
  - Integration: Form submission with valid data updates user in Redux
  - Integration: Form submission with invalid email shows validation error
  - Integration: Network error displays translated error message
- **Person names**:
  - Nominal: `JEAN-pierre o'NEIL` is saved as `Jean-Pierre O'Neil`; `  Élise   Dupont ` becomes `Élise Dupont`; the same input is accepted at registration and by `PUT /users/me`.
  - Edge: `MJ` and `Jean MJ` are kept, `DE LA FONTAINE` → `De La Fontaine`, `JO-ANNE` → `Jo-Anne`, `mj` → `Mj`; `’` is stored as `'`; a 50-character name is accepted, 51 rejected; accented and non-Latin letters accepted; single-letter names (`J`, `Li`-style short names) accepted; `Jean--Pierre` and `-Jean` rejected.
  - Failure: `Jean2`, `J@ne` and empty values return 400 on the offending field; Keycloak rejects them on the registration form even if the API is bypassed.
  - Username (registration): nominal, typing `Elvis` shows `elvis`; edge, pasting `JoHn_DOE` gives `john_doe` and editing in the middle keeps the caret in place; failure/guard, with scripts disabled Keycloak still saves `JoHn` as `john`.
  - Nominal (registration): a first connection with `JEAN` / `dupont` renormalizes them to `Jean` / `Dupont` in Keycloak; edge: later connections and already-normalized names trigger no update, an invalid name is never altered; failure: a Keycloak error during the sync does not block the connection.
- **Regularization**:
  - Nominal: an account with `Jean2` sees the blocking modal, corrects it, the modal closes without reload.
  - Edge: only the invalid field is editable; closing via Escape/backdrop does nothing; an account valid on names never sees the name step.
  - Failure: the correction is rejected (400) → field-level message, modal stays; script dry-run changes nothing and lists the irregular accounts; script never modifies a value containing digits or special characters.
- **E2E (Playwright, `tools/e2e/scenarios/profil/profil.spec.ts`)**:
  - Nominal: the profile page shows username, full name and email of the signed-in account
  - Nominal: editing first name, last name and email shows the success toast, and the new values persist after reload
  - Edge: Cancel restores the last loaded values without saving
  - Failure: a one-character first name or an invalid email shows a field error and saves nothing
  - Failure: an email already used by another account shows the `emailAlreadyInUse` field error

**References**:

- `services/adventure/api/src/resources/user/user.controller.ts` - PUT /users/me endpoint
- `services/adventure/api/src/resources/user/user.service.ts` - updateUser method
- `services/adventure/api/src/resources/user/keycloak.service.ts` - updateUser method
- `services/adventure/api/src/resources/user/dto/update-user-profile.dto.ts` - DTO definition
- `services/adventure/api/src/common/person-name/person-name.ts` - Person name rules (API); mirror in `services/web/client/src/lib/personName.ts`
- `services/adventure/api/src/scripts/user-names-cleanup/` - One-off names cleanup script (`npm run users:names-cleanup [-- --apply] [-- --out <file>]`)
- `services/web/client/src/hooks/useProfileForm.ts` - Profile form hook
- `services/web/client/src/services/UserService.ts` - updateCurrentUser method
- `services/web/client/src/types/user.ts` - UpdateUserDto type
- `services/web/client/messages/{locale}.json` - i18n translations

---

## FR-stripe-checkout: Stripe Checkout, Webhook Access Control, and Referral System

**Rule**: Stripe checkout creation must be restricted to authenticated users, while webhook processing must be publicly accessible only through Stripe signature validation. The payment service handles all Stripe interactions and applies a referral discount system (parrainage) automatically at checkout.

---

### Checkout and Webhook Access Control

**Requirements**:

- All checkout endpoints (`POST /stripe/checkout`, `POST /stripe/checkout/embedded`, `POST /stripe/payment-intent`) require authenticated user context from Keycloak guard
- `userId` must be sourced from `request.user.keycloakId` only
- `userId` must not be provided in checkout request body DTO
- Endpoint `POST /stripe/webhook` must be marked public (`@Public()`) to allow Stripe callbacks
- Webhook requests must be validated with Stripe signature header and webhook secret before processing
- The payment service (port 9003) handles all Stripe operations; the gateway proxies `/payment/*` routes to it

**Checkout Modes**:
- **Standard session** (`POST /stripe/checkout`): redirects to Stripe-hosted checkout page; its success URL is the app welcome page `/{locale}/welcome?payment=success` (the locale root `/{locale}` is the public home page, **FR-public-site**), where the balance refresh runs
- **Embedded session** (`POST /stripe/checkout/embedded`): returns a `clientSecret` for in-app rendering
- **PaymentIntent** (`POST /stripe/payment-intent`): for single-page PaymentElement flow; amount updatable via `PATCH /stripe/payment-intent/:id`

**Prohibitions**:

- Accepting `userId` from checkout body payload
- Requiring user JWT authentication on webhook endpoint
- Processing webhook event without Stripe signature validation

**Tests**:

- Controller unit test verifies checkout calls service with `request.user.keycloakId`
- Controller unit test verifies webhook route is marked public
- Controller unit test verifies missing raw body is rejected

---

### Referral System (Parrainage)

**Rule**: A tier-based referral discount system automatically applies discounts at checkout for both the referrer (parrain) and the referee (filleul). Referral discounts apply only when no promo code or affiliation code is provided.

#### Referee (Filleul) Rules

- A user becomes a filleul by registering with a referral code during account initialization
- The filleul receives a **15% discount** on their next order
- This discount is **one-time use**: once used at checkout, it is permanently consumed
- A filleul is considered **validated** (and credited to their parrain) only after completing their **first payment**
- A user cannot use their own referral code

#### Referrer (Parrain) Tier System

- The parrain earns **1 tier per validated filleul** (i.e., a filleul who has completed at least one payment)
- Tiers and corresponding discounts:

  | Tier | Validated filleuls | Discount |
  |------|--------------------|----------|
  | 0    | 0                  | 0% (no discount) |
  | 1    | 1                  | 10% |
  | 2    | 2                  | 15% |
  | 3    | 3                  | 20% |
  | …    | …                  | … (+5% per tier) |
  | max  | ≥ 9                | 50% (capped) |

- The discount represents a **reduction on the next order** only
- After the parrain uses their discount at checkout, their tier **resets to 0** (pending count reset to 0)
- Pending filleuls who have not yet made a purchase do not contribute to the discount tier

#### Profile Tiers Display

- The profile referral card shows the parrain's progress over all tiers, with reached (primary), pending-reachable (yellow, not guaranteed) and upcoming states
- Both views start at 0 %: the parrain with no validated filleul already sits on the bar (no separate "max" label; the last tier shows the cap)
- From `lg` (≥1024px): one segmented bar with a leading 0 % segment then one segment per tier, each labelled with its discount (`text-xs` minimum)
- Below `lg` (mobile and tablet): a compact view replaces the segmented bar — current discount in large type, one continuous progress bar whose current fill always shows a visible start knob at 0 % from 0 to the max (primary for the current discount, yellow up to the pending-reachable discount), and a text line stating the pending potential when it exceeds the current discount (colour is never the only cue)
- Both views expose the same `progressbar` (`aria-valuemin=0`, `aria-valuemax` = max discount, `aria-valuenow` = current discount); only one is rendered visible at a time

#### Discount Application Rules

- Referral discounts are applied **automatically** — no code entry required by the user
- Referral discount applies **only when no promo code and no affiliation code is provided** in the checkout request
- If a user simultaneously qualifies as both parrain (referrer) and filleul (referee), **only the highest discount is applied** (not cumulative)
- Referral discounts apply to the total unit price after no other discount is in effect

#### Discount Resolution Priority (full order)

1. **Affiliation code** — applied first to the original unit price
2. **Promo code** — applied on top of the affiliation discount (on the remaining amount)
3. **Referral discount** — applied automatically, but **only if neither a promo code nor affiliation code is provided**

**Prohibitions**:
- Applying referral discount when a promo or affiliation code is present
- Cumulating parrain and filleul discounts simultaneously
- Counting a filleul toward the parrain's tier before the filleul's first payment is completed
- Allowing a user to use their own referral code
- Applying a parrain discount without resetting the tier to 0 afterward
- Applying the filleul discount more than once

**Tests**:
- Filleul receives 15% discount on next order after registering with a valid code
- Filleul discount is consumed after first use and not applied again
- Parrain with 1 validated filleul receives 10% discount
- Parrain with 2 validated filleuls receives 15% discount
- Parrain with ≥ 9 validated filleuls is capped at 50%
- Unvalidated filleuls (no payment yet) do not contribute to parrain tier
- After parrain uses discount, tier resets to 0
- User qualifying as both parrain and filleul receives only the highest discount
- Referral discount is NOT applied when a promo or affiliation code is provided
- User cannot register with their own referral code
- `checkUserReferralDiscount` returns null when no discount is available
- `checkUserReferralDiscount` fails gracefully (returns null) without blocking checkout
- Profile tiers compact view: shows the current discount and next tier goal; with pending filleuls, the yellow fill reaches the pending discount and the potential is stated in text; with 0 filleuls, 0 %, the 0 % segment marked current and the start knob visible

**References**:

- `services/payment/api/src/resources/stripe/stripe.controller.ts`
- `services/payment/api/src/resources/stripe/stripe.service.ts`
- `services/payment/api/src/resources/stripe/dto/checkout.dto.ts`
- `services/payment/api/src/resources/referral/referral.service.ts`
- `services/payment/api/src/resources/referral/referral.controller.ts`
- `services/payment/api/src/resources/affiliation/affiliation.service.ts`
- `services/payment/api/src/resources/promo-code/promo-code.service.ts`

---

### Below-Minimum and Free Checkout Orders

**Rule**: When the final discounted order amount is zero or below the Stripe minimum charge for the currency, the order must be fulfilled without a card payment. Any positive remainder below the Stripe minimum must appear as a complimentary "Cadeau" line in the checkout recap.

**Requirements**:

- Stripe minimum charge amounts must be enforced server-side before creating or updating a PaymentIntent (EUR minimum: 50 centimes)
- When `chargeableAmount === 0`, checkout must use `POST /stripe/free-order` instead of Stripe PaymentElement confirmation
- The existing PaymentIntent must be cancelled when the order becomes non-chargeable, to prevent accidental full-price payment
- Free-order fulfillment must produce the same side effects as a successful Stripe webhook: payment recorded as `COMPLETED`, promo/affiliation usage tracked, referral side effects applied, tokens credited
- When `0 < discountedAmount < stripeMinimum`, the checkout recap must display a **Cadeau** line equal to the remainder waived (gift amount), in addition to any promo/affiliation/referral discount lines
- The pay button must remain disabled while PaymentIntent synchronization fails (`piError` present)

**Prohibitions**:

- Attempting to create or update a Stripe PaymentIntent with an amount below the Stripe minimum (except 0 handled by free-order flow)
- Allowing card payment when the displayed total is 0 €
- Omitting the Cadeau line when a positive remainder below the Stripe minimum exists

**Tests**:

- `resolveChargeableAmount` returns gift waiver for amounts between 1 and minimum-1 centimes
- `resolveChargeableAmount` returns no gift for amount exactly at Stripe minimum
- `resolveChargeableAmount` returns zero charge for fully discounted orders
- Free-order endpoint rejects requests where `chargeableAmount > 0`

**References**:

- `services/payment/api/src/resources/stripe/stripe-charge.utils.ts`
- `services/payment/api/src/resources/stripe/stripe.service.ts`
- `services/web/client/src/lib/checkout-utils.ts`
- `services/web/client/src/components/checkout/CheckoutForm.tsx`

---

### Checkout Outcomes (Success, Failure, Cancel)

**Rule**: Every checkout ends in exactly one of three outcomes. Only a confirmed payment (Stripe `payment_intent.succeeded` webhook, or a free order) credits tokens and consumes discounts.

**Requirements**:

- **Success**: the return page shows the success state; the balance is credited with `token_number × quantity` of the pack; the token history gains one purchase entry for that amount
- **Failure** (card declined, insufficient funds, 3-D Secure authentication failed): the error is shown on the checkout page (`role="alert"`), the user stays on the checkout and can retry; no tokens are credited
- **Cancel** (the user leaves the checkout with « Retour » before paying): no tokens are credited
- The return page MUST show the failure state for any `redirect_status` other than `succeeded` or `processing`, and when no status can be determined
- Promo code usage, affiliation usage and referral discounts (referee 15 %, referrer tier) are consumed only on a confirmed payment; after a failure or a cancel, the same code or referral discount MUST still be available on the next checkout
- A referee is validated (counted toward the referrer's tier) only on a confirmed payment
- When a referral discount applies, the manual code field is disabled and the « Non cumulable » notice is shown

**Prohibitions**:

- Crediting tokens, recording a promo/affiliation usage or consuming a referral discount when the payment failed or was cancelled
- Showing an empty return page (neither success nor failure state)

**Tests**:

- Return page: `redirect_status=succeeded` → success; `redirect_status=failed` → failure; no parameter → failure
- E2E coverage (`tools/e2e/scenarios/boutique/`):
  - `packs.spec.ts`: success, failure (declined card) and cancel for each pack of the catalog (Explorateur, Aventurier, Légendaire, pay per unit); 3-D Secure accepted / failed / abandoned, insufficient funds, retry after a decline credited once, quantity 2; return page states
  - `codes-promo.spec.ts`: percentage promo code success (then consumed) / failure / cancel (code still usable), 100 % code free order, « Cadeau » line below the Stripe minimum, unknown / inactive / first-order-only / minimum-order / exhausted codes, code removal
  - `affiliation.spec.ts`: affiliation code success (one usage recorded) / failure / cancel (no usage recorded, code still usable), inactive code
  - `parrainage.spec.ts`: referee 15 % success / failure / cancel (discount still available and referee not validated after failure or cancel), discount consumed after the first payment, referrer 10 % once the referee paid and tier reset after use, referrer discount kept after a declined card, not cumulative with a manual code (field disabled), own referral code refused

**References**:

- `services/web/client/src/app/[locale]/checkout/return/page.tsx`
- `services/web/client/src/components/checkout/CheckoutForm.tsx`
- `services/payment/api/src/resources/stripe/stripe.service.ts`
- `tools/e2e/scenarios/boutique/`

---

## FR-admin-sidebar-links: Admin Sidebar External Navigation Links

**Rule**: The admin client sidebar must expose configurable external links to third-party administration consoles (Keycloak, Stripe). URLs must be defined per environment via environment variables and must not be hardcoded.

**Requirements**:

**Configuration**:
- Keycloak admin URL via `NEXT_PUBLIC_KEYCLOAK_ADMIN_URL`
- Stripe dashboard URL via `NEXT_PUBLIC_STRIPE_DASHBOARD_URL`
- Variables are defined in the admin service `.env` and injected at build time for Next.js client components
- `NEXT_PUBLIC_KEYCLOAK_URL` remains reserved for SSO authentication and must not be reused for the sidebar admin link

**Navigation Behavior**:
- External links open in a new browser tab (`target="_blank"`, `rel="noopener noreferrer"`)
- A sidebar item is displayed only when its corresponding URL is defined and non-empty
- External links do not use internal active-route highlighting
- Internal navigation items (payment module routes) keep using Next.js `Link` with existing active-state logic

**Accessibility Requirements**:
- External links include an accessible indication that they open a new tab (`aria-label` with supplementary text)
- Visible focus indicators on all interactive sidebar elements
- Keyboard navigation remains functional for all displayed items

**Prohibitions**:
- Hardcoding Keycloak or Stripe dashboard URLs in component source code
- Using `NEXT_PUBLIC_KEYCLOAK_URL` as the sidebar Keycloak admin link
- Rendering external links without `rel="noopener noreferrer"`
- Displaying broken links when URL configuration is missing

**Tests**:
- Sidebar renders Keycloak link when `NEXT_PUBLIC_KEYCLOAK_ADMIN_URL` is set
- Sidebar renders Stripe link when `NEXT_PUBLIC_STRIPE_DASHBOARD_URL` is set
- Sidebar omits external links when corresponding env variable is empty or undefined
- External links use `target="_blank"` and `rel="noopener noreferrer"`
- Internal routes continue to render and highlight active state correctly

**Deployment Configuration**:
- Local/dev: values are read from `services/admin/.env` via `compose.dev.yml`
- Integration/production: values are injected at Docker build time from GitHub secrets (`INTEG_*` / `PROD_*` counterparts of the same variables)

**References**:
- `services/admin/client/src/components/layout/Sidebar.tsx`
- `services/admin/client/src/config/navigation.ts`
- `services/admin/.env.example`
- `services/admin/compose.dev.yml`
- `services/admin/client/Dockerfile.prod`
- `.github/workflows/ci.yml` (job `build`, step « Build arguments », service `admin`)

---

## FR-admin-table-deep-links: Admin Table Deep Links to Keycloak and Stripe

**Rule**: In the admin payment module tables, displayed Keycloak user IDs and Stripe order IDs must be clickable deep links to the corresponding resource in the Keycloak admin console and Stripe dashboard.

**Requirements**:

**URL Construction**:
- Keycloak user URL built from `NEXT_PUBLIC_KEYCLOAK_ADMIN_URL`, `NEXT_PUBLIC_KEYCLOAK_REALM`, and the user UUID
- Stripe order URL built from `NEXT_PUBLIC_STRIPE_DASHBOARD_URL` and the order identifier (`cs_*` → checkout session, `pi_*` → payment intent)
- URLs must not be hardcoded; reuse the same environment variables as FR-admin-sidebar-links
- When a required env variable is missing, the identifier is rendered as plain non-clickable text

**Navigation Behavior**:
- Deep links open in a new browser tab (`target="_blank"`, `rel="noopener noreferrer"`)

**Accessibility Requirements**:
- Links include an accessible indication that they open a new tab (`aria-label` with supplementary text)
- Visible focus indicators on all interactive link elements

**Pre-filtered user view**:
- `/payments?userId={keycloakId}` opens the payments list with the user filter pre-filled from the query parameter (all statuses); clearing the filter field lists every payment again. Used by the acquired accounts list (FR-admin-business-kpis, Acquired Accounts Drill-Down)

**Scope**:
- Paiements: user Keycloak ID and Stripe order ID
- Parrainage: user Keycloak ID
- Affiliations: creator Keycloak ID when `creatorUserId` is present
- Codes promo: no Keycloak ID column in list view (not in scope unless a user ID column is added)

**Prohibitions**:
- Hardcoding Keycloak or Stripe dashboard URLs in page components
- Rendering broken links when URL configuration is missing
- Using `NEXT_PUBLIC_KEYCLOAK_URL` instead of `NEXT_PUBLIC_KEYCLOAK_ADMIN_URL` for admin deep links

**Tests**:
- URL builder returns correct Keycloak user deep link for configured admin URL and realm
- URL builder returns null when Keycloak admin URL is missing
- URL builder returns correct Stripe checkout session and payment intent paths
- URL builder falls back to Stripe dashboard search for unknown ID prefixes
- URL builder returns null when Stripe dashboard URL is missing
- Opening `/payments?userId=X` pre-fills the user filter with X; without the parameter the filter is empty

**References**:
- `services/admin/client/src/lib/external-links.ts`
- `services/admin/client/src/components/KeycloakUserId.tsx`
- `services/admin/client/src/components/StripeOrderId.tsx`
- `services/admin/client/src/components/ExternalDashboardLink.tsx`
- `services/admin/client/src/app/payments/page.tsx`
- `services/admin/client/src/app/referrals/page.tsx`
- `services/admin/client/src/app/affiliations/page.tsx`

---

## FR-admin-promo-affiliation-lifecycle: Admin Promo Code and Affiliation Lifecycle

**Rule**: Admin users can deactivate and reactivate promo codes and affiliation programs without soft-deleting them, and the admin lists MUST reflect the effective state (including expiration) of each code.

### Admin Promo Code Activation Lifecycle (formerly FR-admin-promo-lifecycle)

**Rule**: Admin users can deactivate and reactivate promo codes without soft-deleting them. Deactivation stops the code from being usable at checkout while preserving usage history.

**Requirements**:
- Deactivation sets `isActive` to `false` via `PATCH /promo-codes/:id/deactivate`
- Reactivation sets `isActive` to `true` via `PATCH /promo-codes/:id` with body `{ isActive: true }`
- Deactivated promo codes remain visible when the admin list filter "Inclure inactifs" is enabled
- Deactivated promo codes are excluded from the default list view (`includeInactive=false`)
- Inactive promo codes must not apply discounts at checkout (enforced by payment service)
- Admin UI provides a deactivate action only for active promo codes, with user confirmation before the request
- Admin UI provides a reactivate action only for inactive promo codes, with user confirmation before the request
- Deactivate and reactivate actions must expose an accessible label (`aria-label`) on the control
- All clickable admin buttons must use `cursor-pointer`

**Prohibitions**:
- Using `DELETE /promo-codes/:id` for deactivation (that endpoint performs soft delete via `deletedAt`)
- Allowing checkout with an inactive promo code

**Tests**:
- Deactivate path builder returns `PATCH /promo-codes/:id/deactivate` for a valid UUID
- Reactivate path builder returns `PATCH /promo-codes/:id` with `{ isActive: true }`
- Default promo code list excludes inactive records
- List with `includeInactive=true` includes inactive but not soft-deleted records

**References**:
- `services/payment/api/src/resources/promo-code/promo-code.controller.ts`
- `services/payment/api/src/resources/promo-code/promo-code.service.ts`
- `services/admin/client/src/app/promo-codes/page.tsx`
- `services/admin/client/src/services/PromoCodeService.ts`

### Admin Affiliation Activation Lifecycle (formerly FR-admin-affiliation-lifecycle)

**Rule**: Admin users can deactivate and reactivate affiliation programs without soft-deleting them. Deactivation stops the code from being usable at checkout while preserving history and stats.

**Requirements**:
- Deactivation sets `isActive` to `false` via `PATCH /affiliations/:id/deactivate`
- Reactivation sets `isActive` to `true` via `PATCH /affiliations/:id` with body `{ isActive: true }`
- Deactivated affiliations remain visible when the admin list filter "Inclure inactifs" is enabled
- Deactivated affiliations are excluded from the default list view (`includeInactive=false`)
- Inactive affiliation codes must not apply discounts at checkout (enforced by payment service)
- Admin UI provides a deactivate action only for active affiliations, with user confirmation before the request
- Admin UI provides a reactivate action only for inactive affiliations, with user confirmation before the request
- Deactivate and reactivate actions must expose an accessible label (`aria-label`) on the control
- All clickable admin buttons must use `cursor-pointer`

**Prohibitions**:
- Using `DELETE /affiliations/:id` for deactivation (that endpoint performs soft delete via `deletedAt`)
- Allowing checkout with an inactive affiliation code

**Tests**:
- Deactivate path builder returns `PATCH /affiliations/:id/deactivate` for a valid UUID
- Reactivate path builder returns `PATCH /affiliations/:id` with `{ isActive: true }`
- Default affiliation list excludes inactive records
- List with `includeInactive=true` includes inactive but not soft-deleted records

**References**:
- `services/payment/api/src/resources/affiliation/affiliation.controller.ts`
- `services/payment/api/src/resources/affiliation/affiliation.service.ts`
- `services/payment/api/src/resources/payment/payment.service.ts`
- `services/admin/client/src/app/affiliations/page.tsx`
- `services/admin/client/src/services/AffiliationService.ts`

### Admin Promo Code Expiration Status Display (formerly FR-admin-promo-expiration-display)

**Rule**: In the admin promo codes list, a code whose expiration date has passed must be displayed as inactive, even when `isActive` remains `true` in the database.

**Requirements**:
- Effective status is `isActive === true` and `expiresAt` is null or in the future (same comparison as payment validation: `now > expiresAt` means expired)
- The status badge must show "Inactif" when the code is expired, regardless of stored `isActive`
- Sorting by status column must use effective status, not raw `isActive` alone
- Deactivate action is shown only when the code is effectively active (`isActive` and not expired)
- Reactivate action is shown only when `isActive` is `false` (manual deactivation), per FR-admin-promo-affiliation-lifecycle
- A code that is `isActive` but expired shows neither deactivate nor reactivate; the admin may extend `expiresAt` via edit to make it usable again
- Expiration does not change API list filtering (`includeInactive` still filters on stored `isActive` only)

**Prohibitions**:
- Displaying "Actif" for a promo code whose `expiresAt` is in the past
- Automatically mutating `isActive` in the database when expiration passes (display-only concern)

**Tests**:
- Nominal: active code with future `expiresAt` → effectively active
- Edge: `isActive: true` with past `expiresAt` → effectively inactive
- Edge: `expiresAt: null` → expiration does not affect effective status
- Edge: sort by status places expired codes with inactive manually deactivated codes

**References**:
- `services/admin/client/src/services/PromoCodeService.ts`
- `services/admin/client/src/app/promo-codes/page.tsx`
- `services/payment/api/src/resources/promo-code/promo-code.service.ts`

---

## FR-combat-initiative-tracker: Combat Module - Configuration and Initiative Tracker

**Rule**: The combat module must provide a stable Game Master workflow from battle setup to turn-by-turn tracking, with recoverable local state and explicit guardrails on turn rollback.

**Scope**:

- GM flow only for setup and tracker control (players consume session and character views)
- Two sub-modules: **battle configuration dialog** and **initiative tracker**
- Source of truth on frontend: `session` Redux slice (persisted)

**Preconditions**:

- User is in GM context
- A session exists and is launched
- At least one campaign group (or session participant) provides at least one combatant

**Battle Configuration (InitBattleDialog)**:

- Available when session is launched and battle is not initialized
- Builds selectable groups from campaign active groups and adds a mandatory virtual group for current session participants
- Session participants group is always forced in selected groups when it has members
- GM can:
  - select/deselect eligible groups, through a multi-select whose closed trigger looks like a select (chevron, selected groups summary) and whose open list shows a checkbox per group plus « select all »; no free-text search field is rendered, so opening it on mobile MUST NOT bring up the keyboard (decision 2026-12-10, #1537). The same control is used to pick groups in **add combatants**.
  - expand/collapse groups to inspect members
  - include/exclude members per group
- Validation is allowed only if:
  - at least one non-participant group is selected
  - each selected group still has at least one included member
- On validation:
  - selected members are transformed into tracker rows
  - each row starts with initiative `0`, `visible: true`, empty conditions, and HP/AC from character stats
  - battle state is initialized (not started), and user is redirected to `/{locale}/initiativeTracker`

**Draft Persistence (Setup UX continuity)**:

- Setup choices are persisted in `session.initBattleDraft`:
  - `selectedGroupIds`
  - `expandedGroupIds`
  - `excludedMembersByGroup`
  - `showAllOpponents`
- Draft is restored when reopening configuration
- Invalid/stale group references are sanitized during restore

**Initiative Tracker - Core Behavior**:

- Tracker list is always displayed sorted by:
  1. initiative descending
  2. group label ascending (tie-breaker)
- While an initiative field is being edited (focused) before combat start, the displayed order MUST stay frozen so the row under the pointer does not move between consecutive arrow/spinner clicks. The value is still stored on every change; the list re-sorts when focus leaves the initiative fields (blur to anything else, or Enter), and always once initiatives lock at combat start. Moving focus from one initiative field to another keeps the order frozen.
- **Keyboard entry**: in an editable initiative field, `Tab` moves focus to the next row's initiative field in displayed order, skipping the other controls of the row; `Shift+Tab` moves to the previous one. On the last (resp. first) field, `Tab` (resp. `Shift+Tab`) keeps the native focus order. Each field commits its value when left, as on blur.
- Before combat start:
  - initiatives are editable
  - grouped initiative edit mode is available (bulk apply to selected rows)
- On combat start:
  - active turn is set to first row in sorted order
  - initiatives become locked
  - grouped initiative mode is disabled

**Turn and Round Lifecycle**:

- `next`:
  - moves to next row
  - if last row finished, wraps to first row and increments round by 1
- `previous` (undo progression) is allowed only if:
  - a previous turn exists
  - current turn has no recorded tracker action
  - global round index does not affect eligibility by itself
- Clarification of scope:
  - `turn` = current character turn in initiative order
  - `round` = global cycle incremented after all characters have played
  - rollback eligibility is evaluated on current character turn state, not on global round state
- Any tracker edit during combat (HP, AC, visibility, conditions, etc.) marks current turn as having actions and can lock rollback

**Conditions Management**:

- Supported **standard** conditions follow the D&D list used by tracker constants
- Custom named effects MAY also be applied on tracker rows (FR-tracker-custom-effects); they share duration and visibility with standard conditions
- Per character:
  - add/remove one standard condition
  - add/remove one custom effect instance
  - clear all conditions and custom effect instances on the row
  - one active entry per standard condition key (re-adding replaces previous entry)
  - one active instance per custom-effect catalog id (re-adding replaces previous instance)
- Optional duration on add:
  - `seconds`, `minutes`, `hours`, `rounds`, `untilCombatEnd`
- Duration runtime behavior:
  - stored as `remainingSeconds` except `untilCombatEnd`
  - decremented by one full round on round advance
  - restored by one full round when valid rollback crosses a round boundary
  - removed automatically when `remainingSeconds <= 0`
  - all `untilCombatEnd` conditions and custom effect instances are removed on combat end

**HP Session Interaction**:

- In-session tracker HP cell opens session health dialog
- Saving HP updates both backend character state (through session flow) and tracker row mirror (`hitPoints`, `maxHitPoints`, `tempHitPoints`)
- The HP dialog follows the sectioned dialog style (see Tracker Table Layout): its sections (current HP, temporary HP, death saves) are separated by spacing only, never by framed / bordered boxes.
- **Death saving throws (GM)**: for a player character row, the tracker HP dialog MUST also let the GM enter the death saves (3 successes, 3 failures, each toggleable, plus a reset). Each change is saved to the character (`deathSaves`, through the session flow) and refreshes the row mirror (`deathSavesFailures`), so the vital status (FR-tracker-vital-status) updates at once. The dialog MUST stay open and still during these changes: no close / reopen, no loader flash, no reload of the character (it is fetched again only when the dialog opens or targets another character). On opening, the dialog MUST appear at once with the values the row already mirrors (HP, max, temporary HP, death save failures, last known successes), its controls disabled until the full character is loaded: no separate loader dialog. The death saves section MUST appear only while the player character is at **0 HP** (current HP ≤ 0, as shown in the dialog); above 0 HP it is not rendered. NPC rows show no death saves section. The player tracker stays read-only (FR-session-combat-navigation): players do not open this dialog.

**Mid-Combat Roster (GM)**:

- While a battle is initialized, the GM MUST be able to **add combatants** from the initiative tracker page:
  - any campaign group not yet represented in the roster, and/or
  - individual members from groups already in the roster whose `characterId` is not yet present.
- New rows follow the same generation rules as battle configuration (stats, visibility defaults, dedupe by `characterId`).
- Adding combatants MUST NOT reset turn engine state (`battleStarted`, active turn, round, action locks) except when the add mutates the roster during started combat (registers a tracker action on the active turn per FR-combat-initiative-tracker).
- The GM MUST be able to **remove a row** (“leave initiative”) without ending the whole battle:
  - if the removed row was the active turn, advance to the next alive row in sorted order (or clear active turn if none remain);
  - purge turn-action keys tied to the removed row;
  - if no rows remain, clear `battleInitialized` and reset turn engine.
- The GM MUST also be able to **remove an entire group** from the roster while the battle is initialized (before or after combat start), without ending the battle:
  - removes all tracker rows sharing that `groupId` in one action;
  - applies the same per-row cleanup rules as “leave initiative” (active turn advance, turn-action purge, clear battle if no rows remain);
  - the virtual session-participants group (`__session_participants__`) MUST remain non-removable as a whole when it still has members (individual participant rows may still leave initiative via the row action);
  - removing a group MUST NOT reopen or reset `initBattleDraft` selection state beyond what is implied by the surviving tracker rows;
  - the group to remove MUST be chosen from a select listing only removable groups (never free-text entry of a group name);
  - the "remove a group" action MUST be offered only when the roster contains at least 2 non-participant groups (so removing one always leaves at least one opposing group).
- The "add combatants" action MUST be offered only when at least one campaign group or group member is not yet in the roster; otherwise it is hidden.

**Pre-Combat Initiative Guidance (GM)**:

- Before combat start, the tracker MUST make explicit that initiatives are to be entered before starting combat:
  - rows without an entered initiative are visually highlighted and perceivable to assistive technologies;
  - a counter shows how many initiatives remain to be entered (e.g. "3 initiatives à saisir");
  - the start-combat control states what remains to be done.
- Starting combat with missing initiatives is allowed but MUST require an explicit confirmation that names the number of missing initiatives.

### Tracker Table Layout (GM and player)

- The tracker is **one table card** (`bg-card`): a header, then the column headings, then the rows, then a footer. Rows are never separate cards.
- **Header** (top bar of the card, constant height so the rows never move): selection tools on the left (FR-tracker-bulk-actions), GM roster actions (add combatants / remove a group) on the right. The round number is not shown in the header.
- **Tones**: header and footer sit on the card surface; the rows area uses a distinct, lighter gray (raised level) so the content reads apart from the header and footer; fields inside rows use the next lighter gray so they stay visible.
- **Rows**: square (no radius), separated by a very thin gray line (`border-border`). A colored row (active turn, dead, unconscious) changes its **background only**: no ring, border or outline on the row. The only exception is the temporary reveal halo of FR-tracker-combatant-reveal.
- **Columns**: order is selection, show, initiative, character, armor class, hit points, conditions, group. Every value and heading is left-aligned, except the hit points value, centered inside its button; the selection, show and initiative columns are narrow; a single gap is used between all columns, with the spacing scale of the app (not cramped). The conditions column MUST always fit at least one full condition pill next to its edit button: its minimum width is raised, and when space runs short the group column gives up width first. Condition badges are never collapsed to an icon, hidden behind a "…" counter, or moved to an extra expandable line: there is no chevron / second details line on the desktop or tablet table (badges wrap inside the cell).
- Every character row shows an avatar bubble before the name: the character image when it has one, otherwise a neutral profile placeholder (decorative, same size and shape). A hidden identity in the player view also gets the placeholder, never the image.
- Character name and group label show at most **20 characters**, then `…`; the full value stays available as tooltip and accessible name.
- A read-only initiative (locked, or another combatant's in the player view) is plain text without a field frame; only the editable initiative input keeps its frame.
- Buttons inside a row (show, conditions, concentration) look like real buttons (secondary fill and border), icon only (accessible name kept), with their current icon colors. Exception: the mobile expand-details toggle is a ghost button (no box), like the other disclosure toggles of the app.
- **Leave initiative** (selection toolbar, per-row and grouped display configuration dialogs) is the standard danger button (`destructive`), at the size of its context.
- **Condition badges** carry no help icon: the condition (or custom effect) help appears when the badge is hovered for about 0.5 s, focused with the keyboard, or clicked / tapped (click toggles it).
- **Tracker dialogs** (add combatants, remove a group, per-row display, grouped display) follow the sectioned dialog style: header and footer separated from the body by the structural layout line. The header holds the title only; a description or hint is the first element of the body. The body uses no framed box (the display field list is a plain labelled group).
- **Footer** (GM): before combat start, the preparation status on the left and **Cancel combat** / **Start combat** on the right; once started, one joined control `previous | Round N | next` centered in the footer and **End combat** on the right. On mobile (below `sm`) the joined control sits on the left (previous / next icon only) and End combat on the right with a short label (e.g. « Clôturer »), so the footer stays on one line. The player footer shows the read-only round number once combat has started.
- **Fixed header and footer, scrolling rows**: when the rows do not fit the screen, the card fits the available height: its header (toolbar + column headings) and footer stay in place with their rounded corners, and only the rows area scrolls (its own scrollbar, nothing passes behind the header or footer), at every width. On very short screens (height below `30rem`, e.g. phone landscape) the whole page scrolls instead so the rows keep usable space.
- **Very large screens** (`2xl`): the table, capped in width, is centered horizontally and vertically in the page when it is shorter than the screen.
- **Mobile** (below `md`): same single card, header and footer; each combatant is a thin stacked block separated from the next by the same thin line; the parts of one block are separated by spacing only, never by a line. **Collapsed line**: selection checkbox, small avatar bubble + name (remaining width), the hit points value (fixed width sized for `000/000` plus the status icon, clickable for the GM, no visible label) and the expand chevron. **Expandable only when useful**: the chevron (and the expanded block) MUST be offered only when the viewer has access to at least one piece of information of the expanded block (initiative, armor class, group, conditions / concentration, or the display configuration button for the GM); in the player view, a row whose expanded fields are all hidden by the GM shows no chevron and cannot be expanded (hidden placeholders do not count as information). The chevron's room MUST stay reserved even when the chevron is not shown, so the hit points column sits at the same place on every row; in the player view the hit points column is right-aligned against the chevron slot, and a hidden hit points value shows its hidden icon on that same right edge. The own character badge ("You") is aligned to the right of the name area, leaving the room to the name. **Expanded**: a second line with initiative, armor class and group, each with its visible label (the group shows its name only, no group icon on mobile); each label sits right above its value with the same tight spacing as the character sheet label / value cells (FR-character-statistics-card), read-only values carry no field height; a third line with the display configuration button (GM) and the condition editor button followed by the badges, both icon only (accessible names kept) and vertically centered on the same line. The active turn is marked by the row background and its accessible label only: no "active turn" pill.
- **Active turn scroll**: when the active turn changes (next / previous, combat start), the rows area scrolls so the active combatant sits in the **second** visible position (the previous combatant stays visible above it), at every width; when the active combatant is the first row, the list is scrolled to the top. The scroll is smooth unless the user prefers reduced motion.

**Row Context Menu (GM)**:

- Right-clicking a tracker row MUST open a context menu titled with the character name (to confirm the clicked row) and a single neutral-styled action: **leave initiative** for that row only. It MUST NOT select the row, alter the current multi-selection, or expose multi-selection actions (grouped initiative, display configuration, bulk leave); those stay in the selection bar.
- The menu MUST be openable from the keyboard (Menu key / Shift+F10) and the per-row leave-initiative action MUST remain available on touch devices.

**Reset and End States**:

- `Cancel combat` / `Annuler le combat` (battle initialized, combat not started):
  - MUST be available to the GM on the initiative tracker page without requiring combat start first
  - primary label MUST be the product equivalent of **Annuler le combat** (localized)
  - MUST open a confirmation dialog in functional, non-technical language
  - dialog intent MUST state that the prepared combat will be discarded and everyone returns to their character sheet
  - on confirmation, MUST apply the same cleanup as `End combat` (rows, draft, initialized/started flags, turn engine, `untilCombatEnd` conditions, navigation back to character sheets, broadcast of ended battle state)
  - after cancel, a brand new battle configuration is required before another combat can start
- `End combat`:
  - is available to the GM only once combat has started (`battleStarted === true`)
  - MUST first open a confirmation dialog written in functional, non-technical language
  - dialog intent MUST clearly state that leaving combat returns everyone to their character sheet and that combat progress will no longer be available
  - dialog copy SHOULD stay concise; recommended confirmation message: `Are you sure you want to leave combat? If you confirm, everyone will return to their character sheet and combat progress will no longer be available.`
  - on confirmation, returns the GM to the last consulted character sheet path of the current session
  - on confirmation, returns each player to their session character sheet
  - clears all tracker rows
  - clears battle configuration draft (`initBattleDraft`)
  - clears initialized/started combat state and resets turn engine (`battleStarted=false`, round 1, no active row, no action locks)
  - removes conditions scoped to `untilCombatEnd`
  - requires a brand new battle configuration before another combat can start
- `Reset` (sidebar action on tracker page):
  - clears all tracker rows
  - clears initialized/started combat state
  - requires a new battle configuration
- Group removal from the roster MUST remain available both before and after combat start (same Mid-Combat Roster rules).

**Persistence and Recovery**:

- Tracker rows and combat state are persisted per user in Redux persist (`session` slice)
- On rehydration:
  - legacy condition formats are normalized
  - missing HP derivative fields are repaired (`maxHitPoints`, `tempHitPoints`)

**Functional Guardrails / Current Limitations**:

- `showAllOpponents` is persisted in setup draft but currently has no functional impact on tracker generation
- Validation currently enforces at least one selected non-participant group, even if session participants exist
- Turn rollback lock is based on tracker actions only, not on external game events

**Prohibitions**:

- Starting combat with zero tracker rows
- Allowing turn rollback when current turn has registered tracker actions
- Keeping `untilCombatEnd` conditions after combat is ended

**Tests**:

- Setup validation matrix (group/member selections, mandatory participant group behavior)
- Row generation integrity (identity, stats fallback, visibility, dedupe behavior)
- Turn lifecycle (start, next wrap, round increment, previous constraints)
- Action lock behavior on rollback after row update
- Condition lifecycle for each duration type and combat end cleanup
- Persist/rehydration normalization of session tracker state
- Cancel preparation before start clears battle state without requiring `startBattle`
- Remove entire group from roster (before and after start) while keeping unrelated rows; session-participants group cannot be removed as a whole when it has members
- Remove-group uses a select of removable groups; hidden with fewer than 2 non-participant groups
- Add-combatants hidden when no campaign group/member remains to add
- Pre-combat: missing-initiative rows highlighted, counter accurate, start with missing initiatives requires confirmation
- Context menu: only leave-initiative for the clicked row, no selection side effect, keyboard opening
- Table layout — nominal: footer shows `previous | Round N | next` and End combat once started, Cancel / Start before; header has no round indicator
- Table layout — edge: name and group longer than 20 characters are cut with `…` and keep the full value as tooltip / accessible name; exactly 20 characters is not cut
- Table layout — guard: colored rows (active, dead, unconscious) carry no ring; locked initiative has no field frame
- Table layout — nominal: armor class column before hit points; hit points value centered in its button; condition help opens on click without help icon
- Table layout — guard: leave initiative uses the destructive button in toolbar and configuration dialogs; display dialogs have no bordered box in their body; mobile expand toggle is ghost
- Table layout — nominal: header and footer fixed while only the rows area scrolls, except on very short screens where the page scrolls
- Table layout — edge: mobile footer has navigation left and a short End combat label right
- Table layout — guard: on mobile, the expanded details of a row carry no separator line
- Table layout — guard: from `md`, a row with several conditions shows no expand chevron nor tablet details line and every badge keeps its text; conditions column minimum ≥ one pill, group column narrower first
- Table layout — edge: a character without image (or with a hidden identity for players) shows the profile placeholder bubble, never an empty slot
- Initiative edit: order frozen while the field is focused, re-sorted on blur, and on combat start
- Active turn scroll — nominal: on next turn the rows area scrolls so the active row is second; edge: first row active scrolls to top; guard: no scroll without an active row
- Mobile rows — nominal: collapsed line shows checkbox, name, HP without label and chevron only (no initiative, AC, group, display or conditions buttons, no active-turn pill); edge: expanded block shows initiative / AC / group with labels, then display and condition buttons without labels; guard: player view has no display button; edge: mobile group cell shows the group name without the group icon; guard: player view where initiative, AC, group and conditions are all hidden shows no chevron and no expanded block; nominal: player view with at least one of them visible keeps the chevron; guard: a row without chevron keeps an empty slot of the chevron's size; edge: player view HP value and hidden HP icon are right-aligned in the column; nominal: mobile initiative / AC / group cells use the sheet label / value cell spacing and read-only values have no field height
- HP dialog — nominal: player row shows the death saves section and a toggle saves `deathSaves` and refreshes `deathSavesFailures`; edge: NPC row has no death saves section; failure: save error shows the error toast and keeps the previous values; guard: no bordered section box; edge: a player row above 0 HP shows no death saves section, at 0 HP it does; guard: a death save change does not refetch the character nor show the loader (dialog stays open); edge: on opening, the dialog shows the row values with disabled controls until the character is loaded

**References**:

- `services/web/client/src/components/dialogs/InitBattleDialog.tsx`
- `services/web/client/src/app/[locale]/initiativeTracker/page.tsx`
- `services/web/client/src/components/initiativeTracker/`
- `services/web/client/src/store/slices/sessionSlice.ts`
- `services/web/client/src/store/index.ts`

### Initiative Modifier Next to Initiative Entry (formerly FR-tracker-initiative-modifier-display)

**Rule**: Wherever a combatant initiative score is entered (editable initiative input), the UI MUST display that combatant's character-sheet initiative modifier, and the editable field MUST represent the **initiative roll** (d20 or manual entry). The persisted tracker score used for ordering and locked display MUST be `roll + initiativeModifier`.

**Scope**:

- Complements FR-combat-initiative-tracker (editable initiatives before combat start / preparatory player input) and FR-session-combat-sync (sheet ↔ tracker mirrors) without changing turn order, locking, or player visibility of the rolled initiative **total**.
- Applies to:
  - Initiative Tracker row initiative cell while the value is editable (GM before start; player on their own row during preparatory input).
  - Mid-combat **Add combatants** member initiative inputs when the member is included.
- Grouped bulk initiative entry applies the same formula: each selected row gets `enteredGroupRoll + thatRow.initiativeModifier`.

**Requirements**:

- The displayed modifier is the character `stats.initiative` value (same semantic as the character sheet “bonus d'initiative”), formatted as a signed integer (`+2`, `0`, `-1`).
- On tracker rows, the modifier MUST be mirrored onto the row at creation / mid-combat add (`initiativeModifier`) and refreshed via the existing sheet sync mirror path so display does not require an extra fetch at edit time.
- Legacy rows without `initiativeModifier` MUST treat missing value as `0` until the next sheet sync or row recreate.
- **Input semantics**: while editable, the field shows/edits the **roll** (`initiative - initiativeModifier` when reopening a committed value). On commit, Redux `initiative` MUST become `roll + initiativeModifier`.
- **Flush before lock**: starting combat (and any action that locks initiative inputs) MUST flush pending uncommitted initiative field text into Redux first, then apply the roll+modifier formula, so values are not lost when the GM clicks **Start combat** without blurring each field.
- Locked / started combat display shows the **total** (`initiative`), not the raw roll alone.
- **Hidden once combat has started**: after combat start, the initiative cell shows the total only — no dice icon, no bonus, no tooltip, and the accessible name of the cell does not mention the bonus (GM and player alike). Before start, a locked field (e.g. player not yet allowed to enter their initiative) still shows the bonus.
- Placement: adjacent to the initiative input (including locked total display before combat start), visually secondary to the score, without breaking the compact tracker grid on mobile.
- Mobile row layout (stacked block inside the single tracker card, see Tracker Table Layout): single-line header (selection, character, visibility, expand), three equal stat cells (short visible labels `Init.` / `PV` / `CA`, full names kept for assistive tech) with plain read-only values and no nested card backgrounds; interactive controls (initiative input, GM hit points button) keep their field frame so they read as clickable.
- The modifier MUST be paired with the same initiative dice icon used on the character sheet, and MUST expose a tooltip (hover/focus) using the accessible modifier label (e.g. “bonus d'initiative +2”).
- Accessibility: the modifier MUST be exposed to assistive tech (input `aria-label` and a keyboard-focusable tooltip trigger). The signed numeric modifier remains visible; the icon MUST NOT replace the number.
- GM sees the modifier for every editable row. A player sees the modifier only on their own editable row (other combatants’ modifiers MUST NOT be shown to players).
- **Automatic bonus made explicit**: the UI MUST make clear that the field expects the raw d20 roll and that the sheet bonus is added automatically:
  - the editable field shows a short, muted placeholder naming the roll (`d20`), hidden as soon as the field is focused;
  - one secondary line below the field (so editable and locked values stay aligned with the other cells of the row), readable size (not smaller than `text-xs`): while no roll is entered it shows the dice icon and the signed bonus (`+5`); once a roll is entered it is replaced by the live calculation (`roll + modifier = total`, e.g. `15 + 5 = 20`), announced to assistive tech; locked fields before combat start show the bonus only;
  - a roll still to enter is marked by a neutral 1px dashed frame whose width does not change on focus, turning solid and brighter while focused (no yellow warning border);
  - the modifier tooltip / accessible label states that the bonus is added automatically to the roll;
  - the GM pre-combat guidance states once that the d20 result is to be entered and the sheet initiative bonus is added automatically;
  - the same placeholder, preview and tooltip apply to **Add combatants** member inputs.

**Prohibitions**:

- Broadcasting or revealing other combatants’ initiative modifiers to players.
- Double-applying the modifier when re-editing a committed total (focus MUST re-derive the roll from `initiative - initiativeModifier`).
- Changing turn-order rules beyond sorting by the persisted total `initiative`.

**Tests**:

- Nominal: modifier hint shows dice icon, signed bonus (`+2`), and tooltip/accessible name “bonus d'initiative +2”.
- Nominal: GM types `15` with modifier `+2`, blurs or starts combat → stored/displayed total `17`; sort uses `17`.
- Nominal: `Tab` in an initiative field focuses the next row's initiative field; `Shift+Tab` the previous one; order stays frozen while tabbing between fields.
- Edge: `Tab` on the last initiative field keeps native focus order; hidden duplicate fields (mobile / desktop layouts) are skipped.
- Nominal: Start combat while focus is still in an initiative field → pending text is flushed; totals are not left at `0`.
- Edge: player preparatory input shows modifier only on own row; missing legacy `initiativeModifier` displays/adds as `0`.
- Edge: re-focus after commit of `17` with mod `+2` shows roll `15` in the input; second commit still yields `17`.
- Failure: add-combatants excluded member shows no initiative input/modifier; included member uses loaded character modifier in the total.
- Nominal: `d20` placeholder and `+2` bonus shown while empty; with roll `15` the same line shows `15 + 2 = 17` instead of the bonus; tooltip says the bonus is added automatically.
- Edge: negative or missing modifier shows `8 − 1 = 7` / `8 + 0 = 8`.
- Guard: empty field or locked initiative before combat start shows the bonus, never a calculation.
- Nominal: once combat has started, the initiative cell shows the total only (no dice icon, no bonus, no bonus in the accessible name).

**References**:

- `services/web/client/src/components/initiativeTracker/InitiativeModifierHint.tsx`
- `services/web/client/src/components/initiativeTracker/InitiativeNumberInput.tsx`
- `services/web/client/src/components/initiativeTracker/useInitiativeTextInput.ts`
- `services/web/client/src/components/initiativeTracker/InitiativeTrackerRow.tsx`
- `services/web/client/src/components/dialogs/AddCombatantsGroupMembers.tsx`
- `services/web/client/src/store/slices/sessionSlice.ts` (`createInitiativeTrackerRow`, `startBattle`)
- `services/web/client/src/components/initiativeTracker/utils.ts` (`trackerMirrorFieldsFromCharacter`)
- `docs/functional-rules.md` — FR-combat-initiative-tracker, FR-session-combat-sync, FR-session-combat-navigation

---

## FR-frontend-design: Frontend Design Governance and Responsive Baseline

**Rule**: The frontend must maintain a documented design baseline built from the implemented UI, and any new frontend feature must be aligned with that baseline before implementation.

**Requirements**:

- A dedicated design rules document must exist under `docs/` and centralize:
  - spacing conventions (padding, margin, gaps)
  - recurring color tokens and usage patterns
  - typography and sizing patterns used in UI components
  - responsive behaviors and breakpoints observed in the application
- The document must be produced from a project-wide analysis of existing frontend code (components, pages, layout primitives, shared styles)
- The document must describe current conventions as observable facts before proposing standardization guidance
- Agent workflow rules (`AGENTS.md`) must explicitly require consulting the design rules document before any frontend feature implementation
- The design document should be updated when major UI conventions change
- Password visibility toggles (web client and Keycloak theme) must stay reachable by keyboard (no `tabindex="-1"`), show a visible focus indicator (`:focus-visible`), and expose their state via `aria-pressed` with a stable accessible name (RGAA 7.1, 7.3, 10.7)

### Color theme (dark / light)

- The web client offers two themes: **Dark** (default, current palette) and **Light** (pure white background, same cool-tinted neutral scale, same domain hues and Chariot violet)
- The user picks **Dark / Light / System** in the Profile preferences; System follows `prefers-color-scheme` and updates live when the OS setting changes
- The choice is stored on the device (`localStorage`), not on the account; a missing or invalid value means Dark
- The theme is applied before the first paint: no flash of the other theme on load
- The light theme is a token override in `globals.css` (`:root[data-theme="light"]`): views keep their classes; only `components/ui/*` primitives and documented exceptions may change for it
- Each domain color (and the Chariot violet) has a single value per theme, used for titles, icons and fills alike; in the light theme each hue stays recognizable as its dark color
- Domain colors are for titles (large text) and fills: they MUST reach 3:1 on page and card surfaces; they MUST NOT be used for small body text, which stays neutral
- Text on a solid colored fill uses one color for every fill: black in Dark, white in Light; buttons and tabs are tolerated below 4.5:1 (bold, short labels on a large colored target), the violet buttons keep white text
- Structural borders (layout, modals, menus) are black in Light, as they are white in Dark
- Contrast MUST meet WCAG AA in both themes: 4.5:1 for neutral text on every surface level, 3:1 for domain-colored titles on page and card surfaces, focus ring and meaningful UI boundaries
- The dark theme MUST stay visually unchanged
- The light theme of the PDF export (FR-character-sheet-pdf-export) uses the same palette as the app light theme
- The Keycloak pages (login, registration, password reset and update) follow the same preference:
  - Keycloak runs on another origin and cannot read the app's storage: every redirect from the app to Keycloak carries the device preference as a `chariot_theme` query parameter (`dark` / `light` / `system`), the same way the locale travels as `ui_locales`
  - Keycloak remembers the last received value on its own origin, so later Keycloak pages (and a direct visit to Keycloak) keep it; a missing or invalid value means Dark
  - The theme is applied before the first paint, with the same palette as the app (Keycloak CSS mirrors the `globals.css` tokens, as the PDF themes do)

### Touch devices (mobile, tablet)

- Focusing a text field (input, textarea, number field, search field of a list) MUST NOT zoom the page, in the app and on the Keycloak pages: on touch devices, text fields use at least a 16px font, whatever the component or its local classes
- Pinch-to-zoom MUST stay available (no `maximum-scale` / `user-scalable=no` in the viewport)
- Pull to refresh: on a touch device, pulling down the main content while it is scrolled to the top reloads the page, with a visual cue that follows the finger and a threshold before release; below the threshold, releasing does nothing
  - It is disabled while a character form is in edit mode, while a dialog, sheet or menu is open, and inside the sidebar
- A select opened by a tap MUST NOT pick the option under the finger at the end of that same tap: the list opens below its field (`popper`) on touch devices, and on every device inside a dialog

### Shared visual conventions (#1709)

- The app font is Inter Tight on every page of the web client, portalled content (dialogs, menus, tooltips) and the Storybook catalog included
- Every theme color used by a class, the violet `purple` included, MUST work with opacity and state variants (`bg-purple/25`, `focus-visible:ring-purple/40`)
- An invalid field (text, number, select, textarea) shows a visible error border, in addition to its error message
- Every visible text and accessible name is translated (every supported locale), calculator buttons and inputs included
- Dialogs use the default dialog background, and `DialogFooter` keeps its own layout: the button order is the same in every dialog
- Every confirmation dialog is one shared `ui` component, supporting a trigger or a controlled open state, a loading state that blocks closing, and the Enter behavior of FR-sidebar-context-actions (Confirmation dialogs)
- Destructive actions use a destructive button type, never a hand-styled red button: the solid `destructive` one, or its quiet form (neutral at rest, red on hover) for a small dismiss cross set inside another control
- A button gets its fill, height and radius from its variants and sizes, never from a local override (joined button groups, such as split buttons, excepted); a recurring need becomes a variant of the primitive
- Field labels use the `Label` primitive without local typography
- The `secondary` badge meets WCAG AA (4.5:1) in both themes
- Autocomplete and tag fields expose the `combobox` role

### Component catalog (Storybook)

- A Storybook catalog of the base UI components (`services/web/client/src/components/ui/`) is the reference for **how components are used**, next to `docs/design.md`, which stays the reference for **design rules** (tokens, spacing, typography, responsive, page layouts)
- The catalog is a **local-only development tool**: run with `npm run storybook` (in `services/web/client`) or `make storybook`, documented under `docs/development/`
  - It MUST NOT be deployed: no compose service, no Docker image, no deployment job, not in the CI deployment matrix
  - A CI job MAY build it to verify that no story is broken; the output is discarded and never published
- It resolves the `@/` alias and the app's global styles, and offers a toolbar toggle for the Dark / Light theme and a locale selector (fr default, then the other supported locales) backed by the existing `messages/*.json`
- Each documented component shows its variants and states (default, hover/focus, disabled, loading, error, long content where relevant) in both themes
- The accessibility addon audits every story; violations are informative and tracked in a follow-up ticket, not blocking
- Stories MUST reproduce the patterns of real screens (or render the real app components), not generic examples; a thin preset wrapper of a component is a variant on that component's page
- Every visible text of a story and of a base component is translated (every supported locale) and follows the locale selector; story-only texts live in `.storybook/messages/`
- In text and numeric fields a placeholder MUST be visibly distinct from a typed value (muted placeholder, strong value color), and the label of an enabled checkbox or switch shows the pointer cursor; on an invalid field only the error message below the control is red, the label keeps its color
- Every story offers copyable code (imports and demo component) read from the story file itself, never a hand-written copy; interactive controls are shown only when they act on the story
- A translated introduction page opens the catalog and links each need (action, field, modal, content, layout) to the component to use
- Body text in a story has the same color as in the app
- Docs pages follow the theme and locale selectors, including stories displayed in their own frame
- The catalog also holds **screen templates** built from the app components: creation dialog (locked while saving, field errors under the field), result toast, empty states, page skeleton and filterable list
- A « Foundations » section shows the color tokens by role and the text and radius hierarchy of `docs/design.md`, without copying token values; screens whose layout changes on a phone (side menu, row actions, dialogs) have a mobile view story
- Before any frontend ticket, the agent MUST consult the catalog and reuse an existing component rather than create an equivalent one
- Creating a new base component, or changing the API or appearance of an existing one, MUST add or update its story in the same change
- `AGENTS.md` (root and `services/web/client/`) and its frontend gate (§1, §2) MUST state both points above
- `AGENTS.md` MUST state that end-to-end scenarios (`tools/e2e/`, see `docs/development/E2E_TESTING.md`) are amended or added when the ticket changes a covered user journey

**Prohibitions**:

- Implementing new frontend features without checking documented design conventions first
- Introducing ad-hoc spacing/color patterns that conflict with documented baseline without explicit decision
- Keeping design governance rules only implicit or oral (must be written and versioned)
- Deploying, containerizing or publishing the Storybook catalog

**Tests**:

- Manual: `npm run storybook` and `make storybook` start the catalog locally; both themes and every supported locale can be switched; the `@/` alias resolves
- Manual: every documented component shows its variants and states; the accessibility panel reports per story
- Unit: placeholder and value use different colors (nominal); a disabled control's label has no pointer cursor (edge); story messages have the same keys in every supported locale (guard)
- Unit: the shown code of a story contains its imports, demo and own export, not the other stories (nominal); a story without a matching export shows them all (edge); an unknown file keeps the default code (failure); every component linked by the introduction has a story (guard)
- Unit: an embedded story takes the theme and locale of its docs page (nominal); a story not embedded keeps the toolbar ones (edge); an unreadable parent or unknown value falls back without error (failure)
- Manual: no Storybook artifact in compose files, Dockerfiles, deployment workflows or the CI deployment matrix
- Manual verification that the design rules document exists and covers spacing, colors, and responsive behavior
- Manual verification that `AGENTS.md` includes an explicit pre-implementation consultation gate for frontend features
- Unit: theme preference defaults to Dark, persists, falls back to Dark on an invalid stored value, System resolves from `prefers-color-scheme`
- Unit: the Keycloak login and registration URLs carry the current preference as `chariot_theme`; an invalid stored value sends `dark`
- Manual: Keycloak login, registration and password pages readable in Light; switching the theme in the app then reaching Keycloak shows the new theme
- Manual: every page readable in Light (text, focus, hover, selection), Dark unchanged
- Unit (touch): the pull-to-refresh decision reloads only past the threshold, from the top of the content, outside edit mode and dialogs (nominal, below threshold, edit mode guard)
- Manual (iPhone Safari): focusing a field in the app, the class select and the login page does not zoom; pinch-to-zoom still works; pulling down from the top of a page reloads it; tapping the class select opens the list without picking a class
- Unit: the sans font token points to the app font variable and `purple` is a theme color (nominal); the Storybook preview provides the font variable (edge); no theme font token points to an undefined variable for sans (guard)
- Unit: an invalid input, number field, select and textarea carry a border width and the error color (nominal); a valid field shows no error border (guard)
- Unit: the calculator accessible names come from the translations, with the same keys in every supported locale (nominal, guard)

**References**:

- `services/web/client/src/` (frontend source of truth)
- `docs/` (design governance documentation)
- `AGENTS.md` (agent workflow gate)

---

## FR-tracker-vital-status: Initiative Tracker - Automatic Dead and Unconscious States

**Rule**: Each initiative tracker row must reflect the character's vital status (alive, unconscious, dead) automatically derived from current HP and (for player characters) death save failures. Visual treatment, accessible name, and turn-order behavior depend on this status.

**Scope**:

- Applies to the GM Initiative Tracker (FR-combat-initiative-tracker) only.
- Source of truth on frontend: `session.initiativeTrackerRows`.
- Complements FR-combat-initiative-tracker without overriding any of its existing behaviors (turn lifecycle, conditions, persistence).

**Status Derivation**:

- `dead`:
  - NPC row when `hitPoints <= 0`
  - Player row when `hitPoints <= 0` AND player's `deathSaves.failures >= 3`
- `unconscious`:
  - Player row when `hitPoints <= 0` AND player's `deathSaves.failures < 3`
- `alive`: any row that does not match `dead` or `unconscious`.

**Tracker Row Data Requirements**:

- Each row must carry the character `kind` (`player` | `npc`) so the tracker can apply the right rule.
- For player rows, the row must mirror `deathSaves.failures` (`deathSavesFailures: number`, default `0`) so the status can be evaluated without re-fetching the character.
- Mirror values must be initialized when the battle is configured (from the latest character snapshot).
- Mirror values must be refreshed:
  - When the underlying character is updated through the session HP dialog (HP edit also pulls fresh death saves).
  - On real-time character sheet sync (FR-session-combat-sync `characterSheetRemoteVersions`) when the affected row is a player AND its current `hitPoints <= 0` (death saves are only meaningful at 0 HP, so we avoid refetching for cosmetic sheet edits).
- Persisted shape must be backwards compatible (rehydration adds `kind: 'npc'` and `deathSavesFailures: 0` to legacy rows lacking these fields).

**Visual Treatment (FR-frontend-design compliance)**:

- Dead row:
  - Background: explicit red surface using the project palette (`--red`, e.g. `bg-red/35`, background only: no ring on the row, FR-combat-initiative-tracker table layout) preserving WCAG AA contrast against white text.
  - A `Skull` icon (lucide-react) is rendered immediately after the HP value inside the HP cell of the tracker row, with `aria-hidden="true"`. Status text is exposed at the row level for screen readers.
- Unconscious row:
  - Background: explicit yellow/amber surface using the project palette (`--yellow`, e.g. `bg-yellow/30`, background only) preserving WCAG AA contrast against white text.
  - A `HeartCrack` icon (lucide-react) is rendered immediately after the HP value inside the HP cell of the tracker row, with `aria-hidden="true"`. Status text is exposed at the row level.
- Alive row keeps the current visual baseline (no extra icon).
- Active turn highlight (blue background, FR-combat-initiative-tracker styling) takes precedence over the dead/unconscious background; the vital status then stays perceivable through the HP cell icon and the row's accessible status text.
- Status MUST never be conveyed by color alone: an icon (skull/heart-crack) and an accessible label are mandatory companion channels.

**Turn Order Behavior**:

- `nextBattleTurn` and `previousBattleTurn` MUST skip rows in the `dead` state.
  - Skipping over a dead row MUST NOT register a tracker action on the skipped row (FR-combat-initiative-tracker turn-lock semantics unchanged for non-skipped rows).
  - When advancing past the last alive row, the round counter increments by 1 exactly once and condition durations tick by one round (FR-combat-initiative-tracker condition lifecycle preserved).
  - When all rows are dead, the active turn becomes `null` and no advancement happens.
- `unconscious` rows are NOT skipped; they keep their normal place in the initiative order.
- Eligibility for `previousBattleTurn` (turn-lock guard from FR-combat-initiative-tracker) is unchanged; among eligible rollbacks, dead rows are skipped.

**Accessibility (FR-frontend-design)**:

- Dead/unconscious status MUST be exposed via accessible text on the row (e.g. visually hidden status label inside the row container) so screen readers announce the state.
- Color contrast for the new red and yellow backgrounds against the existing white text MUST meet WCAG AA for normal text (4.5:1).
- Skull/HeartCrack icons MUST be `aria-hidden="true"`; semantic information is carried by the textual status.
- Keyboard navigation behavior of the row is unchanged (no new focusable elements introduced by status indicators).

**Prohibitions**:

- Marking a player as dead solely on `hitPoints <= 0` without checking death save failures.
- Skipping unconscious players in the turn rotation.
- Using color alone as the only signal for dead or unconscious states (icon + accessible text mandatory).
- Hardcoding new colors outside the documented palette (FR-frontend-design).
- Polling the character API to refresh death saves (must rely on session HP dialog updates and `characterSheetRemoteVersions` events; refetch only for player rows currently at `hitPoints <= 0`).

**Tests**:

- Status derivation:
  - NPC at 0 HP -> `dead`
  - Player at 0 HP with `failures < 3` -> `unconscious`
  - Player at 0 HP with `failures >= 3` -> `dead`
  - Any character with HP > 0 -> `alive` (regardless of failures)
- Turn rotation:
  - `nextBattleTurn` skips a dead row in the middle of the order
  - `nextBattleTurn` skips a dead row at the end and increments round once
  - `nextBattleTurn` returns active row to `null` when all rows are dead
  - Unconscious rows are visited normally
  - `previousBattleTurn` skips dead rows symmetrically while respecting FR-combat-initiative-tracker turn-lock rules
- Visual:
  - Dead row renders red background and `Skull` icon after HP
  - Unconscious row renders yellow background and `HeartCrack` icon after HP
  - Alive row renders neither icon
  - Active turn highlight is preserved on top of dead/unconscious states

**References**:

- `services/web/client/src/store/slices/sessionSlice.ts` (turn engine, row shape, persistence transform)
- `services/web/client/src/components/initiativeTracker/InitiativeTrackerRow.tsx`
- `services/web/client/src/components/initiativeTracker/utils.ts` (sort, turn helpers, status helper, HP mirror)
- `services/web/client/src/components/dialogs/InitBattleDialog.tsx` (row construction with kind + deathSaves mirror)
- `services/web/client/src/components/initiativeTracker/InitiativeTrackerHealthDialog.tsx` (sync after HP edit)
- `services/web/client/src/app/[locale]/initiativeTracker/page.tsx` (remote sync refresh for player rows at 0 HP)

### Découplage affichage HP / statut vital dans le tracker d'initiative (formerly FR-tracker-hp-life-status-decoupling)

**Rule**: L'affichage de la valeur numérique des points de vie (HP) et l'affichage visuel du statut vital (couleur de fond, icônes Skull/HeartCrack) dans le tracker d'initiative doivent être contrôlables indépendamment via deux flags distincts dans `playerFieldVisibility`.

**Scope**:

- Complète FR-session-combat-navigation (player field visibility) et FR-tracker-vital-status (visual treatment des statuts) sans les remplacer.
- Le découplage ne s'applique qu'à la vue joueur ; la vue MJ affiche toujours le statut vital et les HP.

**Champs**:

- **`hitPoints`** (existant) : affiche/masque la valeur numérique HP (ex. `12/20 +3hp`) et les HP temporaires.
- **`lifeStatus`** (nouveau) : affiche/masque la coloration de fond (rouge pour mort, jaune pour inconscient) et les icônes de statut (Skull, HeartCrack).

**Valeurs par défaut** :

- NPC : `lifeStatus: false` (cohérent avec le masquage par défaut des autres champs NPC)
- PJ participants session (`__session_participants__`) : `lifeStatus: true` (cohérent avec la visibilité totale)

**Combinaisons valides côté joueur** :

| `hitPoints` | `lifeStatus` | Résultat                                                   |
|-------------|--------------|-----------------------------------------------------------|
| `true`      | `false`      | Valeur HP visible, fond neutre, aucune icône de statut    |
| `false`     | `true`       | Fond coloré visible (rouge/jaune), HP masqués             |
| `true`      | `true`       | HP et fond coloré visibles (comportement participants session) |
| `false`     | `false`      | Tout masqué (comportement NPC par défaut)                 |

**Comportement de l'icône de statut** :

- L'icône (Skull / HeartCrack) est liée au `lifeStatus` et non au champ `hitPoints`.
- Elle s'affiche uniquement quand `showLifeStatus === true` (toujours en vue MJ, conditionnellement en vue joueur).

**Prohibitions** :

- Lier l'affichage de l'icône de statut au flag `hitPoints` plutôt qu'au `lifeStatus`.
- Appliquer le fond coloré / le ring de statut en vue joueur quand `lifeStatus: false`.
- Masquer le statut vital en vue MJ quels que soient les flags joueur.

**Tests** :

- Vue joueur, `hitPoints: true, lifeStatus: false` : valeur HP affichée, fond neutre, aucune icône
- Vue joueur, `hitPoints: false, lifeStatus: true` : fond rouge/jaune selon statut, HP masqués, aucune icône (aucun HP à côté duquel placer l'icône)
- Vue joueur, `hitPoints: true, lifeStatus: true` : HP, fond et icône tous visibles
- Vue joueur, `hitPoints: false, lifeStatus: false` : tout masqué
- Vue MJ : statut vital et HP toujours visibles, indépendamment des flags
- NPC par défaut : `lifeStatus: false` en valeur initiale
- Participant session par défaut : `lifeStatus: true` en valeur initiale
- `normalizePlayerFieldVisibility` restaure `lifeStatus` sur legacy rows sans le champ

**References**:

- `services/web/client/src/store/slices/sessionSlice.ts` (interface, defaults, normalize)
- `services/web/client/src/components/initiativeTracker/InitiativeTrackerRow.tsx` (showLifeStatus flag)
- `services/web/client/src/components/initiativeTracker/InitiativeTrackerVisibilityDialog.tsx` (FIELD_KEYS)
- `services/web/client/src/components/initiativeTracker/bulkSelection.ts` (BULK_VISIBILITY_FIELD_KEYS)
- `services/web/client/messages/{locale}.json` (visibilityDialog.fields.lifeStatus)

---

## FR-session-combat-navigation: Session Combat Navigation and Player Initiative Visibility

**Rule**: During an active session combat, Game Masters and players must have contextual sidebar navigation between character sheets and the initiative tracker. The GM controls per-row and per-field visibility broadcast to players in real time via the session WebSocket.

**Scope**:

- Applies when a session is launched and a battle is initialized (`battleInitialized === true`).
- Complements FR-combat-initiative-tracker (GM tracker control) and FR-tracker-vital-status (vital status) without overriding turn lifecycle or GM-only controls.
- Player initiative view is read-only; turn controls remain GM-only.

**Sidebar Navigation — Game Master**:

- When the GM is on the initiative tracker page and a battle is initialized or started, the sidebar footer MUST show **Return to Character Sheet** (not **Reset**).
- **Return to Character Sheet** navigates to the last character sheet path consulted by the GM during the current session (`lastConsultedSheetPath`). If none is recorded, the button is disabled with an explanatory tooltip.
- When the GM is on a character sheet and a battle is initialized or started, the sidebar footer MUST show **Return to Battle**, navigating to `/{locale}/initiativeTracker`. Styling: red background, white text, swords icon.
- **Reset** (clear tracker rows) MUST NOT appear in the sidebar while a battle is initialized or started. Reset remains available only through in-page GM controls when applicable (FR-combat-initiative-tracker).

**Sidebar Navigation — Player**:

- Before the GM has actually started combat, players MUST NOT have access to the initiative tracker, unless the GM explicitly enabled preparatory initiative entry.
- While combat is initialized but not started:
  - if preparatory initiative entry is disabled, the sidebar footer for players MUST NOT show **Return to Battle**.
  - if preparatory initiative entry is enabled, the sidebar footer for players MUST show **Return to Battle**, navigating to `/{locale}/initiativeTracker`.
- Once combat has started, when the player is not on the initiative tracker page, the sidebar footer MUST show **Return to Battle** (same label, icon, and styling as the GM), navigating to `/{locale}/initiativeTracker`.
- Once combat has started, when the player is on the initiative tracker page, the sidebar footer MUST show **View Character Sheet**, navigating to their session character sheet.
- If the player has no assigned character, **View Character Sheet** is disabled with an explanatory tooltip.
- Once combat has been ended by the GM, the player MUST be redirected to their session character sheet and MUST no longer have access to **Return to Battle** for that finished combat.

**Character Sheet Combat Footer**:

- When a character sheet displays both character edit actions and active combat controls, the bottom area MUST avoid stacking two full-height footers.
- The character edit actions and the combat controls MUST be composed into one compact bottom bar or into a single shared footer region.
- The merged footer MUST keep all existing accessible names and keyboard interactions for edit/save/cancel and the combatant chips.
- The merged footer MUST preserve player read-only constraints from FR-combat-initiative-tracker and FR-session-combat-navigation.
- The sheet combat footer does **not** drive the combat: it shows no previous / next turn control and no round number (turns are handled on the initiative tracker only). It shows the combatant strip in initiative order (active combatant kept in view, sky-blue ring around its bubble; the character whose sheet is on screen is the selected chip, with the box), a "your turn" indicator for the player on their turn only (no "turn of X" text: the highlight is enough) and the edit actions. Chip names show at most 10 characters, then `…` (full name as tooltip). A combatant chip does not expand any stats: it is a link that opens that combatant's session character sheet (any combatant for the GM; for a player only their own character, other chips are not interactive).
- The footer follows the Chariot design baseline (docs/design.md): same frame and horizontal padding as the sheet edit footer (structural line on top), the app's spacing scale (no cramped `px` paddings), design tokens for text and states (muted text instead of opacity, `primary-light` for "your turn"); it stays on one compact line from `sm` (mobile: the edit actions sit under the strip; below `480px` each footer button (e.g. Export and Edit) takes an equal share of the width, from `480px` they are right-aligned at their natural width).
- While another sheet loads (e.g. after clicking a chip), the combat footer MUST stay on screen in place of the skeleton footer, so it does not disappear and come back.
- The strip MUST NOT scroll when a sheet is selected: it keeps its position across sheet navigations and only scrolls (to center the active combatant) when the active turn changes.
- The merged footer MUST preserve mobile content visibility by keeping the vertical footprint compact and preventing horizontal overflow with long translated labels or combatant names.

**Last Consulted Sheet Tracking**:

- `lastConsultedSheetPath` is stored in the `session` Redux slice (persisted per user).
- Updated when the GM navigates to any character detail route during an active session.
- The stored path MUST be locale-agnostic (no leading `/{locale}` segment), because locale-aware navigation adds the locale itself; legacy persisted values carrying a locale MUST be normalized on read (otherwise `/{locale}/{locale}/…` falls through not-found to welcome).
- When the session is active, the stored path MUST include the `sessionCode` query parameter so that sheets not owned by the GM (player roster / guest characters) remain readable after navigation back from the initiative tracker (including after cancel/end combat).
- Cleared when the session ends (`clearCurrentSession`).
- Navigation consumers (sidebar **Return to Character Sheet**, post-combat redirect) MUST ensure `sessionCode` is present on the target URL while the session is still active.
- Combat name links (initiative tracker rows, combat footer chips) MUST navigate with `sessionCode` while the session is active and MUST use locale-aware navigation (`@/i18n/navigation`).
- Character sheet pages MUST resolve session read context as URL `sessionCode` **or** the active Redux session code (same precedence as `useActiveSessionCode`) so a soft-navigation race without query hydration does not 403 roster sheets.
- Sheet routes MUST redirect away (welcome / fallback) only on definitive access denial (HTTP 403/404). Transient fetch failures MUST NOT permanently lock or kick the user off the sheet; a 403/404 that occurred without session context MUST be retried when `sessionCode` becomes available.

**Player Visibility Model**:

Each initiative tracker row carries:

- `visible: boolean` — whether the row is shown to players at all.
- `playerFieldVisibility` — granular field flags:
  - `initiative`, `name`, `hitPoints`, `armorClass`, `conditions`, `groupLabel` (all boolean).

**Default visibility on battle configuration**:

- **NPC rows**: `visible: true`; field defaults — `name: true`, all other fields `false` (initiative, HP, AC, conditions, group hidden).
- **Player rows in the session participants group** (`__session_participants__`): `visible: true`; all fields `true`; not maskable by the GM.
- **Other player rows** (PJ outside session group): same defaults and maskability as NPC rows; `visible` can be set to `false`.

**GM Visibility Tool**:

- On the GM initiative tracker, the **Show** column opens a per-row configuration dialog (not a simple checkbox).
- The dialog allows toggling row visibility and each field flag independently.
- Changes apply immediately to the GM view and are broadcast to connected players.

**Player Display Name (alias)**:

- Each row carries `playerDisplayName` used when the real name is hidden from players (FR-session-combat-navigation).
- On row creation (battle setup or mid-combat add), the default MUST be the character’s real tracker name (`firstname` / `lastname` / `surname` rule).
- Legacy rows with an empty alias MUST be normalized to that default on load.
- Saving the visibility dialog with an empty alias MUST persist the real name as the alias.
- On the **GM** tracker, the real name is shown prominently; when the alias differs from the real name, the alias is also shown in subdued typography so the GM sees what players will read when the name field is hidden.

**Player Initiative Tracker View**:

- Same route as GM: `/{locale}/initiativeTracker`.
- The GM battle configuration MUST expose a checkbox: **Allow players to enter their initiative**.
- This checkbox is stored in `session.initBattleDraft.allowPlayerInitiativeInput`, restored when reopening the configuration dialog, and reset when combat ends or the tracker is reset.
- If the checkbox is disabled:
  - players can access the route only once combat has started (`battleStarted === true`);
  - if a player tries to access the route before combat starts, they MUST be redirected back to their session character sheet.
- If the checkbox is enabled and combat is initialized but not started:
  - players MAY access the route before combat start;
  - each player MUST see only their own tracker row during this preparatory phase;
  - the player MAY edit only the initiative value of their own row;
  - no other tracker field is editable, and turn controls remain unavailable;
  - if the player has no assigned session character, they MUST be redirected back to their session character sheet.
- Once combat has started, the player tracker remains read-only: no HP edit dialog, no condition edit, no initiative edit, no turn controls, no visibility column.
- Before combat start, rows are limited to the player’s own row; after combat start, rows are filtered to `visible === true`, plus any row in the session participants group (always shown to connected players).
- Field values masked when the corresponding `playerFieldVisibility` flag is `false` (display placeholder `—`; hidden name displays a generic hidden label).
- Active turn highlight and round indicator (table footer, read-only) reflect GM broadcast state.
- Player-visible row ordering MUST match the GM initiative order even when initiative values are hidden from players.
- Vital status visuals (FR-tracker-vital-status) apply on visible HP when HP is shown.
- The player’s own row MUST have a dedicated visual indicator and accessible label so the player can immediately identify their character within the initiative order.

**Real-Time Sync (WebSocket)**:

- GM emits `session:battle-state-updated` with a snapshot: `initiativeTrackerRows`, `battleInitialized`, `battleStarted`, `activeTurnRowId`, `currentRound`, `allowPlayerInitiativeInput`.
- Gateway validates emitter is session GM, then broadcasts to other participants (`client.to`).
- Players apply via `applyRemoteBattleState` (does not register GM turn-lock actions).
- The initiative snapshot MUST become available to players only once combat has started, except when `allowPlayerInitiativeInput === true`, in which case the initialized preparatory state is also broadcast.
- On `session:request-battle-state`, the gateway relays to the session room; GM clients respond by emitting the current snapshot (handles late join / reconnect).
- GM also rebroadcasts after `session:participant-joined` when a battle is active.
- A connected player MAY emit an initiative update event for their own session character only while combat is initialized, not started, and `allowPlayerInitiativeInput === true`.
- The GM client remains the authoritative broadcaster of the resulting battle snapshot after applying a valid player initiative update.

**Prohibitions**:

- Showing GM-only controls (turn engine, reset, visibility editor) to players.
- Exposing an initialized-but-not-started combat to players when `allowPlayerInitiativeInput !== true`.
- Persisting player-local edits to battle state (players are consumers only).
- Allowing a player to edit another row's initiative.
- Allowing a player to edit initiative after combat has started.
- Broadcasting battle state from non-GM participants.
- Using sidebar **Reset** during an initialized or started battle.
- Reopening a new combat with rows, setup choices, or turn progress carried over from a previous ended combat.

**Tests**:

- Sidebar state matrix (GM/player × page × battle state).
- Default `playerFieldVisibility` per kind (NPC vs player).
- Player view filters hidden rows and masks hidden fields.
- Preparatory player mode:
  - player can access the tracker before combat start only when `allowPlayerInitiativeInput === true`
  - player sees only their own row before combat start
  - player can edit only their own initiative before combat start
  - player is redirected when no assigned character exists
- Ordering:
  - player-visible row order matches GM initiative order even when initiative is hidden
- Visual:
  - own player row renders a dedicated indicator and accessible label
- `applyRemoteBattleState` replaces battle fields without touching `turnsWithActions`.
- Rehydration adds default `playerFieldVisibility` to legacy rows.
- Sheet combat footer — nominal: combatant strip and edit actions shown, no previous / next turn control nor round number (GM and player); GM chips link to each sheet (with `sessionCode`), no stats panel; edge: player sees "your turn" on their turn and only their own chip is a link; names cut after 10 characters; no "turn of X" text; guard: no combat strip before combat start (edit actions only); loading another sheet in session keeps the combat footer (no skeleton footer); selecting another sheet does not scroll the strip; below 480px the footer buttons share the width equally.

**References**:

- `services/web/client/src/components/layout/Sidebar/ActionButton.tsx`
- `services/web/client/src/components/character/CombatBanner.tsx`
- `services/web/client/src/components/initiativeTracker/InitiativeTrackerVisibilityDialog.tsx`
- `services/web/client/src/lib/sessionBattleSyncBridge.ts`
- `services/web/client/src/store/slices/sessionSlice.ts`
- `services/session/api/src/resources/session/session.gateway.ts`

---

## FR-session-combat-sync: Session Combat Real-Time Synchronization Between Initiative Tracker and Character Sheets

**Rule**: During an active session combat, initiative tracker rows and session character sheets must stay synchronized in real time for all connected participants who are allowed to view the affected data. A change made from either surface must be reflected on the other without requiring a manual page reload.

**Scope**:

- Applies only while a session is active and a combat is initialized or started.
- Covers synchronization between:
  - GM initiative tracker
  - player read-only initiative tracker view
  - session character sheets opened by the GM or by players
- Complements FR-combat-initiative-tracker, FR-tracker-vital-status, and FR-session-combat-navigation without changing their visibility or turn-control rules.
- Session combatants include assigned player PCs, GM guests (FR-session-gm-guest-character), and player companions (FR-session-player-companion-combatants).

**Synchronization Model**:

- The character sheet remains the source of truth for persisted character data.
- The initiative tracker row remains the source of truth for battle-only UI state:
  - initiative value
  - tracker-only visibility flags
  - tracker-only condition entries and durations
  - active turn / round state
- When a persisted character field displayed in the tracker changes from a character sheet, all matching tracker rows must refresh in real time.
- When a tracker action changes persisted character data, all open character sheets for that character must refresh in real time.

**Fields Required to Sync in Real Time**:

- From character sheet to initiative tracker:
  - current HP state used by the tracker (`hitPoints`, `maxHitPoints`, `tempHitPoints`)
  - armor class
  - display identity used by the tracker (`firstname`, `lastname`, `surname`, `avatar`)
  - player death save failures when applicable
- From initiative tracker to character sheet:
  - any persisted HP update performed through the session health flow
- Tracker-only data MUST NOT be pushed into the character sheet as persisted character edits:
  - initiative
  - tracker conditions and durations
  - row visibility and player field visibility
  - active turn / round state

**Propagation Rules**:

- A real-time sheet update event emitted for a session character must be processed by:
  - the emitting client locally
  - the GM if the GM is not the emitter
  - all other connected participants allowed to read that character in the session
- The tracker refresh on sheet updates must not be limited to characters at 0 HP; identity, AC, avatar, and HP changes must propagate for any tracked character.
- The character-sheet refresh on tracker-originated persisted HP updates must apply to all open viewers of that character in the session, including the editor.
- If multiple tracker rows reference the same character, all of them must refresh consistently.

**Authorization and Visibility**:

- Only session participants may receive synchronization events for characters on the current session roster.
- Real-time synchronization must respect existing access rules:
  - player tracker view remains filtered and masked per FR-session-combat-navigation
  - GM-only tracker controls remain GM-only
  - players must not gain access to hidden tracker-only fields through sheet synchronization
- NPC sheet updates made by the GM during session combat must also refresh the initiative tracker in real time when that NPC is on the roster.

**Performance and Robustness**:

- Sync events should carry only the minimum routing payload needed to identify the updated character/session; consumers may refetch the authoritative character payload when necessary.
- Duplicate or burst updates for the same character should be coalesced on the client when feasible to avoid redundant fetch storms.
- Reconnect and late-join behavior must converge to the latest valid state without requiring a full browser reload.
- A failed refresh for one character must not block sync handling for other characters.

**Prohibitions**:

- Requiring a manual refresh to see a tracker-relevant character sheet change during active combat.
- Limiting tracker refresh to player rows only when an NPC sheet change is relevant to the roster.
- Limiting tracker refresh to the `hitPoints <= 0` case.
- Broadcasting tracker-only private state into persisted character records.
- Broadcasting session character updates for characters that are not on the active session roster, not a GM guest in this session, and not a companion of an assigned player PC (FR-session-player-companion-combatants).

**Tests**:

- Character sheet -> tracker:
  - Player HP update refreshes the matching tracker row in real time for GM and players
  - Player identity/AC update refreshes the matching tracker row in real time
  - NPC sheet update refreshes the matching tracker row in real time
  - Multiple rows mapped to the same character refresh consistently
- Tracker -> character sheet:
  - HP edit from tracker refreshes the open session character sheet in real time
  - Local editor also observes the refresh path without waiting for a remote echo
- Access and resilience:
  - Hidden player tracker fields remain masked after a sync event
  - Character update ignored when the id is not a roster PC, GM guest, or derived player companion
  - A failed refetch for one character does not break subsequent sync events

**References**:

- `services/web/client/src/lib/sessionCharacterSyncBridge.ts`
- `services/web/client/src/components/SessionCharacterSyncClient.tsx`
- `services/web/client/src/hooks/useCharacter.ts`
- `services/web/client/src/app/[locale]/initiativeTracker/page.tsx`
- `services/web/client/src/store/slices/sessionSlice.ts`
- `services/session/api/src/resources/session/session.gateway.ts`

---

## FR-tracker-bulk-actions: Initiative Tracker - Bulk Selection and Bulk Display

**Rule**: The Game Master initiative tracker MUST support bulk selection of rows to apply shared display parameters or grouped initiative edits, with a consistent, explicit and state-aware selection UX.

### Initiative Tracker - Bulk Display Configuration (formerly FR-tracker-bulk-display)

**Rule**: The Game Master initiative tracker must support bulk selection of tracker rows from the display-configuration area so shared display parameters can be applied to multiple combatants at once, including during an active combat.

**Requirements**:

- The bulk display-configuration control must be available to the GM whenever a battle is initialized or started.
- The GM can select multiple tracker rows and apply shared player-facing display parameters in one action.
- Bulk display configuration must support the same player-facing visibility fields as the per-row display configuration defined in FR-session-combat-navigation.
- Bulk display configuration must support assigning a shared player-facing name/alias to all selected rows.
- The grouped display configuration dialog is validated with an **Accept** button (text only, no icon).
- The shared name/alias input is empty by default and must be clearly identified as applying the same name to all selected characters.
- If the shared name/alias input is left empty, existing row aliases must not be overwritten.
- Bulk actions that remove rows from initiative must follow the "leave initiative" behavior from FR-combat-initiative-tracker and must not end the battle.
- When bulk changes are applied during started combat, the current turn must be marked as having a tracker action according to FR-combat-initiative-tracker rollback-lock semantics.
- Player-facing broadcasts and masking must continue to follow FR-session-combat-navigation.

**Accessibility Requirements**:

- Bulk-selection controls must be keyboard reachable and operable.
- The bulk action button must have an explicit accessible name and state when selection mode is active.
- Selected row state must be perceivable visually and to assistive technologies.
- Dialog fields must have associated labels, and validation or empty-selection errors must be announced accessibly.

**Prohibitions**:

- Disabling the bulk display-configuration control only because combat has started.
- Editing locked initiative scores during started combat through this bulk display-configuration workflow.
- Overwriting existing aliases with an empty shared-name value.
- Exposing GM-only display controls to player tracker views.

**Tests**:

- Bulk display configuration is available before combat starts and after combat starts.
- Applying visibility settings updates all selected rows and leaves unselected rows unchanged.
- Leaving the shared name/alias field empty preserves existing aliases.
- Entering a shared name/alias applies that same alias to all selected rows.
- Bulk leave-initiative removes selected rows without ending combat.
- Applying a bulk change during started combat registers a tracker action on the current turn.
- Keyboard, focus, accessible names, selected-state, and dialog-label behavior are covered.

**References**:

- `services/web/client/src/app/[locale]/initiativeTracker/page.tsx`
- `services/web/client/src/components/initiativeTracker/`
- `services/web/client/src/store/slices/sessionSlice.ts`

### Initiative Tracker - Bulk Selection UX Consistency and State Reflection (formerly FR-tracker-bulk-selection)

**Rule**: Bulk selection in the Game Master initiative tracker follows a "select first, act next" pattern: rows are always selectable, and the actions available for the current selection are offered afterwards.

**Requirements**:

- Every tracker row MUST display a permanently visible selection checkbox; a "select all" control MUST be available. There is no separate per-action selection mode.
- As soon as at least one row is selected, the selection tools MUST appear showing the selected count, a clear-selection control, and the actions applicable to the selection: grouped initiative edit (before combat start only), grouped display configuration, leave initiative.
- While at least one row is selected, a click (or tap) anywhere on a row toggles its selection, except on the row's own interactive controls (buttons, fields, links, which keep their action). With no row selected, a click on the row does nothing (the checkbox is the only way to start a selection).
- On mobile the selected count is shortened to the number alone (full label kept for assistive tech) so the header toolbar stays on one line.
- The selection tools are placed in the top bar of the tracker card header, left-aligned (roster actions stay on the right); showing or hiding them MUST NOT shift the rows. The grouped display configuration action uses the same icon as the per-row show button.
- Actions unavailable in the current state (e.g. initiative after start) are hidden or disabled with an explanation.
- The pattern MUST be identical on desktop and mobile layouts.
- When the GM reopens grouped display configuration for a current multi-selection:
  - any field whose selected rows all share the same current value must be shown with that active value;
  - any field whose selected rows do not share the same current value must be shown with an explicit mixed state;
  - unchanged mixed fields must not overwrite existing row-specific values when the grouped configuration is saved.
- Grouped display configuration must remain compatible with FR-session-combat-navigation and FR-tracker-bulk-actions visibility and alias rules.

**Accessibility Requirements**:

- Bulk-selection mode changes, selected-count updates, and mixed-field states must be perceivable to assistive technologies.
- Bulk-selection controls for both workflows must keep explicit accessible names that describe whether the user is configuring display or initiative.

**Prohibitions**:

- Resetting grouped display controls to unrelated defaults when the current selection already has active shared values.
- Hiding the distinction between a shared value and a mixed value in grouped display configuration.
- Requiring the GM to pick an action before selecting rows.

**Tests**:

- Reopening grouped display configuration for rows sharing the same display settings preloads those settings.
- Reopening grouped display configuration for rows with different settings shows a mixed state and preserves untouched values on save.
- Checkboxes always visible; selecting rows shows the action bar with count, clear, and state-aware actions on desktop and mobile.
- Selecting a row shows the tools in the header top bar without moving the rows; configure uses the show icon.
- Row click — nominal: with a selection, clicking a row toggles it; edge: clicking a button / field inside the row does not toggle; guard: with no selection, a row click does not select.
- Keyboard and screen-reader coverage includes active mode, selected count, and mixed-state announcements.

**References**:

- `services/web/client/src/app/[locale]/initiativeTracker/page.tsx`
- `services/web/client/src/components/initiativeTracker/`
- `services/web/client/src/store/slices/sessionSlice.ts`

---

## FR-session-participant-labels: Session Participant Human-Readable Display Names

**Rule**: Whenever the application displays the identity of a connected session participant to another user (Game Master or player), it MUST show a human-readable label derived from the participant profile. Technical identifiers and private contact data MUST NOT be used as display labels.

**Scope**:

- Session lobby participant list (`/{locale}/campaigns/{campaignId}/session/{code}`)
- GM sidebar session players section (`Joueurs (session)`)
- GM character sheet context when showing who plays a character (`playedBy`)
- Session toasts that name a joining, leaving, or disconnected participant
- Initiative tracker session-participant rows when no character sheet is available at battle setup or add-combatants time (fallback label before hydration)
- Applies whenever `isInSession === true` and a roster entry references a `userId`

**Label Resolution Priority**:

1. `username` (Keycloak / user profile), when present and not a Keycloak UUID
2. `firstName` + `lastName` (trimmed, space-separated), when `username` is absent or unusable
3. Loading placeholder `...` while the label is not yet resolved

**Data Sources** (non-exclusive; client may merge the first valid result):

- WebSocket `session:participant-joined` payload field `username` (`preferred_username` from JWT)
- Authenticated API `GET /user/{keycloakId}`
- Redux `session.participantDisplayNames`, cleared on `clearCurrentSession` and pruned when a participant leaves the roster

**Display Requirements**:

- The same participant MUST use the same resolved label across lobby, sidebar, initiative tracker fallbacks, and toasts for the current session context.
- A resolved label MUST NOT be replaced by a Keycloak UUID if a better source becomes available later (WebSocket username or successful profile fetch).
- While resolution is pending, UI surfaces MUST show `...`, not the raw `userId`.
- A participant who joins after the lobby was opened (WebSocket `session:participant-joined`) MUST have the same profile resolution (label and avatar) as participants present at load, without requiring a page reload.
- A failed profile fetch MUST NOT be final: the client MUST retry (on the next roster change and after a short delay) until the profile resolves, while keeping `...` meanwhile.

**Assigned Character Identity (lobby + GM sidebar)**:

- When a participant has an assigned `characterId`, the session lobby participant card and the GM sidebar `Joueurs (session)` section MUST show the character display name (`firstname` + optional `lastname`), never the Mongo `characterId`.
- While the character sheet is loading or the fetch failed, those surfaces MUST show `...` (same loading placeholder), not the raw character id.
- Both surfaces MUST show the character avatar when an avatar stored value is available, resolving the presigned URL with `sessionCode` (FR-media-avatars).
- Session roster rows in the GM sidebar MUST follow **FR-sidebar-character-avatars** (same avatar rules as campaign and Player-space lists).

**Lobby Card Hierarchy & Ordering**:

- On a session lobby participant card, when a player has an assigned character, the primary (prominent) line MUST be the character display name and the secondary line MUST be the participant label (resolved per the priority above), so name and avatar describe the same identity.
- When no character is assigned (Game Master, or player who has not picked one yet), the primary line MUST be the participant label and the character line MUST stay empty.
- The secondary participant label MUST remain visible for the current user too, including while the character selector is shown.
- Lobby participants MUST be displayed in a deterministic order identical for every client of the same session: Game Master first, then players by server `joinedAt` ascending, ties broken by `userId`. Order MUST NOT depend on WebSocket event arrival order or on which client loaded first.

**Prohibitions**:

- Displaying a participant email as their session label
- Displaying a Keycloak `sub` / UUID (`userId`) as a fallback label
- Treating a UUID-shaped `username` or WebSocket `username` as a valid display label
- Persisting `participantDisplayNames` across sessions (labels are ephemeral per active session)
- Displaying a Mongo character id as the character name in the lobby or GM sidebar

**Tests**:

- Nominal: user with `username` shows that username in lobby, GM sidebar, and initiative tracker when character sheet is unavailable
- Nominal: assigned character shows `firstname` (+ `lastname`) and avatar in lobby card and GM sidebar (never Mongo id)
- Edge: user without `username` but with `firstName` + `lastName` shows the full name
- Nominal: lobby card of a player with a character shows the character name as primary line and the username as secondary line; GM card shows the username as primary line
- Nominal: lobby participants sorted GM first, then by `joinedAt` ascending
- Edge: a participant appended by `session:participant-joined` before HTTP sync is placed by `joinedAt`, not at the end by arrival; same order on two clients with different arrival orders
- Edge: tie on `joinedAt` is broken by `userId`; character still loading shows `...` as primary line with username as secondary
- Edge: WebSocket join provides a valid `username` before API fetch completes; label is shown without flashing UUID
- Edge: initial API failure followed by WebSocket username still updates the displayed label
- Edge: character sheet still loading shows `...` for the character name (not character id)
- Error: profile fetch failure shows `...`, never UUID or email
- Error: character sheet fetch failure keeps `...` for the character name (not character id)
- Regression: `username` equal to Keycloak UUID falls back to `firstName` + `lastName` or `...`
- Edge: participant joining after lobby load gets label and avatar resolved without reload
- Error: profile fetch failing once then succeeding resolves the label/avatar on retry; a participant already resolved is not refetched

**References**:

- `services/web/client/src/lib/formatSessionParticipantUserLabel.ts`
- `services/web/client/src/lib/formatSessionCharacterLabel.ts`
- `services/web/client/src/lib/sessionParticipantDisplayNames.ts`
- `services/web/client/src/store/slices/sessionSlice.ts` (`participantDisplayNames`)
- `services/web/client/src/hooks/useSessionData.ts`
- `services/web/client/src/hooks/useSessionSocket.ts`
- `services/web/client/src/components/SessionCharacterSyncClient.tsx`
- `services/web/client/src/components/layout/Sidebar/GmSessionPlayersSidebarSection.tsx`
- `services/web/client/src/components/dialogs/SessionLobbyContent.tsx`
- `services/web/client/src/lib/buildSessionParticipantsGroup.ts`
- `services/web/client/src/app/[locale]/campaigns/[idCampaign]/session/[code]/page.tsx`
- `services/web/client/src/components/character/CharacterDetailView.tsx`
- `services/session/api/src/resources/session/session.gateway.ts`

---

## FR-session-lobby-navigation: In-Session Logo and Session Lobby Sidebar Navigation

**Rule**: While a user is connected to an active session, the header logo MUST signal that a session is in progress and open the session lobby modal. The remaining-time countdown MUST appear only inside that modal. Sidebar footer actions continue to provide contextual navigation back to character sheets or battle.

**Scope**:

- Applies when `isInSession === true` and the session record is available in Redux.
- Complements FR-session-combat-navigation (combat navigation) and FR-session-lobby-modal (lobby open/close) without overriding combat-specific sidebar rules on other pages.

**Header Logo — In Session**:

- Once the session is launched (`sessionStatus === "launched"`), the logo MUST show a discreet live/record indicator (small filled disc, slow opacity pulse) so the user can tell a session is active without a header countdown.
- Before launch (lobby, `sessionStatus !== "launched"`), the logo MUST instead show a **preparing** indicator: small neutral (grey) filled disc, static (no pulse), so the session is not mistaken for an ongoing game (FR-session-lobby-wheel-deposit — features locked until launch). Its tooltip and the logo accessible name MUST state that the session is being prepared and waits for the GM launch. Neutral tone and absence of pulse distinguish it from the live indicator, not color alone.
- When remaining time is ≤ 30 minutes, the indicator MUST switch to a warning tone (`yellow`, faster pulse). When remaining time is ≤ 5 minutes, it MUST switch to a critical tone (`red`, faster pulse than warning). Color MUST NOT be the only cue: pulse speed also changes, and the accessible name / tooltip MUST mention the remaining-time urgency.
- `prefers-reduced-motion: reduce` MUST disable the pulse; the disc remains visible and static, still using the warning/critical color when applicable.
- Hover and keyboard focus MUST show the session-validity tooltip (8 hours, or auto-close after 5 minutes if all participants have left).
- Clicking the logo MUST dispatch `openSessionLobby` (FR-session-lobby-modal). It MUST NOT navigate to a character sheet or to welcome.
- The logo button MUST expose an accessible name indicating that it opens the session lobby.

**Header Logo — Outside Session**:

- When the user is not in a session, logo click behavior is unchanged: redirect to `/{locale}/welcome`.
- No live indicator and no session tooltip.

**Session Timer**:

- The remaining-time countdown MUST be displayed only inside the session lobby modal, and only when `sessionStatus === "launched"` and `expiresAt` is available.
- The header MUST NOT display the countdown.
- Remaining time ≤ 30 minutes MUST use the warning color `yellow` in the modal; remaining time ≤ 5 minutes MUST use `red`. Color MUST NOT be the only cue (the numeric countdown remains visible).
- When remaining time **crosses** the 30-minute threshold (from above 30 minutes to ≤ 30 minutes), every connected participant MUST see a warning toast once. Late join or refresh while already ≤ 30 minutes MUST NOT replay the toast.
- The 30-minute toast MUST be owned by a single layout-level client (`SessionTimeWarningToast`). Header and lobby MUST NOT emit a duplicate.

**Sidebar Action Button — Player on Session Lobby**:

- When the session is launched (`sessionStatus === "launched"`) and the player is on the session lobby page:
  - If combat has not started, the sidebar footer MUST show **Return to Character Sheet**, navigating to the player's session character sheet.
  - If combat has started, the sidebar footer MUST show **Return to Battle** (same behavior as FR-session-combat-navigation when the player is outside the initiative tracker).
- If the player has no assigned character, **Return to Character Sheet** is disabled with an explanatory tooltip.

**Accessibility**:

- The logo button MUST expose an accessible name describing its destination (home vs session lobby).
- The live/record indicator is decorative (`aria-hidden`); meaning is conveyed by the accessible name and tooltip.
- The modal timer MUST expose an accessible name that includes the remaining time and MUST NOT use a live region that announces every second.

**Tests**:

- Nominal: in session, logo click opens the lobby; live indicator is visible.
- Nominal: launched session, timer is visible in the lobby and absent from the header.
- Nominal: launched session with more than 30 minutes remaining uses the live indicator tone.
- Edge: remaining time ≤ 30 minutes uses the warning tone; ≤ 5 minutes uses the critical tone.
- Nominal: remaining time crosses 30 minutes → one warning toast per connected client.
- Edge: mount or refresh already below 30 minutes → no toast.
- Nominal: launched session, player on session lobby without combat sees **Return to Character Sheet**.
- Edge: in session but not launched → preparing indicator (grey, static, no red live disc), "preparing" tooltip/accessible name, logo opens the lobby; no timer.
- Edge: status switches to launched → preparing indicator is replaced by the live indicator without reload.
- Edge: player without assigned character cannot use **Return to Character Sheet**.
- Edge: combat started, player on session lobby sees **Return to Battle**.
- Regression: user not in session still redirects logo to welcome, with no live indicator and no timer.

**References**:

- `services/web/client/src/components/layout/Header.tsx`
- `services/web/client/src/components/layout/Sidebar/ActionButton.tsx`
- `services/web/client/src/components/layout/SessionTimer.tsx`
- `services/web/client/src/lib/sessionPresenceUi.ts`
- `services/web/client/src/hooks/useSessionRemainingSeconds.ts`
- `services/web/client/src/components/layout/SessionTimeWarningToast.tsx`
- `services/web/client/src/lib/sessionInAppNavigation.ts`

---

## FR-session-websocket-lifecycle: Session WebSocket Connection Lifecycle and Reconnection Resilience

**Rule**: The application MUST maintain exactly one active Socket.IO connection per browser tab per active session OTP code. Transient disconnections (JWT refresh, client navigation, React lifecycle) MUST NOT cause spurious participant-disconnected notifications, duplicate connections, or loss of roster state.

**Scope**:

- Applies whenever `isInSession === true` or a session-aware client component holds an active session OTP code.
- Complements FR-session-combat-navigation (combat sync), FR-session-combat-sync (character sheet sync), and FR-session-participant-labels (display names) without overriding their domain-specific rules.
- Covers client connection pooling, JWT refresh handling, gateway disconnect grace period, and HTTP/WebSocket roster convergence.

**Client Connection Pool**:

- Exactly one pooled Socket.IO connection per session OTP code (`sessionSocketPool`).
- Multiple subscribers (layout `SessionCharacterSyncClient`, session lobby `useSessionSocket`, battle sync hooks) MUST share the connection via acquire/release refCount.
- JWT refresh MUST update `socket.auth.token` without disconnecting or recreating the socket.
- The pool connection key MUST be the session OTP code only — the JWT MUST NOT be part of the key.
- Changing the session OTP code MUST disconnect the previous socket and create a new connection.
- Socket effect dependencies MUST NOT include the JWT token when only auth sync is required; token changes update auth in a separate effect.

**Gateway Disconnect Grace Period**:

- On Socket.IO disconnect, the gateway MUST wait a grace period (currently 3 seconds) before emitting `session:participant-disconnected` and persisting disconnected status.
- A successful `session:join` from the same user within the grace period MUST cancel the pending disconnect notification.
- An explicit `session:leave` MUST cancel any pending disconnect notification for that user.
- The gateway MUST track session room membership independently of `client.rooms` at disconnect time (`sessionRoomIds`), because Socket.IO may already have cleared rooms when `handleDisconnect` runs.

**Roster and State Convergence**:

- `session:participant-joined` broadcasts MUST use the persisted roster `characterId`, not the client join payload alone (reconnect may send `characterId: null` before Redux hydration).
- Client roster state MUST merge HTTP and WebSocket updates without overwriting newer WebSocket data (`mergeParticipantsPreserveCharacterIds`).
- After participant join or character-change events, clients SHOULD trigger a debounced HTTP roster resync as a convergence fallback.
- Session end toasts MUST be deduplicated per session code and reason when multiple socket subscribers receive the same event (`shouldShowSessionEndNotice`).
- Participant leave and disconnect toasts MUST be shown by exactly one client owner (`SessionCharacterSyncClient`). Lobby subscribers (`useSessionSocket`) MAY update local roster state for the same events but MUST NOT emit duplicate leave/disconnect toasts.

**WebSocket Conventions** (mandatory for all session event handlers):

- In all WebSocket payloads, `sessionId` means the session OTP code (same value used for `session:join`), not the internal database UUID.
- Socket.IO namespace: `/session`, path: `/ws`.
- Gateway broadcasts to other participants use `client.to()` — emitters do not receive their own events; local listeners are required (see `sessionCharacterSyncBridge`, FR-session-combat-sync).
- After `session:leave`, the leaving socket is no longer in the room; server-side notifications to remaining participants MUST use `server.to(roomId)`, not `client.to()`.
- The gateway MUST complete JWT authentication of a socket before processing any event it emits. Clients emit `session:join` as soon as `connect` fires, so events received while authentication is pending MUST be held (not run with an unauthenticated socket) and rejected if authentication fails; otherwise the participant never enters the session room and receives no real-time update until a reload.

**Prohibitions**:

- Creating a new Socket.IO connection on JWT token change.
- Creating parallel connections from layout and session page for the same OTP code.
- Including the JWT token in the socket pool connection key.
- Immediately notifying `session:participant-disconnected` on every Socket.IO disconnect without a grace period.
- Running a session event handler before the socket's JWT authentication has completed.
- Broadcasting join events with `characterId: null` when the persisted roster already has a character.
- Overwriting Redux roster state with HTTP data that drops WebSocket-updated character assignments.
- Registering duplicate session-end handlers that each show an independent toast for the same event.
- Showing participant-left or participant-disconnected toasts from more than one socket subscriber for the same event.
- Closing a session automatically due to WebSocket inactivity or all participants being disconnected. The only valid session termination triggers are: 8-hour Redis TTL expiration and explicit GM manual close.

**Tests**:

- Pool nominal: same OTP code reuses the same socket across acquire calls.
- Pool edge: JWT refresh updates `socket.auth` without disconnect.
- Pool edge: OTP code change disconnects the previous socket and creates a new one.
- Gateway edge: disconnect within grace period followed by rejoin cancels `session:participant-disconnected`.
- Gateway edge: disconnect beyond grace period emits `session:participant-disconnected`.
- Join after reconnect preserves roster `characterId` in the `session:participant-joined` broadcast.
- Gateway race: a `session:join` emitted before authentication completes is held until it completes, then processed with the authenticated user (GM receives later `participant-joined` / token events).
- Gateway failure: events held for a socket whose authentication fails are rejected, and the socket is disconnected.
- Session end toast is shown once despite multiple subscribers.
- Participant leave/disconnect toast is shown once despite layout + lobby subscribers both receiving the event.

**References**:

- `services/web/client/src/lib/sessionSocketPool.ts`
- `services/web/client/src/lib/__tests__/sessionSocketPool.test.ts`
- `services/web/client/src/lib/sessionParticipantLifecycleToasts.ts`
- `services/web/client/src/lib/__tests__/sessionParticipantLifecycleToasts.test.ts`
- `services/web/client/src/hooks/useSessionSocket.ts`
- `services/web/client/src/components/SessionCharacterSyncClient.tsx`
- `services/web/client/src/lib/sessionCharacterSyncBridge.ts`
- `services/web/client/src/lib/sessionParticipantMerge.ts`
- `services/web/client/src/hooks/useSessionBattleSync.ts`
- `services/web/client/src/lib/sessionBattleSyncBridge.ts`
- `services/session/api/src/resources/session/session.gateway.ts`
- `services/session/api/src/resources/session/session.gateway.spec.ts`

---

## FR-profile-token-history: Profile Token History with Purchase and Expense Filters

**Rule**: The profile page must expose the authenticated user's token transaction history (not session history), with client-side filters to show purchases and/or expenses. Both transaction types must be recorded in the immutable `history` array defined in FR-user-balance-history.

**Scope**:

- Web client profile page (`/[locale]/profile`)
- Adventure API user history recording (`addHistory`, `addTokens`)
- Complements FR-user-balance-history without changing its immutable-history constraint

**Transaction Semantics** (aligned with `balance -= value` in `UserService.addHistory`):

- **Expense (dépense)**: `value > 0` — decreases balance (e.g. tokens spent when a session is launched)
- **Purchase (achat)**: `value < 0` — increases balance (e.g. tokens bought via Stripe checkout)

**Backend Requirements**:

- `addTokens` MUST append a history entry when crediting tokens after a successful purchase:
  - `date`: transaction timestamp
  - `campaignName`: fixed label `Shop` (displayed via i18n on the client)
  - `value`: negative amount equal to credited tokens (e.g. credit 10 → `value: -10`)
- Existing `addHistory` behavior for session spending (positive `value`) is unchanged

**Frontend Requirements**:

**Section identity**:

- Section title and ARIA labels MUST use "Token history" wording (replacing "Session history")
- List items MUST describe token purchases or expenses (not "session earned/spent" wording)

**Default display**:

- On first render, both transaction types are visible (purchases and expenses)
- Entries are listed in reverse chronological order (most recent first)

**Filters**:

- Two independent toggle controls: **Purchases** and **Expenses**
- Both toggles are enabled by default
- Filtering is client-side on `user.history` using the sign of `value`
- When at least one toggle is active, only matching entries are shown
- When both toggles are disabled, the list shows an explicit empty-filter state (distinct from "no history at all")
- Toggling filters MUST NOT trigger an API call
- Filter toggle states MUST be persisted in `localStorage` under `chariot_token_history_filters` and restored on next profile visit
- Invalid or missing persisted values MUST fall back to the default (both toggles enabled)

**Visual treatment**:

- Purchase rows SHOULD visually distinguish credits (e.g. green/`--green` amount prefix `+`)
- Expense rows SHOULD visually distinguish debits (e.g. gray/`--gray-light` amount, no erroneous `+` prefix)
- Reuse existing profile card/list patterns (FR-frontend-design): `bg-gray-middle-light`, `rounded-[15px]`, responsive gaps

**Accessibility Requirements** (FR-frontend-design):

- Filter group uses a semantic `fieldset` with visible `legend` or equivalent labelled region
- Each filter toggle has an associated visible label and `aria-checked` state
- Filter region has an accessible name (e.g. `aria-label` on `fieldset`)
- History list retains `role="list"` / `role="listitem"` with updated `aria-label` per entry type
- Keyboard: filter toggles reachable via `Tab`, operable via `Space`
- Empty-filter state is exposed via `role="status"`

**Internationalization**:

- Namespace: `ProfilePage`
- Required keys (every supported locale):
  - `tokenHistory` (section title)
  - `filterPurchases`, `filterExpenses` (filter labels)
  - `filterGroupLabel` (fieldset legend)
  - `tokenItemPurchase`, `tokenItemExpense` (list item accessible names)
  - `noFilteredHistory` (empty state when filters exclude all entries)
- Deprecated keys (`sessionHistory`, `sessionItemEarned`, `sessionItemSpent`) MUST be removed or replaced

**Prohibitions**:

- Labelling the section "Session history" once this rule is active
- Treating positive `value` as a purchase in filters or copy (positive = expense)
- Omitting purchase entries from history after a successful token credit
- Hiding both filter toggles with no way to restore default combined view
- Using color alone to convey purchase vs expense (sign/prefix and accessible text mandatory)

**Tests**:

- **Backend**:
  - `addTokens` appends a history entry with negative `value` and updates balance
  - `addHistory` with positive `value` still decreases balance and appends expense entry
- **Frontend**:
  - Default view shows both purchases and expenses
  - Purchases-only filter shows only `value < 0` entries
  - Expenses-only filter shows only `value > 0` entries
  - Both filters disabled shows `noFilteredHistory`
  - Empty history shows existing `noHistory` message
  - Accessible names differ between purchase and expense rows
  - Filter keyboard interaction works
  - Filter preferences are restored from `localStorage` on subsequent visits
  - Corrupted `localStorage` payload falls back to default filters

**References**:

- `docs/functional-rules.md` — FR-user-balance-history
- `services/web/client/src/app/[locale]/profile/page.tsx`
- `services/web/client/src/lib/tokenHistory.ts`
- `services/web/client/src/lib/tokenHistoryFilters.ts`
- `services/adventure/api/src/resources/user/user.service.ts`
- `services/payment/api/src/resources/stripe/stripe.service.ts`
- `services/web/client/messages/{locale}.json`

---

## FR-profile-gdpr: Profile GDPR and Data Rights (Security Section)

**Rule**: The profile page Security section must expose self-service GDPR data-rights actions for the authenticated user: export available account data, request a full data access report, and initiate account deletion. Until dedicated backend endpoints exist, export uses `GET /user/me` and formal requests are routed to the privacy contact email.

**Context**: Users must be able to exercise GDPR rights (access, portability, erasure) from their account settings without contacting support for basic actions.

**Requirements**:

**Frontend (Web Client)**:

- Location: `ProfilePage` → Security section (`profile-section-security`), below the password change card
- Dedicated card titled via i18n (`ProfilePage.gdpr.title`)
- Three actions minimum, each with title, short description, and accessible control:
  1. **Export profile data**: downloads a JSON file built from a fresh `GET /user/me` response (profile fields and token history only); filename pattern `chariot-profile-YYYY-MM-DD.json`
  2. **Request all my data**: opens a pre-filled `mailto:` to the privacy contact for a comprehensive subject access request covering all personal data (campaigns, groups, characters, sessions, payments, referral history, etc.)
  3. **Delete my account**: opens a confirmation dialog explaining irreversibility; confirming opens a pre-filled `mailto:` deletion request (no silent deletion until backend `DELETE /user/me` exists)
- Export payload MUST exclude internal auth identifiers (`keycloakId`, `createdBy`, `userId`) from all nested objects
- Privacy contact email: `NEXT_PUBLIC_PRIVACY_EMAIL` with fallback `contact@chariot.tools`
- Optional privacy policy link when `NEXT_PUBLIC_PRIVACY_POLICY_URL` is set
- Loading/busy state on export (`aria-busy`); success/error toasts via existing toast hook
- Follow FR-frontend-design design baseline: Card, `rounded-[15px]`, responsive row layout, destructive variant for delete trigger

### Newsletter consent

- **Registration**: the Keycloak registration form shows an optional newsletter switch (decision 2026-12-10, #1537: a native checkbox exposed and drawn as a switch, `role="switch"`), **off by default**, never required, with a short translated label (every supported locale) and a link to the privacy policy when the SSO variable `CHARIOT_PRIVACY_POLICY_URL` is set (the Keycloak theme cannot read the web client's `NEXT_PUBLIC_PRIVACY_POLICY_URL`). The choice travels as the Keycloak user attribute `newsletterOptIn` (absent when unchecked). The hint under the label MUST NOT carry an « Optional » mention (the switch off already says so); it keeps « you can unsubscribe at any time from your profile ». The switch block is aligned with the form fields at every width (the switch lines up with the text inside the inputs), placed right under the last field, not centered above the submit button.
- **Storage**: consent is stored on the Mongo `User` as `newsletterOptIn` (boolean, default `false`) and `newsletterConsentAt` (date of the last change, `null` if never opted in). It is recorded server-side from the registration choice (the API copies the Keycloak attribute when it creates the Mongo user on first connection), not by the client alone. Existing users read as `false` with no date (schema default, no migration script); they are never opted in implicitly.
- **Subscribe / unsubscribe from the profile**: the profile **Preferences** card shows a « Receive the newsletter » switch reflecting `newsletterOptIn`, in its own sub-section (« E-mails », divided like the release-notes sub-section) right under the language / units row; it is usable **without entering « Edit profile »**. The profile edit form no longer contains a newsletter checkbox and `PUT /user/me` no longer changes the consent. The switch calls a dedicated endpoint `PUT /user/me/newsletter` (`{ optIn, reasons?, comment? }`). Any change of value updates `newsletterConsentAt` (an unchanged value keeps the date).
  - **Opt in** (off → on): applied immediately, no dialog, success toast.
  - **Opt out** (on → off): opens a confirmation dialog first; the switch only changes after confirmation. The dialog asks why (decision 2026-12-10, #1537: **at least one reason is required**): multiple checkboxes « Too many e-mails » (`too-many-emails`), « Content not relevant » (`not-relevant`), « I never signed up » (`never-subscribed`), « I no longer use Chariot » (`no-longer-using`), « Other (please specify) » (`other`). Ticking « Other » reveals a text field that then becomes required (trimmed, 1–500 characters) and cannot be resized by the user; other reasons need no text. Confirm stays disabled while no reason is ticked, and a hint under the legend says to pick at least one reason (linked to the group); the API also refuses an opt-out without a reason (400). Cancel / Escape closes the dialog, sends nothing and keeps the subscription.
  - **Feedback history**: each confirmed opt-out stores one entry in a dedicated Mongo collection (user reference, date, reason codes, optional comment), never overwritten. The API validates reason codes against the list above and rejects `other` without a comment, or a comment without `other` (400). Entries are returned by `GET /user/me/newsletter/feedback`, included in the profile data export, and are personal data deleted with the account.
  - **Failure**: if the call fails, the switch keeps its previous value and an error toast is shown; the dialog stays open on an opt-out failure so the user can retry.
- **Keycloak kept in sync**: every change also writes the Keycloak attribute `newsletterOptIn` (`true` / `false`, other attributes kept) before Mongo; if Keycloak fails, nothing is saved and an error is shown. Mongo stays the source of truth. It is exposed in `GET /user/me` and MUST appear in the profile data export (it is personal data).
- **Out of scope**: sending newsletters and synchronizing with an emailing tool; a future tool MUST read this consent as the source of truth.

**Accessibility**:

- Each action control has an accessible name (`aria-label` or visible label)
- The newsletter switch/checkbox has a visible label, is keyboard-operable and announces its state
- The opt-out dialog uses the Dialog primitive (focus trap, Escape closes, focus returns to the switch); reasons are a labelled checkbox group (`fieldset`/`legend`); the « Other » field is labelled and its required error is announced
- Delete confirmation dialog is keyboard-operable and traps focus per existing Dialog primitive
- Export loading state communicated with `aria-busy`

**Prohibitions**:

- Silently deleting an account from the UI without explicit user confirmation and audit trail
- Exporting stale cached Redux user data without refreshing from API
- Including internal auth identifiers (`keycloakId`, `createdBy`, `userId`) in user-facing export files or mailto bodies
- Hardcoding untranslated user-facing strings

**Tests**:

- Unit: JSON export helper produces valid filename and JSON payload
- Unit: mailto builders encode subject/body correctly
- Component: GDPR card renders three actions with expected accessible labels
- Component: delete dialog renders warning text
- Newsletter — nominal: registering with the box ticked stores `newsletterOptIn=true` and a consent date; the profile switch turns it off and updates the date.
- Newsletter — edge: registering without touching the box stores `false`; migrated existing users are `false` with no date.
- Newsletter — failure: the opt-in/out API call fails → switch reverts and an error toast is shown; export JSON contains the newsletter fields.
- Newsletter profile switch — nominal: off → on subscribes immediately with a toast; on → off opens the dialog, confirming with reasons stores one feedback entry and turns the switch off.
- Newsletter profile switch — edge: cancelling the dialog sends nothing and keeps the switch on; ticking « Other » with an empty text blocks confirmation; with no reason ticked, Confirm is disabled and sends nothing.
- Newsletter API — failure/guard: opt-out without any reason, unknown reason code, `other` without comment, or comment over 500 characters → 400 and nothing saved.
- Registration page: the hint has no « Optional » wording; the newsletter block is aligned with the inputs.
- E2E (`tools/e2e/scenarios/profil/profil.spec.ts`): export downloads `chariot-profile-YYYY-MM-DD.json` from a fresh `GET /user/me` (account profile fields, no internal auth identifiers at any depth) with a success toast; a failing `GET /user/me` shows `aria-busy` then the error toast, downloads nothing and re-enables the button; "Request all my data" opens a `mailto:` to the privacy contact with the account email and no internal auth identifiers
- E2E (`tools/e2e/scenarios/profil/profil.spec.ts`): the delete dialog shows its warning; Cancel closes it without any request; Confirm opens a `mailto:` to the privacy contact without internal auth identifiers, and the account stays usable

**References**:

- `services/web/client/src/components/profile/ProfileGdprActions.tsx`
- `services/web/client/src/components/profile/ProfilePreferencesSection.tsx`, `ProfileNewsletterSwitch.tsx`, `NewsletterUnsubscribeDialog.tsx`, `services/web/client/src/lib/newsletter.ts` (newsletter switch and opt-out dialog)
- `services/adventure/api/src/resources/user/newsletter-consent.ts`, `newsletter.service.ts`, `schemas/newsletter-feedback.schema.ts`
- `services/sso/keycloak/themes/chariot/login/register.ftl` (registration checkbox)
- `services/web/client/src/lib/gdpr.ts`
- `services/web/client/src/app/[locale]/profile/page.tsx`
- `services/web/client/messages/{locale}.json`
- `docs/design.md` — sections 6.3, 9

---

## FR-session-gm-guest-character: GM Guest Character in Session Participants Group

**Rule**: During an active launched session, the Game Master MUST be able to temporarily promote one of their campaign characters to the session participants group. This association is session-scoped only: it is automatically revoked when the session ends, and can be revoked manually at any time.

**Scope**:

- Applies only when `sessionStatus === "launched"` and the user is the GM.
- Works with any character belonging to any of the GM's campaign groups (active or archived groups visible in the sidebar).
- Complements FR-combat-initiative-tracker (mid-combat add), FR-session-combat-navigation (player tracker visibility), and FR-session-websocket-lifecycle (WebSocket lifecycle) without overriding their rules.
- Player-owned linked NPCs in session are **not** GM guests; they follow FR-session-player-companion-combatants.

**Entry Point**:

- The GM triggers the action from the character's context menu (right-click on desktop, "…" menu on mobile) in the sidebar GroupList.
- When a session is launched, the character context menu MUST expose:
  - **🎭 Rejoindre la session** — when the character is not yet a guest in the session participants group.
  - **🎭 Quitter la session** — when the character is already a guest (to remove it).
- Normal character actions (edit, move, delete, duplicate) MUST be hidden while a session is launched (existing behavior unchanged).

**State Management**:

- Redux slice `session` MUST hold `gmGuestCharacterIds: string[]` listing character IDs currently promoted.
- `addGmGuestCharacterToSession(characterId)` adds the ID to the list.
- `removeGmGuestCharacterFromSession(characterId)` removes the ID from the list.
- `clearCurrentSession` MUST reset `gmGuestCharacterIds` to `[]`.
- `gmGuestCharacterIds` is persisted in Redux Persist as part of the `session` slice.

**Sidebar Section (GmSessionPlayersSidebarSection)**:

- GM guest characters MUST appear in the "Joueurs (session)" sidebar section, below connected players.
- Each guest entry MUST display the character name and a `🎭` indicator to distinguish them from real players.
- Guest entries are clickable links to the character sheet (same URL pattern as regular session participants).

**Battle Configuration (InitBattleDialog / AddCombatantsDialog)**:

- When `buildSessionParticipantsGroup` is called, GM guest characters MUST be included in the resulting `__session_participants__` group alongside real players.
- If a GM guest character's data is already loaded in the campaign groups (`allGroups`), it is reused from there. Otherwise it is fetched from the character API.

**Initiative Tracker Integration**:

- If a battle is already initialized when the GM promotes a character, `appendInitiativeTrackerRows` MUST be dispatched immediately with a row built from the character's data.
- The guest character row uses `groupId = SESSION_PARTICIPANTS_GROUP_ID`.
- Unlike real session-participant rows, the GM guest row is **NOT** locked to full visibility. The GM can configure its `visible` flag and `playerFieldVisibility` as for any other tracker row (same defaults as NPC rows).
- The row is identified by `isGmGuest: true` on `InitiativeTrackerRow` to distinguish it from locked player rows.
- `applyPlayerRowVisibilityRules` MUST skip the "lock to full visibility" override for rows where `isGmGuest === true`.
- When the GM removes the guest character (via "🎭 Quitter la session"), if a battle is initialized, `removeInitiativeTrackerRow` MUST be dispatched for the guest row.
- When the session ends (`clearCurrentSession`), all guest tracker rows are removed as part of the existing tracker reset.

**Prohibitions**:

- Showing the session guest action to non-GM users.
- Showing the session guest action when no session is launched.
- Allowing GM guest characters to be locked to full visibility (they are always GM-configurable).
- Broadcasting GM guest character assignments via WebSocket (purely client-side, session-scoped).
- Persisting the `gmGuestCharacterIds` across sessions (reset in `clearCurrentSession`).

**Accessibility (FR-frontend-design)**:

- The "Rejoindre la session" / "Quitter la session" menu items MUST be keyboard-reachable via the existing `SidebarItemWithActions` context menu.
- Guest character entries in the sidebar section MUST have appropriate `aria-label` distinguishing them from real players.

**Tests**:

- Nominal: GM adds a character → it appears in sidebar section and tracker (if battle initialized).
- Nominal: GM removes a character → it disappears from sidebar section and tracker row.
- Nominal: Session ends → `gmGuestCharacterIds` resets to `[]`, tracker rows cleared.
- Edge: Battle not initialized when character is added → no tracker row dispatched.
- Edge: Battle initialized when character is added → tracker row appears immediately.
- Edge: `applyPlayerRowVisibilityRules` skips guest rows (`isGmGuest === true`).
- Error: Non-GM user never sees the session guest action.

**References**:

- `services/web/client/src/store/slices/sessionSlice.ts`
- `services/web/client/src/components/layout/Sidebar/GroupList.tsx`
- `services/web/client/src/components/layout/Sidebar/GmSessionPlayersSidebarSection.tsx`
- `services/web/client/src/lib/buildSessionParticipantsGroup.ts`
- `services/web/client/messages/{locale}.json`

---

## FR-profile-language-preference: Profile Language Preference

**Rule**: The profile page MUST expose a dedicated preferences section (separate from the profile-info card) containing a language preference control allowing the authenticated user to change the site locale. The selected locale MUST be persisted on the user account (`preferredLocale` on the Adventure API user record) and mirrored to the existing `user-preferred-locale` client storage (localStorage and cookie). After authentication, the client MUST apply the account locale when it differs from the current URL prefix. The user must be redirected to the same page under the new locale prefix when the preference changes. Locale changes MUST apply immediately on select change and MUST NOT be bound to the profile edit form.

**Scope**:

- Web client profile page (`/[locale]/profile`)
- Preferences section: `ProfilePreferencesSection` with immediate-apply locale select (`ProfileLocaleSelectImmediate`)
- Profile info card (`ReadProfile` / `UpdateProfile`): identity fields only (no locale control)
- Adventure API user resource (`GET /user/me`, `PUT /user/me`)
- Reuses existing i18n infrastructure (`useLocalePreference`, middleware cookie)

**Requirements**:

**Supported locales** (reference list for every other rule):

- `fr`, `en` (default), `es`, `de`, `pt` and `it` (decision 2026-12-31, #1631). `pt` is written in Brazilian Portuguese and shown with the Brazilian flag; a regional browser language (`pt-BR`, `de-AT`) resolves to its base language
- Every supported locale MUST have the same message keys as the others, with the same ICU arguments and rich-text tags; no key may be missing or left empty
- Adding a locale MUST cover the web client messages, the API validation, the Keycloak realm and theme, the e-mails, the public site and the release notes in the same delivery
- The language filters of the Codex list the languages of the Codex content (`fr`, `en`, `es`), not the interface locales

**Backend (Adventure API)**:

- User MongoDB schema MUST expose optional `preferredLocale` (one of the supported locales)
- `GET /user/me` MUST return `preferredLocale` when set
- `PUT /user/me` MUST accept optional `preferredLocale` and persist it on the user record (Keycloak profile fields remain unchanged)
- Invalid locale values MUST be rejected with validation error

**Frontend (Web Client)**:

- **Preferences section** (`ProfilePreferencesSection`): single select listing all supported locales; on change, persist immediately (API + client storage + navigation)
- The preferences section MUST remain visible regardless of profile read/edit mode
- The profile edit form (`UpdateProfile` / `useProfileForm`) MUST NOT include a locale field
- Option labels MUST be translated in the active UI locale and prefixed with a flag emoji (same pattern as Codex `languageFilter`)
- On locale select change:
  1. Send `preferredLocale` via `PUT /user/me`
  2. Persist preference via `saveStoredLocale` (`user-preferred-locale` in localStorage and cookie)
  3. Navigate to the equivalent path with the new locale prefix (e.g. `/fr/profile` → `/en/profile`)
- After authentication, when `user.preferredLocale` is set and differs from the URL locale prefix, the client MUST call `saveStoredLocale` and redirect to the equivalent path under the account locale (via `AccountLocaleSync`). On post-auth transit paths the post-login navigation applies the account locale itself (FR-post-auth-navigation)
- `LocaleDetector` MUST NOT overwrite an existing stored locale with the URL prefix

**Locale resolution priority (authenticated)**:

1. Account `preferredLocale` (after user fetch)
2. Client storage (`user-preferred-locale` cookie / localStorage)
3. URL prefix
4. Browser detection

**Keycloak SSO sync**:

- Resolved locale preference (client storage → URL prefix → browser detection) MUST be passed to Keycloak on:
  - `keycloak.init` (`locale` init option → `ui_locales`)
  - `keycloak.login` (including token-refresh re-login)
  - `keycloak.register`
- Register flow MUST NOT override an existing stored preference with browser detection alone

**Accessibility** (FR-frontend-design):

- Select control has an associated visible label and accessible name
- Keyboard-operable via existing Select primitive (`Tab`, arrow keys, `Enter`)
- Label/input association via `htmlFor` / `id`

**Internationalization**:

- Namespace: `ProfilePage`
- Required keys (every supported locale): `sections.preferences`, `languagePreference`, `languagePreferenceAria`
- Locale option labels live under `ProfilePage.languages.{locale}` with flag emoji + translated language name

**Prohibitions**:

- Introducing a new storage key for locale preference
- Changing locale without updating URL prefix
- Hardcoding untranslated user-facing strings

**Tests**:

- Unit: path locale replacement helper
- Unit (guard): every supported locale has the same message keys, ICU arguments and rich-text tags, for the app and the Storybook messages
- Unit: a regional browser language (`pt-BR`) resolves to its base locale (edge); an unsupported one falls back to the default (failure)
- Unit: account locale sync redirects when URL locale differs from `preferredLocale`
- API: `preferredLocale` validation and persistence on `PUT /user/me`
- Component: locale select renders with label and accessible name
- Component: all supported locales appear as options
- E2E (`tools/e2e/scenarios/profil/profil.spec.ts`): choosing English sends `PUT /user/me` `{ preferredLocale: "en" }`, moves to `/en/profile` in English, stores `user-preferred-locale` and survives a reload; a fresh SSO login applies the account locale and lands on the post-auth page under `/en`; the select opens with the keyboard, lists every supported locale and closes on Escape; a failing `PUT` shows the error toast and keeps `/fr/profile`

**References**:

- `services/adventure/api/src/resources/user/schemas/user.schema.ts`
- `services/adventure/api/src/resources/user/dto/update-user-profile.dto.ts`
- `services/web/client/src/components/AccountLocaleSync.tsx`
- `services/web/client/src/hooks/useLocalePreference.ts`
- `services/web/client/src/components/profile/ProfileLocaleSelect.tsx`
- `services/web/client/src/components/LocaleSelect.tsx` (shared with the public header, FR-public-site)
- `services/web/client/src/components/profile/ProfileLocaleSelectImmediate.tsx`
- `services/web/client/src/components/profile/ProfilePreferencesSection.tsx`
- `services/web/client/src/components/profile/ReadProfile.tsx`
- `services/web/client/src/components/profile/UpdateProfile.tsx`
- `services/web/client/src/hooks/useProfileForm.ts`
- `services/web/client/docs/i18n.md`
- `docs/design.md` — sections 8, 9

---

## FR-form-field-validation: Web Client Form Field Validation Visibility

**Rule**: Every web client form must expose validation errors at the field level, with precise user-facing messages and accessible links between invalid fields, their messages, and any parent tab or section that contains the error.

**Scope**:

- Applies to all forms in `services/web/client`, including character and NPC sheets.
- Applies to client-side validation, API validation mapped back to form fields, and submit attempts blocked by invalid input.
- Uses React Hook Form as the form state source of truth for validation state.

**Requirements**:

- A blocked submit may show a global toast, but the toast must not be the only error feedback.
- Each invalid field must display a specific, translated error message next to or directly below the field.
- Error messages caused by user input must explain the exact issue and expected correction when feasible.
- Server/API validation errors that identify a field must be mapped to that field instead of being shown only as a global error.
- Global form errors are reserved for failures that cannot be attributed to a specific field.
- Invalid fields must expose `aria-invalid="true"` and use `aria-describedby` to reference their error message.
- When a form is split across tabs or sections, each tab/section trigger containing invalid fields must show a visible and non-color-only error indicator.
- If submit is blocked by errors in another tab, the user must be able to identify which tab contains the error without manually inspecting every tab.
- Error indicators must remain compatible with keyboard navigation and screen readers.
- Validation behavior and messages must be internationalized for supported locales.

### Group and campaign names

- A group name and a campaign name MUST be 1 to 50 characters long after trimming, on creation and on rename. The API (adventure) MUST enforce the same limit on create and update endpoints; the web client MUST use one shared constant for it.
- The create and rename dialogs MUST show a character counter (`n/50`) under the name field, linked to the input with `aria-describedby`.
- Above 50 characters the field MUST show a translated message stating the limit (e.g. "Le nom ne doit pas dépasser 50 caractères"), expose `aria-invalid="true"`, and the save action MUST stay disabled. A pasted name MUST NOT be truncated silently.
- An API validation error on `label` (HTTP 400) MUST be shown on the name field with the same message, not as a generic creation/update failure toast. The generic toast is reserved for non-validation failures (network, 5xx).

**Prohibitions**:

- Showing only a generic toast such as "form cannot be submitted" when field-level errors exist.
- Using a single global error for validation failures that are attributable to specific fields.
- Hiding invalid field messages inside collapsed tabs without surfacing the tab/section error state.
- Conveying tab or field error state by color alone.
- Introducing form state management that bypasses React Hook Form for forms already using it.

**Tests**:

- Form submission with invalid visible fields renders field-level messages and marks inputs invalid.
- Form submission with invalid fields in another tab marks that tab as containing errors.
- API validation errors with field paths are displayed on the corresponding fields.
- Global errors are shown only for non-field-specific failures.
- Keyboard and screen-reader accessibility expose invalid field and tab error states.
- Group/campaign names — nominal: a 50-character name is accepted (client and API), counter shows `50/50`.
- Group/campaign names — edge: a 51-character pasted name is kept as typed, shows the field error, marks the input invalid and disables save; a name padded with spaces is measured after trimming.
- Group/campaign names — failure: an API 400 on `label` shows the field-level message; a network/5xx error keeps the generic toast. `UpdateCampaignDto` / `UpdateGroupDto` reject a 51-character `label`.

**References**:

- `services/web/client/src/`
- `services/web/client/src/components/character/`
- `services/web/client/src/components/dialogs/` (`CreateGroupDialog`, `EditGroupDialog`, `CreateCampaignDialog`, `EditCampaignDialog`)
- `services/adventure/api/src/resources/group/dto/`, `services/adventure/api/src/resources/campaign/dto/`

---

## FR-tracker-combatant-reveal: Notification visuelle de révélation de combattant (vue joueur)

**Rule**: Lorsqu'un combattant devient visible pour les joueurs (`visible: false → true`) pendant un combat actif, une animation de halo vert temporaire doit apparaître autour de ce combattant dans la vue joueur du tracker d'initiative ET dans la preview combat (CombatBanner).

**Scope**:

- S'applique uniquement en mode joueur (`mode === "player"`), jamais en mode MJ.
- Concerne deux surfaces : la page tracker (`/initiativeTracker`) et la preview combat (`CombatBanner`) affichée sur les fiches personnage.
- Complète FR-session-combat-navigation (modèle de visibilité joueur) sans en modifier les règles de filtrage ou de masquage.

**Requirements**:

- Lorsqu'un combattant apparaît pour la première fois dans la liste visible du joueur (transition `visible: false → true` ou ajout d'un nouveau combattant visible), un halo vert animé (`ring-2 ring-green/60 animate-pulse`) doit être appliqué à l'élément visuel correspondant pendant exactement **3 secondes**, puis disparaître.
- Le halo utilise exclusivement le token `--green` du projet (FR-frontend-design). Aucune couleur hardcodée n'est autorisée.
- La révélation ne doit pas être signalée par la couleur seule : une région `aria-live="polite"` doit annoncer le nom du combattant nouvellement révélé aux lecteurs d'écran.
- La détection de transition est réalisée côté client par comparaison des IDs de lignes visibles entre les rendus successifs (hook dédié `useNewlyRevealedRows`).
- Le halo s'applique au conteneur de la ligne dans le tracker, et au chip du carrousel dans la CombatBanner. C'est la seule exception à la règle « fond seulement, sans anneau » des lignes du tracker (FR-combat-initiative-tracker, Tracker Table Layout).
- Un combattant révélé plusieurs fois (masqué puis révélé à nouveau) doit déclencher le halo à chaque nouvelle révélation.

**Prohibitions**:

- Afficher le halo en mode MJ.
- Utiliser une couleur non issue du système de tokens du projet.
- Conserver le halo au-delà de 3 secondes (pas d'état persistant).
- Signaler la révélation par la couleur seule sans texte accessible.
- Déclencher le halo au rechargement de page sur des lignes déjà présentes (uniquement sur les nouvelles apparitions pendant la session active).

**Tests**:

- Le halo vert apparaît sur la ligne tracker d'un combattant passant de `visible: false` à `visible: true` en mode joueur.
- Le halo vert apparaît sur le chip du carrousel CombatBanner dans les mêmes conditions.
- Le halo disparaît après 3 secondes.
- Le halo ne s'affiche pas en mode MJ.
- Une annonce `aria-live` est émise lors de la révélation.
- Le rechargement de page ne déclenche pas le halo sur des lignes déjà visibles.
- Un combattant masqué puis révélé à nouveau déclenche le halo une deuxième fois.

**References**:

- `services/web/client/src/hooks/useNewlyRevealedRows.ts` (hook dédié)
- `services/web/client/src/components/initiativeTracker/InitiativeTrackerRow.tsx`
- `services/web/client/src/components/initiativeTracker/InitiativeTrackerTable.tsx`
- `services/web/client/src/components/character/CombatBanner.tsx`

---

## FR-codex-search-filters: Codex Search Filters

**Rule**: Codex search dialogs (`CodexSpellSearchDialog`, `MonsterCodexDialog`) MUST expose server-side filters (spell level, school of magic, game system, entity type). Each filter applies through a Codex API query parameter and keeps its own requirements and tests below.

### Codex Spell Search — Level Filter (formerly FR-codex-spell-level-filter)

**Rule**: The Codex spell search dialog (`CodexSpellSearchDialog`) MUST allow filtering search results by a single D&D 5e spell level (0–9). The filter MUST be applied server-side via the Codex `/spells` API `level` query parameter.

**Scope**:

- Complements the existing name, language, and class filters in the Codex spell search dialog.
- Applies only to spell search from the character magic tab; does not change monster Codex search.

**Behavior**:

- Users MUST be able to select at most one spell level (0 = cantrips through 9), or leave the filter unset for all levels.
- When no level is selected, all levels are returned (no `level` param sent).
- When a level is selected, it MUST be forwarded to the API as a single numeric `level` query parameter (0–9).
- Changing the level filter MUST reset pagination to page 1 and trigger a debounced search, consistent with other filters.
- Opening the dialog MUST reset the level filter to “all levels”.
- Level labels in the filter UI MUST reuse existing magic-tab i18n keys (`cantrips` for level 0, `spellLevel` for levels 1–9).

**Accessibility (FR-frontend-design)**:

- The level filter control MUST expose an accessible name (`aria-label`) equivalent to the class filter pattern.
- The level filter control MUST use the same single-select `Select` pattern as the language filter, with an accessible label.

**Prohibitions**:

- Client-side-only level filtering when the API supports the `level` param (pagination would be incorrect).
- Hardcoded level labels bypassing i18n.
- Sending invalid level values (outside 0–9).

**Tests**:

- `CodexService.searchSpells` forwards a selected level to `/spells` as a numeric query param.
- `CodexService.searchSpells` omits `level` when the filter is unset.
- API error propagation unchanged.

**References**:

- `services/web/client/src/components/character/tabContents/magic/CodexSpellSearchDialog.tsx`
- `services/web/client/src/services/CodexService.ts`
- `services/web/client/src/services/__tests__/CodexService.searchSpells.test.ts`

### Codex Spell Search — School Filter (formerly FR-codex-spell-school-filter)

**Rule**: The Codex spell search dialog (`CodexSpellSearchDialog`) MUST allow filtering search results by one or more D&D 5e schools of magic. The filter MUST be applied server-side via the Codex `/spells` API `schools` query parameter (canonical slugs).

**Scope**:

- Complements the existing name, language, class, and level filters in the Codex spell search dialog.
- Applies only to spell search from the character magic tab; does not change monster Codex search.

**Behavior**:

- Users MUST be able to select zero or more spell schools (canonical slugs: `abjuration`, `conjuration`, `divination`, `enchantment`, `evocation`, `illusion`, `necromancy`, `transmutation`), or leave the filter unset for all schools.
- When no school is selected, all schools are returned (no `schools` param sent).
- When one or more schools are selected, they MUST be forwarded to the API as repeated `schools` query params (lowercase slugs).
- Changing the school filter MUST reset pagination to page 1 and trigger a debounced search, consistent with other filters.
- Opening the dialog MUST reset the school filter to “all schools”.
- School labels in the filter UI MUST use i18n keys under `characterDetail.magic.spellSchools`.
- Preview and list rows MUST display the school label resolved from the Codex translation (`string` or populated `{ name }` object).

**Accessibility (FR-frontend-design)**:

- The school filter control MUST expose an accessible name (`aria-label`) equivalent to the class filter pattern.
- The school filter control MUST use the same multi-select `DropdownMenu` checkbox pattern as the class filter.

**Prohibitions**:

- Client-side-only school filtering when the API supports the `schools` param (pagination would be incorrect).
- Hardcoded school labels bypassing i18n in the filter UI.
- Sending invalid school slugs (outside the canonical list).

**Tests**:

- `CodexService.searchSpells` forwards selected schools to `/spells` as slug query params.
- `CodexService.searchSpells` omits `schools` when the filter is unset.
- `resolveCodexSpellSchoolLabel` resolves string and object school values.
- API error propagation unchanged.

**References**:

- `services/web/client/src/components/character/tabContents/magic/CodexSpellSearchDialog.tsx`
- `services/web/client/src/constants/spellSchools.ts`
- `services/web/client/src/services/CodexService.ts`
- `services/web/client/src/utils/codexSpellSchool.utils.ts`
- `services/web/client/src/services/__tests__/CodexService.searchSpells.test.ts`

### Codex Search — Game System Filter (formerly FR-codex-game-system-filter)

**Rule**: Codex search dialogs for spells (`CodexSpellSearchDialog`) and monsters (`MonsterCodexDialog`) MUST allow filtering results by game system. The filter MUST be applied server-side via the Codex API `gameSystem` query parameter.

**Scope**:

- Complements existing name and language filters (and spell-specific class, level, school filters).
- Aligns with Codex API `FR-api-game-system` (`GET /spells`, `GET /monsters`).

**Behavior**:

- Users MUST be able to select at most one game system, or leave the filter unset for all systems.
- When no game system is selected, all systems are returned (no `gameSystem` param sent).
- When a game system is selected, it MUST be forwarded to the API as `gameSystem` (canonical enum value, e.g. `DND_5E`).
- Changing the game system filter MUST reset pagination to page 1 and trigger a debounced search, consistent with other filters.
- Opening either dialog MUST reset the game system filter: when `GAME_SYSTEMS` contains exactly one entry, to that sole value (preselected); otherwise to “all systems” (unset).
- When `GAME_SYSTEMS` contains exactly one entry, the game system filter control MUST remain visible with that sole value preselected and MUST be disabled (non-interactive); the sole system MUST still be applied to API requests.
- Filter labels MUST use i18n keys under `gameSystemFilter` in each dialog namespace.
- Supported values MUST come from `GAME_SYSTEMS` in `constants/gameSystems.ts` (extensible enum).

**Accessibility (FR-frontend-design)**:

- The game system filter control MUST expose an accessible name (`aria-label`) equivalent to other Codex filter controls.
- When only one game system is supported, the control MUST be disabled and expose that state to assistive technologies.
- The spell dialog MUST use the same single-select `Select` pattern as the level filter.

**Prohibitions**:

- Client-side-only game system filtering when the API supports the `gameSystem` param.
- Hardcoded game system labels bypassing i18n.
- Sending values outside the `GAME_SYSTEMS` enum.

**Tests**:

- `CodexService.searchSpells` forwards a selected game system to `/spells`.
- `CodexService.searchMonsters` forwards a selected game system to `/monsters`.
- Both methods omit `gameSystem` when the filter is unset.
- `getDefaultCodexGameSystemFilter` returns the sole system when `GAME_SYSTEMS.length === 1`, otherwise `null`.

**References**:

- `services/web/client/src/components/character/tabContents/magic/CodexSpellSearchDialog.tsx`
- `services/web/client/src/components/character/MonsterCodexDialog.tsx`
- `services/web/client/src/services/CodexService.ts`
- `services/web/client/src/constants/gameSystems.ts`
- `services/web/client/src/services/__tests__/CodexService.searchSpells.test.ts`

### Codex NPC Search — Monster and Player Filter (formerly FR-codex-npc-search-entity-type)

**Rule**: The community library search dialog (`MonsterCodexDialog`) MUST allow searching Codex monsters (`GET /monsters`) and premade player characters (`GET /players`), with a single-select entity-type filter. Confirming a result MUST preserve kind: monster → NPC create form, premade player → Player create form. Kind transformation is forbidden.

**Scope**:

- Complements FR-codex-search-filters (game system and language filters) and FR-player-space-codex-character-creation (Player-space create entry).
- Applies to community-library character creation (`npcs-codex` / Codex create flows) in campaign groups and in Player space.
- Kind is preserved: a Codex monster becomes an NPC draft; a Codex premade player becomes a Player draft. There is no kind transformation.

**Behavior**:

- Users MUST be able to filter results by: monsters only, players only, or both (default: both).
- When **both** is selected, the client MUST query `/monsters` and `/players` in parallel with the same pagination, language, name, and game-system parameters, then merge results (monsters first, then players).
- When only one type is selected, only the corresponding Codex endpoint is called.
- Changing the entity-type filter MUST reset pagination to page 1 and trigger a debounced search, consistent with other filters.
- Opening the dialog MUST reset the entity-type filter to **both**.
- List rows for monsters keep CR and creature type; list rows for players show level and race (or class list fallback).
- Preview and validation MUST work for both kinds.
- Confirming a **monster** MUST continue to the NPC create form with an NPC-shaped draft (`convertToChariotNPC`).
- Confirming a **premade player** MUST continue to the Player create form with a Player-shaped draft. The mapping MUST keep Player fields (class, progression, player profile, player actions). It MUST NOT rewrite the entry as an NPC (`convertCodexPlayerToChariotNPC` is prohibited for this create flow).
- Filter labels MUST use i18n keys under `entityTypeFilter` in `monsterCodexDialog`.

**Accessibility (FR-frontend-design)**:

- The entity-type filter control MUST expose an accessible name (`aria-label`) equivalent to other Codex filter controls.

**Prohibitions**:

- Client-side-only entity-type filtering when the Codex API exposes separate `/monsters` and `/players` endpoints.
- Hardcoded entity-type labels bypassing i18n.
- Transforming a Codex premade player into an NPC (or a Codex monster into a Player) during community-library creation.
- Sending a Codex player draft into the NPC create form, or a Codex monster draft into the Player create form.

**Tests**:

- `CodexService.searchPlayers` forwards name, lang, pagination, and optional `gameSystem`.
- Confirming a Codex monster opens the NPC create form with an NPC draft.
- Confirming a Codex premade player opens the Player create form with a Player draft (`kind: player` fields present; NPC-only fields such as challenge rating MUST NOT be invented as the character kind).
- Edge: `searchPlayers` omits `gameSystem` when unset.

### Codex Spell Search — Multi-Selection Queue

**Rule**: When `CodexSpellSearchDialog` is used for spell import (`browseOnly === false`), the dialog MUST allow queueing multiple spells before a single batch import.

**Behavior**:

- The preview MUST offer **« Sélectionner ce sort »** to add or remove the currently previewed spell in a selection queue (key `${spellId}:${lang}`).
- When the queue is non-empty, the footer MUST show the queue count, a queue list with per-entry removal, and **« Ajouter la sélection ({count}) »** which calls `onSpellSelected` once per queued spell then closes the dialog.
- The queue list MUST open as a floating panel above the footer count trigger, closed by default, so the footer height does not grow with the queue. Entries are separated by a divider and removed with the shared trash button.
- The queue list MUST show the most recently added spell first (last added on top, first added at the bottom). This is display order only: batch import keeps the order in which spells were added.
- When the queue is empty, **« Utiliser ce sort »** / **« Ajouter ce sort »** MUST import only the previewed spell (unchanged single-spell flow).
- Queued rows in the results list MUST show a visible queued indicator (not color alone).
- Results MUST use the same keyboard-selectable result row as the Codex character search (`CodexResultRow`), so selected and queued states look identical in both dialogs.
- `browseOnly` mode MUST NOT expose queue or import actions.

**Tests**:

- Nominal: queue two spells, batch add invokes `onSpellSelected` twice and closes.
- Edge: removing the last queued entry leaves single-spell footer actions only.
- Edge: queueing A then B lists B above A in the queue panel, while batch import still calls `onSpellSelected` for A then B.
- Guard: session browse (`browseOnly`) renders no selection controls.

**References**:

- `services/web/client/src/components/character/tabContents/magic/CodexSpellSearchDialog.tsx`
- `services/web/client/src/lib/codexSpellQueue.ts`

### Codex Character Search — Multi-Selection Queue

**Rule**: When `MonsterCodexDialog` is used for community-library character import (`browseOnly === false`), the dialog MUST allow queueing multiple Codex monsters and/or premade players before batch creation.

**Behavior**:

- Same interaction pattern as the Codex spell multi-selection queue: **« Sélectionner ce personnage »**, queue list, **« Ajouter la sélection ({count}) »**, queued row affordance.
- The queue list MUST open as a floating panel above the footer count trigger, closed by default, so the footer height does not grow with the queue.
- The queue list MUST show the most recently added entry first (last added on top, first added at the bottom). This is display order only: batch creation keeps the order in which entries were added.
- Queue keys MUST use the existing `kind:id:lang` selection key; each entry MUST resolve to a kind-preserving `CodexCreateSelection` (monster → NPC, premade player → Player).
- **Single entry, empty queue**: **« Utiliser ce personnage »** MUST keep the current flow (draft in store → create form).
- **Non-empty queue**: **« Ajouter la sélection »** MUST create every queued character **directly via the character create API** with the same default mapping as the Codex-prefilled create form (`groups` for the current campaign group when applicable, `[]` in Player space, `linkedPlayerId` when in the Companions create-linked flow), then close the dialog **without** opening intermediate create forms.
- Mixed NPC and Player entries in one batch MUST be allowed when the entity-type filter allows both.
- **Quantity** (decision 2026-12-10, #1537): each queued **monster** entry MUST expose a quantity (integer, 1 to 20, default 1) in the queue list. Batch creation creates that many NPCs from the entry, in queue order. When the quantity is above 1, the copies are numbered after the Codex name (« Gobelin 1 », « Gobelin 2 », …); with 1 the name is unchanged. Premade player entries have no quantity (always 1). The footer count and **« Ajouter la sélection ({count}) »** count characters to create (sum of quantities), not queue entries. Out-of-range input is clamped to 1–20.
- `browseOnly` (in-session GM library, FR-session-gm-codex-library) MUST NOT expose the queue or batch create.

**Accessibility (FR-frontend-design)**:

- Queue toggle buttons MUST expose `aria-pressed` and accessible names; the queue count MUST use `aria-live="polite"`.

**Tests**:

- Nominal: queue two entries (NPC + PJ), batch creates two characters and navigates away from the codex route without opening create forms.
- Nominal: Companions create-linked batch sets `linkedPlayerId` on every created NPC.
- Edge: campaign group batch assigns `groups` to the active group id.
- Edge: queueing A then B lists B above A in the queue panel, while batch creation still creates A then B.
- Guard: `browseOnly` shows validate disabled / no queue controls.
- Quantity — nominal: a goblin queued with quantity 3 creates « Gobelin 1 », « Gobelin 2 », « Gobelin 3 » and the button reads 3.
- Quantity — edge: quantity 1 keeps the plain Codex name; a premade player shows no quantity control; typing 50 is clamped to 20.
- Quantity — failure: one creation failing among N does not stop the others (settled batch).

**References**:

- `services/web/client/src/components/character/MonsterCodexDialog.tsx`
- `services/web/client/src/components/character/CreateCharacterFromCodexView.tsx`
- `services/web/client/src/lib/codexCharacterQueue.ts`
- `services/web/client/src/lib/codexBatchCharacterCreate.ts`

---

## FR-release-notes: Release Notes and New Version Detection

**Rule**: The application must notify authenticated users of new features on each update via a non-blocking modal displaying version notes in their language. Users must also be able to consult the version history at any time from their profile page.

**Requirements**:

**Release Note Content**:

- Release notes are stored as static versioned files in `services/web/client/src/data/release-notes/`.
- Each version file exports a `ReleaseNote` object with: `version` (semver string), `date` (ISO date), and `translations` (record keyed by `SupportedLocale`).
- Each translation contains a `title` and an array of `highlights` (icon + user-friendly text).
- Release notes are public text: they are also shown in the public home page « What's new » viewer and date the sitemap `lastmod` of the pages that describe the app (**FR-public-site**), so they MUST stay user-facing and free of internal details.
- Highlights MUST be written in plain user-facing language, NOT as raw changelog entries.
- `fr`, `en` and `es` MUST be present in every `ReleaseNote`. The other supported locales (**FR-profile-language-preference**) MUST be present in every release note published after their introduction (#1631); an older note without them is shown in English.
- `CURRENT_APP_VERSION` is exported from `src/data/release-notes/index.ts` and must be bumped alongside `package.json` on each release.

**Version Seen Tracking**:

- A dedicated Redux slice `releaseNotes` (persisted per user via `makePersistConfig`) stores `lastSeenVersion: string | null`.
- The action `markVersionSeen(version)` updates the stored version.
- The `releaseNotes` key is included in the Redux persist whitelist.

**Auto-Detection Modal**:

- `ReleaseNotesProvider` (client component mounted in `app/[locale]/layout.tsx`) checks on mount whether `authenticated === true && !loading && lastSeenVersion !== CURRENT_APP_VERSION`.
- If the condition is met, the `ReleaseNotesModal` is opened automatically.
- On close (button or Escape), `markVersionSeen(CURRENT_APP_VERSION)` is dispatched; the modal does not reappear for that version.
- The modal displays the current version's notes by default.
- A `Select` allows navigating to previous versions without closing the modal.
- Version navigation is responsive: below `sm` (<640px) the `Select` sits above the notes and the notes take the full modal width; from `sm` the versions are listed in a side navigation (`nav`) whose active entry carries `aria-current="true"`. Both expose every version of `ALL_RELEASE_NOTES` and behave identically (no close, no `markVersionSeen`).
- The "current" badge marks `CURRENT_APP_VERSION` inside the version navigation itself (side navigation entry from `sm`, `Select` option and its trigger value below `sm`), not in the note header.
- The note header (title, date or version picker) stays pinned and only the highlights scroll (no nested scroll area capped below the viewport) and no text or control escapes the modal (`docs/design.md` §6.4).
- The locale is derived from the URL pathname prefix.

**Profile Page Entry Point**:

- The profile page exposes a "Voir les nouveautés" button (localized) that opens the same `ReleaseNotesModal`.
- When opened from the profile page, closing does NOT dispatch `markVersionSeen` (`readOnly={true}`).
- A checkbox « Ne plus afficher les nouveautés automatiquement à la connexion » (own `aria-label`) mutes the auto-detection modal for the signed-in account: checked, `ReleaseNotesProvider` never opens the modal automatically, even for an unseen version; unchecked, the auto-detection applies again. The choice is stored per account in client storage (`chariot_release_notes_muted_<userId>`), not on the user record; the profile button keeps opening the notes either way.

**Accessibility Requirements (FR-frontend-design)**:

- `DialogContent` includes `aria-describedby` pointing to the notes description region.
- The version `Select` has an `aria-label`.
- Highlight icons are `aria-hidden="true"`; text carries the semantic content.
- Focus trap behavior is inherited from Shadcn `Dialog`.
- Keyboard: Escape closes and marks version seen; Tab navigates to the close button and version selector.

**Prohibitions**:

- Storing release note content in i18n message files (content lives in data files).
- Showing the modal to unauthenticated users.
- Re-showing the modal for an already-seen version.
- Dispatching `markVersionSeen` when the modal is opened in `readOnly` mode (profile page).
- Hardcoding the current version anywhere other than `src/data/release-notes/index.ts`.

**Tests**:

- `releaseNotesSlice`: `markVersionSeen` updates `lastSeenVersion`; initial state is `null`.
- `ReleaseNotesProvider`: does not open modal when `lastSeenVersion === CURRENT_APP_VERSION`.
- `ReleaseNotesProvider`: opens modal when authenticated and version unseen.
- `ReleaseNotesProvider`: does not open modal when unauthenticated.
- `ReleaseNotesModal`: dispatches `markVersionSeen` on close when `readOnly={false}`.
- `ReleaseNotesModal`: does NOT dispatch `markVersionSeen` on close when `readOnly={true}`.
- `ReleaseNotesModal`: Select renders all versions from `ALL_RELEASE_NOTES`.
- `ReleaseNotesModal`: switching Select updates displayed content without closing.
- `ReleaseNotesModal`: mobile `Select` defaults to `CURRENT_APP_VERSION`; side navigation marks only the selected version with `aria-current`; an unknown selected version falls back to the latest note.
- `getReleaseNoteByVersion`: returns correct note for known version; returns `undefined` for unknown.
- E2E (`tools/e2e/scenarios/profil/profil.spec.ts`): the profile button opens the notes and closing does not write the seen version; on a first login the modal opens automatically; once « Ne plus afficher » is checked an unseen version does not reopen it, and unchecking it brings the automatic opening back; `Chariot vX.Y.Z` shows in the Preferences section when the version is exposed

**References**:

- `services/web/client/src/data/release-notes/` (version data files)
- `services/web/client/src/store/slices/releaseNotesSlice.ts`
- `services/web/client/src/store/index.ts` (persist whitelist)
- `services/web/client/src/components/dialogs/ReleaseNotesModal.tsx`
- `services/web/client/src/components/ReleaseNotesProvider.tsx`
- `services/web/client/src/app/[locale]/layout.tsx` (provider mount)
- `services/web/client/src/app/[locale]/profile/page.tsx` (profile entry point)
- `services/web/client/src/messages/{locale}.json` (releaseNotes i18n keys)

### Application Version Display (formerly FR-app-version-display)

**Rule**: Chariot application version MUST appear in the Profile Preferences section near the release-notes entry point, and MUST NOT appear in the sidebar.

**Requirements**:

- Source: `process.env.NEXT_PUBLIC_APP_VERSION`
- Conditional display: only when the environment variable is defined and non-empty
- Format: `Chariot v{version}`
- Style: discreet (small text, reduced opacity), consistent with existing secondary metadata
- Position: within `ProfilePreferencesSection`, in the release-notes block

**Prohibitions**:

- Display version in the sidebar or global layout
- Display version when `NEXT_PUBLIC_APP_VERSION` is undefined

**Tests**:

- Nominal: `ProfilePreferencesSection` shows `Chariot v{x}` when `NEXT_PUBLIC_APP_VERSION` is set
- Edge: `ProfilePreferencesSection` hides version when the variable is absent
- Regression: `Sidebar/index.tsx` has no application version reference

**References**:

- `services/web/client/src/components/profile/ProfilePreferencesSection.tsx`
- `services/web/client/src/components/layout/Sidebar/index.tsx`
- `services/web/client/src/components/layout/Sidebar/__tests__/SidebarFooterVersion.test.ts`
- `services/web/client/src/components/profile/__tests__/ProfilePreferencesSection.test.tsx`

---

## FR-measurement-units: Measurement Units Preference and Distance Conversion

**Rule**: Each user has a preferred measurement unit (`metric` by default, or `imperial`) and every distance displayed or entered in the application MUST follow it, while values stay stored in feet.

### Unité de mesure préférée (formerly FR-preferred-measurement-unit)

**Rule**: Each user can choose a preferred measurement unit (`metric` or `imperial`) stored in their profile. The default value is `metric`.

**Requirements**:

- `preferredMeasurementUnit` field on the user model, accepting values `metric` or `imperial`
- Editable from the profile page, Preferences section, alongside the language preference
- Change is saved immediately (same pattern as `preferredLocale`)
- Exposed in all user DTOs (`UpdateUserProfileDto`, `UserInfoDto`) and the frontend `User` / `UpdateUserDto` types
- The stored preference is available globally for any future display formatting of size/weight values
- **Show both units** (`showBothUnits`, boolean, default `false`): a checkbox « Afficher les deux unités » in the same Preferences section, with an info tooltip, saved immediately via `PUT /user/me` (same pattern); when enabled, distances also show the secondary unit next to the preferred one (`useDistanceUnit`). The checkbox is disabled while saving; an API error shows the `editProfile.errorMessage` toast and leaves the stored value unchanged

**Prohibitions**:

- Applying conversion logic or display formatting in this ticket — only the preference storage and UI control are in scope here

**Tests**:

- Nominal: selecting `imperial` calls `updateCurrentUser` with `preferredMeasurementUnit: 'imperial'` and dispatches `updateUser`
- Edge: selecting the already-active unit does nothing (no API call)
- Failure: API error shows an error toast and does not change the stored preference
- E2E (`tools/e2e/scenarios/profil/profil.spec.ts`): choosing `imperial` (keyboard-opened select) sends `{ preferredMeasurementUnit: "imperial" }` and survives a reload; choosing the active unit sends nothing; a failing `PUT` shows the error toast and keeps « Mètres »; checking then unchecking « Afficher les deux unités » sends `showBothUnits` `true` / `false`, each surviving a reload; a failing `PUT` shows the error toast and leaves the box unchecked

**References**:

- `services/adventure/api/src/resources/user/schemas/user.schema.ts`
- `services/adventure/api/src/resources/user/dto/update-user-profile.dto.ts`
- `services/adventure/api/src/resources/user/dto/sub/user-info.dto.ts`
- `services/web/client/src/types/user.ts`
- `services/web/client/src/components/profile/ProfileMeasurementUnitSelect.tsx`
- `services/web/client/src/components/profile/ProfileMeasurementUnitSelectImmediate.tsx`

### Conversion et affichage des unités de distance (formerly FR-distance-unit-conversion)

**Rule**: All distance values displayed in the application (speed, senses, action range, spell range) must respect the user's `preferredMeasurementUnit`. Values are always stored in **feet** in the database. Display and input use the unit chosen in the user's profile.

**Conversion rate**: 5 ft = 1.5 m (factor 0.3 exact — i.e. 1 ft = 0.3 m).

**Requirements**:

- All numeric distance values (speed fields, sense ranges) stored in the DB remain in feet.
- On display, values are converted to meters when `preferredMeasurementUnit === 'metric'`, left as-is for `'imperial'`.
- Metric display rounds to 1 decimal place (e.g. 30 ft → 9 m, 5 ft → 1.5 m).
- In edit forms, speed and sense range inputs show the value in the user's preferred unit; on submit, the value is converted back to feet before sending to the API.
- String-based range fields (`action.range`, `spell.range`) stored as free-text (e.g. "30 ft.", "60/120 ft.", "Self") are parsed and converted for display only — the raw string is never altered in the DB.
- Non-numeric range strings ("Touch", "Self", "Sight", "Unlimited") pass through unchanged.
- The unit abbreviation shown next to values must match the locale and unit: "ft" / "pi" for imperial, "m" for metric.
- A shared utility (`utils/unit.utils.ts`) and hook (`hooks/useDistanceUnit.ts`) are used for all conversions and unit label retrieval.

**Prohibitions**:

- Storing metric values in the database.
- Applying conversion in server-side code — conversion is frontend-only display logic.
- Hardcoding "ft" labels in display components; always use the unit-aware label from the hook.

**Tests**:

- Nominal: `feetToMeters(30)` returns `9`, `feetToMeters(5)` returns `1.5`.
- Nominal: `metersToFeet(9)` returns `30`.
- Nominal: `convertRangeString("30 ft.", "metric")` returns `"9 m"`.
- Edge: `convertRangeString("60/120 ft.", "metric")` returns `"18/36 m"`.
- Edge: `convertRangeString("Touch", "metric")` returns `"Touch"` (unchanged).
- Edge: `convertRangeString("Self (10-foot cone)", "metric")` converts the numeric part.
- Edge: `feetToMeters(0)` returns `0`.

**References**:

- `services/web/client/src/utils/unit.utils.ts`
- `services/web/client/src/hooks/useDistanceUnit.ts`
- `services/web/client/src/components/character/tabContents/shared/Statistics.tsx`
- `services/web/client/src/components/character/tabContents/shared/NpcStatistics.tsx`
- `services/web/client/src/components/character/tabContents/general/shared/SensesSection.tsx`
- `services/web/client/src/components/character/tabContents/battle/shared/ActionSection.tsx`
- `services/web/client/src/components/character/tabContents/magic/SpellDisplay.tsx`

---

## FR-sidebar-context-actions: Sidebar Context Actions and Touch Alternatives

**Rule**: Sidebar list items that support secondary actions (edit, delete, move, archive) MUST expose those actions via right-click context menu on desktop and via an equivalent touch-accessible interaction on tablet and mobile. Confirmation dialogs triggered from these actions MUST support keyboard validation and cancellation.

**Scope**:

- Player mode: characters in **Mes personnages**
- GM mode: campaigns (environment selector), groups (active and archived), characters within groups (players and NPCs)

**Requirements**:

**Context menu actions (desktop — right-click)**:

| Entity | Actions |
| --- | --- |
| Character in group (player or NPC) | Move to another group, Edit, Delete |
| Character in **Mes personnages** | Edit, Delete (plus Duplicate / PDF per later rules; NPC link/unlink per FR-sidebar-npc-link) |
| Group | Edit (rename), Archive or Unarchive (section-dependent), Delete; active groups also expose **Repos long du groupe** (FR-character-long-rest) |
| Archives section header | Delete all archived groups (only when at least one archived group exists) |
| Campaign | Edit (rename), Delete |

- **Delete campaign** (decision 2026-11-20): when the deleted campaign is the one selected or displayed, the app MUST leave its URL and resolve the post-login destination (FR-post-auth-navigation) among the remaining campaigns. When it was the user's **last** campaign, the app MUST switch to the Player space (`contextMode = "player"`, no selected campaign), navigate to the Player space destination (FR-welcome-onboarding-fallbacks) with `router.replace`, and show the « space changed » info toast. Deleting another campaign MUST NOT change the current view.

- **Delete all archived groups** (archives section header) MUST open a confirmation dialog stating the number of groups to delete; on confirm, MUST permanently delete every archived group in the current campaign (full campaign archived list, not only the currently loaded sidebar page); MUST refresh sidebar group data once after completion; MUST redirect navigation when the user is viewing a deleted archived group (same rules as single group delete).

- **Edit character** MUST navigate to the character sheet with `?mode=edit` (existing CharacterDetailView behavior).
- **Move character** MUST open a dialog listing other groups (active and archived) in the current campaign; archived targets MUST be visually distinguishable in the list; moving MUST persist via the character `groups` API and refresh sidebar group data.
  - The target group MUST be chosen with a select (closed trigger with a chevron, list of groups, keyboard and screen-reader operable), never a free-text search field: opening it MUST NOT bring up the mobile keyboard (decision 2026-12-10, #1537).
  - The action MUST be offered for every character in a group, even when the campaign has no other group (decision 2026-12-10, #1537). The select MUST end with a **« Créer un groupe »** entry; choosing it (or having no other group) shows a group name field. Confirming creates an active group in the current campaign with that name, then moves the character into it. Name validation follows group creation (required, trimmed). If the group creation fails, nothing is moved and the dialog stays open with the error; if the move fails after the group was created, the new group is kept and the error is shown.
- **Delete** actions MUST open a confirmation dialog before irreversible deletion.
- A successful character deletion MUST show a success toast naming the character, for Players **and NPCs**, from the group list and from **Mes personnages** alike (decision 2026-12-10, #1537). A failed deletion shows no success toast.
- Destructive menu entries MUST use destructive styling consistent with existing sidebar patterns.

**Touch and mobile alternatives**:

- List rows in the sidebar (characters, groups) MUST expose the same action set via a **trailing overflow control** (e.g. `⋯` menu button) on mobile and tablet viewports (below the `lg` breakpoint, 1024px).
- The overflow menu MUST mirror context-menu order and semantics.
- Campaign items inside the environment dropdown MUST use the same overflow control pattern (swipe is prohibited in scrollable containers).
- Tapping the row still performs primary navigation; the overflow control MUST NOT block navigation.
- Desktop viewports (`lg` and above) MUST keep right-click context menu as the primary secondary-action entry point.

**GM space menu closing** (environment selector « Espace maître du jeu », decision 2026-12-02):

- Choosing a campaign (click, Enter, Space) MUST close the menu.
- Creating, editing or deleting a campaign from this menu MUST close the menu once the create / edit dialog or the delete confirmation is closed after success, including when the app then changes page or space (displayed campaign or last campaign deleted).
- Cancelling a dialog (Escape, Cancel) or a failed deletion MUST leave the menu usable (no stuck state; on failure the confirmation stays open so the GM can retry or cancel).
- After closing, the trigger MUST expose `aria-expanded="false"`, the rest of the page MUST no longer be hidden to assistive technologies (no leftover modal `aria-hidden`), and focus MUST land on a visible element (the trigger when it is still rendered).
- Applies on desktop and mobile (sidebar drawer), Chrome, Firefox and Safari.
- The trigger chevron follows the menu's own state only: down while closed, turned up while open, on every width (the open mobile drawer around it MUST NOT turn it).
- Tests: nominal (selection closes the menu), edge (deleting the displayed / last campaign closes it), failure (deletion error keeps the menu usable); chevron turned only by the trigger's own open state (guard against an open ancestor such as the mobile drawer).

**Truncated group names** (functional decision 2026-11-13):

- A group name is always shown on one line in the sidebar header (`truncate`), on every screen size, in the active and archived sections.
- The group header MUST NOT show the group name in a hover tooltip (decision 2026-11-13). No native `title` attribute on the header either: the "contains displayed sheet" indication (FR-sidebar-group-collapsed-active-indicator) is shown in the app tooltip (`TooltipContent`) on hover and keyboard focus, and only then.
- Touch and desktop: the full name is read in the group menus. The group context menu and overflow menu (`⋮`) MUST start with the full group name as a non-interactive menu label (wrapping on several lines, never truncated), followed by a separator, then the actions. Tapping the header still only expands/collapses the group (no tap tooltip on the header).
- This is the touch access to the full name required by FR-tooltip-accessibility; no extra `?` button on the header. When actions are disabled (active session), there is no menu and the full name stays available to screen readers only (truncation is visual).
- Screen readers read the full name from the DOM (truncation is visual only).

**Confirmation dialogs**:

- The dialog opens with the focus on the confirm button, so that **Enter** confirms at once. When another button has the focus (Cancel, close), **Enter** MUST activate that button and MUST NOT confirm (decision 2026-12-30, #1709). A held Enter key MUST NOT confirm.
- **Enter** MUST confirm the primary/destructive action when the focus is inside the dialog on no button and no text input.
- **Escape** MUST cancel/close the dialog unless a blocking operation is in progress.
- Applies to all sidebar-triggered delete confirmations and equivalent shared confirm dialog component.
- **Focus after a menu action** (decision 2026-12-10, #1537): when an action of the context menu or of the overflow menu opens a dialog, closing the menu MUST NOT move focus back to the row: the dialog keeps its initial focus (e.g. the « Nom du personnage » field of Duplicate, so Enter creates the copy). Closing the menu without choosing an action still returns focus to the row (or the overflow trigger).

**Accessibility**:

- Context menus and overflow menus MUST have accessible names (`aria-label`) aligned with FR-sidebar-navigation.
- Overflow trigger buttons MUST be keyboard-focusable and operable with Enter/Space.
- Focus indicators MUST remain visible (WCAG AA).

**Session constraints**:

- When sidebar actions are disabled during an active session (existing `disabledInSession` behavior), context menus and overflow controls MUST be disabled consistently.
- Exception (decision 2026-11-13, FR-character-long-rest): during an active session the group context menu and overflow control stay available for the GM with **only** the « Repos long du groupe » entry enabled; every other group and character action stays disabled.

**Prohibitions**:

- Desktop-only secondary actions without a touch/mobile equivalent.
- Silent destructive operations without confirmation.
- Divergent action sets between context menu and overflow menu for the same entity type.

**Tests**:

- Nominal: each entity type exposes expected actions via context menu.
- Touch: overflow menu reveals actions and triggers the same handler as context menu.
- Confirmation: Enter confirms on opening, Escape cancels on delete dialogs; with the focus on Cancel, Enter cancels (edge); a repeated Enter does nothing (guard).
- Edge: move character excludes current group; delete redirects when viewing deleted entity.
- Move — nominal: the target group is picked from a select (no text input rendered when closed or open).
- Move — edge: with a single group in the campaign, « Déplacer » is still offered; creating « Nouveau groupe » from the dialog creates the group and moves the character into it.
- Move — failure: group creation error keeps the dialog open and moves nothing.
- Delete toast — nominal: deleting an NPC shows the success toast with its name; failure: an API error shows no success toast.
- Focus after a menu action — nominal: right-click › Duplicate leaves focus in the name field and Enter creates the copy; edge: same from the overflow menu; guard: closing the menu with Escape returns focus to the row.
- Edge: deleting the selected campaign leaves its URL; deleting the last campaign switches to the Player space with the « space changed » toast; deleting another campaign keeps the current view.
- Failure: confirm dialog ignores Enter while `isDeleting` / async in progress.
- Truncated group names — nominal: a cut group name is shown in full as the first label of the group menu.
- Truncated group names — edge: hovering the header never shows the name; a collapsed group holding the displayed sheet shows the active indication in the app tooltip (no native `title`).
- Truncated group names — failure/guard: tapping the header still toggles the group; the menu title is not a menu item (not selectable).

**References**:

- `services/web/client/src/components/layout/Sidebar/` (sidebar components)
- `services/web/client/src/components/ui/context-menu.tsx`
- `services/web/client/src/components/character/CharacterDetailView.tsx` (`mode=edit`)
- `docs/design.md` (visual baseline)

---

## FR-character-duplicate: Duplication de personnage

**Règle** : Un utilisateur peut dupliquer un personnage (joueur ou PNJ) depuis le menu contextuel (clic droit bureau / bouton `…` mobile). La duplication ouvre une modale de confirmation avec un nom proposé et éditable, et deux variantes de création.

**Champ d'application** :
- **Espace joueur** (`CharactersWithoutGroupList`) : personnages joueurs sans groupe. La copie est créée sans groupe, appartenant au même utilisateur.
- **Espace MJ** (`GroupList`) : personnages dans un groupe de campagne. La copie est créée dans le même groupe par défaut (bouton « Créer ») ou dans un groupe au choix (bouton « Créer dans un autre groupe »).

**Modale de confirmation (`DuplicateCharacterDialog`)** :

- S'ouvre lorsque l'utilisateur sélectionne l'action « Dupliquer » dans le menu contextuel ou le menu overflow.
- Affiche un champ de texte prérempli avec le nom proposé : prochain suffixe libre `"<stem> 2"`, `"<stem> 3"`… où `<stem>` est le nom d’affichage source sans suffixe numérique final (ou simplement `"2"` / `"3"`… si le nom est vide). Le suffixe est choisi en vérifiant la liste visible uniquement (pas d’appel API). Exemple : source `test` avec `test 2` déjà présent → propose `test 3` ; source `test 2` → stem `test`, même logique.
- Champ count (entier 1–99, défaut 1) : chaque copie reçoit un nom séquentiel à partir de la valeur saisie (`test 2` + count 2 → `test 2`, `test 3` — jamais `test 2 2`).
- Le champ est éditable et autofocusé à l'ouverture.
- La validation par **Entrée** déclenche le bouton « Créer » (action primaire), sauf si le champ de texte est vide.
- **Escape** ferme la modale sans création.

**Deux boutons de confirmation** :

1. **Créer** (action primaire) : crée le personnage dans le groupe courant (espace MJ) ou sans groupe (espace joueur), puis ferme la modale. Redirige vers la fiche du personnage créé.
2. **Créer dans un autre groupe** (espace MJ uniquement) : crée le personnage dans le même groupe, puis ouvre immédiatement la `MoveCharacterDialog` sur le personnage nouvellement créé pour le déplacer. N'est pas disponible dans l'espace joueur.

**Compagnons liés (joueur uniquement)** : lorsque le personnage source est un **joueur** avec au moins un compagnon lié (`linkedPlayerId`), la modale MUST additionally offer the three outcomes defined in **FR-player-companion-choice** (liste des compagnons + choix explicite). Sans compagnon, la modale reste inchangée.

**Logique de duplication (côté client)** :

- Aucun nouvel endpoint backend n'est requis.
- Le frontend copie l'ensemble des champs du personnage source, à l'exclusion de : `_id`, `createdAt`, `updatedAt`, `deletedAt`.
- Le `firstname` du personnage copié est remplacé par la valeur saisie dans le champ de la modale ; `lastname` et `surname` sont préservés tels quels sauf si le nom proposé est une chaîne complète (auquel cas `lastname` est effacé).
- Pour un personnage joueur dupliqué dans l'espace MJ : le tableau `groups` conserve l'identifiant du groupe courant.
- Pour un personnage joueur dupliqué dans l'espace joueur : le tableau `groups` est `[]`.
- Appel : `CharacterService.createCharacter(type, payload)`.
- Toast de succès affichée après création (`characterActions.duplicate.success`).
- Toast d'erreur affichée en cas d'échec API (`characterActions.duplicate.error`).

**Accessibilité (FR-frontend-design)** :

- L'option « Dupliquer » est accessible au clavier dans le menu contextuel et le menu overflow.
- Le champ de nom dans la modale est associé à un `<label>` visible.
- Les deux boutons ont un accessible name distinct.
- Focus visible sur tous les éléments interactifs de la modale.
- Escape et Enter respectent les conventions de FR-sidebar-context-actions (Confirmation dialogs).

**Interdictions** :

- Modifier l'original lors de la duplication.
- Fermer la modale sans annuler lorsqu'une opération de création est en cours.
- Afficher « Créer dans un autre groupe » dans l'espace joueur (sans groupe).
- Lancer la création avec un nom vide.
- Nécessiter un nouvel endpoint backend.

**Tests** :

- Nominal : dupliquer un joueur sans groupe → nouveau personnage sans groupe, nom `"<nom> 2"`, toast succès, redirection vers la fiche.
- Nominal : dupliquer un PNJ dans un groupe → même groupe, nom `"<nom> 2"`, toast succès.
- Nominal : count = 2 avec nom proposé `"test 2"` → crée `test 2` et `test 3`.
- Nominal : source `test` alors que `test 2` existe déjà → propose `test 3`.
- Edge : nom vide dans la modale → bouton « Créer » désactivé.
- Edge : Escape ferme la modale sans déclencher de création.
- Edge : Enter dans le champ déclenche « Créer » (action primaire).
- « Créer dans un autre groupe » → crée le personnage puis ouvre `MoveCharacterDialog`.
- Failure : échec API → toast erreur, modale reste ouverte.
- Accessibilité : champ autofocusé, label visible, focus visible sur boutons.

**Références** :

- `services/web/client/src/components/layout/Sidebar/CharactersWithoutGroupList.tsx`
- `services/web/client/src/components/layout/Sidebar/GroupList.tsx`
- `services/web/client/src/components/dialogs/DuplicateCharacterDialog.tsx`
- `services/web/client/src/lib/duplicateName.ts`
- `services/web/client/src/services/CharacterService.ts`
- `services/web/client/src/components/dialogs/MoveCharacterDialog.tsx`

---

## FR-group-duplicate: Duplication de groupe

**Règle** : Un utilisateur peut dupliquer un groupe depuis le menu contextuel (clic droit / bouton `…`). La duplication ouvre une modale permettant de saisir un label et un nombre de copies (1–99). Chaque copie est un nouveau groupe dont le label est le nom saisi (suffixé ` 2`, ` 3`… si plusieurs copies), et dont les membres sont re-créés par duplication individuelle (même logique que FR-character-duplicate côté frontend : `CharacterService.createCharacter` sans `_id/createdAt/updatedAt/deletedAt/groups/createdBy`).

**Périmètre** :
- Groupes actifs uniquement (`GroupList`, section non-archivée). L'action de duplication n'apparaît pas en section archivée.
- Indisponible en session active (`actionsDisabled`).

**Modale (`DuplicateGroupDialog`)** :
- Champ label prérempli avec le prochain suffixe libre parmi les labels de groupes visibles (même logique stem/suffixe que FR-character-duplicate), éditable, autofocusé.
- Champ count (entier 1–99, défaut 1).
- Bouton **Créer** (action primaire) : déclenché aussi par **Enter** si label non vide.
- **Escape** ferme sans création.
- Bouton désactivé si label vide ou opération en cours.

**Comportement après création** :
- Les groupes sont créés séquentiellement. Les personnages de chaque groupe sont créés séquentiellement via `CharacterService.createCharacter`.
- Un seul toast de succès après la fin : `"N groupe(s) dupliqué(s) avec succès."`.
- Toast d'erreur unique en cas d'échec API.
- Mise à jour optimiste du store Redux via `addGroupToStore` pour chaque groupe créé.
- Redirection vers le premier groupe créé (`/{locale}/campaigns/{campaignId}/groups/{groupId}/characters/{firstCharId}` ou, si le groupe source est vide, le nouveau groupe vide ne déclenche pas de redirection par personnage).

**Logique de duplication (côté frontend)** :
- Aucun nouvel endpoint backend requis.
- Pour chaque copie `i` (0 à count−1) : label issu de `buildSequentialCopyNames(name, count)` — ex. name prérempli `"Gobelins 2"` et count 3 → `"Gobelins 2"`, `"Gobelins 3"`, `"Gobelins 4"` (jamais `"Gobelins 2 2"`).
- Créer le groupe via `GroupService.createGroup(campaignId, { label })`.
- Pour chaque personnage du groupe source : récupérer le détail via `CharacterService.getCharacterById`, exclure `_id, createdBy, deletedAt, groups`, et créer avec `groups: [newGroupId]`.
- Dispatch `addGroupToStore` avec le groupe créé (peuplé avec ses personnages) après chaque création complète.

**Accessibilité (FR-frontend-design)** :
- L'option « Dupliquer » est accessible au clavier dans le menu contextuel et le menu overflow des groupes.
- Champ label associé à un `<label>` visible, autofocusé à l'ouverture.
- Boutons avec accessible names distincts.
- Focus visible sur tous les éléments interactifs.
- Escape et Enter respectent les conventions de FR-sidebar-context-actions.

**Interdictions** :
- Afficher l'action « Dupliquer » sur les groupes archivés.
- Afficher l'action « Dupliquer » en session active.
- Créer avec un label vide.
- Modifier le groupe source.
- Nécessiter un nouvel endpoint backend.

**Tests** :
- Nominal : dupliquer un groupe avec 2 personnages → nouveau groupe avec 2 personnages re-créés, label `"<label> 2"`, toast succès, redirection vers premier personnage du nouveau groupe.
- Nominal : count = 3 → 3 groupes créés avec labels `"<label> 2"`, `"<label> 3"`, `"<label> 4"`.
- Edge : groupe source sans personnage → groupe vide créé, toast succès.
- Edge : label vide → bouton Créer désactivé.
- Edge : Escape ferme sans création.
- Edge : Enter déclenche Créer si label non vide.
- Failure : échec API → toast erreur, modale reste ouverte.
- `addGroupToStore` insère le groupe dans `activeGroups` sans doublon.
- L'action « Dupliquer » n'apparaît pas sur les groupes archivés.

**Références** :
- `services/web/client/src/components/layout/Sidebar/GroupList.tsx`
- `services/web/client/src/components/dialogs/DuplicateGroupDialog.tsx`
- `services/web/client/src/services/GroupService.ts`
- `services/web/client/src/services/CharacterService.ts`
- `services/web/client/src/store/slices/groupSlice.ts`

---

## FR-i18n-navigation: Navigation interne locale-aware

**Règle** : Toute navigation interne vers une page de l'application DOIT utiliser les utilitaires exportés par `@/i18n/navigation` (basés sur `createNavigation` de next-intl). L'usage de `window.location.href` pour la navigation interne est interdit.

**Exigences** :

- `useRouter`, `Link`, `usePathname` et `redirect` sont importés depuis `@/i18n/navigation`, jamais depuis `next/navigation` pour les navigations internes localisées.
- Les services (classes non-React) qui déclenchent une navigation DOIVENT retourner les données nécessaires (ex. : `{ campaignId, code }`) et laisser le composant appelant effectuer le `router.push` ou le dispatch Redux approprié (ex. : `openSessionLobby` pour le lobby session — voir FR-session-lobby-modal).
- Pour les liens externes (URL tiers) et les liens de protocole (`mailto:`, `tel:`), utiliser un élément `<a href>` natif rendu directement dans le JSX — jamais `window.location.href`.

**Interdictions** :

- `window.location.href = '/...'` pour toute navigation interne.
- Importer `useRouter` ou `Link` depuis `next/navigation` pour des routes localisées.
- Laisser la logique de navigation dans un service ou une classe utilitaire.

**Tests** :

- Nominal : la navigation vers une page localisée préfixe correctement la locale dans l'URL.
- Edge : un changement de locale préserve le chemin de la page courante.
- Failure : l'absence de locale dans le path ne provoque pas de redirection 404.

**Références** :
- `services/web/client/src/i18n/navigation.ts`
- `services/web/client/src/components/layout/Sidebar/ActionButton.tsx`
- `services/web/client/src/services/SessionService.ts`
- `services/web/client/src/components/profile/ProfileGdprActions.tsx`

---

## FR-sidebar-quick-links: Liens rapides configurables dans la sidebar

**Règle** : Le MJ et le joueur peuvent ajouter, consulter et supprimer des liens externes (liens rapides) dans leur sidebar respective. Chaque lien est rattaché soit à une campagne (visible dans l'espace MJ sous la campagne concernée), soit à aucune campagne (visible dans l'espace joueur). Les liens sont persistés côté backend et isolés par utilisateur.

### Structure d'un lien rapide

- `icon` : identifiant d'une icône parmi une liste prédéfinie côté frontend (string, non vide)
- `url` : URL externe valide (string, commence par `http://` ou `https://`)
- `label` : libellé visible (string, non vide, max 60 caractères)
- `campaignId` : identifiant MongoDB de la campagne associée, ou `null` pour l'espace joueur
- `visibleInAllCampaigns` : booléen, défaut `false` ; si `true`, le lien est aussi visible sous toutes les campagnes de l'espace MJ de l'utilisateur
- `visibleInPlayerSpace` : booléen, défaut `false` ; n'a d'effet que si `campaignId !== null` ; si `true`, le lien créé depuis une campagne est aussi visible dans l'espace joueur
- `createdBy` : `keycloakId` de l'utilisateur propriétaire (renseigné côté backend depuis le JWT)

### Backend (Adventure API)

- Nouvelle ressource `quick-link` dans `services/adventure/api/src/resources/quick-link/`
- Endpoints :
  - `POST /quick-links` : créer un lien (body : `icon`, `url`, `label`, `campaignId?`)
  - `GET /quick-links` : lister les liens de l'utilisateur authentifié (filtre optionnel : `?campaignId=<id>` ou `?scope=player`)
  - `PATCH /quick-links/:id` : modifier `icon`, `url` et/ou `label` d'un lien existant (body partiel) ; `campaignId` n'est pas modifiable après création
  - `DELETE /quick-links/:id` : supprimer un lien (le lien doit appartenir à l'utilisateur authentifié)
- `createdBy` est toujours issu de `request.user.keycloakId`, jamais du body
- Validation :
  - `url` doit être une URL valide (commence par `http://` ou `https://`)
  - `label` requis, non vide, max 60 caractères
  - `icon` requis, valeur parmi la liste prédéfinie acceptée par le backend
  - `campaignId` optionnel ; si fourni, doit être un ObjectId MongoDB valide
- Un utilisateur ne peut pas modifier ou supprimer les liens d'un autre utilisateur (403 si `createdBy` ne correspond pas)

### Frontend (Web Client)

- **Espace joueur** (`contextMode !== "gm"`) : affiche la section "Liens rapides" sous la liste des personnages, avec les liens dont `campaignId === null`
- **Espace MJ** (`contextMode === "gm"`) : affiche la section "Liens rapides" sous chaque campagne dans la sidebar, avec les liens dont `campaignId === campaign._id`
- **Sélection d'icône** : liste prédéfinie d'icônes Lucide présentée sous forme de grille dans le dialog de création ; l'utilisateur ne saisit pas de nom d'icône
- **Icônes prédéfinies** (liste non exhaustive, à affiner) : `Link`, `BookOpen`, `Map`, `Dice5`, `Scroll`, `Music`, `Globe`, `Youtube`, `Twitch`, `FileText`, `Image`, `Video`
- **Ajout** : bouton "+" ou "Ajouter un lien" dans la section, ouvre un dialog avec les champs label, url, et sélection d'icône
- **Modification** : action contextuelle "Modifier" (via `SidebarItemWithActions`) sur chaque lien, ouvre le dialog pré-rempli avec les valeurs existantes ; le bouton de validation affiche "Modifier" en mode édition
- **Suppression** : action contextuelle (via `SidebarItemWithActions`) sur chaque lien
- **Clic sur un lien** : ouvre l'URL dans un nouvel onglet (`target="_blank"`, `rel="noopener noreferrer"`)
- Les liens sont chargés via un hook dédié (`useQuickLinks`) qui appelle le backend
- Le state local est géré dans le hook (pas de Redux slice dédié pour les liens rapides)

### Visibilité multi-espaces et liens communs

- **Espace d'origine** : l'espace où le lien a été créé (la campagne `campaignId`, ou l'espace joueur si `campaignId === null`). Il reste immuable.
- **Dialog (création et modification)** : deux options sous forme de cases à cocher / switchs :
  - "Accessible depuis toutes mes campagnes" (`visibleInAllCampaigns`) — proposée dans tous les contextes ;
  - "Accessible depuis l'espace joueur" (`visibleInPlayerSpace`) — proposée uniquement quand l'espace d'origine est une campagne.
  - Les deux options sont décochées par défaut et modifiables après création (`PATCH`).
- **Visibilité** :
  - Sous une campagne X : liens dont `campaignId === X`, plus tous les liens `visibleInAllCampaigns === true` (quelle que soit leur origine).
  - Dans l'espace joueur : liens dont `campaignId === null`, plus les liens `visibleInPlayerSpace === true`.
  - Un lien n'apparaît jamais deux fois dans la même liste.
- **Lien commun** : un lien visible dans plus d'un espace (`visibleInAllCampaigns === true`, ou `campaignId !== null && visibleInPlayerSpace === true`). Les autres liens sont **propres** à leur espace.
- **Affichage** : dans la section "Liens rapides", les liens propres à l'espace courant sont affichés en haut, puis un séparateur titré « Liens communs » (lignes `--sidebar-border` de part et d'autre, info-bulle « Partagés avec d'autres espaces »), puis les liens communs. Le séparateur n'est affiché que si les deux groupes sont non vides. Le scroll interne (hauteur max) s'applique à l'ensemble des deux groupes.
- **Actions** : modifier / supprimer un lien commun depuis n'importe quel espace agit sur le lien unique (pas de copie) ; la confirmation de suppression d'un lien commun précise qu'il disparaîtra de tous les espaces où il est visible.
- **Backend** : `GET /quick-links?campaignId=<id>` et `?campaignId=null` renvoient l'union définie ci-dessus ; `POST` et `PATCH` acceptent `visibleInAllCampaigns?` et `visibleInPlayerSpace?` (booléens) ; `visibleInPlayerSpace` est forcé à `false` quand `campaignId === null`.
- **Données existantes** : les liens sans ces champs sont lus comme `false` (aucun changement de comportement).
- **Accessibilité** : chaque option a un label associé et est activable au clavier ; les deux groupes sont des listes distinctes avec un `aria-label` explicite ("Liens de cette campagne" / "Liens de l'espace joueur", "Liens communs") ; le séparateur est décoratif (`aria-hidden` ou `role="separator"`).

### Accessibilité

- Chaque lien externe possède un `aria-label` mentionnant qu'il s'ouvre dans un nouvel onglet
- La grille de sélection d'icônes est navigable au clavier (focus visible, activation par Enter/Space)
- Le bouton de suppression a un `aria-label` explicite

### Interdictions

- Accepter `createdBy` depuis le body de la requête
- Afficher les liens d'un autre utilisateur
- Permettre une URL sans protocole `http(s)`
- Laisser l'utilisateur saisir un nom d'icône Lucide en texte libre
- Ouvrir les liens dans le même onglet

### Tests

- **Nominal** : créer un lien avec `campaignId` → visible dans l'espace MJ sous la bonne campagne
- **Nominal** : créer un lien sans `campaignId` → visible dans l'espace joueur
- **Nominal** : modifier un lien → mises à jour visibles immédiatement dans la sidebar
- **Nominal** : supprimer un lien → disparaît de la sidebar
- **Edge** : URL sans `https://` → rejetée côté backend (400) et bloquée côté frontend (validation)
- **Edge** : label vide → bouton Créer désactivé côté frontend, rejeté côté backend (400)
- **Edge** : tentative de suppression d'un lien appartenant à un autre utilisateur → 403
- **Failure** : erreur réseau à la création → toast erreur, dialog reste ouvert
- **Nominal** : lien créé dans la campagne A avec "toutes mes campagnes" → visible sous A et B, dans le groupe "communs"
- **Nominal** : lien créé dans la campagne A avec "espace joueur" → visible sous A et dans l'espace joueur, groupe "communs" ; non visible sous B
- **Nominal** : liens propres et communs présents → propres en haut, séparateur, communs en bas
- **Edge** : un seul groupe non vide → pas de séparateur
- **Edge** : survol d'une case à cocher du dialog → curseur pointer (le label aussi)
- **Edge** : lien de l'espace joueur → l'option "espace joueur" n'est pas proposée ; `visibleInPlayerSpace: true` envoyé avec `campaignId` nul est ignoré (stocké `false`)
- **Edge** : décocher "toutes mes campagnes" sur un lien commun → il ne reste visible que dans son espace d'origine
- **Edge** : lien existant sans les nouveaux champs → traité comme propre à son espace
- **Failure** : `visibleInAllCampaigns` non booléen → 400

**Références** :
- `services/adventure/api/src/resources/quick-link/`
- `services/web/client/src/services/QuickLinkService.ts`
- `services/web/client/src/hooks/useQuickLinks.ts`
- `services/web/client/src/components/layout/Sidebar/QuickLinksList.tsx`
- `services/web/client/src/components/dialogs/AddQuickLinkDialog.tsx`
- `services/web/client/src/lib/quickLinkVisibility.ts`

---

### Collapse/expand de la section Liens rapides

**Règle** : La section "Liens rapides" dans la sidebar dispose d'un bouton toggle permettant de replier ou déplier la liste des liens.

### Comportement

- Le toggle est intégré à l'en-tête de section (clic sur le titre ou sur un chevron adjacent).
- Quand la section est **repliée**, seul l'en-tête reste visible (titre, icône, chevron). La liste des liens est masquée. Le bouton "+" d'ajout reste accessible.
- Quand la section est **dépliée** (état par défaut), la liste complète des liens est affichée.
- L'état collapsed/expanded est persisté en `localStorage` avec une clé distinguant le contexte (`gm` vs `player`) : `quicklinks-collapsed:gm` / `quicklinks-collapsed:player`.
- L'état persist aux rechargements de page.

### Accessibilité

- Le bouton toggle possède un `aria-label` dynamique : "Replier les liens rapides" (quand déplié) / "Déplier les liens rapides" (quand replié).
- Le chevron est animé (rotation 180°) pour indiquer visuellement l'état.
- La liste utilise `aria-hidden` ou est retirée du DOM quand repliée (pour éviter la navigation au clavier sur des éléments non visibles).

### Interdictions

- Masquer le bouton "+" en état replié.
- Oublier de persister l'état entre les rechargements.

### Tests

- **Nominal** : cliquer sur le toggle replie la section → la liste est masquée, le chevron pivote.
- **Nominal** : cliquer à nouveau déplie la section → la liste réapparaît.
- **Edge** : l'état replié survit à un rechargement de page (localStorage).
- **Edge** : en état replié, le bouton "+" reste cliquable et ouvre le dialog d'ajout.

**Références** :
- `services/web/client/src/components/layout/Sidebar/QuickLinksList.tsx`

---

### Hauteur maximale de la section Liens rapides

**Règle** : La liste des liens rapides est contrainte en hauteur pour ne jamais déformer ou agrandir la sidebar, quel que soit le nombre de liens ajoutés.

### Comportement

- La liste (`<ul>`) est limitée à une hauteur maximale équivalente à environ 5 liens visibles.
- Si le nombre de liens dépasse cette limite, un défilement interne (`overflow-y: auto`) s'active sur la liste uniquement.
- La sidebar elle-même ne scroll jamais à cause des liens rapides.
- La section en-tête (titre + chevron + bouton +) reste toujours visible au-dessus de la liste scrollable.

### Interdictions

- Laisser la liste s'étendre sans limite et pousser le footer ou le contenu de la sidebar.
- Appliquer le scroll sur la sidebar entière plutôt que sur la liste seule.

### Tests

- **Nominal** : avec ≤ 5 liens, pas de scrollbar visible.
- **Edge** : avec > 5 liens, la liste affiche une scrollbar interne et la sidebar garde sa hauteur.

**Références** :
- `services/web/client/src/components/layout/Sidebar/QuickLinksList.tsx`

---

## FR-session-lobby-modal: Session Lobby Modal

**Rule**: Session lobby interactions MUST open in a global modal dialog backed by ephemeral Redux state, instead of relying on a dedicated routed session page.

**Requirements**:

- `SessionLobbyDialog` is mounted at layout level and renders `SessionLobbyContent` when open
- Redux field `sessionLobbyOpen` controls visibility and MUST NOT be persisted
- Actions `openSessionLobby` and `closeSessionLobby` are the sole open/close contract
- Opening triggers include: session creation, join success, header logo click while in session, sidebar return-to-session, and reconnect flows that need lobby access
- When the session is launched and `expiresAt` is available, the lobby MUST display the remaining-time countdown (see FR-session-lobby-navigation)
- Legacy route `/{locale}/campaigns/{campaignId}/session/{code}` redirects to `/{locale}/welcome?join={code}`; join handling opens the lobby/join flow without requiring a dedicated page
- Non-React services that initiate lobby access MUST return session data (e.g. `{ campaignId, code }`) and let the calling component dispatch `openSessionLobby` (see FR-i18n-navigation)

**Prohibitions**:

- Persist `sessionLobbyOpen` across reloads
- Navigate internally with `window.location.href` to open the lobby
- Open the lobby from a service class without component-level Redux dispatch

### Leaving the session

- « Quitter la session » (player and GM, before and after launch) MUST open a confirmation dialog (`ConfirmLeaveSessionDialog`) instead of leaving immediately
- The dialog MUST explain the consequences: the user is disconnected and must rejoin to keep playing; for a player, their character is removed from the campaign groups. For the GM, leaving does NOT end the session (« Clôturer la session » stays a separate action)
- The dialog MUST offer **Annuler** (outline) and a **destructive** confirm button; Cancel, Escape and overlay click MUST close without leaving; the confirm button MUST be disabled while leaving
- Trigger layout: **player** → one solid destructive « Quitter la session » button; **GM** (where closing is available) → split button whose main part is « Clôturer la session » (solid destructive) and whose arrow opens a menu with « Quitter la session »; each action opens its own confirmation dialog. Where the GM cannot close (pre-launch wheel bar), the GM gets the same solid destructive leave button as a player
- **Rejoining after leaving**: while the session is still valid (not closed, not expired — 8 h after launch), a user who left MUST be able to come back:
  - **GM**: when an active session exists for the selected campaign (GM is its creator) and it is either **launched** (non-expired) or **joined by at least one player** (participant other than the GM), the sidebar action MUST read « Retour en session » (not « Lancer une session ») and bring the GM back into that session — whether the GM merely closed the lobby dialog or left it. An **empty lobby that was never launched** MUST show « Lancer une session »; the action reopens/reuses the existing lobby (server-side reuse, no duplicate session). A player who leaves is removed from the roster and no longer counts.
  - **Player, before launch**: rejoining with the session code follows the normal join flow (wheel deposit rules apply, FR-session-lobby-wheel-deposit).
  - **Player, after launch**: a former participant who explicitly left a launched session MUST be allowed to rejoin it with its code, without spending wheels again (the launch debit is not replayed). Users who never participated in that session MUST still be refused once it is launched (no new player mid-session). The join dialog MUST show a specific error for this refusal and SHOULD prefill the code of the last session the user left. While that last-left session is still active, the player's sidebar action MUST read « Retour en session » (opening the prefilled join dialog) instead of « Rejoindre la session ».
  - **Player leaving a lobby that was never launched**: the left session code MUST NOT be remembered (reset); the sidebar action reads « Rejoindre la session » with no prefilled code. A player who only closed the lobby dialog without leaving is still in the lobby and keeps « Retour en session ».
  - **Label**: the return action is worded « Retour en session » (EN « Back to Session ») so it fits the sidebar button without truncation.
  - **Color**: for a player, « Retour en session » uses the same green tone as « Rejoindre la session »; for the GM it keeps the yellow tone of « Lancer une session ».
  - **Lobby open**: while the lobby dialog is open (user in session), the sidebar action MUST show an indicative « in progress » state — label « Retour en session », role color, active ring distinct from keyboard focus, `aria-current="true"`. The regular label (e.g. « Lancer une session » for an empty lobby) comes back when the dialog closes.
- Accessibility: titled/described dialog, focus trapped and restored to the trigger, fully keyboard operable, red text contrast OK in light and dark themes

**Tests**:

- Nominal: `openSessionLobby` sets `sessionLobbyOpen` to `true`; `closeSessionLobby` resets it to `false`
- Nominal: player gets a single leave button; GM gets the close split button with leave in its menu; leave description mentions group removal only for a player
- Failure: leave confirm is blocked while a leave is in progress
- Nominal: GM out of session with a launched active session on the selected campaign sees « Retour en session »; without one, « Lancer une session »
- Edge: GM whose campaign session is an empty lobby (never launched, no player joined) sees « Lancer une session », after closing the dialog or leaving
- Edge: GM whose lobby (not launched) was joined by a player sees « Retour en session »
- Nominal: player « Retour en session » is green, GM's is yellow
- Nominal: lobby dialog open in session → « Retour en session » in active state; Guard: stale open flag out of session shows no indicator
- Edge: player leaving a never-launched lobby → left session code reset, « Rejoindre la session »
- Edge (reconnect): player leaves a launched session and rejoins it with its code → accepted, no wheel debit
- Failure: user who never participated cannot join a launched session (specific error shown)
- Edge: calling `openSessionLobby` twice remains idempotent (`true`)
- Edge: `selectSessionLobbyOpen` defaults to `false` when field is absent (rehydration safety)
- Failure: dialog does not render when `code` or `campaignId` is missing in Redux

**References**:

- `services/web/client/src/components/dialogs/SessionLobbyDialog.tsx`
- `services/web/client/src/components/dialogs/SessionLobbyDialogDynamic.tsx`
- `services/web/client/src/components/dialogs/SessionLobbyContent.tsx`
- `services/web/client/src/components/layout/SessionTimer.tsx`
- `services/web/client/src/store/slices/sessionSlice.ts`
- `services/web/client/src/store/slices/__tests__/sessionSlice.lobbyModal.test.ts`
- `services/web/client/src/app/[locale]/layout.tsx`

### Session Join QR Code (formerly FR-session-join-qr-code)

**Rule**: While the session is still in lobby (`status === activated`), the session lobby MUST display the session code and a QR code encoding the join URL so participants can invite others. After the session is launched, invite surfaces (session code, copy actions, and QR) MUST be hidden because new players cannot join mid-session.

**Requirements**:

- The QR code and session-code invite panel are rendered inside `SessionLobbyContent` (session lobby modal), not on a dedicated full-page session route
- Invite UI (code, copy code/link, QR) MUST be shown only when `sessionStatus === "activated"`
- When `sessionStatus === "launched"` (or any non-lobby status), the invite column/panel MUST NOT be rendered; the participants / in-session content MAY use the full lobby width
- Join URL encodes the current page origin with query parameter `?join={sessionCode}`
- QR code MUST use a white background and sufficient contrast (dark foreground) for mobile scanners
- When visible, the QR section MUST expose an accessible label (`aria-label`)

**Prohibitions**:

- Require navigation to a dedicated session page solely to display the QR code
- Showing session code or QR invite controls after launch when join is closed to newcomers

**Tests**:

- Nominal: activated lobby shows scannable QR and session code
- Nominal: launched lobby hides code and QR
- Edge: encoded URL contains the correct `join` query parameter

**References**:

- `services/web/client/src/components/dialogs/SessionLobbyContent.tsx`
- `services/web/client/src/app/[locale]/campaigns/[idCampaign]/session/[code]/page.tsx` (legacy redirect to `?join=`)

---

## FR-media-service: Service Media Dédié (CDN & API Media)

**Règle** : Toutes les opérations media (upload d'avatars, suppression, résolution de presigned URLs, traitement d'images, client MinIO/S3) DOIVENT être hébergées dans un microservice dédié `services/media/`. Aucun autre service ne doit instancier un client MinIO/S3 ni dépendre de `sharp` pour le traitement d'images.

**Périmètre du service media** :

- Upload d'avatar personnage (`POST /media/characters/:id/avatar`)
- Suppression d'avatar personnage (`DELETE /media/characters/:id/avatar`)
- Upload d'avatar utilisateur (`POST /media/users/me/avatar`)
- Suppression d'avatar utilisateur (`DELETE /media/users/me/avatar`)
- Résolution batch de presigned read URLs (`POST /media/presigned-read`)

**Architecture & dépendances** :

- Le service media s'authentifie via Keycloak JWT (même guard que adventure)
- Vérification d'accès **personnage** : appel HTTP interne vers adventure (`ADVENTURE_INTERNAL_URL`) sur l'endpoint `POST /character/internal/validate-access`, protégé par `InternalGuard` (`x-internal-service-secret`)
- Vérification d'accès **session/roster** : appel HTTP interne vers session (pattern existant `SessionAccessService`)
- Vérification d'accès **utilisateur** (self) : comparaison des claims JWT uniquement, sans appel externe
- Le client MinIO/S3 (`MinioService`) et `ImageProcessorService` résident exclusivement dans `services/media/`

**Retrait de l'adventure service** :

- `MediaModule`, `MinioService`, `ImageProcessorService`, `MediaAccessService` DOIVENT être supprimés de `services/adventure/`
- Les endpoints avatar utilisateur (`POST /user/me/avatar`, `DELETE /user/me/avatar`) DOIVENT être retirés du `UserController` de adventure
- Adventure DOIT exposer `POST /character/internal/validate-access` (protégé `InternalGuard`) permettant au service media de vérifier l'appartenance et les droits d'accès à un personnage

**Gateway** :

- Le gateway DOIT ajouter une route `MEDIA_SERVICE_URL` et un contrôleur proxy `MediaProxyController` routant `/media/*` vers le service media
- Le pattern de routage DOIT être cohérent avec les services existants (`adventure`, `session`, `payment`)

**Frontend** :

- `MediaService.USER_AVATAR_PATH` DOIT être mis à jour de `/user/me/avatar` vers `/media/users/me/avatar`
- La `BASE_PATH = "/media"` reste inchangée

**Infrastructure** :

- Le service media dispose de son propre `compose.dev.yml` incluant : le conteneur NestJS (`chariot-media`, port 9005) et le conteneur MinIO (`chariot-minio`, port 9004)
- MinIO est retiré du `compose.dev.yml` de adventure
- Les variables d'environnement MinIO (`MINIO_ENDPOINT`, `MINIO_ROOT_USER`, `MINIO_ROOT_PASSWORD`, `MINIO_BUCKET`, `MINIO_PUBLIC_URL`, `MEDIA_PRESIGNED_TTL_SECONDS`) sont configurées sur le service media uniquement

**Prohibitions** :

- Aucun autre service ne DOIT importer `MinioService`, `ImageProcessorService`, ou tout SDK S3
- Le service media NE DOIT PAS accéder directement à la base de données MongoDB de adventure
- Le service media NE DOIT PAS dupliquer la logique métier caractère/session — les vérifications d'accès passent par les services source via HTTP interne

**Tests** :

- Nominal : upload avatar personnage par son propriétaire → objet stocké dans MinIO, `character.avatar` mis à jour
- Nominal : upload avatar utilisateur authentifié → stocké, attribut Keycloak mis à jour
- Nominal : résolution presigned read batch → URLs signées retournées
- Edge : requête par GM en session → validation via session service, accès accordé
- Edge : MinIO non configuré → `ServiceUnavailableException` (503)
- Erreur : upload par un utilisateur non propriétaire sans session → `ForbiddenException` (403)
- Erreur : personnage inexistant → `NotFoundException` (404)

**References** :

- `services/media/api/src/` (nouveau service)
- `services/adventure/api/src/resources/media/` (code source à migrer)
- `services/adventure/api/src/resources/character/` (endpoint interne `validate-access`)
- `services/gateway/api/src/proxy/proxy.controller.ts`
- `services/web/client/src/services/MediaService.ts`

---

## FR-media-avatars: Avatars Media - Read Access and Format

**Rule**: Avatars stored on the media CDN are read through presigned URLs restricted by owner and session context, and uploaded avatars are normalized to a fixed format. Both concerns are detailed below.

### Contrôle d'accès en lecture sur les avatars CDN (utilisateur, PJ, PNJ) (formerly FR-media-avatar-read-access)

**Règle** : Tout accès en lecture (presigned URL) à un avatar stocké sur le CDN est restreint au propriétaire par défaut ; les contextes de session accordent des droits supplémentaires selon le type d'avatar et le rôle du demandeur.

#### Avatars utilisateur (scope `user` — photo de profil)

| Contexte | Accès |
|---|---|
| `requesterId === targetUserId` | ✅ Toujours autorisé |
| `sessionCode` fourni, `requesterId` est participant, `targetUserId` est le MJ (`creatorUserId`) | ✅ Autorisé |
| `sessionCode` fourni, `targetUserId` est un joueur non-MJ | ❌ `403 ForbiddenException` |
| Pas de `sessionCode`, `requesterId !== targetUserId` | ❌ `403 ForbiddenException` |

- Contrôle appliqué dans `MediaAccessService.assertUserAvatarReadAccess(targetUserId, requesterId, authHeader, sessionCode?)`.
- `resolveUserPresignedRead` dans `MediaService` DOIT déléguer à `assertUserAvatarReadAccess`.

#### Avatars PJ (scope `character`, kind `player`)

| Contexte | Accès |
|---|---|
| `character.createdBy === requesterId` | ✅ Toujours autorisé |
| `sessionCode` fourni, `requesterId` est participant, PJ présent dans `participants.characterId` | ✅ Autorisé (`roster-read` — déjà implémenté) |
| Pas de `sessionCode`, `requesterId !== createdBy` | ❌ `403 ForbiddenException` (déjà implémenté) |

#### Avatars PNJ (scope `character`, kind `npc`)

| Contexte | Accès |
|---|---|
| `character.createdBy === requesterId` (MJ propriétaire) | ✅ Toujours autorisé |
| `sessionCode` fourni, `requesterId` est participant, `character.createdBy` est le MJ de la session | ✅ Autorisé (`npc-session-read` — nouveau mode) |
| `sessionCode` fourni, `requesterId` est participant, PNJ dont `linkedPlayerId` est le `characterId` d’un participant non-MJ | ✅ Autorisé (`companion-session-read` — FR-session-player-companion-combatants) |
| Pas de `sessionCode`, `requesterId !== createdBy` | ❌ `403 ForbiddenException` (déjà implémenté) |

> **Note** : L'état "révélé/masqué" d'un PNJ dans le tracker de combat est une décision UX côté client (Redux/WS, non persisté serveur). Le serveur accorde l'accès à tout PNJ du MJ de la session sans distinguer révélé vs masqué. C'est le client qui ne demande la presigned URL que pour les PNJ révélés.

**Nouveau endpoint session** :

- `POST /sessions/:code/validate-gm-ownership` — protégé par le guard JWT utilisateur.
- Body : `{ targetUserId: string }`.
- Valide que le `requesterId` (JWT claim) est participant de la session ET que `targetUserId` est le `creatorUserId` de la session.
- Retourne `200 { ok: true }` si autorisé, `403` sinon.
- Utilisé pour : la PP du MJ (scope `user`) ET les avatars PNJ (scope `character`, via `character.createdBy`).

**Extension du mode `validateCharacterAccessForAdventure`** :

- Nouveau mode `npc-session-read` : requester est participant, ET `character.createdBy === session.creatorUserId`.
- Alternativement : `MediaAccessService` appelle `validate-gm-ownership` avec `targetUserId = character.createdBy`.

**Prohibitions** :

- Ne pas accorder l'accès à la PP d'un joueur (non-MJ) à d'autres participants.
- Ne pas accorder l'accès aux PNJ d'un autre MJ via une session que ce MJ ne dirige pas.
- Ne pas accorder l'accès à un PNJ lié d'un joueur dont le PJ n'est pas assigné dans cette session.
- Ne pas contourner ce contrôle côté frontend (le contrôle est serveur-side via presigned URL conditionnelle).

**Tests** :

- Nominal : utilisateur lit son propre avatar → presigned URL retournée.
- Nominal : participant de session lit la PP du MJ → presigned URL retournée.
- Nominal : participant de session lit l'avatar d'un PJ du roster → presigned URL retournée (comportement existant).
- Nominal : participant de session lit l'avatar d'un PNJ créé par le MJ de cette session → presigned URL retournée.
- Nominal : participant de session lit l'avatar d'un PNJ compagnon dont `linkedPlayerId` est le PJ assigné d'un joueur → presigned URL retournée (FR-session-player-companion-combatants).
- Edge : participant tente de lire la PP d'un autre joueur (non-MJ) en session → `403 ForbiddenException`.
- Edge : participant tente de lire l'avatar d'un PNJ dont le créateur n'est pas le MJ de cette session **et** qui n'est pas un compagnon d'un PJ du roster → `403 ForbiddenException`.
- Edge : sessionCode fourni mais requester n'est pas participant → `403 ForbiddenException`.
- Failure : lecture de la PP d'un autre utilisateur sans sessionCode → `403 ForbiddenException`.
- Failure : session service injoignable lors de la validation → `503 ServiceUnavailableException`.

**References** :

- `services/media/api/src/resources/media/media-access.service.ts`
- `services/media/api/src/resources/media/media.service.ts`
- `services/session/api/src/resources/session/session.controller.ts`
- `services/session/api/src/resources/session/session.service.ts`

### Format et dimensions des avatars (formerly FR-media-avatar-format)

**Règle** : Les avatars uploadés DOIVENT être normalisés à un ratio d'aspect fixe 4:5 avec recadrage centré ; l'interface d'upload DOIT indiquer les extensions acceptées, la taille maximale et les dimensions recommandées.

**Requirements** :

- Traitement serveur : variante `main` en 512×640 px (ratio 4:5), variante `thumb` en 96×96 px (carré, recadrage centré depuis la source)
- Stockage CDN : WebP uniquement (extension `.webp`)
- Formats d'upload acceptés : JPEG (`.jpg`, `.jpeg`), PNG (`.png`), WebP (`.webp`), HEIC/HEIF (convertis côté serveur)
- Taille maximale d'upload : 5 Mo
- Affichage `main` : tous les conteneurs DOIVENT respecter le ratio 4:5 (`aspect-[4/5]`) ; les vignettes circulaires (`thumb`, `xs`) restent carrées
- Exception photo de profil (page profil, taille `profile`, lecture et édition) : la variante `main` est affichée dans un cercle (`aspect-square rounded-full`, `object-cover object-center`), placé en haut à gauche de la carte identité. Le traitement serveur (4:5) est inchangé ; seul l'affichage recadre. L'aide d'upload de cette taille recommande 400×400 px (image recadrée en cercle) au lieu de 400×500 px (4:5)
- Recadrage CSS uniforme : `object-cover object-center` sur toutes les instances `MediaAvatar`
- L'UI d'upload DOIT exposer une aide lisible (ou `aria-describedby` équivalent) listant extensions, taille max et dimensions recommandées (400×500 px, ratio 4:5)

**Prohibitions** :

- Ne pas stocker la variante `main` en carré 1:1
- Ne pas utiliser des ratios d'affichage divergents pour le même avatar (ex. `aspect-video` sur le profil utilisateur), hormis l'exception cercle de la photo de profil ci-dessus
- Ne pas combiner largeur et hauteur fixes Tailwind qui modifient le ratio selon le breakpoint

**Tests** :

- Nominal : upload PNG portrait → `main` 4:5 WebP, `thumb` carré WebP
- Edge : image paysage large → recadrage centré sans déformation
- Failure : format non supporté → message d'erreur mentionnant les extensions acceptées
- Profil : le conteneur `profile` est carré et rond, son aide d'upload mentionne 400×400 px ; la taille `sheet` garde 4:5 et 400×500 px

**References** :

- `services/media/api/src/resources/media/image-processor.service.ts`
- `services/media/api/src/resources/media/media.constants.ts`
- `services/web/client/src/components/media/MediaAvatar.tsx`
- `services/web/client/src/components/media/MediaAvatarUpload.tsx`
- `services/web/client/src/utils/media.utils.ts`

---

## FR-tooltip-accessibility: Tooltip Accessibility and Mobile Popover

**Rule**: Any tooltip conveying information (not purely decorative) MUST be accessible on devices that do not support hover (touch screens: mobile, tablet).

**Requirements**:

- All tooltip trigger elements MUST have `cursor-help` applied.
- On touch devices (`@media (hover: none)`), a visible `?` button MUST appear alongside the trigger element; tapping it opens a Popover with the same content as the tooltip.
- The `InfoTooltip` component (`components/ui/info-tooltip.tsx`) MUST be used for all tooltips that convey contextual information, replacing bare `Tooltip`/`TooltipTrigger`/`TooltipContent` usage on informational elements.
- Repeated identical icons (e.g., SRD badge, "Validated by Chariot" badge) that appear on every item in a list MUST be explained once via a visible **legend** (static labeled row) rather than per-item tooltips.
- Tooltips that are **redundant** with an immediately visible label or with an `aria-label` identical to the tooltip content MUST be removed; the `aria-label` alone is sufficient for screen readers.
- Tooltips on **disabled** interactive elements (explaining why the element is disabled) are exempt from the InfoTooltip migration when the element cannot receive focus; they SHOULD still be converted to InfoTooltip to support touch devices.
- The explanation of a disabled button MUST be reachable with the keyboard: the wrapper around the disabled control takes focus, shows a visible focus ring and opens the tooltip.
- The `?` button MUST be hidden on devices with fine pointer / hover capability via `[@media(hover:hover)]:hidden`; it MUST be visible on touch/coarse pointer devices.
- The Popover content MUST be responsive: `max-w-[min(20rem,calc(100vw-2rem))]`, positioned to avoid viewport overflow.

**Prohibitions**:

- Do NOT use raw `Tooltip`/`TooltipTrigger`/`TooltipContent` for informational content without also providing mobile access via `InfoTooltip` or a visible legend.
- Do NOT add per-item tooltips for icons that repeat identically across list items — use a legend instead.
- Do NOT hardcode tooltip/aria-label strings in English for a French-primary UI; use `useTranslations` or pass i18n-resolved strings.

**Tests**:

- Nominal: `InfoTooltip` renders children + hidden `?` button on DOM; tooltip visible on hover (desktop simulation).
- Edge: `?` button is visible when `@media (hover: none)` is active (touch simulation); Popover opens on click.
- Keyboard: the explanation of a disabled button opens on focus (nominal); an enabled button adds no extra tab stop (guard).
- Regression: no raw `Tooltip` wrapping icon-only informational elements without a corresponding `InfoTooltip` or legend.

**References**:

- `services/web/client/src/components/ui/info-tooltip.tsx`
- `services/web/client/src/components/ui/popover.tsx`
- `services/web/client/src/components/ui/tooltip.tsx`

---

## FR-session-lobby-wheel-deposit: Dépôt et retrait de wheels dans le lobby de session

**Règle** : Le lobby de session (FR-session-lobby-modal) DOIT exposer une interface de dépôt/retrait de wheels claire, symétrique et accessible. Le quota de wheels requis correspond au nombre de participants, **y compris le maître du jeu**. Les compagnons de PJ (FR-session-player-companion-combatants) et les personnages invités MJ (FR-session-gm-guest-character) **ne comptent pas** dans ce quota. La terminologie affichée dans le lobby DOIT utiliser le terme **wheel** (pas token).

**Requirements**:

- **+1 / −1** : déposer ou retirer une wheel en un clic chacun, sans menu intermédiaire.
- **Progression visible** : barre de progression et slots visuels indiquant `{total déposées} / {participants}`.
- **Solde** : afficher le solde wheels de l'utilisateur et le nombre qu'il a déposé dans la session.
- **Coordination** : chaque participant affiche un badge avec le nombre de wheels qu'il a déposées (si > 0).
- **Dépôt groupé** : lien « Déposer le reste » lorsque plus d'une wheel peut encore être ajoutée par l'utilisateur courant ; lien « Tout retirer » (avec confirmation) uniquement si l'utilisateur a déposé plus d'une wheel.
- **Bulk** : pas de menu secondaire ni de champ numérique — le stepper ±1 et « Déposer le reste » couvrent les cas d'usage.
- **Quota atteint** :
  - MJ : bouton « Lancer la session » actif.
  - Joueurs : message d'attente (« en attente du MJ »), sans bouton « Lancer » grisé.
- **Retrait** : les erreurs WebSocket de retrait DOIVENT produire un toast explicite.
- **Clamp silencieux interdit** : si une demande bulk dépasse le quota ou le solde, un toast informatif DOIT indiquer le nombre réellement déposé.
- La liste des participants DOIT occuper l'espace scrollable sous le panneau code/QR (mobile : code, lien et QR en haut ; desktop : colonne latérale droite).

**Contraintes backend (FR-user-balance-history)** :

- Les dépôts restent des réservations ; le débit n'a lieu qu'au lancement.
- Les validations serveur (`session:add-token`, `session:add-tokens`, etc.) restent l'autorité.

**Accessibilité (FR-frontend-design)** :

- Barre de progression avec `role="progressbar"`, `aria-valuenow`, `aria-valuemax`.
- Boutons +/− avec `aria-label` explicites.
- Compteur personnel annoncé via `aria-live="polite"`.

**Disposition des actions (FR-frontend-button-system)** :

- Tous les boutons de la barre (−/+, « Déposer le reste », « Tout retirer », « Quitter la session », « Lancer la session ») ont la même taille `sm`, sans hauteur ni police redéfinie localement.
- Mobile (sous `sm`) : deux lignes alignées à gauche et à droite sur la même largeur ; ligne 1 = compteur −/+ et actions de dépôt, ligne 2 = « Quitter » / « Lancer », qui se partagent la largeur. Aucun bouton ne flotte entre deux lignes.
- À partir de `sm` : une seule ligne, dépôt à gauche, sortie / lancement à droite, centrés verticalement.

**Interdictions** :

- Cacher le retrait −1 derrière un menu à plusieurs gestes.
- Afficher « Lancer la session » désactivé aux joueurs non-MJ.
- Utiliser « token » dans les libellés du lobby session.

**Tests**:

- Nominal : calcul du max déposable (solde + quota).
- Edge : quota plein → max addable = 0.
- Edge : solde épuisé pour l'utilisateur → max addable = 0.
- Failure : clamp d'un montant bulk > max → toast partiel.
- Disposition : aucun bouton de la barre ne redéfinit sa hauteur ou sa police (nominal) ; sous `sm`, les actions de sortie / lancement forment leur propre ligne (edge).

**Références** :

- `services/web/client/src/components/dialogs/SessionLobbyContent.tsx`
- `services/web/client/src/components/dialogs/SessionWheelDepositBar.tsx`
- `services/web/client/src/lib/sessionWheelDeposit.ts`
- `services/web/client/src/hooks/useSessionSocket.ts`
- `services/session/api/src/resources/session/session.gateway.ts`

### Auto-release of reserved wheels on pre-launch leave (formerly FR-session-lobby-wheel-leave-refund)

**Rule**: When a participant explicitly leaves a session that is still in lobby (`status === activated`, not launched), the server MUST automatically release all wheels that participant had reserved for that session so they are available again on their balance quota and removed from the session deposit pool.

**Scope**:

- Complements FR-session-lobby-wheel-deposit (reservations until launch) and FR-user-balance-history (debit only at launch).
- Applies to explicit leave paths (WebSocket `session:leave` and HTTP leave), not to transient disconnect grace periods.

**Requirements**:

- Deposits remain Redis reservations until launch; “refund” means clearing that user’s reserved count for the session (no Adventure `addHistory` credit, because no debit occurred yet).
- On leave while `status === activated`: release all reserved wheels for the leaving `userId` (set their deposit to 0 / remove their Redis hash field).
- Broadcast `session:token-updated` with the updated `tokensByUser` map to remaining participants (same contract as manual withdraw).
- If the leaving user had 0 reserved wheels, leave behavior is unchanged (no-op on tokens).
- If the session is already `launched` (or `closed`), leave MUST NOT release or credit wheels (launch debit already applied or session ended).

**Prohibitions**:

- Crediting user balance / writing history on pre-launch leave for released reservations.
- Releasing another participant’s reserved wheels when one user leaves.
- Skipping the Redis release on WS leave while doing it only on HTTP leave (or the reverse) — both paths MUST share the same release semantics.

**Tests**:

- Nominal: user with N reserved wheels leaves an `activated` session → their entry is cleared, others’ deposits unchanged, `session:token-updated` broadcast.
- Edge: leave with 0 reserved wheels → no token map change required beyond existing leave flow.
- Edge / guard: leave after `launched` → reserved/spent wheels are not restored via this mechanism.
- Failure: Redis clear failure must not silently leave orphan reservations without surfacing an error on the leave path when feasible.

**References**:

- `services/session/api/src/resources/session/session.gateway.ts`
- `services/session/api/src/resources/session/session.service.ts`
- `services/session/api/src/redis/redis.service.ts`
- `docs/functional-rules.md` — FR-session-lobby-wheel-deposit, FR-user-balance-history

### Wheel deposits must match participant quota before launch (formerly FR-session-lobby-wheel-quota-invariant)

**Rule**: While a session is in lobby (`activated`), the total reserved wheels MUST never exceed the current participant count (quota). Launch MUST be allowed only when the total reserved wheels equals that quota exactly.

**Scope**:

- Complements the wheel deposit requirements of FR-session-lobby-wheel-deposit (quota = participants including GM) and its pre-launch leave sub-section (release leaver deposits).
- Applies after roster shrinks (leave) and at launch validation.

**Requirements**:

- **Invariant**: at all times in lobby, `sum(tokensByUser) <= participants.length`.
- **On leave (activated)**: after releasing the leaving user’s reservations, if the remaining total still exceeds the new participant count, the server MUST automatically release the excess reservations until `sum === participants.length` (deterministic order: reduce from users with the highest deposit first; ties broken by `userId` ascending). Broadcast `session:token-updated` with the final map.
- **Launch gate (server authority)**: `session:launch` / HTTP launch MUST reject when `sum(tokensByUser) !== participants.length` (too few or too many), with an explicit error code (e.g. `WHEEL_QUOTA_MISMATCH`).
- **Client**: the GM “Lancer la session” control MUST be enabled only when `totalDeposited === participants.length` (not merely `>=`). If over-quota somehow appears client-side before sync, launch MUST stay disabled and the progress UI MUST not present an over-quota state as launch-ready.

**Prohibitions**:

- Launching with `totalDeposited > participants.length` or `< participants.length`.
- Silently leaving excess deposits after a leave without clamp or launch block.
- Debiting Adventure balance for excess reservations created only by a post-leave overflow.

**Tests**:

- Nominal: after leave, leaver cleared and remaining total already `<=` new quota → no further clamp.
- Nominal: after leave, remaining total `>` new quota → excess released from highest depositors; broadcast updated map; total equals new quota.
- Edge: equal highest deposits → tie-break by `userId` ascending is stable.
- Guard: launch with mismatch (under or over) is rejected server-side.
- Failure: client does not enable launch when `totalDeposited !== maxSlots`.

**References**:

- `services/session/api/src/redis/redis.service.ts`
- `services/session/api/src/resources/session/session.service.ts`
- `services/session/api/src/resources/session/session.gateway.ts`
- `services/web/client/src/components/dialogs/SessionLobbyContent.tsx`
- `services/web/client/src/lib/sessionWheelDeposit.ts`
- `docs/functional-rules.md` — FR-session-lobby-wheel-deposit

### Session features locked until launch

**Rule**: As long as the session is not launched (`status !== "launched"`, i.e. wheel quota not met or GM has not clicked « Lancer la session »), every user (players **and** GM) MUST get exactly the **out-of-session** feature behavior. Session features become available only once `status === "launched"`.

**Requirements**:

- Being in the lobby (`isInSession === true`, `status === "activated"`) MUST NOT unlock any session gameplay feature: spell casting, session short/long rest, GM session edit mode on player sheets, session sheet sync, initiative tracker / battle, session companions, GM codex library in session, and any other surface gated by being in session.
- Locked features MUST behave as they do outside a session (same visibility: hidden when hidden out of session; same editing behavior on character sheets).
- The pre-launch lobby itself MUST keep working unchanged: WebSocket connection, roster, wheel deposit/withdraw, launch button, invite code/QR, header live indicator and lobby modal (FR-session-lobby-modal, FR-session-lobby-navigation, FR-session-websocket-lifecycle).
- When the session switches to `launched` (WS `session:launched` or HTTP sync), features MUST unlock without page reload for every connected participant.
- After a refresh or reconnect on a launched session, features MUST stay unlocked once the session status is restored.

**Tests**:

- Nominal: `launched` session → player can cast a spell / use session rests.
- Edge: `activated` session (in lobby) → same feature set as out of session, for player and GM.
- Edge: status transition `activated` → `launched` unlocks features live.
- Edge: reload on a launched session → features available after status hydration.

---

## FR-game-system: Game System Attribute

**Rule**: Campaigns and all character types (Player, NPC) MUST declare a mandatory `gameSystem` attribute identifying the tabletop ruleset. Only D&D 5e is supported initially; the enum MUST be extensible for future systems.

**Requirements**:

- `gameSystem` is a string enum; current allowed value: `DND_5E`
- Default value on create when omitted: `DND_5E`
- Field is persisted on Campaign and base Character schemas (inherited by Player and NPC)
- Create DTOs expose `gameSystem` with enum validation
- Update DTOs MUST NOT accept `gameSystem` (immutable after creation)
- Swagger documents the enum and default on create/read endpoints

### Ruleset reference (`rulesetId`)

Complements **FR-ruleset-character-builder** (which owns rulesets and the builder).

- Campaign and Player persist an optional `rulesetId` (ObjectId of a `rulesets` document), next to `gameSystem`. NPC does not carry it.
- On create, when `rulesetId` is omitted, it defaults to the `published` ruleset of the entity's `gameSystem` (today `dnd5e-2014` for `DND_5E`); when no ruleset of that `gameSystem` is published, it stays `null` and the creation still succeeds.
- An explicit `rulesetId` on create MUST reference an existing ruleset of the same `gameSystem`; otherwise the request is rejected (400).
- `rulesetId` is immutable: update DTOs MUST NOT accept it (like `gameSystem`).
- Backward compatibility: documents created before the attribute have no `rulesetId`; no migration is run. Any reader that needs the ruleset of such a document uses the `published` ruleset of its `gameSystem`.
- A `rulesetId` pointing to an `archived` version resolves to the `published` version with the same ruleset `key` (e.g. `dnd5e-2014` v4 → v5); the stored value is not rewritten.
- No web UI sets it for now (back-end attribute only).

**Prohibitions**:

- Storing free-text or unknown values outside the enum
- Duplicating `gameSystem` on Player/NPC discriminators when it already exists on Character
- Modifying `gameSystem` after entity creation (PATCH/PUT)

**Tests**:

- Nominal: create campaign/character without `gameSystem` → persisted as `DND_5E`
- Edge: explicit `DND_5E` on create is accepted
- Failure: invalid enum value is rejected by DTO validation
- Failure: update DTOs reject or strip `gameSystem`
- Nominal: create a campaign or a player without `rulesetId` → persisted with the published ruleset of its `gameSystem`
- Edge: no published ruleset for the `gameSystem` → created with `rulesetId: null`
- Edge: explicit `rulesetId` of the same `gameSystem` is kept
- Failure: unknown `rulesetId`, or one of another `gameSystem` → 400
- Failure: update DTOs of Campaign and Player strip `rulesetId`

**References**:

- `services/adventure/api/src/common/constants/game-system.constant.ts`
- `services/adventure/api/src/resources/campaign/schemas/campaign.schema.ts`
- `services/adventure/api/src/resources/character/core/schemas/character.schema.ts`
- `services/adventure/api/src/resources/character/player/schemas/player.schema.ts`, `src/resources/ruleset/reference/ruleset-reference.service.ts`, `src/resources/ruleset/dto/resolve-ruleset-query.dto.ts` (`GET /rulesets/resolve`)
- `services/web/client/src/lib/characterBuilder/builderRulesets.ts`, `src/services/RulesetService.ts` (`resolveRuleset`)

---

## FR-tracker-concentration: Initiative Tracker - Concentration Spell Tracking

**Rule**: During an active session combat, the initiative tracker must help participants track D&D 5e concentration on a per-row, tracker-only basis, with player self-service on their own row, GM control on all rows, real-time synchronization, and optional concentration-save reminders when hit points decrease.

**Scope**:

- Applies while a session combat is initialized or started (concentration edits require `battleStarted === true`).
- Complements FR-combat-initiative-tracker, FR-session-combat-navigation, FR-session-combat-sync, and FR-tracker-vital-status without overriding turn lifecycle, visibility defaults for session-participant rows, or persisted character data rules.

**Data Model (tracker-only)**:

- Each `InitiativeTrackerRow` MAY carry:
  - `concentration: { spellName, spellLevel?, className?, sinceRound? } | null`
  - `pendingConcentrationCheck: { damageAmount, dc } | null` (optional reminder until resolved)
- Concentration state MUST NOT be persisted on the character sheet.
- Concentration state MUST be cleared when combat ends or the tracker is reset.
- Concentration MUST auto-clear when the row vital status becomes `unconscious` or `dead` (FR-tracker-vital-status).

**Visibility**:

- A new player field flag `concentration` MUST exist in `playerFieldVisibility`.
- Default visibility: `true` for session-participant player rows, `false` for NPC rows (same pattern as conditions).
- When hidden from players, concentration MUST be stripped from player snapshots (FR-session-combat-navigation sanitization).

**Permissions**:

- Once combat has started, players MUST remain read-only on tracker rows except they MAY set, replace, or clear concentration on their own session character row only.
- The GM MUST manage concentration on any row at any time while combat is started.
- Only one active concentration entry per row; setting a new concentration spell MUST replace the previous entry automatically.

**Magic Tab Integration**:

- When a session participant casts a spell whose duration indicates concentration (heuristic: `duration` contains "concentration", case-insensitive), the client MUST prompt for confirmation before activating tracker concentration.
- On confirmation, concentration MUST be applied to the matching tracker row using the same synchronization path as manual tracker edits.

**Concentration Save Reminder**:

- When a row with active concentration loses effective hit points (`hitPoints + tempHitPoints`) during started combat, the client MUST surface a non-blocking reminder with damage taken and CON save DC (`max(10, floor(damage / 2))`).
- The concentration-save modal MUST be shown only to the owning session participant on their own row; the GM MUST NOT receive that modal for player rows (GM retains the modal for non-player tracker rows they manage).
- The concentration-save modal MUST auto-open only once per pending-check signature (damage + DC); revisiting the tracker page MUST NOT re-trigger it for the same pending reminder (badge remains the manual entry point).
- The reminder MUST offer at least: **Kept**, **Lost**, and **Later** (GM-managed non-player rows only; session player rows MUST NOT offer **Later** and MUST require an explicit **Kept** or **Lost** choice).
- **Lost** MUST clear concentration; **Kept** MUST clear the pending reminder only; **Later** MUST keep the pending reminder visible on the row until resolved.
- The row badge MUST show a compact generic concentration label (`badgeLabel` / `badgeShort` i18n keys) with the maintained spell name available via tooltip/detail (`badgeDetail`); while a pending check exists, a compact CON-save indicator (e.g. `CON DC {dc}`) with warning styling; activating the badge MUST reopen the save reminder when applicable.
- Chariot MUST NOT roll dice or enforce save outcomes automatically.

**Linked States (state ↔ source combatant)**:

- A state (standard condition or custom effect instance, FR-tracker-custom-effects) MAY have one **source**: the combatant causing it, the carrier itself included. The source is tracker-only and MUST NOT be persisted on the character sheet.
- A link is of one of two kinds:
  - **combatant link** (e.g. grappled by A): the state lasts as long as the source is up;
  - **concentration link** (e.g. invisible through A's spell): the state also depends on the source's current concentration.
- Only the GM MAY create or remove a link, while combat is started, except for the **Player answer** below. Linking is optional: states without a source keep their current behavior.
- **From the carrier**: the form that adds a state to a row applies it to that row only, with an optional "caused by" combatant (every combatant above 0 HP). When the chosen source is concentrating, the form MUST offer to tie the state to that spell, enabled by default; otherwise the option is not shown.
- **From the spell**: when the GM, or a player for their own character, sets or replaces a concentration, on the tracker or by casting from a character sheet, the client MUST then ask whether the spell gives a state: one state (standard, existing custom effect, or a new one named after the spell by default) and the combatants receiving it. Once a state is chosen, the combatants who already have it from this concentration MUST be checked, the others unchecked; unchecking one takes the state back from them. Any change can be saved, unchecking the last combatant included; when that ends the concentration (last linked state), the question MUST say so before saving. The question can be skipped and is not asked when the spell is only renamed. It MUST stay available from the concentrating row (GM: its States menu; player: a button on their own row).
- **Player answer**: a player's choice is sent to the GM client, which applies it without confirmation; the player client MUST NOT change states locally. The gateway MUST reject the GM, another character than the player's own and malformed payloads. The GM client MUST ignore an answer whose concentration is no longer current and MUST only apply it to combatants visible to players. Combatants are listed to the player under the name they can already read, and the GM's custom effect catalog is not disclosed: only the effects already given by their current spell are listed. For combatants whose states are hidden from players, the boxes rely on what the player answered since the page was loaded, without disclosing anything. The gateway MUST acknowledge the relay; without acknowledgement (connection lost, rejection, outdated gateway) the player MUST be told and keep their input.
- The source of a state already on a row can be set or removed from the same menu. Removing it MUST keep the state and the concentration.
- **Source → states**: every state caused by a combatant MUST be removed from all rows in the same update when that combatant becomes `unconscious` or `dead`, or leaves the tracker. States with a concentration link MUST also be removed when that concentration ends for any reason (cleared, **Lost**, replaced). Renaming the maintained spell MUST keep the links.
- **States → concentration**: when a state with a concentration link ends for any reason (removed, all states cleared, duration expired, carrier removed from the tracker), the concentration MUST end if it was its last linked state, and MUST continue otherwise. The end of a state with a combatant link MUST NOT affect its source.
- Re-adding a state already present on a row replaces it, link included; the replaced link MUST be handled as an ended state unless the new entry is linked to the same concentration.
- Propagation MUST be computed by the GM client only and broadcast in a single battle snapshot; player-originated concentration changes trigger it once received by the GM. Reconnecting or late-joining players MUST converge on the GM snapshot.
- Every control of the States menu, link controls included, MUST be reachable with the keyboard (`Tab` / `Shift+Tab`).
- A linked state badge MUST expose its source (and the spell for a concentration link) in its help (text, not color alone). In the player view, the source MUST be stripped from the snapshot when its row or name is hidden from players, and the spell when its concentration is hidden; the state itself keeps its own visibility.

**Synchronization**:

- Concentration changes MUST propagate through the existing battle snapshot WebSocket flow (`session:battle-state-updated`).
- Player-originated concentration updates MUST be relayed through the session gateway to the GM client, which remains authoritative for rebroadcasting the final snapshot (same pattern as preparatory player initiative).

**Prohibitions**:

- Persisting concentration on character records.
- Allowing a player to modify another participant's concentration.
- Allowing concentration edits when combat is not started.
- Keeping concentration after combat end, tracker reset, unconscious/dead vital status, or explicit **Lost** resolution.

**Tests**:

- Nominal: set/replace/clear concentration on GM row; player sets own row during started combat.
- Edge: auto-clear on unconscious/dead; hidden concentration stripped from player snapshot.
- Edge: HP decrease with active concentration creates pending check with correct DC.
- Linked states — nominal: ending the concentration removes its linked states on every target; removing the last linked state ends the concentration.
- Linked states — edge: removing one of several linked states keeps the concentration; replacing the spell removes the previous links, renaming keeps them; removing the caster or a target from the tracker, an expired duration and an unconscious caster all propagate.
- Linked states — edge: a player reconnecting after the concentration ended receives neither the concentration nor its linked states.
- Linked states — nominal: a state caused by A is removed when A drops to 0 HP or leaves the tracker; the question asked after a concentration spell applies a state to several combatants at once.
- Linked states — edge: removing a state with a combatant link leaves its source (and its concentration) untouched; such a state survives the end of its source's concentration.
- Linked states — guard: unlinked states are never removed by a concentration ending; link details of a hidden caster are absent from the player snapshot; a player can only create one through the question asked after their own spell.
- Linked states — player: nominal, the answer is applied by the GM client; edge, an answer about a replaced concentration is ignored; guard, hidden combatants and other characters are refused.
- Failure: player cannot update another character's concentration; gateway rejects invalid payload.

**References**:

- `services/web/client/src/store/slices/sessionSlice.ts`
- `services/web/client/src/components/initiativeTracker/`
- `services/web/client/src/components/initiativeTracker/stateLinks.ts`
- `services/web/client/src/components/initiativeTracker/ConcentrationStatesDialog.tsx`
- `services/web/client/src/components/initiativeTracker/concentrationStates.ts`
- `services/web/client/src/lib/sessionConcentrationBridge.ts`
- `services/web/client/src/hooks/useSessionBattleSync.ts`
- `services/session/api/src/resources/session/session.gateway.ts`

---

## FR-session-gm-codex-library: In-Session GM Community Library Access

**Rule**: During an active session, the Game Master MUST be able to open a read-only community library (Codex) search from anywhere in the application, covering spells, monsters, and premade player characters.

**Scope**:

- Applies when the user is the GM (`currentParticipant.status === "gameMaster"`) and `isInSession === true`.
- Complements the level, school, game system and entity-type filters of FR-codex-search-filters without changing their filter semantics.
- Does not grant access to players or to users outside an active session.

**Header entry point**:

- The global header MUST expose a grimoire button immediately **before** (to the left of) the profile avatar when the GM is in session.
- The button MUST use a book icon (`Book` from lucide-react).
- The button MUST expose an accessible name and a tooltip with the label **« Accéder à la librairie communautaire »** (i18n key under `header`).
- When Codex is unavailable (`useCodexHealth`), the button MUST be disabled and the tooltip MUST communicate unavailability (reuse existing `codexUnavailable` copy where applicable).

**Dialog behavior**:

- Clicking the button opens a modal community library browser reachable from any page while in session.
- The dialog MUST provide access to spells, monsters (NPCs), and premade player characters within a **single** modal, using tabs or an equivalent in-dialog switch (no route change, no separate modals per type).
- Each type reuses the same search, filters, preview, and pagination as `CodexSpellSearchDialog` (spells) and `MonsterCodexDialog` (monsters / players).
- Session browse mode is **read-only**: users consult previews only; there is no spell import, NPC draft creation, or navigation away from the current session page.
- Closing the dialog MUST return the GM to the exact page and state they were on (no route change).

**Accessibility (FR-frontend-design)**:

- Header button is keyboard-focusable with visible focus ring.
- Dialog follows existing Dialog primitive focus trap and `aria-labelledby` title.
- Tab controls (if used to switch spells / characters) MUST be keyboard-operable with an accessible name per tab.

**Prohibitions**:

- Showing the grimoire button to players or when not in session.
- Hardcoded French tooltip bypassing i18n.
- Reusing creation flows (`onSpellSelected`, `onMonsterSelected`, `npcs-codex` navigation) from session browse mode.
- Opening a second WebSocket connection or mutating session state as part of Codex browse.

**Tests**:

- Nominal: GM in session sees grimoire button; player does not.
- Nominal: opening the dialog exposes spell and character search without route change.
- Edge: Codex unavailable disables the header button.
- Failure: non-GM user never receives the header control.

**References**:

- `services/web/client/src/components/layout/Header.tsx`
- `services/web/client/src/components/character/tabContents/magic/CodexSpellSearchDialog.tsx`
- `services/web/client/src/components/character/MonsterCodexDialog.tsx`
- `services/web/client/src/hooks/useCodexHealth.ts`
- `services/web/client/messages/{locale}.json`

---

## FR-character-sheet-pdf-export: Character Sheet PDF Export

**Rule**: The web application MUST allow exporting Player character sheets as a downloadable PDF. NPC export MUST remain visible but disabled with a « coming soon » affordance until a dedicated NPC PDF layout ships. The Player PDF layout MUST follow the three-page D&D 5e personal character sheet structure (core stats, biography/appearance, spellcasting) while applying Chariot's documented visual baseline (`docs/design.md`). Export is client-side only; no new backend endpoint is required.

**Scope**:

- Player characters (`Player`) in **Mes personnages** and in campaign groups — export active
- NPC characters (`NPC`) in campaign groups — export control visible but disabled (coming soon); PDF generation MUST NOT run
- Game system: `DND_5E` only (initial release); other systems MUST NOT expose the action until a dedicated layout exists

**Entry points**:

- **Character detail view** (`CharacterDetailView`): secondary action button « Exporter en PDF » visible when the sheet is in read mode (not editing), alongside existing footer/header actions. Hidden when `showEditControls` is false (GM read-only player sheet outside session). For NPCs the button MUST be disabled (grayed), expose an accessible name that reflects unavailability, and show a tooltip/popover on hover (or equivalent touch affordance) stating that NPC PDF export is coming soon.
- **Sidebar context menu** (FR-sidebar-context-actions): same action on character rows (players and NPCs) in **Mes personnages** and in groups, via overflow menu on mobile/tablet. For NPCs the menu item MUST be disabled (grayed) with the same coming-soon tooltip/title and MUST NOT open the export dialog or fetch the full sheet for export.

**PDF layout (D&D 5e structure + Chariot styling)**:

- **Page 1 — Core sheet** (always):
  - Header identity block: avatar thumbnail (when resolvable via presigned read, variant `main`), QR code encoding the absolute character sheet URL (`{origin}/{locale}/characters/{characterId}`, or `{origin}/{locale}/characters/guest/{token}` for a guest sheet, **FR-character-builder-guest**), character name, race/type, class & level (PJ) or CR & XP (PNJ), background or creature type, alignment, XP (PJ), player name when resolvable (PJ, optional). Header cards MUST size to content (no uniform min-height); header padding MUST stay compact so content starts near the top margin.
    - Header layout (PJ): three text columns between the avatar and the QR code, separated by the same space: (1) character name with class & level under it (no label), vertically centered; (2) XP and race; (3) background and alignment. The QR code sits slightly further from the right edge than its inset above and below it, so it stays clear of the card's rounded corners. Clicking the QR code in the PDF opens the same character page as scanning it. The header is separated from the body by a section gap larger than the gap between cards.
  - Features & traits (`abilities`) MUST render as a structured list: each entry on its own block with the ability name emphasized and description on following line(s), not a single bullet-separated run-on paragraph.
  - Six ability scores with modifiers, inspiration (PJ), proficiency bonus, saving throws, skills (with computed bonuses), passive perception
    - Passive perception closes the ability scores column (last tile, label in the General accent color); that column matches the height of the skills column next to it
    - Inspiration, proficiency bonus and the cards below them use the same gap as every other card; the two skill columns are visibly separated
    - The body is split in two equal halves: ability scores and skills columns on the left half, combat and narrative columns (same width) on the right half
  - Combat block: AC, initiative, speed, current/max/temp HP, hit dice (PJ) or HP roll notation (PNJ)
  - Death saves (PJ only), attacks & spell attacks, equipment & treasure currencies, proficiencies/languages, features & traits (`abilities`)
  - Hit dice (PJ): a « remaining hit dice » line left blank, then one pill per class (class + total dice notation), a single class included
  - Column heights: in the combat column, attacks & spellcasting and equipment share the height left under hit points equally (50/50) down to the bottom of the page; in the narrative column, features & traits always takes the height left under the narrative cards
  - Attacks table: the rows fill the attacks card, empty rows included, each row two text lines high with a bottom separator and its text vertically centered; the damage type sits under the damage dice. An attack name takes up to two lines then ends with `…`; a single word too long for its column is cut so it never runs over the next columns
- **Page 2 — Biography** (always):
  - Appearance (age, height, weight, eyes, skin, hair, description)
  - Personality traits, ideals, bonds, flaws, allies & organizations, backstory (PJ) or equivalent narrative fields
  - Treasure card (last card of the biography page): its text, then blank space down to the bottom of the page (never less than a few lines) for items added by hand; the card is never split across pages
  - Continuation of features & traits when page 1 overflow occurs (same structured list format). Features MUST stay on page 1 as long as they fit in the space left at the bottom of the narrative column (measured from the actual page 1 layout: header height, narrative cards above); only the features that do not fit move to the continuation
- **Page 3 — Spellcasting** (conditional):
  - Included only when `spellcasting` has at least one entry with spells or slots
  - Per class block: spellcasting ability, save DC, attack bonus, cantrips, prepared/known spells by level, slot usage grid (PJ) or innate/uses-per-day grid (PNJ innate)
  - Spell overview sheet: header facts (class, ability, prepared count, save DC, attack bonus) share one neutral style (no accent color on the class), each label on a single line, the facts spread with the same horizontal space between them. Levels sit in three equal-width columns — cantrips, 1, 2 | 3, 4, 5 | 6, 7, 8, 9 — whose level cards fill the column height (no empty space at the bottom). Lines fill each card, every line including the last has a bottom separator, and every line of levels 1–9 has a prepared checkbox (PJ), never filled (ticked by hand)
  - Spell detail cards (after the overview): two per row, a card MUST NOT exceed half of the page content height. A description longer than the card allows MUST be cut with an ellipsis (`…`); the rest MUST NOT be rendered anywhere (no continuation page, no card split across pages)

**Visual treatment** (FR-frontend-design):

- The user MUST choose between two export themes before download:
  - **Dark** (Chariot app): page `--background`, cards `--card`, pills / raised rows `--gray-middle-light`, text `--card-foreground`, secondary text `--muted-foreground`, minor separators `--border` (values: dark tokens in `globals.css`, mirrored in `lib/characterSheetPdf/themes.ts`)
  - **Light** (print-friendly): same palette as the app light theme (FR-frontend-design): page white, cards and raised rows in the same cool-tinted neutral scale (no pure grays), dark text, secondary text and separators meeting the contrast rule below
- Both themes share the same section accent colors: General `blue`, Combat `red`, Magic `pink`, Inventory `yellow`, History `green`; the light theme uses the app light theme's values of the same hues so they stay readable as text
- Cards follow the app's sober card style (`docs/design.md` §5.3): no border, rounded corners and padding equivalent to the app `Card` scaled to PDF units, consistent gaps between cards; pills have no border (raised fill only); lines inside a card are limited to minor separators (table rows, sub-sections)
- Each card holds its own title (no pill/badge above the card): title text in the section accent color, bold, a size step above the card body text
- No tinted box nested in a card: label/value cells are fact cells (no background, no vertical rule)
- Chariot wordmark or app name in PDF footer on each page; the footer shows the site address as `www.chariot.tools`, a clickable link to `https://www.chariot.tools`

**Hand-filled values** (play-time state the player writes on the printout or the PDF):

- The PDF MUST NOT print the value of: current HP, temporary HP, death save successes and failures, inspiration, prepared spells (overview checkboxes and prepared count) and remaining spell slots; their labels, boxes, dots, checkboxes or pips stay, empty
- A value left blank for the player to write in MUST show a bottom line to write on (current HP, temporary HP, remaining hit dice, prepared count)
- Contrast MUST meet WCAG AA in both themes: 4.5:1 for body and secondary text, 3:1 for the accent-colored card titles (large text)

**Data mapping**:

- Skill and save bonuses MUST use the same calculation helpers as the live sheet (`calculateSkillBonus`, `calculateAbilityBonus`, saving-throw logic from `global.utils`)
- Translated labels MUST use the active UI locale at export time (`next-intl` namespaces: `characterDetail`, `classes`, `alignments`, etc.)
- Internal identifiers (`_id`, `createdBy`, `keycloakId`) MUST NOT appear in the PDF
- Empty optional fields render as blank lines/boxes, not « undefined » or « null »

**Interaction**:

- Player: click opens a theme picker (dark / light), preselected on the theme currently displayed by the app (System resolved), then triggers client-side PDF generation and browser download
- Player: button shows loading state (`aria-busy="true"`, disabled) while generating
- Player success: file downloaded as `chariot-{sanitized-firstname}-{sanitized-lastname}-{YYYY-MM-DD}.pdf`
- Player failure: toast error; button returns to idle
- NPC: control remains visible, disabled, with coming-soon tooltip; no theme dialog, no PDF generation

**Prohibitions**:

- Requiring a backend export endpoint
- Blocking export during an active session for Players (export remains available unless `showEditControls` is false for GM read-only player sheets)
- Enabling or completing PDF export for NPC characters while this coming-soon gate is active
- Hiding the NPC export control entirely (must stay visible but disabled)
- Using relative imports in new source files (project `@/` alias rule)
- Embedding Wizards of the Coast copyrighted artwork or verbatim « TM & © » footer from the official blank sheet
- Light-theme PDF that ignores Chariot palette without explicit product decision

**Tests**:

- Nominal: Player with full data → 3-page PDF buffer produced, filename sanitized
- Nominal: NPC sheet / sidebar row → export control disabled with coming-soon tooltip; no PDF generated
- Edge: Character without spellcasting → 2 pages only (Player)
- Edge: Long text fields truncated or wrapped without layout overflow crash
- Edge: Features that fit in the free space of the page 1 narrative column stay on page 1 (no continuation page); short narrative texts leave more room for features than long ones
- Edge: Spell with a very long description → its card is capped at half the page height, the description ends with `…`, and no extra page is added for it
- Nominal: character with current HP, temp HP, death saves, inspiration and prepared spells set → none of these values appear in the PDF; their write-in lines, dots and checkboxes are empty
- Nominal: single-class character → hit dice shown in a pill, followed by an empty « remaining hit dice » write-in line
- Edge: no attack → the attacks card still fills its half of the column with empty ruled rows; an attack with a damage type shows the type under the dice
- Unit: footer link points to `https://www.chariot.tools` and reads `www.chariot.tools`
- Unit: the QR code is a link to the character page URL it encodes; no QR code, no link
- Edge: an attack name of one long word is cut to fit its column, on two lines at most
- Nominal: the treasure card ends with blank space and moves whole to the next page when the biography page is full
- Unit: cards have no border and render their title inside the card in the accent color; body and muted text reach 4.5:1 and accent titles 3:1 on the card background, in both themes
- Unit: spell overview columns hold levels 0–2, 3–5 and 6–9; every card gets at least as many lines as listed spells, and a level with more spells than fit is capped so the sheet stays on one LETTER page
- Failure: Avatar fetch failure → PDF still generated without image
- Unit: export filename builder strips unsafe characters
- Unit: the theme picker opens on Light when the app displays the light theme, on Dark otherwise
- Unit: skill bonus mapping matches `calculateSkillBonus` for sample stats
- Unit / component: group/sidebar character discriminant correctly marks NPC export as disabled
- Accessibility: export button has accessible name; loading state exposes `aria-busy`; disabled NPC control still exposes coming-soon reason to assistive tech

**References**:

- `services/web/client/src/components/character/CharacterDetailView.tsx`
- `services/web/client/src/components/layout/Sidebar/CharactersWithoutGroupList.tsx`
- `services/web/client/src/components/layout/Sidebar/GroupList.tsx`
- `services/web/client/src/lib/characterSheetPdf/` (to create)
- `services/web/client/src/utils/global.utils.ts`
- `docs/design.md`

---

## FR-character-form-nested-escape: Character Form Escape vs Nested Dialogs

**Rule**: On character create and character edit forms, pressing Escape MUST dismiss only the topmost open overlay (dialog / confirm / popover layer that traps Escape). Escape MUST NOT cancel or leave the character form while such an overlay is open.

**Scope**:

- Character creation (`CharacterFormView` and equivalent create flows)
- Character edit mode (`CharacterDetailView` while `isEditing`)
- Nested overlays opened from these forms, including at least: Codex spell search (`CodexSpellSearchDialog`), confirmation dialogs, export/theme dialogs, and other Radix/Shadcn `Dialog` instances opened above the form

**Requirements**:

- Global form shortcuts that cancel create/edit on Escape MUST ignore Escape when a nested dialog (or equivalent modal layer) is open.
- Escape on an open nested dialog MUST close that dialog only; the form remains in create/edit mode with unsaved changes preserved.
- **Enter** follows the focus (decision 2026-12-30, #1709): the form-level Enter shortcut (save / create) MUST NOT run while a nested dialog is open, nor when the focus is on a button, link, tab, menu item or option, which keeps its own action. Checkboxes, switches and radios, which have no Enter action of their own, leave the shortcut active. The same applies to the profile edit form.
- After the nested dialog is closed, a subsequent Escape MAY cancel/leave the form (existing create/edit shortcut behavior).
- Behavior MUST remain keyboard-accessible and consistent with dialog focus trap conventions (FR-frontend-design).

**Prohibitions**:

- Letting the form-level Escape handler (including capture-phase `window` listeners) cancel create/edit while a nested dialog is open.
- Closing both the Codex (or other nested) dialog and the character form on a single Escape press.

**Tests**:

- Nominal: open Codex spell search from magic tab while editing → Escape closes Codex only; edit mode stays active.
- Nominal: open Codex during character creation → Escape closes Codex only; create form stays mounted.
- Edge: after Codex is closed, Escape cancels edit / leaves create as before.
- Edge: ConfirmDialog open above the form → Escape closes confirm only, not the form.
- Failure / guard: form Escape handler does not run when `role="dialog"` (or equivalent open modal) is present in the document.

**References**:

- `services/web/client/src/components/character/CharacterDetailView.tsx`
- `services/web/client/src/components/character/CharacterFormView.tsx`
- `services/web/client/src/components/character/tabContents/magic/CodexSpellSearchDialog.tsx`
- `services/web/client/src/components/character/tabContents/magic/form/CharacterMagicTabEdit.tsx`

---

## FR-campaign-context-url-sync: Cohérence campagne URL / Redux et historique navigateur

**Rule**: Sur toute route scopée campagne (`/{locale}/campaigns/{campaignId}/...`), le contexte Redux `campaignContext.selectedCampaignId` MUST rester aligné sur le `campaignId` de l’URL. Le retour / avance navigateur MUST restaurer un triplet cohérent `(campaignId, groupId, characterId)` côté URL et contexte UI (sidebar, groupes, titre de campagne), sans afficher un personnage d’une campagne dans le contexte d’une autre.

**Scope**:

- Navigation entre campagnes (sélecteur d’espace MJ / sidebar)
- Navigation vers une fiche personnage en campagne
- Historique navigateur (`back` / `forward`) et soft navigation App Router
- Complète FR-sidebar-navigation (contexte Player/GM indépendant de l’URL) et FR-character-detail-view (routes fiche) sans les remplacer : le mode Player/GM reste piloté par Redux ; seul le **campaignId** des routes `/campaigns/...` est synchronisé depuis l’URL

**Requirements**:

- Quand le pathname contient `/campaigns/{campaignId}/`, `selectedCampaignId` MUST être mis à jour vers ce `campaignId` si différent (y compris après `popstate` / back-forward).
- Les groupes affichés en sidebar (et tout cache `group` lié à la campagne sélectionnée) MUST correspondre à `selectedCampaignId` une fois synchronisé.
- Une entrée d’historique vers une fiche personnage en campagne MUST permettre de revenir à la même combinaison campagne + groupe + personnage que lors de la visite d’origine.
- Sur une route `/campaigns/{campaignId}/groups/{groupId}/...`, le groupe `{groupId}` MUST être (re)déplié dans la sidebar après sync / rechargement des groupes (via `groupToOpen`), y compris après un changement de campagne qui a vidé `openGroupId`.
- La synchronisation MUST être déterministe et sans boucle de navigation (pas de `router.push`/`replace` uniquement pour « corriger » le campaignId si l’URL est déjà la source de vérité).

**Prohibitions**:

- Laisser `selectedCampaignId` sur la campagne B après un retour navigateur vers une URL de campagne A.
- Afficher la fiche d’un personnage X (campagne A) sous le chrome / sidebar / groupes de la campagne B.
- Déduire le mode Player vs GM depuis l’URL hors des routes propres à un espace définies par FR-sidebar-navigation (« Space-owned routes ») — ce mode reste géré par FR-sidebar-navigation.

**Tests**:

- Nominal : campagne A / personnage X → campagne B / personnage Y → back navigateur → URL et `selectedCampaignId` = A, fiche X, sidebar groupes de A, groupe de X déplié.
- Edge : forward après ce back → retour cohérent vers B / Y avec groupe de Y déplié.
- Edge : deep link direct vers `/campaigns/{B}/groups/{g}/characters/{y}` avec Redux encore sur A → sync immédiate vers B sans navigation parasite, groupe `g` déplié.
- Failure / guard : pathname hors `/campaigns/...` (ex. `/characters/{id}` espace joueur) → cette règle ne force pas un `selectedCampaignId` campagne.

**References**:

- `services/web/client/src/store/slices/campaignContextSlice.ts`
- `services/web/client/src/components/layout/Sidebar/SidebarEnvironment.tsx`
- `services/web/client/src/hooks/useGroups.ts`
- `services/web/client/src/app/[locale]/campaigns/[idCampaign]/groups/[idGroup]/characters/[idCharacter]/page.tsx`
- `docs/functional-rules.md` — FR-sidebar-navigation, FR-character-detail-view, FR-i18n-navigation

---

## FR-magic-spell-level-categories: Spell Level Categories Without Orphans

**Rule**: On the character magic tab (view and edit), spell-level accordion categories MUST appear only for levels that currently have at least one spell; orphan `spellSlotsByLevel` entries MUST be pruned when no spell remains at that level.

**Requirements**:

- Level accordion sections (cantrips = 0, levels 1–9) MUST be listed from spells present on the active spellcasting block, not from `spellSlotsByLevel` keys alone.
- A level section MUST be shown if and only if at least one spell has that level.
- When the last spell of a level is removed, or a spell’s level is changed so that the previous level has no remaining spells, the corresponding `spellSlotsByLevel` entry MUST be removed from form/persisted state.
- Adding a non-cantrip spell of level N MUST still ensure a `spellSlotsByLevel[N]` entry exists (create with sensible defaults if missing).
- New empty spellcasting blocks MUST NOT seed a level-1 slot row by default; slots are created when the first level ≥ 1 spell is added (or when the user otherwise needs that level’s slots).
- Innate / uses-per-day grouping is unchanged: groups follow `usesPerDay` of existing spells only.
- Accessibility: collapsing empty categories MUST NOT leave focus on a removed accordion item; focus moves to the list region or another remaining category.

**Prohibitions**:

- Showing empty level accordion headers (slots-only levels with zero spells) in view or edit mode.
- Leaving stale `spellSlotsByLevel` keys after the last spell of that level is gone.
- Filling intermediate levels 1…N−1 solely because a spell of level N was added or its level was incremented via the control.

**Tests**:

- Nominal: add a level-6 spell → only cantrips (if any) and level 6 sections appear; remove that spell → level 6 section disappears and `spellSlotsByLevel["6"]` is gone.
- Edge: change a spell from level 1 to 6 via the level control (including stepped increments) → no empty sections for levels 1–5; orphan slot keys for 1–5 are pruned when no spells remain there.
- Edge: two spells at level 3, remove one → level 3 section and slots remain.
- Failure: innate spellcasting still groups only by existing `usesPerDay` values; no by-level orphan categories.

**References**:

- `services/web/client/src/components/character/tabContents/magic/view/CharacterMagicView.tsx`
- `services/web/client/src/components/character/tabContents/magic/form/CharacterMagicTabEdit.tsx`
- `services/web/client/src/utils/magic.utils.ts`
- `docs/functional-rules.md` — FR-character-detail-view

---

## FR-admin-business-kpis: Admin Business KPIs and AARRR Dashboard

**Rule**: The admin client MUST expose a Business navigation group with a product-health dashboard (AARRR funnel) and one KPI page per domain database (Adventure, Session, Payment). KPIs MUST support product decisions, not vanity counters. All routes require authentication; Acquisition is account creation, not anonymous visits.

**Requirements**:

**Navigation**:
- Sidebar folder **Business** with routes `/business` (AARRR dashboard), `/business/adventure`, `/business/session`, `/business/payment`, `/business/accounts` (« Comptes créés », see Acquired Accounts Drill-Down) and `/business/sessions` (« Sessions », see Launched Sessions Drill-Down)
- Existing Payment folder and `/` payment P&L dashboard remain unchanged
- No Media, Gateway, or Keycloak KPI pages

**Funnel (unique Keycloak user, selected period)**:
- Acquisition: Adventure `User.createdAt` (first authenticated API hit)
- Activation: participated in at least one session with status `launched` or `closed`
- Retention: participated in at least two distinct launched sessions
- Referral: `ReferralReferee.firstPurchaseValidatedAt` set
- Revenue: at least one payment `COMPLETED`
- Dashboard MUST show conversion rates between steps, MJ vs player activation split, time series, and health gauges: lobby→launch, wheels in circulation, paying share among activated, users with no shop purchase (sum of unused gift and spent-gift-never-bought)

**Adventure page**: wheels sold vs spent vs stock; **two exclusive KPIs** — unused gift (`balance === 1`, no expense) and spent-gift-never-bought (`balance === 0`, no shop purchase); they MUST NOT overlap; median delay account → first player character / first campaign; campaigns created that never launched; GM concentration (top 10% share of launched tables)

**Session page**: lobby→launch conversion; median time to `launchedAt`; average participants at launch and solo-GM share; early-close vs full 8h; repeat GM/player counts; live snapshot of open launched tables and connected participants

**Payment page**: median delay first launched table → first purchase; gift→paid rate; repeat purchase rate; paying share among activated users; link to `/` for P&L

**Data contract**:
- Each owning API exposes `GET /analytics/business?from&to&period` guarded by realm role `admin` (`@IsAdmin()`)
- Admin UI calls Adventure (`/api`), Session (`/session`), and Payment (`/payment`) via the gateway and composes cross-DB ratios client-side
- Partial service failure MUST NOT blank the whole page: failed domain cards show an error, others render
- Session `launchedAt` is set on launch only; existing launched/closed rows MAY be backfilled as `expiresAt - 8h`
- Adventure `blockedUsers` is the sum of the two exclusive counts (`unusedGiftUsers + spentGiftNeverBought`), not a single `$or` query

**Accessibility**:
- Period presets, refresh, and charts expose accessible names (`aria-label`)
- Keyboard access and visible focus on all controls; `cursor-pointer` on clickable buttons
- Tables have headers; loading / empty / error states are announced in text
- Every KPI and funnel step MUST show a small Info (`i`) icon next to the title. The trigger MUST use `cursor-help`, an accessible name (`Explication du KPI {title}`), and visible focus. Hover (or keyboard focus) shows the definition; on devices without hover, the same icon opens a popover (FR-tooltip-accessibility). The definition MUST state what is counted, over which population, and how to read a high/low value.

**Prohibitions**:
- Using anonymous pageviews or Gateway HTTP volume as Acquisition
- Treating campaign or character creation counts as the primary health metric
- Replacing the Payment P&L dashboard at `/` with the Business funnel
- Sending analytics endpoints without the admin role guard

**Tests**:
- Nominal: each analytics service returns expected counts for a populated period; funnel conversion helper divides successive steps
- Edge: empty period returns zeros; conversion helper returns null when the denominator is 0; unused-gift and spent-gift-never-bought are exclusive; `blockedUsers` equals their sum; `activated` sessions have `launchedAt` null
- Failure: non-admin JWT receives 403 from `/analytics/business`

**References**:
- `services/admin/client/src/config/navigation.ts`
- `services/admin/client/src/app/business/page.tsx`
- `services/adventure/api/src/resources/analytics/analytics.service.ts`
- `services/session/api/src/resources/analytics/analytics.service.ts`
- `services/payment/api/src/resources/analytics/analytics.service.ts`
- `docs/functional-rules.md` — FR-frontend-design, FR-tooltip-accessibility, FR-user-balance-history, FR-session-lobby-wheel-deposit
- `docs/design.md`

### Acquired Accounts Drill-Down

**Rule**: The Acquisition count ("Comptes créés") MUST be clickable and open the list of the accounts it counts, so the admin can inspect who signed up over the selected period.

**Requirements**:

- On `/business`, the Acquisition funnel step and the acquisition KPI are links to `/business/accounts`, which uses the same persisted period (see Admin KPI Period Filter Persistence) and exposes the same period controls
- The list is drawn from the users counted as Acquisition (Adventure `User.createdAt` within the period)
- Accounts deleted in Keycloak are **hidden by default**; a checkbox "Inclure les comptes supprimés" (unchecked by default, resets to page 1) shows them. When hidden, the page states how many were hidden, so that listed + hidden equals the funnel Acquisition count. The funnel Acquisition count itself is unchanged
- Deletion is determined against the whole period, not per page, so pagination and total stay consistent
- Columns: creation date, pseudo (Keycloak `username`), first name, last name, email, wheels balance (`User.balance`), last connection, games played (header « Parties jouées » with an Info tooltip: number of launched tables the account took part in, as GM or player, all time — 0 means not activated per the funnel Activation definition), purchases (total amount of `COMPLETED` payments, all time, only the amount), Keycloak ID (deep link per FR-admin-table-deep-links)
- Last connection is the most recent of Adventure `User.lastSeenAt` (last authenticated API call, written at most once per hour per user; one field shared with FR-admin-user-directory, which owns how it is recorded) and the `lastAccess` of the user's active Keycloak sessions (all clients, read at request time). Users with neither show "—"; a Keycloak session read failure falls back to `lastSeenAt` only
- The purchases amount is a link to `/payments?userId={keycloakId}`, which opens the admin payments list filtered on that user (accessible name states the user and that it opens their payments)
- Activation comes from Session and purchases from Payment; the admin UI composes them client-side for every listed account of the period, in batches (≤ 1000 user IDs per call). If any batch of Session or Payment fails, that domain's columns show "—" with a text notice; the rest of the table renders
- Default sort: most recent creation first. Columns « Créé le » (default, descending; a click toggles to ascending), « Solde (wheels) », « Dernière connexion », « Parties jouées » and « Achats » are sortable: first click sorts descending, second ascending; empty values ("—") always come last; ties keep the most recent creation first. Sorting applies to the whole listed period, not only the visible page, and returns to page 1
- Sorting and pagination (page size 25) are done client-side over the full period list returned by Adventure
- Sortable headers are buttons with an accessible name, visible focus and `cursor-pointer`; the active column exposes `aria-sort`
- Identity fields (pseudo, names, email) are read from Keycloak at request time and MUST NOT be copied into the Adventure database
- When shown, a deleted account displays "Compte supprimé" in the identity columns. If Keycloak cannot be read, the list falls back to all period accounts with "Identité indisponible" and a text notice that deleted accounts could not be filtered; it never fails the whole list
- Data contract: Adventure `GET /analytics/business/accounts?from&to&includeDeleted` returns every listed account of the period (response includes `total` and `deletedCount`, `null` when unknown); Session and Payment `POST /analytics/business/users-activity` with body `{ userIds }` (max 1000 UUIDs); all guarded by `@IsAdmin()`
- Loading, empty ("Aucun compte créé sur la période") and error states are announced in text; the table has headers and a caption; pagination controls have accessible names and visible focus; a back link returns to `/business`

**Prohibitions**:

- Listing users outside the selected period; listed + hidden deleted accounts differing from the funnel Acquisition count
- Showing deleted accounts when the checkbox is unchecked
- Persisting Keycloak identity data (pseudo, names, email) in Adventure
- Writing `lastSeenAt` more than once per hour per user
- Exposing the accounts or users-activity endpoints without the admin role guard

**Tests**:

- Nominal: the endpoint returns users created in the period, newest first, with balance, last connection (max of `lastSeenAt` and Keycloak session `lastAccess`) and Keycloak identity fields, deleted accounts are excluded by default with `deletedCount` reported, and `total` equals the acquisition count with `includeDeleted=true`; users-activity returns launched-table counts (Session) and completed purchase count/total (Payment) per requested user
- Edge: empty period returns `total: 0` and an empty list; with `includeDeleted=true` a user deleted in Keycloak returns "deleted" identity; sorting by purchases puts accounts whose Payment data failed last and keeps creation order on ties; users-activity returns zeros for unknown users; `lastSeenAt` is not rewritten within the hour (see FR-admin-user-directory)
- Failure: non-admin JWT receives 403; a Keycloak failure returns all period accounts as "unavailable" with `deletedCount: null`; users-activity rejects more than 1000 or non-UUID IDs (400)

**References**:

- `services/adventure/api/src/resources/analytics/analytics.controller.ts`
- `services/adventure/api/src/resources/analytics/analytics.service.ts`
- `services/adventure/api/src/resources/user/keycloak.service.ts`
- `services/adventure/api/src/resources/user/user.service.ts`
- `services/session/api/src/resources/analytics/analytics.service.ts`
- `services/payment/api/src/resources/analytics/analytics.service.ts`
- `services/admin/client/src/app/business/accounts/page.tsx`
- `services/admin/client/src/app/business/page.tsx`
- `services/admin/client/src/lib/acquiredAccounts.ts`

### Launched Sessions Drill-Down

**Rule**: The admin MUST be able to list the launched sessions of the selected period, open the detail of each one (members, role, character played, wheels deposited by whom, duration), and find every session a given account took part in from the acquired accounts list.

**Requirements**:

- **List** `/business/sessions`: sessions with `launchedAt` within the persisted period (see Admin KPI Period Filter Persistence), status `launched` or `closed`; lobby-only sessions (`activated`, never launched) are excluded. Same period controls as the other Business pages
- List columns: launch date, campaign name, GM (pseudo), participant count at launch, duration, end state, total wheels deposited. Default sort: most recent launch first; « Lancée le », « Durée » and « Participants » are sortable (same sort behavior as the accounts list); client-side pagination (page size 25)
- **Account filter**: `/business/sessions?userId={keycloakId}` lists the sessions that account took part in (as GM or player), **all time** (period ignored while the filter is set), and shows a removable chip naming the account. In the acquired accounts list, the « Parties jouées » count is a link to this filtered view (accessible name states the account and that it opens their sessions); a count of 0 stays plain text
- **Detail** `/business/sessions/{id}`: header with code, campaign, GM, created / launched / ended dates, duration and end state; a members table with pseudo, role (« MJ » / « Joueur »), character played, wheels deposited, joined at, and presence (« Jusqu'à la fin » / « Parti en cours de session »). Each pseudo links to `/business/sessions?userId=…` and the Keycloak ID column follows FR-admin-table-deep-links. Back link returns to the list, keeping the filter
- **Duration** = end − `launchedAt`, where end is `deletedAt` for `closed` sessions and now for `launched` ones (shown « en cours »). **End state**: « En cours », « Fermée par le MJ », or « Expirée (8 h) » (closed with `deletedAt` ≥ `expiresAt`)
- **Launch roster snapshot**: at launch, Session persists, in the same write that sets `launchedAt`, an immutable snapshot of each participant: `userId`, role (GM = `creatorUserId`), `characterId`, wheels deposited (from the Redis deposit map read by the launch gate), `joinedAt`. Members and wheels in the admin views come from this snapshot, so members who leave after launch remain listed (marked as left). The character played is the participant's current `characterId` when still present, otherwise the snapshot one; when it differs from the launch character, both are shown
- Sessions launched before the snapshot existed: members come from the current participant rows, wheels show « Non enregistré » (never inferred), and a text notice explains it
- Pseudos (Keycloak `username`), character names and campaign names are resolved at request time by Adventure from IDs and MUST NOT be copied into Session. Deleted account → « Compte supprimé »; deleted character → « Personnage supprimé »; no character → « — »; resolution failure → raw ID with a text notice, the table still renders
- Data contract: Session `GET /analytics/business/sessions?from&to` and `?userId`, `GET /analytics/business/sessions/{id}`; Adventure `POST /analytics/business/lookup` with body `{ userIds, characterIds, campaignIds }` (≤ 1000 IDs per list, UUIDs / ObjectIds validated); all guarded by `@IsAdmin()`
- The snapshot write MUST NOT change launch behavior, the wheel quota gate, WebSocket events or payloads (FR-session-lobby-wheel-deposit, FR-session-websocket-lifecycle)
- Accessibility: tables have headers and a caption; sortable headers expose `aria-sort`; links and chips have accessible names, visible focus and `cursor-pointer`; loading, empty (« Aucune session lancée sur la période ») and error states are announced in text

**Prohibitions**:

- Listing sessions that were never launched
- Inferring past wheel deposits from balance history or quota when no snapshot exists
- Persisting Keycloak identity, character or campaign names in the Session database
- Exposing these endpoints without the admin role guard

**Tests**:

- Nominal: launch stores the snapshot with roles, characters and the deposit map; the list returns period sessions newest first with duration and end state; the `userId` filter returns sessions where the user is GM or snapshot/current participant
- Edge: a member who left after launch still appears as left; a pre-snapshot session shows « Non enregistré »; an expired session reports « Expirée (8 h) » and a ~8 h duration; a character changed mid-session shows both; empty period returns an empty list
- Failure: non-admin JWT receives 403; unknown session id returns 404; launch rejected by the quota gate writes no snapshot; lookup rejects more than 1000 IDs (400); a lookup failure keeps the table with raw IDs and a notice

**References**:

- `services/session/api/prisma/schema.prisma`
- `services/session/api/src/resources/session/session.service.ts`
- `services/session/api/src/resources/analytics/analytics.service.ts`
- `services/adventure/api/src/resources/analytics/analytics.service.ts`
- `services/admin/client/src/app/business/sessions/page.tsx`
- `services/admin/client/src/app/business/sessions/[id]/page.tsx`
- `services/admin/client/src/app/business/accounts/page.tsx`
- `services/admin/client/src/config/navigation.ts`
- `docs/functional-rules.md` — FR-session-lobby-wheel-deposit, FR-session-websocket-lifecycle, FR-admin-table-deep-links

### Admin KPI Period Filter Persistence (formerly FR-admin-kpi-period-persistence)

**Rule**: The admin day-count period filter (preset and chart granularity) MUST persist across navigation between admin pages that expose it, so changing page does not reset the selected window.

**Requirements**:

- Applies to all admin pages that expose the period presets (7 / 30 / 90 / 365 days) and chart granularity: Payment P&L `/` and Business KPI pages `/business`, `/business/adventure`, `/business/session`, `/business/payment`
- Selecting a preset or granularity on one of these pages MUST be reused on the others without reset
- Persistence lasts for the current browser tab session (survives in-app navigation and refresh in the same tab)
- Default when no stored selection exists: 30 last days, granularity `daily`
- Invalid or out-of-range stored values MUST fall back to that default
- Period controls keep their existing accessible names (`aria-label` / `aria-pressed`) per FR-admin-business-kpis

**Prohibitions**:

- Resetting preset or granularity to the default solely because the user navigated to another admin KPI page
- Persisting a period selection that is not one of the defined presets or granularities

**Tests**:

- Nominal: selecting "12 derniers mois" on `/business` then opening `/business/session` keeps that preset and its granularity
- Edge: a stored invalid preset index falls back to 30 days / daily
- Failure: missing stored selection uses the default 30 days / daily

**References**:

- `services/admin/client/src/hooks/useBusinessPeriodLoader.ts`
- `services/admin/client/src/hooks/useKpiPeriodSelection.ts`
- `services/admin/client/src/lib/businessPeriod.ts`
- `services/admin/client/src/lib/kpiPeriodPersistence.test.mjs`
- `services/admin/client/src/components/kpi/PeriodControls.tsx`
- `services/admin/client/src/app/page.tsx`
- `docs/functional-rules.md` — FR-admin-business-kpis, FR-frontend-design

---

## FR-npc-player-link: NPC to Player Character Link

**Rule**: An NPC MAY be linked to at most one Player character. A Player character MAY have zero or more linked NPCs. All linking UX (Companions tab, discreet NPC header, nested Player-sidebar rows, create-already-linked) is **Player space only** (`contextMode === "player"`, FR-sidebar-navigation). GM campaign space MUST NOT show, nest, or manage this relation. During an active session, GM **read and combat** of player-owned companions is defined by FR-session-player-companion-combatants (not by this rule).

**Cardinality**:

- NPC → Player: optional many-to-one (`0..1`). An NPC is either unlinked or linked to exactly one Player.
- Player → NPCs: one-to-many (`0..N`).
- Linking an already-linked NPC to another Player MUST replace the previous link (reassignment), not create a second link.

**Data model**:

- Source of truth is a single optional field on the NPC: `linkedPlayerId` (Mongo ObjectId referencing a Player character).
- The Player document MUST NOT store a duplicated list of NPC ids as source of truth (derive the list by querying NPCs with that `linkedPlayerId`).
- `linkedPlayerId` is omitted / `null` when the NPC is unlinked.
- The field is NPC-only. It MUST NOT exist on Player discriminators.

**Ownership and validation**:

- The target of `linkedPlayerId` MUST be an existing, non-deleted character with `kind: 'player'`.
- The NPC and the target Player MUST share the same `createdBy` (same owner). Cross-owner links (e.g. GM campaign NPC → another user's Player) are out of scope for this rule.
- Reject linking to an NPC, to a deleted Player, or to a Player the requester does not own.
- Create and update NPC DTOs MUST accept optional `linkedPlayerId` (`null` unlinks).
- Soft-deleting a Player MUST either unlink its NPCs (`linkedPlayerId` set to `null`) or soft-delete those NPCs when the user explicitly chooses cascade deletion (FR-player-companion-choice). Soft-deleting an NPC removes it from the Player's companion list.
- Duplicating a Player with linked companions follows **FR-player-companion-choice** (explicit user choice). Duplicating a Player with zero linked companions or duplicating with « Player only » MUST leave companions on the source Player. Duplicating an NPC MUST copy `linkedPlayerId` when present (the copy stays linked to the same Player).

**Player space vs GM space** (FR-sidebar-navigation):

- Context is `environment.contextMode`, not the URL. Player space = `player`. GM space = `gm`.
- Linking UX (link / unlink / create-linked, draft Companions-tab edits) MUST render only when `contextMode === "player"`.
- In GM campaign space (no session, or campaign group lists / campaign character routes), the same Player or NPC sheet MUST keep the existing five tabs, MUST NOT show the Companions tab, MUST NOT show the linked-Player footer shortcut, and MUST NOT expose link / unlink / create-linked actions.
- **Session exception (GM only)**: while the requester is the session GM, they MAY **edit character data** of a session-assigned Player and of its linked NPCs (FR-session-player-companion-combatants). They MUST NOT manage liaisons: no link, unlink, reassign, or create-linked, and `linkedPlayerId` MUST NOT be changed via session `gm-edit`. The assigned Player sheet MAY show the Companions tab without liaison actions (list + navigation only). Opening a companion NPC sheet in that session MAY show the linked-Player footer shortcut (navigation only). Campaign group lists stay unchanged.
- Query param `linkedPlayerId` on NPC creation MUST be ignored in GM space.
- The `linkedPlayerId` field MAY still exist on documents that also belong to a campaign group; GM campaign lists MUST treat those NPCs as ordinary group members (no link label, no nesting under the Player, no companion count).

**Player character sheet — Companions tab**:

- Complements FR-character-detail-view: in **Player space only**, Player sheets gain a sixth tab; NPC sheets and all GM-space sheets keep the existing five tabs.
- Tab id: `companions`. Labels (i18n `characterDetail.tabs.companions`): FR « Compagnons », EN « Companions », ES « Compañeros ».
- Tab accent color: existing design token `purple` (`--purple` / `bg-purple`) with **white** text when active (the only tab with light text: black is unreadable on the violet `primary`, `docs/design.md` violet usage rule). Do not invent a new color.
- Tab is visible in read and edit modes on Player sheets in Player space only (typically standalone `/characters/[id]` while `contextMode === "player"`). Campaign character routes while `contextMode === "gm"` MUST NOT show it.
- Read mode: list linked NPCs as **Cards** (existing `Card` primitive, `bg-card` / `bg-gray-middle-light`) in the Companions tab bento grid (full width below `xl`, two per row from `xl`; see layout section below). Each card MUST reuse the read-mode « Personnage » card presentation (FR-character-identity-card): the NPC name is the card heading (bold, tab violet `text-primary-light`) with the nickname in muted italic « » below, in the column beside the avatar (4:5, User placeholder when missing); the same NPC fact cells as the « Personnage » card (Type + subtype, Alignement, Facteur de puissance + XP) MUST render **in that column under the name block**, using the vertical space next to the avatar (they MUST NOT sit on a separate full-width band below the header row). **Type** and **Alignement** MUST appear **side by side** (two columns) on typical viewports; an odd third cell (FP / XP) spans the row below. When the NPC belongs to a group, the first group label MAY appear as a muted line under the name block. The fact cells MUST come from the same source as the « Personnage » card so both surfaces stay identical. Cards in the same bento row MUST stretch to equal height (`h-full` on the card, grid default align-stretch). A **reserved min-height band** for the nickname line MUST keep cards without a nickname the same header height as cards with one (bento row alignment). Cards MUST NOT show a PNJ kind badge (the tab is NPC-only) and MUST NOT show « Lié à {Player} » (already on the Player sheet). The **full card surface** MUST navigate to the NPC sheet (not only the avatar or the name). Empty state is explicit. Names truncate (`truncate` / `min-w-0`).
- Read and edit mode (Player space, liaison actions enabled): the same list plus actions to **link** an owned **Player-space** unlinked NPC (no group — the same set as root NPC rows in Mes personnages), **unlink**, and **create** a new NPC already linked to this Player. Managing liaisons MUST NOT require entering full-sheet edit mode for the other tabs. **Create** MUST open the existing create-character dialog limited to **manual NPC** and **community library (Codex)** (no Player choice). Manual NPC and Codex MUST preserve `linkedPlayerId` through to the NPC create form. Codex in this flow MUST search monsters only (kind-preserving: a premade Codex player is not an NPC). The link picker MUST NOT list NPCs that belong to a campaign group. Reassignment of an NPC already linked to another owned Player MUST ask for confirmation.
- Link and unlink from this tab MUST persist `linkedPlayerId` **immediately** via the NPC update API (same persistence semantics as FR-sidebar-npc-link: Redux Player-space NPC lists update on success, success/error toasts). Clicking unlink MUST open the unlink confirmation dialog defined in FR-sidebar-npc-link; the API call runs only after confirmation. Unlink MUST be a footer action below the card identity (not beside the avatar) and MUST remain outside the navigation hit target. The Companions tab MUST NOT use draft-only liaisons or a dedicated Save control for link/unlink.
- Keyboard, `tablist` / `tab` / `tabpanel` ARIA, visible focus, and error-tab indicators follow FR-character-detail-view and FR-frontend-design. Sidebar NPC rows still require a text kind badge (color MUST NOT be the only channel). Companions-tab cards MUST NOT repeat that badge.

**Companions tab — bento layout** (aligned with FR-character-history-bento-layout / FR-character-inventory-bento-layout):

- The tab MUST use the shared viewport bento grid (`BENTO_GRID_CLASS`: 2 / 4 / 12 columns, one gap) with its slots in a dedicated layout file; every card is a direct grid child (the companion list uses `display: contents` with `role="list"`), no `h-fit`. Fixed bands (toolbar, empty state) leave no empty cell at 2 / 4 / 12 columns; only the last row of the companion list MAY be partial (variable count).
- **With companions** (decision 2026-11-13 amended twice): liaison actions (when enabled) form a full-width toolbar row (link `secondary`, create-linked `primary`); each companion card is a direct grid child: **full width below `lg`** (`col-span-2` / `sm:col-span-4`, mobile and tablet unchanged), **half width from `lg`** (`lg:col-span-2`, two cards per row — laptop), **a third from `xl`** (`xl:col-span-4`, three cards per row) so cards stop growing past tablet width on larger screens. `CharacterIdentityCard`'s fact-cell columns are driven by the card's own `@container` width, not the viewport, so they keep reflowing correctly at three per row.
- **Empty state**: no free-floating bordered box. Two `GeneralSectionCard` on one band: **« Aucun compagnon pour l'instant »** (description; when liaison actions are enabled the link / create-linked buttons sit inside this card, at its bottom right, the separate toolbar is not rendered and the « boutons ci-dessus » hint is removed) and **« Quelques exemples »** (the examples separated by a thin line, FR-character-statistics-card, decision 2026-11-13: no background, with a decorative icon; three from 2026-11-13 — familiar, druid Wild Shape, secondary NPC). Full width each below `lg` (decision 2026-11-13 amended: raised from `sm` — two side-by-side cards were too cramped on tablet and narrow laptop widths), 2 + 2 at `lg`, 8 + 4 at `xl`. Session GM (no liaison actions): same two cards, no buttons.
- **Empty-state CTA row** (decision 2026-11-13, amended twice same day): the link / create-linked buttons in the « Aucun compagnon pour l'instant » card MUST stay on a single row at every screen width (no wrap, no horizontal scroll). Below a **375px** viewport width (custom breakpoint, `min-[375px]:`, not the `sm` token), each button is **icon-only** (label `sr-only`, `aria-label` set to the button's full text, same pattern as `InitiativeTrackerTurnControls`); from 375px, the label becomes visible again (`sr-only min-[375px]:not-sr-only`) alongside the icon, matching the design.md §6.1 "icon-only responsive buttons" convention. The breakpoint is a deliberate accepted trade-off (decision 2026-11-13, product call): with the real `Inter Tight` font and page/card padding, 375px fits the FR and EN labels (measured minimum ~350px / ~380px) but **not** the longest ES translation (measured minimum 420px) — on an ES phone narrower than ~420px, the ES label can be clipped at the right edge of the card between 375px and 420px. If this is reported as a real-world issue, lower the breakpoint is not the fix (it would only move the same trade-off); shorten the ES strings or switch to per-locale breakpoints instead.
- Card headings use the tab violet as text (`text-primary-light`, `docs/design.md` violet usage rule: `purple` is unreadable as text on `bg-card`).
- Create-linked is a `primary` button (white fill, dark text, like the sheet Edit button); link stays `secondary`.
- The Companions skeleton (FR-character-sheet-skeleton) MUST use the same grid and slots (toolbar row + companion card placeholders).
- Tests: nominal — with companions, one grid whose direct children are the toolbar and the cards with their slot classes, companion slot carries `lg:col-span-2 xl:col-span-4`; edge — empty state cards carry `lg:col-span-2` / `xl:col-span-8` and `xl:col-span-4` (no `sm`-level split) and render with unique headings resolving `aria-labelledby`, buttons inside the first card when actions are enabled; guard — session GM empty state renders no link / create button; edge — empty-state CTA buttons have `aria-label`, an `sr-only sm:not-sr-only` label span, and their row wrapper has no `flex-wrap`.

**Companions tab — search** (decision 2026-11-13):

- With at least one companion, the toolbar row MUST always render (also for the session GM, without liaison buttons) and start with a search field; liaison buttons (when enabled) follow it on the same row. The empty state (no companion) is unchanged: no search field.
- Filtering is client-side and live (no API call): a companion matches when its display name (first + last name) or its nickname (`surname`) contains the query, ignoring case and diacritics; a blank query shows every companion. Matches keep the alphabetical order.
- No match: a full-width message « Aucun compagnon ne correspond à « {query} » » without any button (decision 2026-11-13: clearing stays on the search field's clear control and Escape).
- Accessibility: the field has an accessible label (`type="search"`), a keyboard-operable clear button when non-empty, Escape clears the field, and the result count is announced in a polite live region.
- The Companions skeleton keeps the toolbar row (search placeholder) so the layout does not shift.
- Tests: nominal — name and nickname match, diacritics and case ignored; edge — no match, then clearing restores the full list; guard — empty state renders no search field, and the session GM (no liaison actions) still gets the search field.

**NPC character sheet — linked Player footer shortcut**:

- Complements FR-character-detail-view: the NPC header MUST stay limited to name and CR/XP (and group label when present). The linked Player MUST NOT appear in the NPC header (keeps the fixed header compact on mobile).
- In **Player space only**, when `linkedPlayerId` is set, the character sheet **footer** (same sticky band as Edit / PDF — including when passed into `CombatBanner` during a session) MUST expose a discreet navigation control to the linked Player sheet.
- Copy (i18n `characterDetail.npc.linkedTo`): FR « Lié à {name} », EN « Linked to {name} », ES « Vinculado a {name} ». Long names MUST truncate (`truncate` / `min-w-0`) with full text in `title` when truncated.
- Visual treatment: **secondary** button matching **Export PDF** in the same footer row (`variant="secondary"`, FR-frontend-button-system; same text/icon sizing). When both are visible, they MUST appear adjacent with a **pipe** separator (`|`) between linked-Player navigation and Export PDF (Lié à {name} | Export PDF). An icon MUST NOT be the only channel (visible text label required).
- The footer shortcut MUST render even when Edit / PDF controls are hidden (e.g. session GM read-only on a companion), as long as the linked-Player navigation is allowed for that context.
- When unlinked, the control MUST NOT render. When `contextMode === "gm"` outside the session-GM companion exception, it MUST NOT render. In session, the session GM MAY use it on companion NPC sheets (navigation only — FR-session-player-companion-combatants).
- Keyboard-operable with visible focus; MUST NOT expose liaison management (unlink remains sidebar / Companions tab on the Player sheet).

**Player sidebar (Mes personnages)**:

- Complements FR-characters-without-group without changing that endpoint: `GET /characters/players/without-group` remains Player-only and MUST NOT return NPCs. Unlinked without-group NPCs are loaded via a dedicated NPC query (same owner, empty `groups`, `linkedPlayerId` absent/`null`). Linked NPCs are loaded by a batch query on the visible Player ids.
- **Root rows**: Player characters without group, plus **unlinked** NPCs without group. Unlinked NPC rows use the same actions as other character rows (FR-sidebar-context-actions) plus link (FR-sidebar-npc-link), and a non-color-only PNJ kind badge.
- **Nested rows**: NPCs linked to a visible Player appear **under that Player**, not as root rows (no duplicate: a linked NPC MUST NOT also appear at the root even if `groups` is empty). Nested rows MUST use a stronger indent than root rows (`mt-1 ml-3` nest). A continuous vertical `purple` rail alongside the whole nested list MUST NOT be used. The **selected** nested NPC row MUST use the same selection style as other character rows (`docs/design.md` §5.5: `bg-white/15`, bold white text, no left bar). Color MUST NOT be the only channel: nesting, list structure, and the companions list accessible name remain required.
- Nested and root NPC rows navigate to the NPC sheet, expose Edit / Delete / Duplicate / PDF coming-soon (FR-character-sheet-pdf-export), link/unlink (FR-sidebar-npc-link), and show a PNJ kind badge.
- NPCs that belong to a campaign group remain in the GM group list; if they are also linked, they additionally nest under their Player in the Player sidebar.

**GM sidebar (group lists)**:

- Campaign group lists MUST NOT show the linked Player name, a companion count, nested companion rows, or any other linking affordance.
- Group membership is unchanged: a linked NPC that belongs to a group still appears in that group as a normal character row. This rule MUST NOT hide it from the GM list.
- The in-session GM sidebar section **Joueurs (session)** MAY nest companions under assigned Players (FR-session-player-companion-combatants). That exception MUST NOT leak into campaign group lists.

**Accessibility**:

- Nested sidebar lists MUST use a list structure with accessible names (Player name + companion list; each NPC name includes a PNJ kind label). Root unlinked NPCs MUST also include the PNJ kind label in their accessible name.
- Link / unlink / create controls MUST be keyboard-operable with visible focus.
- Reassignment and unlink confirmation dialogs follow FR-sidebar-context-actions (Enter confirm, Escape cancel).

**Prohibitions**:

- Allowing an NPC to be linked to more than one Player at a time.
- Storing the relation only on the Player (divergent lists).
- Returning NPCs from `GET /characters/players/without-group`.
- Showing the Companions tab on NPC sheets.
- Showing « Lié à {Player} » (or any linked-Player navigation) in the NPC sheet header or tab row.
- Showing « Lié à {Player} » or a PNJ kind badge on Companions-tab cards.
- Showing the Companions tab, « Lié à », link/unlink/create-linked actions, or GM-sidebar link labels when `contextMode === "gm"`, except the session-GM surfaces in FR-session-player-companion-combatants (character-data edit allowed; liaison management still forbidden).
- Offering a Player choice in the Companions « create linked » dialog (NPC + Codex only).
- Offering campaign-group NPCs in the Player-space link picker.
- Using draft-only companion liaisons on the Player sheet Companions tab (immediate persist is required).
- Hiding unlinked without-group NPCs from the Player sidebar.
- Showing a linked NPC both nested under its Player and as a root row.
- Cascade-deleting linked NPCs when deleting a Player without explicit user confirmation (FR-player-companion-choice).
- Using a new undocumented tab color instead of the existing `purple` token.
- Cross-owner links in this version.

**Tests**:

- Nominal: in Player space, link an owned NPC to an owned Player **and save the Player form** → NPC has `linkedPlayerId`; Player Companions tab lists it; Player sidebar nests it under that Player.
- Nominal: selecting an NPC in the Companions picker while editing does not persist until Save.
- Nominal: unlinking a companion from the Companions tab opens the unlink confirmation dialog; on confirm `linkedPlayerId: null` is persisted immediately and the card leaves the list; Cancel/Escape keeps it linked.
- Nominal: Companions « create linked » opens the create-character dialog limited to NPC + Codex; a Codex monster pre-fills the NPC form with `linkedPlayerId`.
- Nominal: Player with several linked NPCs shows all of them nested in the Player sidebar and listed on the tab as a responsive Card grid with avatar, name, and CR/XP (no kind badge).
- Edge: unlinked without-group NPC appears as a root row in the Player sidebar; NPC sheet has no Companions tab and no « Lié à » metadata.
- Edge: in Player space, linked NPC footer shows « Lié à {PlayerName} » navigating to the Player sheet; NPC header has no linked-Player line; no Companions tab on the NPC sheet.
- Edge: nested linked NPC rows use a stronger indent; only the selected nested NPC shows the sidebar selection rail; the companions list keeps an accessible name.
- Edge: in GM campaign space, a Player sheet does not expose the Companions tab; an NPC sheet does not show « Lié à »; group lists do not show link labels or nested companions.
- Edge: session GM may edit an assigned Player sheet and a linked NPC sheet; the Companions tab lists companions without link/unlink/create; PATCH of `linkedPlayerId` by the GM is rejected (FR-session-player-companion-combatants).
- Edge: reassign NPC from Player A to Player B → only B lists it; confirmation required.
- Edge: delete Player with « keep companions » → NPCs survive with `linkedPlayerId: null` (FR-player-companion-choice).
- Edge: delete Player with « delete companions too » → linked NPCs are soft-deleted (including NPCs in campaign groups).
- Edge: duplicate Player with « Player only » does not move/copy NPC links; duplicate with companions follows FR-player-companion-choice; duplicate NPC keeps the same `linkedPlayerId`.
- Failure: `linkedPlayerId` pointing at an NPC, a deleted Player, or another user's Player is rejected.
- Failure: without-group Player endpoint still excludes NPCs.
- Failure: the Companions link picker does not include NPCs that have a group.

**References**:

- `services/adventure/api/src/resources/character/npc/` (schema, DTOs, service)
- `services/adventure/api/src/resources/character/core/schemas/character.schema.ts`
- `services/web/client/src/components/character/CharacterTabs.tsx`
- `services/web/client/src/components/character/CharacterDetailView.tsx`
- `services/web/client/src/components/character/NpcLinkedPlayerFooterLink.tsx`
- `services/web/client/src/components/character/tabContents/companions/CharacterCompanionsTabContent.tsx`
- `services/web/client/src/components/character/tabContents/companions/CompanionNpcCard.tsx`
- `services/web/client/src/components/character/tabContents/companions/view/CompanionsEmptyState.tsx`
- `services/web/client/src/components/character/tabContents/companions/shared/companionsBentoLayout.ts`
- `services/web/client/src/components/layout/Sidebar/CharactersWithoutGroupList.tsx`
- `services/web/client/src/components/layout/Sidebar/GroupList.tsx`
- `docs/functional-rules.md` — FR-character-detail-view, FR-characters-without-group, FR-sidebar-navigation, FR-sidebar-context-actions, FR-character-duplicate, FR-character-sheet-pdf-export, FR-frontend-design, FR-session-player-companion-combatants
- `docs/design.md` (tab colors, sidebar, accessibility)

---

## FR-player-space-codex-character-creation: Player Space Character Creation from Codex

**Rule**: In Player space (`contextMode === "player"`, FR-sidebar-navigation), creating a character from **Mes personnages** MUST use the same choice dialog as campaign groups: manual Player, manual NPC, or community library (Codex). Codex import MUST preserve kind (monster → NPC, premade player → Player). Characters created this way MUST have empty `groups`.

**Scope**:

- Complements FR-codex-search-filters (monster + premade-player search, kind-preserving drafts), FR-npc-player-link (Player-space NPCs, empty groups, sidebar nesting), FR-characters-without-group (Players without group), and FR-frontend-design.
- Campaign group creation uses the same Codex kind-preserving behavior (FR-codex-search-filters); only the destination group differs (`groups: []` here vs current group in GM space).
- Does not change in-session read-only Codex browse (FR-session-gm-codex-library).
- Companions-tab « create already linked » (FR-npc-player-link) reuses this dialog limited to NPC + Codex, with `linkedPlayerId` forwarded.

**Sidebar entry**:

- The **Créer un personnage** control in `CharactersWithoutGroupList` MUST open the existing create-character dialog (same copy, layout, and Codex availability state as campaigns), not navigate directly to `/characters/new/players`.
- Choice order and labels (builder first, « PJ – fiche vierge », « PNJ – fiche vierge ») follow FR-ruleset-character-builder (Entry point, decision 2026-12-10).
- Manual **Player** MUST navigate to `/characters/new/players`.
- Manual **NPC** MUST navigate to `/characters/new/npcs`.
- **Community library** MUST open the same Codex search dialog as campaigns when Codex is available; the control MUST stay disabled with the existing `codexUnavailable` message when Codex is down (`useCodexHealth`).

**Codex flow** (kind preserved):

- The Codex dialog MUST reuse the campaign search: entity-type filter (monsters, players, both), game-system filter, language, pagination, and preview.
- Confirming a Codex **monster** MUST store an NPC draft and continue to `/characters/new/npcs?fromCodex=1`.
- Confirming a Codex **premade player** MUST store a Player draft and continue to `/characters/new/players?fromCodex=1`.
- Field mapping copies compatible stats/profile/actions onto the matching discriminator. It MUST NOT change the character kind.
- Closing the Codex dialog without selection MUST clear drafts and MUST NOT leave a dangling create route as the user's destination.
- Created characters MUST have `groups: []`. Optional `linkedPlayerId` remains Player-space only (FR-npc-player-link). The sidebar Codex entry does not set it; the Companions « create linked » entry MUST set it on NPC drafts (including Codex monster → NPC form).

**Accessibility (FR-frontend-design)**:

- Dialog trigger, type choices, and library browse control MUST keep accessible names (`aria-label`) already used by `CreateCharacterDialog`.
- Keyboard: Tab through choices, Enter/Space activate, Escape closes the dialog without navigating.
- Codex unavailable state MUST remain perceivable (`aria-describedby` on the disabled browse button).
- Visible focus on dark surfaces; color MUST NOT be the only disabled-state channel.

**Prohibitions**:

- Direct sidebar navigation to `/characters/new/players` that skips the type/library choice when Codex/NPC creation is available.
- Assigning a campaign group to characters created from this Player-space flow.
- Transforming a Codex premade player into an NPC, or a Codex monster into a Player.
- Duplicating campaign `CreateCharacterDialog` copy or layout with a second visual pattern.
- Hardcoded labels bypassing i18n.
- Opening a second WebSocket or mutating session state as part of this create flow.

**Tests**:

- Nominal: Player-space « Créer » opens the dialog; choosing Player / NPC / library matches campaign choices.
- Nominal: Companions « create linked » → Codex monster pre-fills the NPC form with `linkedPlayerId` and empty `groups`.
- Nominal: Codex premade player selection pre-fills the Player-space Player form with empty `groups`.
- Edge: Codex unavailable disables library browse and exposes `codexUnavailable`.
- Edge: canceling Codex does not persist a draft into a later create.
- Failure: Player-space Codex create MUST NOT attach the new character to a campaign group.

**References**:

- `services/web/client/src/components/dialogs/CreateCharacterDialog.tsx`
- `services/web/client/src/components/layout/Sidebar/CharactersWithoutGroupList.tsx`
- `services/web/client/src/app/[locale]/campaigns/[idCampaign]/groups/[idGroup]/characters/new/npcs-codex/page.tsx`
- `services/web/client/src/components/character/MonsterCodexDialog.tsx`
- `docs/functional-rules.md` — FR-codex-search-filters, FR-npc-player-link, FR-characters-without-group, FR-sidebar-navigation, FR-frontend-design
- `docs/design.md`

---

## FR-sidebar-npc-link: Player Sidebar NPC Link and Unlink

**Rule**: In Player space (`contextMode === "player"`), NPC rows in **Mes personnages** MUST expose link and unlink from the same secondary-action menu as other character actions (right-click on desktop, overflow `⋯` on tablet/mobile). These actions persist immediately on the NPC (`linkedPlayerId`). They MUST NOT appear on Player rows, nor in GM space.

**Scope**:

- Complements FR-npc-player-link (cardinality, ownership, reassignment confirmation, sidebar nesting). Companions-tab link/unlink uses the same immediate persistence path.
- Complements FR-sidebar-context-actions (same action set on context menu and overflow; session-disabled when `disabledInSession`).
- Complements FR-frontend-design (keyboard, visible focus, accessible names, i18n).

**NPC menu actions**:

- **Unlinked root NPC**: menu item **Link to a character** (i18n: FR « Lier à un personnage », EN « Link to a character », ES « Vincular a un personaje »). MUST open a Player picker dialog listing owned Players currently visible in Mes personnages (without-group Players). Confirming a Player MUST persist `linkedPlayerId` immediately and nest the NPC under that Player. Empty state MUST be explicit when no Player is available. The picker MUST NOT list NPCs, GM-only characters, or Players the requester does not own.
- **Linked nested NPC**: menu item **Unlink** (i18n: FR « Délier », EN « Unlink », ES « Desvincular »). MUST open an unlink confirmation dialog (same as Companions-tab unlink); confirming MUST persist `linkedPlayerId: null` immediately, Cancel/Escape MUST abort with no change. After success, the NPC MUST leave the nested list: without-group NPCs become a root row; NPCs that still belong to a campaign group MUST disappear from Mes personnages (they remain in the GM group list).
- **Linked nested NPC**: menu item **Link to another character** (i18n: FR « Lier à un autre personnage », EN « Link to another character », ES « Vincular a otro personaje »). MUST open the same Player picker, excluding the currently linked Player. Confirming a different Player is a **reassignment** and MUST ask for confirmation (FR-npc-player-link). On confirm, persist the new `linkedPlayerId` immediately and nest under the new Player.

**Persistence**:

- Sidebar and Companions-tab link/unlink/reassign MUST call the NPC update API immediately. They MUST NOT wait for a Player sheet Save.
- On success, Redux Player-space NPC lists MUST update so the sidebar re-nests without a full page reload (toast success).
- The unlink success toast (sidebar and Companions tab) MUST name the NPC: FR « {name} retiré avec succès. », EN « {name} removed successfully. », ES « {name} quitado con éxito. ». `{name}` is the NPC display name, truncated to `TOAST_EMBEDDED_NAME_MAX_LENGTH` (32 chars, ellipsis), like group/campaign success toasts.
- On API failure, the sidebar MUST keep the previous nesting and show an error toast.

### Unlink confirmation

- Every unlink entry point (sidebar context/overflow menu, Companions-tab card action) MUST open the same confirmation dialog before calling the API.
- Wording follows the existing « Retirer » vocabulary of the unlink menu item and toast. Title: FR « Retirer le PNJ », EN « Remove NPC », ES « Quitar PNJ ». Description: FR « Voulez-vous retirer {npc} des compagnons de {player} ? Le PNJ restera dans vos personnages. », EN « Remove {npc} from {player}'s companions? The NPC will stay in your characters. », ES « ¿Quitar a {npc} de los compañeros de {player}? El PNJ seguirá en tus personajes. ». Confirm: FR « Retirer », EN « Remove », ES « Quitar ». Cancel: shared « Annuler ».
- `{npc}` and `{player}` are display names truncated to `TOAST_EMBEDDED_NAME_MAX_LENGTH` (32 chars).
- The confirm action is non-destructive styling (the NPC is not deleted): `primary` button variant (white fill, dark text), not `accent` or `destructive`. Enter confirms, Escape/Cancel closes without change; controls are disabled while the request is pending and the dialog stays open on API failure.

**Session and GM**:

- When sidebar actions are disabled during an active launched session, link/unlink/reassign MUST be disabled with the other mutating character actions.
- GM group lists MUST NOT expose these items.
- The in-session GM sidebar « Joueurs (session) » nested companion rows MUST NOT expose link/unlink/reassign (FR-session-player-companion-combatants). The GM MAY still open and edit the NPC sheet.

**Accessibility**:

- Menu items, picker rows, and confirmation controls MUST be keyboard-operable (Tab, Enter/Space, Escape to close) with visible focus.
- Dialogs MUST have a title, description, and accessible names. Long Player names truncate (`truncate` / `min-w-0`).
- The **Retirer de {name}** / unlink menu label MUST truncate the embedded PJ name for display; the full label MUST remain available via `title` (and `labelTitle` when truncated).
- Color MUST NOT be the only channel for linked vs unlinked (menu labels differ; nesting already encodes the relation).

**Prohibitions**:

- Showing link/unlink on Player rows or in GM space.
- Divergent action sets between right-click and overflow menus.
- Draft-only sidebar linking (Companions-tab Save gating MUST NOT apply here).
- Linking to a Player not visible in Mes personnages (the NPC would vanish from both root and nested lists).
- Silent reassignment without confirmation.
- Unlinking without the confirmation dialog.
- Hardcoded labels bypassing i18n.

**Tests**:

- Nominal: right-click (or overflow) on an unlinked root NPC → pick a visible Player → NPC nests under that Player; `linkedPlayerId` persisted.
- Nominal: Unlink opens the confirmation dialog naming the NPC and the Player; confirming persists `linkedPlayerId: null` and the NPC becomes a root row.
- Edge: Cancel or Escape in the unlink dialog → no API call, nesting unchanged.
- Nominal: overflow menu on tablet/mobile exposes the same items and handlers as the context menu.
- Edge: unlink a nested NPC that still has a campaign group → it leaves Mes personnages and stays in the GM group list.
- Edge: reassign from Player A to Player B → confirmation required; after confirm, nested only under B.
- Edge: picker empty when Mes personnages has no Player; Link remains available but cannot persist.
- Edge: launched session disables link/unlink like Edit/Delete.
- Nominal: unlink success toast reads « {NPC name} retiré avec succès. ».
- Edge: NPC name longer than 32 characters → truncated with « … » in the toast.
- Failure: API error → toast error, previous sidebar nesting unchanged.
- Failure: GM group NPC rows MUST NOT show link/unlink.

**References**:

- `services/web/client/src/components/layout/Sidebar/CharactersWithoutGroupList.tsx`
- `services/web/client/src/components/layout/Sidebar/shared/SidebarItemWithActions.tsx`
- `services/web/client/src/lib/npcPlayerLink.ts`
- `services/web/client/src/services/CharacterService.ts`
- `docs/functional-rules.md` — FR-npc-player-link, FR-sidebar-context-actions, FR-sidebar-navigation, FR-frontend-design
- `docs/design.md`

### Replier les PNJ liés sous un PJ dans la sidebar (formerly FR-sidebar-linked-npc-nesting-collapse)

**Rule**: In Player space **Mes personnages** and in the in-session GM section **Joueurs (session)** (FR-npc-player-link, FR-session-player-companion-combatants), when a Player row has one or more nested linked NPCs, the user MUST be able to collapse and expand that nested list without losing navigation to the Player or NPC sheets.

**Requirements**:

- Applies only where nested companion rows already exist (Player sidebar and session GM roster); campaign group lists MUST NOT gain companion nesting or collapse (FR-npc-player-link).
- Default state is **expanded** (same visibility as before this rule) when the user has not collapsed that Player nest.
- A dedicated chevron control on the Player row MUST toggle collapse; clicking the Player name/row MUST still navigate to the Player sheet (chevron MUST NOT be the only way to open the sheet).
- The collapsible **header** MUST reuse the same visual pattern as GM campaign **groups** in `GroupList` (`bg-card`, chevron inside the row beside the label, bold label when expanded). Nested NPC rows use the same content indent as group characters (`mt-1 ml-3`); no continuous `purple` list rail (FR-npc-player-link).
- Collapsed nests MUST hide nested NPC rows from view and from keyboard focus (`CollapsibleContent` / equivalent); the companions list MUST only render when expanded.
- Persist per-Player nest collapse in Redux `sidebar` slice (same persistence contract as `openSessionPlayers` / `openArchivedGroups` via existing localStorage middleware).
- When the currently selected character sheet is a nested NPC under a Player, that nest MUST auto-expand so the active NPC remains reachable in the sidebar tree.
- Accessibility: chevron `aria-expanded`, dynamic `aria-label` (i18n: collapse/expand companions of `{name}`), visible focus, list `aria-label` unchanged (`companionsListLabel`). Align with FR-frontend-design and FR-sidebar-navigation.

**Prohibitions**:

- Removing nested NPC rows or duplicate root rows (FR-npc-player-link).
- Collapsing by default on first visit without user action.
- Using color alone to indicate collapsed vs expanded.
- Adding link/unlink actions to the chevron control.

**Tests**:

- Nominal: Player with linked NPCs shows chevron; toggle hides and shows nested rows; Player link still navigates.
- Edge: collapsed state survives reload (localStorage).
- Edge: selecting a nested NPC sheet expands its parent nest.
- Failure: Player with zero linked NPCs MUST NOT show a nest chevron.

**References**:

- `services/web/client/src/components/layout/Sidebar/CharactersWithoutGroupList.tsx`
- `services/web/client/src/components/layout/Sidebar/GmSessionPlayersSidebarSection.tsx`
- `services/web/client/src/components/layout/Sidebar/shared/SidebarCompanionNest.tsx`
- `services/web/client/src/store/slices/sidebarSlice.ts`
- `docs/functional-rules.md` — FR-npc-player-link, FR-sidebar-navigation, FR-frontend-design, FR-session-player-companion-combatants

---

## FR-session-join-companion-visibility: Linked NPCs Visible When Choosing a Session Character

**Rule**: When a player chooses a Player character to join a session (or to change character in the pre-launch lobby), each option MUST make linked NPCs (FR-npc-player-link) visible. A Player with zero linked NPCs MUST look unchanged. Linked NPCs MUST NOT become selectable session characters and MUST NOT be added to the session roster by this picker.

**Scope**:

- Complements FR-npc-player-link (cardinality, Player-space companions) without changing link/unlink semantics.
- Complements FR-session-lobby-modal (lobby character change before launch) and the join-by-code dialog.
- Complements FR-frontend-design (keyboard, visible focus, i18n, color is not the only channel).
- Does not assign linked NPCs as the participant `characterId`. Session combatant inclusion is FR-session-player-companion-combatants.
- Does not change GM guest characters (FR-session-gm-guest-character).

**Surfaces**:

- Join-by-code character picker (`JoinSessionDialog`).
- Session lobby character picker for the current player while the session is still in lobby (`SessionLobbyContent` / `CharacterSelect`, before launch).

**Display**:

- Each option and the closed trigger MUST stay **single-line height** (standard select row height; no stacked name + count rows).
- Layout: Player display name (`firstname` + optional `lastname`) on the start side with `truncate` / `min-w-0`; when the Player has **one or more** linked NPCs, the companion count MUST appear on the end side of the same row (`justify-between` or equivalent) so the relation remains visible after selection without increasing control height.
- Count MUST show **only the companion count** (no companion names), using i18n with pluralization on viewports **`sm` and up**:
  - FR: `{count, plural, one {# compagnon} other {# compagnons}}`
  - EN: `{count, plural, one {# companion} other {# companions}}`
  - ES: `{count, plural, one {# compañero} other {# compañeros}}`
- Below **`sm`**, a **short count suffix** MUST be used (e.g. `+{count}`) to save horizontal space; the full plural label MUST remain in the accessible name and `title`.
- Style: count suffix as secondary metadata (`text-xs`, `text-white/55` / muted). Color MUST NOT be the only channel: the count text is required.
- A Player with **zero** linked NPCs MUST NOT show an empty « 0 compagnon » / « Aucun compagnon » suffix.

**Data**:

- Companion list is derived from NPCs whose `linkedPlayerId` matches the Player id (existing `GET /characters/npcs/by-linked-players`).
- The picker remains Player-only (`GET /characters/players/without-group`). NPCs MUST NOT appear as selectable rows.

**Order**:

- Players MUST be listed in the same order as the Player rows of the user's player-space sidebar (`charactersWithoutGroup` client state: newly created at the top, edited ones kept in place), not in the raw re-fetch order.
- Players returned by the picker fetch but not yet known to the sidebar (pagination, never fetched) MUST come after the sidebar-known ones, keeping API order. Sidebar Players absent from the fetch MUST NOT be added.

**Failure and loading**:

- Companion lookup failure MUST NOT block join or character change. The picker still lists Players by name only (no false companion claim).
- While companions are loading, options MAY show Player names only; the secondary line appears when data is available.

**Accessibility**:

- Each option's accessible name MUST include the Player name and, when companions exist, the count label (e.g. `Aragorn, 2 compagnons`).
- Keyboard: Tab to the trigger, arrow keys through options, Enter/Space to select, Escape to close (existing `Select` primitive).
- Visible focus on dark surfaces; long Player names truncate without overflowing the dialog (`docs/design.md`).

**Prohibitions**:

- Selecting a linked NPC as the session `characterId`.
- Auto-adding linked NPCs as the participant `characterId` from this picker.
- Showing companion names or counts on **other players'** lobby cards (the current player's picker remains count-only). GM lobby cards follow FR-session-player-companion-combatants.
- Showing companion metadata in GM **campaign** group lists.
- Color-only or icon-only companion indication.
- Hardcoded labels bypassing i18n.
- Blocking join because companion lookup failed.

**Tests**:

- Nominal: Player with two linked NPCs shows `2 compagnons` (locale-aware) in the join picker list and on the closed trigger after selection.
- Nominal: Player with zero linked NPCs shows only the Player name.
- Nominal: lobby character change before launch shows the same discreet count line for the current player's options.
- Edge: Player name truncates without overflowing the dialog; accessible name still includes the count label.
- Edge: companion API failure → Players remain selectable; no companion line is shown.
- Nominal: sidebar order `[C, A, B]`, picker fetch `[A, B, C]` → picker shows `[C, A, B]` (join dialog and lobby).
- Edge: a Player unknown to the sidebar is listed after the sidebar-known ones; empty sidebar → API order unchanged.
- Failure: a linked NPC MUST NOT appear as a selectable session character.
- Failure: a sidebar Player missing from the picker fetch is not added.

**References**:

- `services/web/client/src/components/character/CharacterSelect.tsx`
- `services/web/client/src/components/dialogs/JoinSessionDialog.tsx`
- `services/web/client/src/components/dialogs/SessionLobbyContent.tsx`
- `services/web/client/src/hooks/useSessionData.ts`
- `services/web/client/src/lib/sessionJoinCompanionVisibility.ts`
- `services/web/client/src/services/CharacterService.ts`
- `services/web/client/src/store/slices/characterSlice.ts`
- `docs/functional-rules.md` — FR-npc-player-link, FR-sidebar-navigation, FR-session-lobby-modal, FR-session-player-companion-combatants, FR-frontend-design
- `docs/design.md`

---

## FR-session-player-companion-combatants: GM Sees Player Companions as Session Combatants

**Rule**: While a session is active, the Game Master MUST see the linked NPCs (FR-npc-player-link) of each assigned player character, and those NPCs MUST become session combatants in the session participants group. Linked NPCs MUST NOT become session participants (no extra seat, no wheel quota, not the participant `characterId`). Other players MUST NOT see companion metadata in the lobby; in combat they see companion tracker rows under the same visibility contract as GM guests.

**Scope**:

- Applies when `isInSession === true` and the viewer is the session GM, except tracker/sheet access granted to participants via battle snapshot and session character read (below).
- Complements FR-npc-player-link (cardinality and Player-space linking UX unchanged).
- Complements FR-session-join-companion-visibility (join picker stays Player-only and count-only; it MUST NOT set `characterId` to an NPC).
- Complements FR-session-gm-guest-character (companions are derived from roster links, not GM-promoted campaign characters).
- Complements FR-session-combat-navigation, FR-session-combat-sync, FR-session-websocket-lifecycle, FR-session-lobby-wheel-deposit, FR-media-avatars, and FR-frontend-design.
- Does not change campaign group lists, Player-space linking, or wheel quota (participants including GM only).

### Identity and derivation

- Source of truth remains NPC `linkedPlayerId`. The session MUST NOT store a duplicated companion list as source of truth.
- For every non-GM participant with a non-empty `characterId`, companions are the NPCs whose `linkedPlayerId` equals that id.
- A companion MUST NOT be assigned as any participant's `characterId`.
- Duplicate tracker/group membership by `characterId` is forbidden: if the NPC is already in the battle as a campaign-group member or GM guest, the session MUST reuse that row, not add a second one.

### GM visibility and character-data edit

- The session GM MAY **edit persisted character data** of an assigned player PC and of each derived companion NPC (same session `gm-edit` as existing roster PCs: HP, AC, identity, tabs, etc.).
- The session GM MUST NOT **manage liaisons**: no link, unlink, reassign, create-linked, and no write to `linkedPlayerId` (session `gm-edit` MUST ignore or reject that field).
- **Lobby** (GM only): each non-GM participant card whose assigned Player has one or more companions MUST show companion **names** as secondary metadata under the character label (`text-xs`, muted / `text-white/55`). Zero companions: no extra line. Players other than the card owner MUST NOT see this line. The current player's own picker remains count-only (FR-session-join-companion-visibility).
- **Sidebar « Joueurs (session) »** (GM only): companions nest under the assigned Player with the same nesting and row pattern as Player-space **Mes personnages** (indent, name + PNJ kind badge, selection rail on the active row; no continuous list rail; color is not the only channel). Nested rows navigate to the NPC sheet with `sessionCode`. They MUST NOT expose link/unlink/reassign and MUST NOT show a visible « Lié à {Player} » line (parent context is structural nesting). Accessible names MUST include the NPC name and a PNJ kind label (same as Player-space nested rows).
- **Player sheet opened by the GM in this session**: the sheet is **editable** (character data). The Companions tab is visible and lists companions for navigation only (cards open companion sheets; no link / unlink / create). Outside session, GM sheets keep five tabs (FR-npc-player-link).
- **Companion NPC sheet** opened in this session by the GM (or the owner): the sheet is **editable** (character data). Existing NPC tabs; « Lié à {Player} » MAY show as non-editable secondary metadata. No link/unlink.

### Session combatants (tracker)

- Companions of assigned Players MUST be included in `buildSessionParticipantsGroup` (`__session_participants__`) alongside player PCs and GM guests.
- Tracker rows MUST set `kind: "npc"`, `groupId = SESSION_PARTICIPANTS_GROUP_ID`, and `isPlayerCompanion: true`.
- Visibility contract matches GM guests (FR-session-gm-guest-character): **not** locked to full visibility; NPC field defaults (`visible: true`, `name: true`, other fields `false`); `applyPlayerRowVisibilityRules` MUST skip these rows.
- Player tracker view after combat start follows the existing session-participants-group filter (same as GM guests). Preparatory initiative input remains limited to the player's own PC row (FR-session-combat-navigation); companion initiative is GM-controlled.
- **Battle not initialized**: companions appear in Init Battle / Add Combatants as members of the mandatory session participants group. The GM MAY exclude a companion via the existing per-member exclusion.
- **Battle already initialized or started**: when a companion becomes derived (join, late join, character change before launch, reconnect hydration), the GM client MUST `appendInitiativeTrackerRows` immediately and rebroadcast battle state (FR-session-combat-sync). When a companion leaves the derivation set (player leave, character change, unlink observed on refresh), the GM client MUST remove that tracker row and rebroadcast.
- Sheet ↔ tracker sync applies to companion rows like other NPC session combatants (FR-session-combat-sync). Local echo remains required for GM edits (`client.to` excludes emitter).

### Access (session-scoped, cross-owner)

- Player companions are owned by the player (`createdBy` ≠ GM). Owner-scoped `GET /characters/npcs/by-linked-players` is insufficient for the GM.
- A session-scoped lookup MUST return companions of roster Player ids when the requester is a participant of that session and each requested Player id is an assigned non-GM `characterId`. Non-GM requesters MAY receive only what they need for their own join picker (existing owner query). GM lookup MUST succeed across owners.
- Character GET/PATCH with `sessionCode`:
  - `roster-read` MUST succeed for a companion NPC whose `linkedPlayerId` is an assigned non-GM `characterId` (all participants, so tracker name links and avatars work).
  - `gm-edit` MUST succeed for the session GM on assigned player PCs **and** on those companion NPCs for character data.
  - Session `gm-edit` MUST NOT persist a change to `linkedPlayerId` (ignore the field or reject the request). Only the owning player in Player space may change liaisons (FR-npc-player-link / FR-sidebar-npc-link).
- Avatar read follows FR-media-avatars `companion-session-read`.
- Failure of companion lookup MUST NOT block join, lobby render, session launch, or battle start. The GM sees Players without companion lines/rows; no false companion claim. The GM MAY see an error toast.

### Lifecycle

- Derived when a non-GM participant has an assigned `characterId`; cleared for that Player when the assignment is cleared, the player leaves, or the session ends (`clearCurrentSession`).
- Character change is allowed only before launch (existing lobby rule). After change, old companions leave the derivation set and new ones enter.
- Wheel quota MUST NOT include companions (FR-session-lobby-wheel-deposit).
- Linking UX stays disabled in launched session (FR-sidebar-npc-link). A companion unlinked outside the session disappears from GM session surfaces on the next successful lookup.

### Accessibility (FR-frontend-design)

- Companion names and counts are text, not color-only or icon-only.
- Nested sidebar lists use list structure and accessible names (Player + companion list; each NPC includes a PNJ kind label).
- Lobby companion names truncate (`truncate` / `min-w-0`) without overflowing the card.
- Keyboard: nested sidebar rows and Companions-tab cards remain operable (Enter/Space activate, visible focus on dark surfaces).
- i18n required (FR/EN/ES). Hardcoded labels forbidden.

**Prohibitions**:

- Treating a companion as a session participant (`characterId`, seat, wheel quota).
- Selecting a linked NPC in the join/lobby character picker.
- Showing companion names on lobby cards to non-GM players (other participants).
- Showing companion nesting or the Companions tab in GM **campaign** group lists or GM sheets outside this session exception.
- Letting the session GM link, unlink, reassign, or create-linked NPCs, or persist `linkedPlayerId` via session `gm-edit`.
- Locking companion tracker rows to full player-field visibility.
- Duplicating a companion as both a session companion row and a GM guest / campaign combatant with the same `characterId`.
- Owner-only companion lookup that 403s the GM for another user's linked NPCs during a session they master.
- Blocking session or combat flows because companion fetch failed.
- Broadcasting companion lists as a second source of truth that can diverge from `linkedPlayerId`.
- New undocumented colors; reuse existing sidebar selection rail and muted secondary text where applicable (lobby companion names only).
- Showing « Lié à {Player} » on session-GM sidebar companion rows (lobby cards and NPC sheet footer remain unchanged).

**Tests**:

- Nominal: player joins with a PJ that has two linked NPCs → GM lobby card lists both names; sidebar nests both under that PJ; Init Battle session group contains both; after battle init, two `isPlayerCompanion` rows exist with NPC visibility defaults.
- Nominal: GM opens the assigned Player sheet in session → can edit character data; Companions tab lists companions without link/unlink/create; cards open companion sheets with `sessionCode`.
- Nominal: GM opens a companion NPC sheet in session → can edit character data (HP, stats, tabs); « Lié à » is visible and not editable; no link/unlink.
- Failure: session GM PATCH that changes `linkedPlayerId` is ignored or rejected; the liaison is unchanged.
- Nominal: battle already started, late joiner with one companion → GM appends one tracker row and players receive it in the next battle snapshot.
- Edge: Player with zero companions → no extra lobby line, no nested rows, roster unchanged.
- Edge: player changes character before launch → old companion rows/names disappear; new character's companions appear.
- Edge: player leaves → companion tracker rows removed; wheel quota unchanged.
- Edge: companion already in a selected campaign group → a single tracker row for that `characterId`.
- Edge: companion lookup 403/500 → join and battle start still succeed; GM sees no companion claim.
- Edge: non-GM player lobby does not show other participants' companion names.
- Failure: non-participant requesting companions of another user's PJ without owning them is denied.
- Failure: `applyPlayerRowVisibilityRules` does not lock `isPlayerCompanion` rows to full visibility.

**References**:

- `services/web/client/src/components/dialogs/SessionLobbyContent.tsx`
- `services/web/client/src/components/layout/Sidebar/GmSessionPlayersSidebarSection.tsx`
- `services/web/client/src/lib/buildSessionParticipantsGroup.ts`
- `services/web/client/src/store/slices/sessionSlice.ts`
- `services/web/client/src/services/CharacterService.ts`
- `services/adventure/api/src/resources/character/npc/`
- `services/session/api/src/resources/session/session.service.ts`
- `docs/functional-rules.md` — FR-npc-player-link, FR-session-join-companion-visibility, FR-session-gm-guest-character, FR-session-combat-navigation, FR-session-combat-sync, FR-session-websocket-lifecycle, FR-session-lobby-wheel-deposit, FR-media-avatars, FR-frontend-design
- `docs/design.md`

---

## FR-character-spell-multi-damage: Spell Multiple Damage Entries

**Rule**: A spell MUST support zero or more typed damage entries (same capability as character actions), so a single spell can express mixed damage such as `8d6 fire + 1d8 radiant`.

**Requirements**:

- Each damage entry MUST keep the current structured spell fields: `diceCount`, `diceType`, `bonus`, `damageType`.
- In edit mode, the dice of an entry (and of healing) MUST be typed in one free-text formula field like action damage (`8d6+2`), parsed into those structured fields (functional decision 2026-11-09, details in FR-character-magic-list-card).
- Persistence, API DTO/schema, client types, and form schema MUST store spell damage as a list (`damageDetails: DamageDetails[]`), not a single object.
- Edit mode (player and NPC magic tab) MUST allow adding and removing damage entries independently, with the same interaction pattern as combat actions (add row, delete row, remaining rows stay).
- When a spell has no damage entries (empty list after load/hydration), edit mode MUST still show one blank damage row so the user can fill dice/type without clicking add first; removing the last row MUST leave one blank row (not zero rows). Persisted data MAY remain an empty list until the user saves a filled entry.
- View mode, Codex spell preview, and character-sheet PDF MUST display every non-empty entry, joined with ` + ` (same visual convention as action damage).
- An empty list MUST be valid (utility spells, or attack spells with no dice filled). Incomplete entries (missing dice count/type) MUST NOT appear in view/PDF.
- Backward compatibility: a legacy single `damageDetails` object, or a legacy `damage` formula string with empty details, MUST be read as a one-entry list and remain editable/displayable.
- Duplicate `damageType` values (case-insensitive, trimmed) on the same spell MUST be rejected, matching action damage uniqueness.
- Healing remains a single `healingDetails` object (out of scope unless explicitly extended).
- Accessibility: each add/delete control MUST have an accessible name including the entry index; damage-type fields keep existing error linking (`aria-invalid` / `aria-describedby`). Keyboard users MUST be able to add, fill, and remove entries without mouse.

**Prohibitions**:

- Limiting a spell to a single damage type or a single dice formula in edit, view, or PDF.
- Dropping extra entries on save, Codex import, or sheet load.
- Requiring `applyAbilityBonus` on spell damage (actions have that toggle; spells keep an explicit numeric `bonus` per entry).

**Tests**:

- Nominal: add two entries (`8d6 fire`, `1d8 radiant`) → persist, view, and PDF show `8d6 fire + 1d8 radiant`.
- Edge: load a character with a single legacy `damageDetails` object or `damage` string `3d8+2 lightning` → one editable/displayable entry; adding a second type works.
- Edge: remove one of two entries → the remaining entry is kept; empty list hides damage in view.
- Failure: setting two entries to the same damage type is rejected and does not persist.

**References**:

- `services/adventure/api/src/resources/character/core/schemas/spellcasting/sub/spell.schema.ts`
- `services/adventure/api/src/resources/character/core/dto/spellcasting/sub/spell.dto.ts`
- `services/web/client/src/types/character.ts`
- `services/web/client/src/schemas/character/base.schema.ts`
- `services/web/client/src/components/character/tabContents/magic/form/CharacterMagicTabEdit.tsx`
- `services/web/client/src/components/character/tabContents/magic/SpellDisplay.tsx`
- `services/web/client/src/lib/characterSheetPdf/mapCharacterToPdfData.ts`
- `docs/functional-rules.md` — FR-character-detail-view, FR-frontend-design
- Combat actions (behavior baseline): `ActionUpdateSection.tsx`, `ActionSection.tsx`

---

## FR-tracker-custom-effects: Initiative Tracker - Session-Reusable Custom Effects

**Rule**: The Game Master MUST be able to create named custom effects on the initiative tracker and reuse them on any combatant for the rest of the session, without recreating the definition each time.

**Scope**:

- Applies to the GM Initiative Tracker (FR-combat-initiative-tracker) while a session is active.
- Complements FR-combat-initiative-tracker, FR-session-combat-navigation, FR-session-combat-sync, and FR-frontend-design without replacing the D&D standard condition catalog.
- Tracker-only: custom effects MUST NOT be persisted on the character sheet.

**Session Catalog**:

- The session MUST keep a catalog of custom effect definitions: `{ id, name, description? }`.
- Creating an effect (name required, description optional) MUST add it to the catalog if no existing entry matches the normalized name.
- Normalized name: trimmed, uniqueness case-insensitive. A create with a matching name MUST reuse the existing catalog entry (MUST NOT duplicate).
- Empty name MUST be rejected and MUST NOT create a catalog entry or row instance.
- Name max length: 40 characters. Description max length: 280 characters.
- The description field has a fixed height and is not resizable by the user.
- The catalog MUST persist for the current session (Redux persist) across combat end, tracker reset, and round changes.
- The catalog MUST be cleared when the session ends (`clearCurrentSession`) or when the session code changes.

**Row Instances**:

- Each tracker row MAY carry zero or more custom effect instances: `{ effectId, name, description?, duration?, remainingSeconds? }`.
- Name and description are copied onto the instance at apply time so player snapshots can display them without the catalog.
- Multiple custom effects per row are allowed; one instance per `effectId` (re-applying replaces duration).
- Optional duration uses the same units and runtime as standard conditions (tick on round wrap, rollback restore, auto-remove at `remainingSeconds <= 0`, `untilCombatEnd` cleared on combat end).
- Clearing all states on a row MUST remove custom instances without deleting catalog definitions.
- Combat end / tracker reset MUST remove row instances and MUST keep the catalog.

**Permissions and Visibility**:

- Only the GM MAY create catalog entries and add, replace, or remove instances.
- Players remain read-only (FR-session-combat-navigation).
- Custom effects share the existing `playerFieldVisibility.conditions` flag; when hidden, instances MUST be stripped from player snapshots (FR-session-combat-sync).
- Custom effects MUST NOT require a new visibility field.

**UI**:

- Custom effects are managed in the same États / Conditions menu as D&D conditions.
- The GM MUST be able to search the catalog, reuse an existing definition, or create a new one (including from the current search text).
- Applied custom effects MUST appear as badges in the tracker États column and on the combat banner when conditions are visible.
- Accessibility: create/reuse controls MUST have accessible names; name field MUST expose validation (`aria-invalid` / `aria-describedby`); keyboard users MUST be able to create, reuse, and remove without a mouse. Long names truncate in the row badge (`title` keeps the full label).

**Prohibitions**:

- Persisting custom effects on the character sheet.
- Requiring the GM to recreate a previously defined session effect to apply it to another row.
- Letting players create or edit custom effects.
- Exposing custom effect instances to players when the conditions field is hidden.

**Tests**:

- Nominal: GM creates “Béni”, applies it to row A, then reuses it on row B from the catalog without retyping the definition.
- Edge: combat end clears row instances and keeps the catalog; a new combat in the same session can reuse “Béni”.
- Edge: creating “béni” when “Béni” exists reuses the catalog id (no duplicate).
- Failure: empty name is rejected; player snapshot with `conditions: false` has empty custom effect instances.

**References**:

- `services/web/client/src/components/initiativeTracker/ConditionSelect.tsx`
- `services/web/client/src/components/initiativeTracker/customEffects.ts`
- `services/web/client/src/store/slices/sessionSlice.ts`
- `docs/functional-rules.md` — FR-combat-initiative-tracker, FR-session-combat-navigation, FR-session-combat-sync, FR-frontend-design

---

## FR-session-end-navigation: Navigation After Session End or Unavailable Session

**Rule**: When a session ends (closed by the GM, expired) or is detected as unavailable (closed/expired/not found on validation), the client MUST NOT send the user to `/{locale}/welcome` by default. It MUST keep the user on a page that is still valid for them, or resolve a data-driven destination. `/welcome` is only a last-resort fallback when the user has no character at all.

**Requirements**:

- Applies to every session-end path: WebSocket `session:closed` / `session:expired` (layout `SessionCharacterSyncClient` and lobby `useSessionSocket`), session validation on mount (`useSessionValidation`), and the "session unavailable" join flow (`useSessionData`)
- **Game Master** (current user had status `gameMaster` in the ended session, campaign known):
  - If the current route is inside that campaign (`/{locale}/campaigns/{campaignId}/...`), the user MUST stay on the current page (no navigation)
  - Otherwise, navigate to the campaign space destination (first character of an active group, then of an archived group)
- **Player** (or GM without known campaign):
  - If the current route is the user's own character without group (`/{locale}/characters/{id}`), the user MUST stay on it
- A GM with a known campaign MUST NOT stay on a `/{locale}/characters/{id}` session view of a player's sheet: access ends with the session, so they are sent to the campaign space destination (decision 2026-12-10, #1537)
  - Otherwise, navigate to the post-authentication destination (FR-post-auth-navigation)
- Destination resolution (FR-post-auth-navigation clarification): when looking for a character in campaigns, ALL active groups of each campaign MUST be inspected, not only the first group; a campaign whose `groups.archived` list is missing MUST be treated as having no archived groups (not as "no characters")
- `/{locale}/welcome` is used only when the resolved destination is `no-characters` or when resolution fails
- Session state cleanup (`clearCurrentSession`, socket destroy, lobby close) and end-of-session toasts are unchanged and remain deduplicated (FR-session-websocket-lifecycle)
- Navigation MUST happen at most once per session end, even when several subscribers observe the end event
- Logo click outside a session keeps redirecting to `/welcome` (FR-session-lobby-navigation) — out of scope

**Prohibitions**:

- Hardcoded `router.push('/{locale}/welcome')` on session end
- Navigating away from a still-valid campaign page for the GM who closed the session
- Redirecting to `/welcome` while the user has characters (without group or in campaign groups)

**Tests**:

- Nominal: GM closes the session while on `/campaigns/{campaignId}/groups/{g}/characters/{c}` → stays on the page, session state cleared
- Nominal: player receives `session:closed` while on a campaign route → navigated to their first character (post-auth destination)
- Edge: campaign whose first active group is empty but second has characters → resolves to the second group's character, not `/welcome`
- Edge: both layout and lobby subscribers observe `session:closed` → single navigation, single toast
- Failure: destination resolution throws → fallback to `/welcome`
- Edge: GM closes the session while on a player's sheet (`/characters/{id}?sessionCode=…`) → sent to the campaign space destination, not left on the sheet

**References**:

- `services/web/client/src/components/SessionCharacterSyncClient.tsx`
- `services/web/client/src/hooks/useSessionSocket.ts`
- `services/web/client/src/hooks/useSessionValidation.ts`
- `services/web/client/src/hooks/useSessionData.ts`
- `services/web/client/src/services/NavigationService.ts`
- `services/web/client/src/lib/sessionEndNavigation.ts`
- `services/web/client/src/lib/__tests__/sessionEndNavigation.test.ts`
- `services/web/client/src/services/__tests__/NavigationService.destinations.test.ts`
- `docs/functional-rules.md` — FR-post-auth-navigation, FR-session-websocket-lifecycle, FR-session-lobby-navigation, FR-user-cache-isolation

---

## FR-frontend-button-system: Unified Button Types, Sizes and Shape

**Rule**: Every button of the web client MUST belong to one of three main types, or to a documented utility type, and MUST use one of three sizes. Type, size, alignment and shape are owned by the shared `Button` primitive (`components/ui/button.tsx`, `buttonVariants`); consumers MUST NOT re-style the fill, text color, hover, height or radius of a button locally.

**Main types**:

- **Primary white** (`variant="primary"`): max-contrast fill (`bg-white`: white in dark, ink in light) with `text-on-white`; hover is a light but visible change (`--primary-button-hover`). Default type for the main action of a screen or dialog.
- **Primary colored** (`variant="accent"` + `tone`): colored fill, hover makes it **lighter** in dark and **darker** in light (`--{tone}-hover`).
  - Domain tones `blue`, `red`, `pink`, `yellow`, `green` (section 2.3 of `docs/design.md`): one shared text color on **every** tone (red included): `text-on-accent` (dark in the dark theme, white in the light theme, FR-frontend-design "Color theme"). Used when the action belongs to a color-coded context (character sheet tab, session actions in the sidebar, combat turn controls).
  - Brand tone `violet` (`--primary`, default tone): light text (`--primary-foreground`), light in both themes because dark text is unreadable on `primary`. Keeps its current role (dialog validations, welcome and shop calls to action).
  - `accent` + `violet` is the default of the primitive, so a `<Button>` without variant keeps the violet look.
- **Secondary** (`variant="secondary"`): dark fill (`--gray-middle-light`) with the minor border (`--input`), light text; hover makes it **lighter** (`--gray`). Used for alternative actions next to a primary (cancel, export, back).

**Utility types** (minority, kept): `ghost` (transparent, `hover:bg-white/10`), `link` (text), `destructive` (critical action), icon-only triggers, and toggles (`aria-pressed`), which never use a violet fill:
  - Segmented selector (exactly one option active among a few, e.g. Player / GM, attack ability suggestion): active option = **primary white**, inactive options = **secondary**.
  - Filter toggle (independent on/off chip, e.g. Action / Bonus action / Reaction priority): `secondary`, pressed state = documented selection gray (`docs/design.md` section 5.1).
- **Copy confirmation** (copy code / copy link buttons, e.g. session lobby invite, profile referral link): after a successful copy the button keeps its **secondary** look (dark fill, minor border, light text); only the content changes — the icon becomes a check mark in the button's own text color (white) and the label becomes the "copied" text. The button width MUST NOT change between states: the label slot reserves the width of the longest of the two labels. While the confirmation is shown the button is disabled but stays at full opacity with no hover change. A green fill or green icon MUST NOT be used. Shared class: `copySuccessButtonClassName`.

**Two-state controls** (decision 2026-12-10, #1537):

- A setting applied at once (Profile preferences: field help, newsletter, release notes) MUST use the `Switch` primitive; the preferences of one section never mix switches and checkboxes.
- The account preferences of the registration form (newsletter, field help) are switches too, like their profile counterparts (Keycloak theme: native checkbox with `role="switch"`, drawn as the `Switch` primitive).
- Any other option saved with a form or confirmed in a dialog, and the selection of items in a list, MUST use the `Checkbox` primitive.
- Toggle buttons (`aria-pressed`) are reserved to toolbar filters / modes and segmented choices; their pressed state MUST always be visible (on/off: `secondary` + `toggleButtonPressedClassName`; segmented or one-answer suggestion: `primary` when chosen, `secondary` otherwise).

**Sizes**:

- `lg` — large call to action (e.g. sidebar « Lancer une session », « Rejoindre la session »): slightly larger label and icon
- `default` — normal (e.g. « Créer un personnage », dialog footers, character sheet footer)
- `sm` — small (dense toolbars, rows, tracker controls)
- Icon-only sizes (`icon`, `icon-sm`, `icon-lg`) follow the same heights as their text counterparts

**Shape and content**:

- Corner radius: one radius for `default`, `sm` and their icon sizes (same as the Player / GM selector and the character sheet tabs) and a slightly rounder one for `lg` / `icon-lg` (the app's card radius); values owned by `buttonVariants` (`docs/design.md` section 2.4). No button may be pill-shaped or use another radius, except the documented joined groups: the character sheet tabs and the initiative tracker `previous | round | next` control (square inner segments, `docs/design.md` section 5.7).
- Content is centered by default; `align="start"` left-aligns it when the layout requires it (sidebar lists, full-width rows).
- An icon is optional and MUST be placed on the **left** of the label. The only trailing glyphs allowed are the disclosure chevron of a menu trigger and the forward arrow of a "next" action (e.g. tracker « Suivant »).
- A label longer than the space available is cut with an ellipsis on one line (`docs/design.md` §6.4): a button never exceeds the width of its container and its text is never clipped mid-glyph. A button that opts into several lines (`whitespace-normal`, e.g. welcome action, builder suggestions) wraps its label instead of cutting it. The full label stays in the DOM, so the accessible name is unchanged; icons are never truncated.

**Explicit mappings**:

- Sidebar session action (« Lancer une session », « Rejoindre la session », « Retour à la session », « Lancer le combat », « Retour à la fiche »): primary colored, `lg`, standard radius.
- Player / GM space selector (« Joueur » / « MJ »): segmented toggle following the toggle rule above (active = primary white, inactive = secondary), `default` size, standard radius, built on `buttonVariants` even though it stays a distinct component.
- Character sheet footer: « Modifier le personnage » and « Sauvegarder » = primary white, `default`, independent of the active tab; « Exporter en PDF » and « Annuler » = secondary, `default`. All footer buttons share the same label typography (no local font size or weight). « Exporter en PDF » and « Modifier le personnage » (plain or split) left-align their icon and label (`align="start"`). Below `sm`, the edit button (plain or split with the level-up arrow) shows the short label « Modifier » and the export button « Exporter »; their accessible names stay « Modifier le personnage » and the full export label.
- Sidebar « Créer un personnage » / « Créer un groupe »: primary white, `default`, `align="start"`.

**Accessibility**:

- Every type keeps a visible keyboard focus (`focus-visible` ring) on dark and light fills.
- Text/fill contrast MUST be >= 4.5:1 at rest and on hover for every type and tone.
- Disabled state is conveyed by `disabled`/`aria-disabled`, reduced opacity and no hover change.

**Prohibitions**:

- Local overrides of button fill, hover color (hardcoded hex such as `hover:bg-[#e6b000]`), height or radius (`rounded-2xl`, `rounded-md`, `rounded-full`) in consumers
- Trailing icons other than a menu disclosure chevron
- A text color other than `text-on-accent` on a domain-colored (non-violet) button

**Tests**:

- Nominal: `buttonVariants` returns the documented classes for each type (`primary`, `accent` per tone, `secondary`) and each size; the default is `accent` + `violet`
- Edge: `accent` with `tone="red"` uses `text-on-accent` like the other tones; `align="start"` left-aligns content; `lg` is rounder than the other sizes
- Failure/guard: disabled buttons expose no hover style change; an inactive segmented option renders the secondary style
- Sheet footer: « Exporter en PDF » has no local font size or weight (nominal); below `sm` the edit button shows « Modifier » with « Modifier le personnage » as accessible name, plain and split (edge)
- Label truncation: a text label is rendered in a truncating element and the button is bounded by its container (nominal); several text parts stay one label next to an icon (edge); `asChild` adds no wrapper, and a `whitespace-normal` button keeps a wrapping label (guard)
- Two-state controls: the Profile preferences use only switches (nominal); every `aria-pressed` button of the tracker toolbar, the damage « AUTO » bonus and the builder suggestions has a visible pressed style (edge); no toggle button uses a violet fill when pressed (guard)
- Copy confirmation: keeps the secondary fill and text color (nominal); both labels are rendered in the same slot so the width is constant, and the button stays at full opacity while disabled and hovered (edge); never renders a green fill or icon (guard)

**References**:

- `services/web/client/src/components/ui/button.tsx`
- `services/web/client/src/components/layout/Sidebar/ActionButton.tsx`
- `services/web/client/src/components/layout/Sidebar/SidebarEnvironment.tsx`
- `services/web/client/src/components/character/CharacterDetailView.tsx`
- `docs/design.md` — sections 2.3, 2.4, 5.1
- `docs/functional-rules.md` — FR-frontend-design, FR-character-sheet-pdf-export
## FR-sidebar-linked-npc-nesting-collapse: Replier les PNJ liés sous un PJ dans la sidebar

**Rule**: In Player space **Mes personnages** and in the in-session GM section **Joueurs (session)** (FR-npc-player-link, FR-session-player-companion-combatants), when a Player row has one or more nested linked NPCs, the user MUST be able to collapse and expand that nested list without losing navigation to the Player or NPC sheets.

**Requirements**:

- Applies only where nested companion rows already exist (Player sidebar and session GM roster); campaign group lists MUST NOT gain companion nesting or collapse (FR-npc-player-link).
- Default state is **expanded** (same visibility as before this rule) when the user has not collapsed that Player nest.
- A dedicated chevron control on the Player row MUST toggle collapse; clicking the Player name/row MUST still navigate to the Player sheet (chevron MUST NOT be the only way to open the sheet).
- The collapsible **header** MUST reuse the same visual pattern as GM campaign **groups** in `GroupList` (`bg-card`, chevron inside the row beside the label, bold label when expanded). Nested NPC rows use the same content indent as group characters (`mt-1 ml-3`); no continuous `purple` list rail (FR-npc-player-link).
- Collapsed nests MUST hide nested NPC rows from view and from keyboard focus (`CollapsibleContent` / equivalent); the companions list MUST only render when expanded.
- Persist per-Player nest collapse in Redux `sidebar` slice (same persistence contract as `openSessionPlayers` / `openArchivedGroups` via existing localStorage middleware).
- When the user navigates to a nested NPC sheet, that nest MUST auto-expand **once** (on selection change) so the active NPC is visible. After that, the user MUST remain free to collapse the nest, even while the NPC stays selected (the nest MUST NOT be forced open).
- While the nest is **collapsed** and a nested NPC is the selected sheet, the Player header MUST NOT use the selected style (`bg-white/15`, bold, `aria-current`) because the displayed sheet is not the Player's. Instead it MUST use the discreet "contains active" style (`bg-white/10`, regular weight) and expose a concise tooltip on the header (i18n: "Displayed sheet: {name}") plus an accessible text announcing the displayed NPC. No avatar/icon is added to the Player row. The indication MUST disappear when the nest is expanded.
- **In launched session (Player space)**: the session character row (with its nest) is rendered first, followed by a separator and a toggle header « Hors session (N) » grouping the other rows. This section is **collapsed by default**, its state is kept for the current session only (reset on a new session), and the header uses the "contains active" style + tooltip when collapsed while one of its characters is displayed. If the session character is not in the list, the list is unchanged. Toggle: `<button>` with `aria-expanded`/`aria-controls`.
- Accessibility: chevron `aria-expanded`, dynamic `aria-label` (i18n: collapse/expand companions of `{name}`), visible focus, list `aria-label` unchanged (`companionsListLabel`). Align with FR-frontend-design and FR-sidebar-navigation.

**Prohibitions**:

- Removing nested NPC rows or duplicate root rows (FR-npc-player-link).
- Collapsing by default on first visit without user action.
- Using color alone to indicate collapsed vs expanded.
- Adding link/unlink actions to the chevron control.

**Tests**:

- Nominal: Player with linked NPCs shows chevron; toggle hides and shows nested rows; Player link still navigates.
- Edge: collapsed state survives reload (localStorage).
- Edge: navigating to a nested NPC sheet expands its parent nest once; the user can then collapse it again.
- Edge: collapsed nest with a selected nested NPC shows the "contains active" style and tooltip, not the selected style.
- Failure: Player with zero linked NPCs MUST NOT show a nest chevron.

**References**:

- `services/web/client/src/components/layout/Sidebar/CharactersWithoutGroupList.tsx`
- `services/web/client/src/components/layout/Sidebar/GmSessionPlayersSidebarSection.tsx`
- `services/web/client/src/components/layout/Sidebar/shared/SidebarCompanionNest.tsx`
- `services/web/client/src/store/slices/sidebarSlice.ts`
- `docs/functional-rules.md` — FR-npc-player-link, FR-sidebar-navigation, FR-frontend-design, FR-session-player-companion-combatants

---

## FR-player-companion-choice: Player Deletion and Duplication With Linked Companions

**Rule**: When a Player character with one or more non-deleted linked NPCs is deleted or duplicated, the application MUST let the user choose explicitly what happens to those companions before the operation completes.

### Player Deletion With Linked Companions (formerly FR-player-delete-companion-choice)

**Rule**: When the user deletes a **Player** character (`kind: 'player'`) that has one or more non-deleted linked NPCs (`linkedPlayerId` equals that Player's id), the application MUST offer an explicit choice before proceeding: **keep companions** (current default unlink behavior) or **delete the Player and all linked companions**. Deleting an NPC alone or a Player with zero linked companions MUST keep the existing single confirmation dialog.

**Scope**:

- Applies to every Player deletion entry point in the sidebar: **Mes personnages** (`CharactersWithoutGroupList`) and **campaign group** character lists (`GroupList`).
- Linked companions are all non-deleted NPCs owned by the requester with `linkedPlayerId` matching the Player, **including NPCs that belong to a campaign group** (same query semantics as backend unlink/cascade).
- Complements FR-npc-player-link (cardinality and unlink default), FR-sidebar-context-actions (confirmation, keyboard), and FR-frontend-design (accessibility, i18n).
- Does not change session roster, wheel quota, or combatant derivation (companions remain derived from live `linkedPlayerId` until deleted or unlinked).

**UX**:

- Dialog MUST list companion **display names** (or an accessible equivalent) so the user knows what is affected.
- Primary destructive action MUST be **delete Player and companions**; secondary confirm MUST be **delete Player only / keep companions**; **Cancel** MUST abort with no deletion.
- Enter MUST NOT auto-trigger destructive delete when multiple outcomes exist (explicit button activation only).
- Escape and Cancel MUST close without deleting.
- After a successful Player deletion (from either dialog, whatever the companion outcome), a success toast MUST name the Player: FR « {name} supprimé avec succès. », EN « {name} deleted successfully. », ES « {name} eliminado con éxito. ». `{name}` is the Player display name truncated to `TOAST_EMBEDDED_NAME_MAX_LENGTH` (32 chars). On API failure, no success toast is shown.

**API**:

- `DELETE /characters/:id` MAY accept `deleteLinkedCompanions=true` (query). When the target is a Player and the flag is true, the service MUST soft-delete all linked non-deleted NPCs (including group membership cleanup) before or after soft-deleting the Player. When false or omitted, MUST unlink only (`linkedPlayerId: null`). The flag MUST be ignored when deleting a non-Player.

**Prohibitions**:

- Silent cascade-delete of companions without the dedicated choice dialog.
- Deleting linked NPCs owned by another user.
- Blocking Player deletion when companion lookup fails (fallback: standard delete dialog without companion list; unlink behavior on confirm).

**Tests**:

- Nominal: Player with two linked NPCs → choice dialog; keep → Player deleted, NPCs remain with `linkedPlayerId: null`.
- Nominal: same setup → delete with companions → Player and both NPCs soft-deleted.
- Edge: Player with zero companions → existing single confirm only.
- Edge: NPC delete → no companion dialog; no cascade param effect.
- Failure: invalid cascade on non-Player → ignore flag, normal delete.
- Nominal: Player deletion success → toast « {Player name} supprimé avec succès. » (truncated beyond 32 chars).
- Failure: Player delete API error → no success toast.

**References**:

- `services/adventure/api/src/resources/character/character.service.ts`
- `services/web/client/src/lib/playerDeleteCompanions.ts`
- `services/web/client/src/components/layout/Sidebar/shared/DeletePlayerWithCompanionsDialog.tsx`
- `services/web/client/src/components/layout/Sidebar/CharactersWithoutGroupList.tsx`
- `services/web/client/src/components/layout/Sidebar/GroupList.tsx`
- `docs/functional-rules.md` — FR-npc-player-link, FR-sidebar-context-actions, FR-frontend-design

### Player Duplication With Linked Companions (formerly FR-player-duplicate-companion-choice)

**Rule**: When the user duplicates a **Player** character (`kind: 'player'`) that has one or more non-deleted linked NPCs (`linkedPlayerId` equals that Player's id), the duplicate confirmation flow MUST offer an explicit companion outcome before creation completes: **duplicate Player only** (default — companions stay linked to the source Player), **duplicate Player and copy all linked companions** (each new Player copy receives its own NPC copies linked to that copy), or **duplicate Player and move existing companions** to the new Player (reassign `linkedPlayerId` on the existing NPCs). Duplicating an NPC alone or a Player with zero linked companions MUST keep the existing `DuplicateCharacterDialog` without companion choices.

**Scope**:

- Applies to every Player duplicate entry point in the sidebar: **Mes personnages** (`CharactersWithoutGroupList`) and **campaign group** character lists (`GroupList`).
- Linked companions are all non-deleted NPCs owned by the requester with `linkedPlayerId` matching the Player, **including NPCs that belong to a campaign group** (same query semantics as FR-player-companion-choice).
- Complements FR-character-duplicate (name, count, create / create-and-move), FR-npc-player-link (cardinality), FR-sidebar-context-actions (keyboard), and FR-frontend-design (accessibility, i18n).
- No new backend endpoint is required: Player and NPC copies use `CharacterService.createCharacter`; companion move uses `CharacterService.updateCharacter` on each linked NPC.

**UX**:

- When companions exist, the dialog MUST list companion **display names** (or an accessible equivalent).
- A **radio-style** choice group MUST expose the three outcomes with distinct labels and hints (FR copy per product: « Dupliquer le personnage seulement », « Dupliquer le personnage et ses compagnons », « Dupliquer le personnage et déplacer ses compagnons vers le nouveau personnage »).
- Default selection MUST be **Player only**.
- **Move companions** MUST be disabled when copy **count > 1**, with a visible hint explaining why.
- **Enter** in the name field MUST NOT trigger creation when companion choices are shown (explicit **Créer** activation only). Without companions, Enter MAY still trigger the primary **Créer** action (FR-character-duplicate).
- Escape and Cancel MUST close without creating.

**Companion logic**:

- **Player only**: create Player copy(ies) only; no NPC create/update for links.
- **Copy companions**: after each created Player copy, duplicate every linked NPC (same field exclusion as FR-character-duplicate: omit `_id`, `createdAt`, `updatedAt`, `deletedAt`, `createdBy`; preserve `groups` on the NPC copy) with `linkedPlayerId` set to that new Player's id. NPC copy names MUST use the next free suffix among visible names (same stem/suffix helper as FR-character-duplicate).
- **Move companions**: allowed only when count = 1; create one Player copy, then set each linked NPC's `linkedPlayerId` to the new Player's id (source Player ends with zero of those companions).

**Prohibitions**:

- Copying or reassigning linked companions without the dedicated choice UI when the Player has linked companions.
- Moving companions when count > 1.
- Affecting NPCs owned by another user or not linked to the source Player.

**Tests**:

- Nominal: Player with two companions → three choices visible; Player only → two NPCs still linked to source.
- Nominal: copy companions + count 1 → new Player plus two new NPCs linked to the new Player; source keeps original links.
- Nominal: move companions → new Player owns both NPCs; source has none.
- Edge: Player with zero companions → no companion block; Enter still submits primary create.
- Edge: count 2 + copy companions → two Player copies each with duplicated companion sets.
- Edge: count 2 → move option disabled.
- Failure: API error → error toast; dialog remains open when applicable.

**References**:

- `services/web/client/src/lib/playerDuplicateCompanions.ts`
- `services/web/client/src/components/dialogs/DuplicateCharacterDialog.tsx`
- `services/web/client/src/components/layout/Sidebar/CharactersWithoutGroupList.tsx`
- `services/web/client/src/components/layout/Sidebar/GroupList.tsx`
- `docs/functional-rules.md` — FR-character-duplicate, FR-npc-player-link, FR-sidebar-context-actions, FR-frontend-design

---

## FR-sidebar-character-avatars: Character avatars in sidebar lists (Player and GM)

**Rule**: Every sidebar list row that navigates to a Player character (PJ) or NPC (PNJ) sheet MUST show that character’s avatar via `MediaAvatar` (scope `character`, size `xs`), in **Player space** and **GM space**, whether or not a session is active.

**Requirements**:

- Applies to: **Mes personnages** (players, nested linked companions, unlinked NPCs), **campaign group** character rows (active and archived), and **Joueurs (session)** roster / GM guest / session companion rows (`GmSessionPlayersSidebarSection`).
- When no stored avatar exists, the standard `MediaAvatar` placeholder (User icon) MUST still render so row layout stays aligned.
- Presigned reads MUST follow **FR-media-avatars**; pass `sessionCode` from Redux when the user is in an active session, otherwise omit it (owner read).
- Batch presigned resolution SHOULD use `useMediaAvatarBatch` per list surface to avoid N+1 requests.
- Accessible `alt` MUST be derived from the same display name as the row label (never raw Mongo id).
- Player-space sidebar rows for PJ (`Mes personnages`) MUST show the character display name only (no class or multi-class label in parentheses on the row).

**Prohibitions**:

- Omitting avatars on Player-space sidebar rows while showing them in GM session sidebar only.
- Using user profile photos (`scope user`) for PJ/PNJ rows (character scope only).
- Sidebar-only exceptions for NPC vs Player kind (both MUST show avatars).

**Tests**:

- Nominal: Player-space PJ and PNJ rows render `SidebarCharacterAvatar` / `MediaAvatar` with scope `character` and size `xs`.
- Nominal: GM `GroupList` character rows render the same avatar primitive.
- Nominal: batch builder deduplicates character ids and skips empty stored values.
- Edge: missing avatar still renders placeholder without breaking truncation/selection styles.

**References**:

- `services/web/client/src/components/layout/Sidebar/shared/SidebarCharacterAvatar.tsx`
- `services/web/client/src/lib/buildSidebarCharacterAvatarBatch.ts`
- `services/web/client/src/components/layout/Sidebar/CharactersWithoutGroupList.tsx`
- `services/web/client/src/components/layout/Sidebar/GroupList.tsx`
- `services/web/client/src/components/layout/Sidebar/GmSessionPlayersSidebarSection.tsx`
- `docs/functional-rules.md` — FR-media-avatars, FR-sidebar-navigation, FR-session-participant-labels

---

## FR-codex-share-link-preselection: Codex Share Link with Preselected Character

**Rule**: In Player space, a direct link (or any QR code encoding it, produced outside the application) MUST open the community library (Codex) create flow with one premade character already selected and previewed, so the user only has to confirm « Utiliser ce personnage » to continue to the create form. The application MUST NOT create the character automatically.

**Link format**:

`/{locale}/characters/new/codex/{codexId}?kind=player|monster&lang=fr|en|es`

- `codexId` (path param) identifies the Codex entry.
- `kind` (query, **required**) is `player` (premade player → Player draft) or `monster` (monster → NPC draft). It selects the Codex endpoint (`/players/:id` or `/monsters/:id`) because IDs are not type-discriminated.
- `lang` (query, optional) is the preview language. Resolution: link `lang` if supported by the entry, else the user's UI locale, else `en`.

**Scope**:

- Complements FR-player-space-codex-character-creation and FR-codex-search-filters (kind-preserving drafts; no kind transformation) without changing their semantics.
- **Player space only.** There is no campaign-group variant: a group link is only meaningful for users who already have access to that group, so sharing it has no value. Existing route `/characters/new/codex` (free search) is unchanged.
- The application does not generate or display QR codes for this feature.

**URL mirroring (shareable by construction)**:

- In the Player-space Codex create flow, whenever the user previews an entry (list click or preview-language change), the browser URL MUST be updated in place (`history.replaceState`, no navigation, no new history entry) to the link format above for that entry, so it can be copied and shared as is.
- When no entry is previewed any more, the URL MUST return to `/{locale}/characters/new/codex`.
- Mirroring MUST NOT apply to the campaign-group flow, nor to the « create linked » flow (`linkedPlayerId`), whose links are not shareable.
- URL changes made by mirroring MUST NOT re-trigger the preselection loading.

**Behavior**:

- On open, the Codex dialog MUST load the entry by ID and `kind`, hydrate its translation for the resolved `lang` (same logic as a manual row click), show the preview, and enable the confirm action.
- The entity-type filter MUST be locked to the link `kind`.
- Confirming MUST follow the existing flow: store the kind-preserving draft, then continue to `/characters/new/players?fromCodex=1` or `/characters/new/npcs?fromCodex=1`. Created characters MUST have empty `groups`.
- Closing the dialog without confirming (cancel, Escape, overlay) MUST clear drafts (FR-player-space-codex-character-creation). When the dialog was opened from a share link in Player space (no history to go back to), it MUST also leave the create route and land on the user's Player space: their first character without group (`/{locale}/characters/{id}`), or `/{locale}/welcome` only when they have none (same resolution as `determinePlayerSpaceDestination`); navigation uses `router.replace`, no `router.back()`; the dialog MUST NOT reopen, and URL mirroring MUST NOT rewrite the URL back to `/{locale}/characters/new/codex` as a consequence of closing. The free-search route, the campaign-group flow and the « create linked » flow keep their existing close behavior.
- If `kind` is missing/invalid, `codexId` has an invalid format, the entry is not found, or Codex is unavailable (`useCodexHealth`), the dialog MUST fall back to the normal Codex search and show an accessible error message (`role="alert"`, i18n). It MUST NOT crash or leave an empty preview.
- Another dialog stacked over the Codex dialog (e.g. the release notes shown right after login) MUST close alone: the dismiss gesture that closes it (Escape, outside press) MUST NOT also close the Codex dialog.
- The preselection MUST be applied once per opening and MUST NOT be overwritten by the dialog's reset-on-open logic.

**Authentication (SSO)**:

- If the user is not authenticated when opening the link, the application MUST redirect to SSO and, after login, return to the **original link including path and query** (Keycloak `login-required` returns to the current URL), instead of `/{locale}/welcome`.
- The Codex dialog MUST NOT mount (and so MUST NOT load the entry) until the SSO session is ready, otherwise the load fails without a token and shows the fallback error.
- The post-login automatic redirect (FR-post-auth-navigation, `shouldRedirectAfterLogin`) MUST NOT fire on `/characters/...` paths, so it never replaces the link.
- The application MUST NOT introduce a custom `redirectUri` built from a query value (no open redirect).
- The return URL MUST be allowed by the SSO client configuration (valid redirect URIs).

**Accessibility (FR-frontend-design)**:

- The error message MUST be announced to assistive technologies (`role="alert"`).
- Once the preselection is loaded, focus MUST land on a meaningful control (confirm action or preview), with visible focus.
- Loading state MUST be perceivable (not color-only).
- All new copy MUST be i18n (every supported locale).

**Prohibitions**:

- Creating the character without the user's explicit confirmation.
- Transforming a Codex player into an NPC or a monster into a Player.
- Campaign-group variant of this link.
- A custom post-login redirect target taken from the link's query string.
- Putting personal data in the link.
- Hardcoded labels bypassing i18n.

**Tests**:

- Nominal: valid `kind=player` link preselects and previews the entry; confirm yields a Player draft with empty `groups`.
- Nominal: valid `kind=monster` link yields an NPC draft.
- Nominal: previewing an entry yields its shareable path; the link round-trips through the parser.
- Edge: no previewed entry restores the base path.
- Edge: `lang` absent/unsupported falls back to user locale then `en`.
- Edge: filter is locked to the link `kind`; reset-on-open does not clear the preselection.
- Edge: the post-login redirect guard does not fire on the share link path.
- Failure: unknown `codexId`, invalid/missing `kind`, or Codex unavailable → normal search plus `role="alert"` message.

**References**:

- `services/web/client/src/app/[locale]/characters/new/codex/[codexId]/page.tsx` (new)
- `services/web/client/src/components/character/CreateCharacterFromCodexView.tsx`
- `services/web/client/src/components/character/MonsterCodexDialog.tsx`
- `services/web/client/src/lib/codexCharacterCreate.ts`
- `services/web/client/src/services/CodexService.ts`
- `services/web/client/src/providers/KeycloakProvider.tsx`
- `docs/functional-rules.md` — FR-player-space-codex-character-creation, FR-codex-search-filters, FR-post-auth-navigation, FR-frontend-design
- `docs/design.md`

---

## FR-user-public-profile-read-access: User Profile Read Access by ID

**Rule**: Looking up a user's profile by Keycloak ID (`GET /user/:id`) MUST be distinguished from looking up one's own profile (`GET /user/me`). An authenticated caller fetching **another** user's profile MUST receive only a minimal set of public fields, never that user's personal or financial data.

**Context**: `GET /user/:id` is used by the frontend solely to resolve display data (name, avatar) for another participant in a shared context (session, roster, character sheet) — see `UserService.getUserById` and its callers. None of these usages need the target's email, balance, or transaction history.

**Requirements**:

| Caller / Target | Fields returned |
|---|---|
| `requesterId === targetId` (`GET /user/me`) | Full `UserInfoDto`: `keycloakId`, `email`, `username`, `firstName`, `lastName`, `avatar`, `balance`, `history`, `preferredLocale`, `preferredMeasurementUnit`, `showBothUnits` |
| `requesterId !== targetId` (`GET /user/:id`) | Public fields only: `keycloakId`, `firstName`, `lastName`, `username`, `avatar` |

- `GET /user/:id` MUST use a distinct DTO (`PublicUserInfoDto`), structurally unable to carry `email`, `balance`, or `history`, rather than field filtering at serialization time.
- `GET /user/me` continues to return the full `UserInfoDto` and is not affected by this rule.
- The `internal/*` routes (balance, tokens, avatar — protected by `InternalGuard`, service-to-service) are out of scope for this rule.
- Field minimization alone does not grant blanket read access to another user's public profile — see the relationship check below.

**Relationship check**:

- `GET /user/:id`, when `id` is not the caller's own `keycloakId`, MUST additionally require proof of a legitimate relationship between caller and target: both MUST be participants (including the game master) of the **same active session**, identified by a `sessionCode` query parameter.
  - `sessionCode` missing, blank, or malformed (e.g. duplicated parameter) → `403 ForbiddenException` ("session context required"), regardless of whether `id` happens to be valid.
  - `sessionCode` present → the adventure service validates co-participation with the session service (`POST /sessions/:code/validate-co-participant`, body `{ targetUserId }`, JWT forwarded), mirroring the existing `validate-gm-ownership` / `validate-character-access` pattern (FR-media-avatars). Both caller and `targetUserId` must be participants (participant row or `creatorUserId`) of that session; otherwise `403 ForbiddenException`.
  - A disconnected participant still counts as a participant (reconnect window). A participant who left the session no longer does. A closed, deleted, or expired session grants no access (`403 ForbiddenException`).
  - `requesterId === targetId` is always allowed without a `sessionCode` (self-lookup also works through `:id`, though the frontend should prefer `GET /user/me`).
- The relationship check MUST run before any Keycloak lookup, so that a denied caller cannot learn whether `id` exists.
- Every frontend caller of `UserService.getUserById` MUST pass the `sessionCode` already available in its own context (session hooks, sidebar, battle dialogs, character detail view) rather than omitting it.

**Prohibitions**:

- Exposing another user's `email`, `balance`, or `history` via `GET /user/:id`.
- Reusing `UserInfoDto` (or any DTO carrying these fields) as the return type of `findById`.
- Relying on frontend-only filtering to hide sensitive fields already present in the HTTP response.
- Returning any field of another user's profile — public or not — via `GET /user/:id` without a successful co-participation check.
- Trusting a client-supplied `sessionCode` without server-side validation against the session service.

**Tests**:

- Nominal: `GET /user/:id?sessionCode=X` where caller and target are both participants of session `X` → response contains only `keycloakId`, `firstName`, `lastName`, `username`, `avatar`.
- Edge: `GET /user/:id` with `id` equal to the caller's own `keycloakId`, no `sessionCode` → same restricted (public-fields) behavior as for another user, allowed without session context.
- Edge: `GET /user/:id?sessionCode=X` where the target is the game master (`creatorUserId`, not a participant row) → access granted.
- Edge: `GET /user/:id?sessionCode=X` where the target is temporarily disconnected from session `X` → access granted.
- Race: `GET /user/:id?sessionCode=X` after the target left session `X` → `403 ForbiddenException`.
- Failure: `GET /user/:id` for another user with no `sessionCode`, a blank one, or a duplicated one → `403 ForbiddenException`.
- Failure: `GET /user/:id?sessionCode=X` where session `X` is closed → `403 ForbiddenException`.
- Failure: `GET /user/:id?sessionCode=X` where the caller is not a participant of session `X` → `403 ForbiddenException`.
- Failure: `GET /user/:id?sessionCode=X` where the target is not a participant of session `X` → `403 ForbiddenException`.
- Failure: `GET /user/:id?sessionCode=X` with a non-existent session code → `404 NotFoundException` (propagated from the session service).
- Failure: session service unreachable or answering `5xx` during validation → `503 ServiceUnavailableException`.
- Non-regression: `GET /user/me` keeps returning `email`, `balance`, and `history` for the authenticated user, unaffected by the relationship check.

**References**:

- `services/adventure/api/src/resources/user/user.controller.ts`
- `services/adventure/api/src/resources/user/user.service.ts`
- `services/adventure/api/src/resources/user/dto/user-info.dto.ts`
- `services/adventure/api/src/common/session/session-access.service.ts`
- `services/session/api/src/resources/session/session.controller.ts`
- `services/session/api/src/resources/session/session.service.ts`
- `services/web/client/src/services/UserService.ts`
- `services/web/client/src/hooks/useSessionSocket.ts`
- `services/web/client/src/hooks/useSessionData.ts`
- `services/web/client/src/lib/sessionParticipantDisplayNames.ts`
- `services/web/client/src/lib/buildSessionParticipantsGroup.ts`
- `services/web/client/src/components/character/CharacterDetailView.tsx`
- `docs/functional-rules.md` — FR-user-balance-history, FR-media-avatars

---

## FR-character-general-bento-layout: General Tab Bento Layout (PC and NPC)

**Rule**: The character sheet **General** tab (Player and NPC, read **and** edit modes) MUST lay out its cards as a single **bento grid**: one grid container whose direct children are the cards, each card placed on explicit column/row spans per breakpoint, with one uniform gap, no empty cells, and no visible column stripes.

**Requirements**:

- **Single grid**: every General-tab card (Character, Statistics, compact tiles, Ability scores, Saving throws, Skills, Proficiencies, Abilities) is a direct child of one grid container. Independent flex columns (`Column 1 / 2 / 3`) MUST NOT be used to place cards.
- **Grid units** (decision 2026-11-04): the grid follows the **width available to the sheet** (container queries on a wrapper of the grid), not the viewport width, so an open sidebar (16rem from `md`) is taken into account and the layout switches back when the sidebar is collapsed. Thresholds on the available width:
  - `< 36rem`: 2 columns (mobile placement, below "`< sm`"); `22rem` is a secondary threshold used only by the PC tiles (see « PC first band »).
  - `36rem` → `56rem`: 4 columns (tablet placement, below "`sm` → `xl`").
  - `≥ 56rem`: 12 columns (desktop placement, below "`≥ xl`").
  - `≥ 96rem` (very large screens): still 12 columns, with a **wide placement** (below "`≥ 3xl`") so cards do not stretch over the extra width. Decision 2026-11-04: adapt the layout like on phones instead of capping the page width.
  - In the placement rules below, `< sm`, `sm` → `xl`, `≥ xl` and `≥ 3xl` name these width ranges. Spacing (gap, page padding) stays viewport-based. Other sheet tabs keep viewport breakpoints.
- **Uniform spacing**: a single gap token for both axes (`gap-3`, `md:gap-4`). Cards MUST NOT add outer margins or wrapper elements that introduce extra spacing between cards.
- **Compact tiles** (read mode): short label/value cards (PC: proficiency bonus, passive perception, inspiration, exhaustion) render as compact tiles (label on top, prominent value below), placed exactly like the edit tiles (decision 2026-11-12, see « PC first band »). In session, the inspiration tile's use button shows a short visible label (« Utiliser » / « Use » / « Usar », decision 2026-11-09) — the tile title already names the inspiration — and keeps a full accessible name (« Utiliser le point d'inspiration »).
- **PC first band** (read **and** edit modes, decision 2026-11-12: read mode follows the edit placement at every width, so the tiles and Proficiencies never move when toggling edit):
  - `< sm`: every card full width in DOM order. Exception (decision 2026-11-13): from `22rem` of available width (large phones such as 425px, tablet with the sidebar open) the 4 tiles stay half width (2 × 2); below `22rem` (small phones) one tile per row.
  - `sm` → `xl`: Character and Statistics full width; the 4 tiles half width (2 × 2).
  - `≥ xl`: Character (4 cols, spans 3 rows) · Statistics (8 cols) · 4 tiles of 4 cols below Statistics (2 × 2: passive perception, inspiration, exhaustion, proficiency bonus).
  - `≥ 3xl`: Character (5, spans 4 rows) · Statistics (5, spans 4 rows) · the 4 tiles stacked in one column (2 cols) on the right; the skills band starts on row 5.
  - Row tracks: a single flexible row (`1fr`) absorbs the Character height — the Statistics row at `≥ xl`, the last tile row at `≥ 3xl` — so the other tiles keep their content height.
- **Placement intent** (≥ xl, PC read and edit modes):
  - Band 1: see « PC first band ».
  - Band 2 — skills band (decision 2026-11-05, replaces the full-width Abilities band of 2026-11-04): Skills (6, spans 2 rows, 2-column list) on the left; on the right (6): Ability scores (3) and Saving throws (3) side by side, then Abilities and traits under both (6, spans 2 rows); Proficiencies (6) under the Skills, next to the Abilities.
- **Wide placement intent** (≥ 3xl, PC read and edit modes, decision 2026-11-04, revised 2026-11-12): the PC slots are the same in read and edit modes at every width. Band 1: see « PC first band ». Band 2: skills band — Skills (6, spans 2 rows) · Ability scores then Saving throws under it (3) · Abilities and traits (3, spans 2 rows, explicitly placed on the band rows, DOM order unchanged). Band 3: Proficiencies (12, full width, sections in columns), as in edit mode.
- **PC DOM order**: Character · Statistics · 4 tiles · Skills · Ability scores · Saving throws · Abilities · Proficiencies. On tablet the PC follows the NPC tablet placement. Alignment and background are in the Character card (FR-character-identity-card).
- **Placement intent** (NPC read and edit modes, decision 2026-11-04 — GM constraint): the Skills card is **tall** (spans 2 rows), placed **as far left as possible** and wide enough for a 2-column skills list; right to its right sit Ability scores and Saving throws, then Abilities. DOM order: Character · Statistics · Skills · Ability scores · Saving throws · Abilities · Proficiencies. Alignment is in the Character card, passive perception in the Statistics card (no NPC tiles).
  - `≥ xl`: Band 1: Character (4) · Statistics (8). Band 2: skills band, same as PC (Proficiencies 6 under the Skills).
  - `≥ 3xl`: Band 1 unchanged. Band 2: skills band, same as PC wide placement. Band 3: Proficiencies (12, full width, sections in columns). The Character card does not span rows, so a sparse NPC identity is not stretched.
  - `sm` → `xl` (a single-column skills list is tall, so the right column must not be stretched): Character, Statistics full width; Skills (half, spans 3 rows) on the left · on the right (half): Ability scores, Saving throws, Abilities; then Proficiencies full width.
  - `< sm`: every card full width, in DOM order.
- **Wide lists**: long lists (skills) lay out by card width, not viewport width (container queries on the card), so a wide card shows 2–3 columns and stays balanced with its neighbours.
- **Edit mode**: same cards, same order and same zones as read mode so the sheet does not reshuffle when toggling edit. Edit tiles hold form controls, so they are wider: 4 cols at `xl` (two per row, Character spans 3 rows for PC), half width at `sm`, full width below `sm`; PC read tiles use the same placement.
- **Multiclass edit tabs** (decision 2026-11-07): in the Character edit card, when the sheet has more than one class, the class fields (class, level, subclass and their sub-fields) of **one** class are shown at a time; switching class is done with tabs (one tab per class, labelled with the class name, same pattern as the Magic tab spellcasting tabs). A PC has **at most two classes**. The « Add a class » button sits in the selector, in place of a second class button: it is shown only when the sheet has a single class (one class button + add button) and hidden at two classes. Adding a class creates and selects it; removing the selected class selects the remaining one. A new class starts at level 1 and class levels never exceed the global level: when every level is already allocated, adding a class raises the global level by one (multiclassing on level-up); at level 20 the level is taken from the highest class (its remaining hit dice capped to its new level). Picking a class sets its hit die (d12 Barbarian · d10 Fighter, Paladin, Ranger · d6 Sorcerer, Wizard · d8 others) unless the player chose another die. The hit dice of the Statistics card follow the classes of the Character card (controlled die select); when multiclassed they are switched with the same class selector (one class's hit dice at a time). The selector reuses the Magic tab spellcasting selector (labelled toggle group, `aria-pressed` buttons, error indicator on a class holding invalid fields).
- **Statistics edit groups** (decision 2026-11-07): the Statistics edit card keeps Armor class / Initiative / Size at the top without a title, then opens the **Speeds** and **Hit points** families (hit dice included in Hit points) with their title centred in a horizontal `border` divider; each titled family is a labelled group (`role="group"` + `aria-labelledby`).
- **Edit-mode stretch** (decision 2026-11-07, overrides "No holes" fill for edit mode): edit cards keep a fixed spacing between their blocks instead of spreading content over the track height; the 4 edit tiles (passive perception, inspiration, exhaustion, proficiency bonus) stay compact (content at the top, session note right below, no forced bottom alignment). Placement keeps rows balanced so no tall blank area remains: the PC edit first band gives the Character card height to a single flexible row (`1fr`) — the Statistics row at `≥ xl`; at `≥ 3xl` the 4 tiles stack in a single column (2 cols wide) right of the statistics, the freed width widens the Character card (5 cols · Statistics 5 · tiles 2), and the last tile row is the flexible one (skills band from row 5) — so the tiles keep their content height. Proficiencies stays at the bottom of the edit form (full width at `≥ 3xl`).
- **Tablet / mobile**: same reading order as the DOM; Character, Statistics and Proficiencies take the full width; on tablet Skills, Ability scores, Saving throws and Abilities take half width (see NPC placement), full width below `sm`; PC tiles take half width from `22rem` of available width (large phones, tablet with or without the sidebar) and the full width below, in read and edit modes.
- **No holes, no empty cards**: grid items stretch to their track height (no `h-fit` on grid children), and **every** card distributes its own content over that height, so no card shows a blank area below its content:
  - Grids of values (ability scores, saving throws) spread their rows evenly over the card height.
  - Lists and label/value stacks (Character, Statistics, Skills, Proficiencies) spread their items from the top to the bottom of the card (first item under the heading, last item at the bottom).
  - Tiles keep the label at the top and push the value (or, in edit mode, the session-only note) to the bottom.
  - Bands are still balanced by placement (multi-column skills list, paired cards of similar size) so the extra spacing stays small.
- **Skills edit toggles** (decision 2026-11-07): the « half-proficiency » and « expertise » checkboxes of the Skills edit card MUST be checked on open when the sheet already holds a mastery level 1 (half) or 3 (expertise) in `stats.masteries`, including when the form values arrive after mount. They stay manually togglable.
- **Proficiencies empty states** (read mode, PC and NPC, decision 2026-11-09): an empty list of the Proficiencies card shows a muted text like the senses (« Aucun sens renseigné »): « Aucune langue renseignée », « Aucun outil renseigné », « Aucune arme renseignée », « Aucune armure renseignée » (translated in every locale). Blank entries count as empty. The edit form shows no such text.
- **Senses edit list** (decision 2026-11-07, revised): the senses list is the **last** block of the Proficiencies edit card (PC and NPC), spans the full width of the card grid and lays its rows in 1 / 2 columns; on very wide cards (`@4xl`, 3-column grid) it sits to the right of Armor on two columns instead of a full-width row. The **Add** button is in the heading row so it never moves down as the list grows. It is **not** bounded or scrollable (an invisible scroll area crops field focus rings and borders). Add scrolls the new row into view and focuses its name field.
- **No inner scroll** on cards, except the **Abilities** list, which is the only unbounded list: past a maximum height it scrolls inside its card, in read and edit modes (FR-character-list-card). The scroll area is keyboard-focusable and labelled.
  - On the General tab the Abilities list is capped at `20rem` in read **and** edit modes (decisions 2026-11-04: a long list must not stretch the skills band, and the sheet does not grow when toggling edit). An expanded ability form scrolls inside that area. The Combat tab and action lists keep their caps (FR-character-list-card).
- **Single render per card**: a card MUST be rendered once; responsive placement is done by grid classes, not by rendering the same card twice and hiding one (`hidden sm:flex` duplicates are forbidden). In edit mode this also guarantees one form control per field.
- **Card style** unchanged (`docs/design.md` §5.3): `bg-card`, rounded card, internal padding `p-4 md:px-6`, heading in the accent color.
- **Overflow** (`docs/design.md` §6.4): every grid child has `min-w-0`; long values wrap (`wrap-break-word`) and never overflow a card.

**Accessibility (FR-frontend-design)**:

- DOM order equals visual reading order at every breakpoint (no `order-*`, no `grid-flow-dense`).
- Each card keeps its `role="region"` and an `aria-labelledby` that points to its own heading `id`; heading `id`s are unique in the page.
- Tile values keep their accessible label (e.g. `aria-label="Passive perception : 14"`); focus rings remain visible inside tiles.
- Contrast of tile values and headings stays WCAG AA on `bg-card`.

**Prohibitions**:

- Mixing flex columns and grid to place top-level cards.
- Different gaps between cards on the same breakpoint.
- Duplicated card markup for mobile vs desktop.
- Fixed pixel heights on cards to force alignment (content must stay fully readable).

**Tests**:

- Nominal: PC and NPC General tabs (read and edit) render one grid container whose direct children are the cards, each carrying its slot classes.
- Edge: slot spans fill every row at each breakpoint (2 / 4 / 12 columns) without an empty cell.
- Edge: the General Abilities list is capped at `20rem` in read and edit modes; the Combat one keeps the shared caps.
- Edge: the PC slots (tiles and Proficiencies included) are the same in read and edit modes at every width, and the read grid uses the same row tracks as the edit grid.
- Edge: below `36rem` of available width, PC tiles are half width from `22rem` (2 × 2, no empty cell) and full width below `22rem`.
- Edge: Abilities come after Saving throws and before Proficiencies in the DOM, in read and edit modes; the skills band leaves no empty cell at `xl` (Skills 6 · Ability scores 3 + Saving throws 3 · Abilities 6 · Proficiencies 6) and at `3xl` (Skills 6 · Ability scores / Saving throws 3 · Abilities 3); the Combat tab order is unchanged (FR-character-battle-bento-layout).
- Edge: adding a class when every level is allocated raises the global level (or, at 20, takes one from the highest class); picking a class sets its hit die; each class has exactly one hit dice row.
- Edge: multiclass edit shows one class panel at a time with one selector button per class; with one class the add button stands in the selector; with two classes it is hidden (no third class).
- Edge: in edit mode Speeds and Hit points titles sit centred in a divider (labelled groups), and the PC edit grid gives the Character height to one flexible row so the tiles do not stretch.
- Failure / guard: heading `id`s (`saving-throws-heading`, `skills-heading`, …) and form control `id`s (`proficiency-bonus`, …) appear once in the DOM; every `aria-labelledby` resolves to an existing heading.

**References**:

- `services/web/client/src/components/character/tabContents/general/shared/generalBentoLayout.ts`
- `services/web/client/src/components/character/tabContents/general/view/PlayerGeneralTabContent.tsx`, `NpcGeneralTabContent.tsx`
- `services/web/client/src/components/character/tabContents/general/form/PlayerGeneralTabEdit.tsx`, `NpcGeneralTabEdit.tsx`
- `docs/functional-rules.md` — FR-character-detail-view, FR-frontend-design
- `docs/design.md` — §3 spacing, §5.3 cards, §6 responsive, §9 accessibility

---

## FR-character-battle-bento-layout: Combat Tab Bento Layout (PC and NPC)

**Rule**: The character sheet **Combat** tab (Player and NPC, read and edit modes) MUST use the same bento grid as the General tab (FR-character-general-bento-layout): one grid container whose direct children are the cards, one uniform gap, explicit spans per breakpoint, no empty cell and no card showing a blank area below its content.

**Requirements**:

- **Same grid and tokens** as the General tab: 2 columns below `sm`, 4 from `sm`, 12 from `xl`; gap `gap-3 md:gap-4`; card padding `p-4 md:px-6`; shared `GeneralSectionCard` / slot helpers. Stacked grids with different gaps (`gap-2`, `gap-4`) MUST NOT remain.
- **Placement intent** (≥ xl, PC):
  - Band 1: Statistics (5 cols, spans 2 rows) · Saving throws (4) and Death saves (3) · Affinities (7) below them.
  - Band 2: Actions (6) and Abilities and traits (6) side by side.
- **Placement intent** (≥ xl, NPC):
  - Band 1: Statistics (5 cols, spans 2 rows) · Saving throws (7) · Affinities (7) below.
  - Band 2: Actions (6) and Legendary actions (6) side by side, then Lair actions (6) and Abilities and traits (6) side by side.
- **Tablet / mobile**: same reading order. Statistics, Affinities (PC) and the list cards take the full width; Saving throws and Death saves (PC) or Saving throws and Affinities (NPC) share a row at `sm`; everything is full width below `sm`.
- **Reading order = DOM order**: Actions come before Abilities at every breakpoint; `order-*` utilities are removed.
- **List cards side by side**: list cards (each action section, abilities and traits) are paired with another list card from `xl` (6 + 6 cols), never with a fixed-size card. Below `xl` they take the full width.
  - Action sections: header card (title, expand/collapse all, usage-type filter) then the collapsed action items, as many per row as the card width allows; the items of the last row widen to complete it. An expanded item grows on its own (items are top-aligned); collapsed items keep a uniform height.
  - In read mode, each action section's item list is **bounded** (same max height as the abilities list) and scrolls inside the section, so long NPC action lists do not push the following sections down the page. The header (title, expand/collapse all, usage-type filter) stays outside the scroll area; the scroll area is keyboard-focusable and labelled by the section heading. Edit mode is bounded too (taller cap, FR-character-list-card).
  - Abilities and traits: bounded list (max height + inner scroll) in read and edit modes (FR-character-list-card).
  - When two paired lists differ in length, the shorter one ends earlier inside its band; this is the accepted trade-off of pairing lists. Past the max height both lists end at the same height.
- **Compact cards**: label/value lists start on the label line (e.g. `Résistances : feu, froid`, wrapping under it only when the line is full), and bands are balanced so that cards need little extra stretching.
- **Fill**: grid children never use `h-fit`. Statistics, Saving throws, Death saves and Affinities spread their content over the card height (same techniques as the General tab: `flex-1 content-evenly` for value grids, `justify-between` for stacks).
- **Affinities empty state**: when resistances, vulnerabilities and immunities are all empty, the card shows an explicit "none" line instead of a bare heading (i18n `characterDetail.battle.noAffinities`, every supported locale).
- **Edit mode**: same cards, same order, same zones as read mode. Action and ability editors stay full width; edit tiles holding form controls never go below half width at `sm`.
- **FR-character-detail-view** still applies: empty action sections keep their heading in read mode (rendered as a compact full-width header card, no placeholder items).
- **Single render per card**, `min-w-0` on every grid child, long values wrap (FR-frontend-design §6.4).

**Accessibility (FR-frontend-design)**:

- DOM order equals visual reading order at every breakpoint (no `order-*`, no `grid-flow-dense`).
- Each card keeps `role="region"` with an `aria-labelledby` pointing to its own unique heading; death-save status keeps its `role="status"` label.
- The bounded abilities list is keyboard-focusable and labelled by its heading.

**Prohibitions**:

- Several stacked grids or flex columns to place top-level Combat cards.
- Placing a list card (actions, abilities) side by side with a fixed-size card.
- `h-fit` on grid children, `order-*` reordering.

**Tests**:

- Nominal: PC and NPC Combat tabs (read and edit) render one grid container whose direct children are the cards, each with its slot classes.
- Edge: slot spans fill every row at 2 / 4 / 12 columns; list cards pair side by side at `xl`; NPC with empty legendary and lair lists still renders both headings.
- Edge: Affinities with no entry shows the "none" line.
- Failure / guard: heading ids are unique and every `aria-labelledby` resolves; Actions appear before Abilities in the DOM.

**References**:

- `services/web/client/src/components/character/tabContents/battle/view/PlayerBattleTabContent.tsx`, `NPCBattleTabContent.tsx`
- `services/web/client/src/components/character/tabContents/battle/form/PlayerBattleTabEdit.tsx`, `NPCBattleTabEdit.tsx`
- `services/web/client/src/components/character/tabContents/battle/shared/ActionSection.tsx`, `ActionUpdateSection.tsx`
- `docs/functional-rules.md` — FR-character-general-bento-layout, FR-character-detail-view, FR-character-detail-view, FR-frontend-design
- `docs/design.md` — §5.3.1 bento grid, §6 responsive, §9 accessibility

---

## FR-character-list-card: Unified List Card for Actions and Abilities

**Rule**: Every character list (Actions, Legendary actions, Lair actions, Abilities and traits), on the General and Combat tabs, in read and edit modes, MUST use one shared **list card** format: a single card holding its header and its rows, rows being plain separated lines (never nested cards), with the same row anatomy for actions and abilities.

**Requirements**:

- **One card per list** (`docs/design.md` §5.3): the card holds the header and the rows. No separate header card, no card per item, no card per field.
- **Header** (same for every list): title in the accent color and item count on the left (count shown as a small badge vertically centered on the title); controls on the right: expand/collapse all (read and edit), **Add** (edit). Actions add the usage-type filter (Action / Bonus action / Reaction) under the title. The header always stays outside the rows scroll area.
- **Rows**: plain rows separated by a divider (`border-b`) the hover background fills the row up to its dividers (no gap), accordion behavior; collapsed rows have a uniform height. The hover background covers the whole row line, including the delete button, and the chevron is vertically centered on the row.
- **Collapsed row anatomy** (read and edit), so key information is visible without opening:
  - Line 1: name (truncated when collapsed, wrapped when expanded).
  - Line 2 (muted, one line): Action → usage type · attack bonus or DC · damage (dice + type, several entries joined by " + ") · range. Ability → short/long rest reset icons · remaining uses `remaining / max` (FR-character-ability-counter-display).
  - Right side: chevron; in edit mode, delete button (accessible name includes the item name or index).
- **Expanded row, read mode**: description (pre-wrap), then for actions a compact definition list (`Attaque/DD : +5 · Dégâts : 1d8 tranchant · Portée : 1,5 m`) — no nested cards. Abilities keep the **Use** button (FR-character-ability-counter-display) under the description.
- **Expanded row, edit mode**: the open row is tinted to anchor its form, and the form is split into titled sections separated by a divider, so it reads top-down:
  - Action: **General** (name — wide — and usage type), **Attack** (attack bonus / DC with its ability suggestions labelled "Suggestions", range — FR-character-action-dual-range — with a labelled text button under the field to add or remove the long range, never an icon-only control), **Damage** (one line per entry: dice, AUTO bonus, type, delete; every column label is visible on **every** entry, decision 2026-11-07; the AUTO button, when selected, uses the same filled `primary` style as the other selected toggle buttons; the ability suggestions use the same `rounded-[15px]` as the form fields). Spell damage lines follow the same labelling (« Dés », « Dé », « Bonus », « Type » above their field, full names as tooltip / accessible name; FR-character-spell-multi-damage)
  - **Dice help** (decision 2026-11-07): a small « ? » button next to the damage label (actions: dice column label of the first entry; spells: the « Dégâts » label) opens on click, tap or keyboard a short explanation of the dice notation (« 3d8 = 3 dés à 8 faces · +2 = bonus fixe »). It works the same on desktop and touch devices, has an explicit accessible name and closes with Escape or an outside click. Since 2026-12-08 this help is the field help of the damage field (FR-character-field-help): its « Règles » block gives the same dice notation explanation; no separate dice « ? » button is shown next to it.
  - **Dice suggestions** (actions, free-text dice field): while the field is a dice prefix — an optional count then `d`, optionally followed by digits (`d`, `2d`, `2d1`) — a non-blocking list proposes `d4`, `d6`, `d8`, `d10`, `d12` prefixed by the typed count and filtered by the typed faces. Choosing one (click, tap, arrows + Enter) fills the field and keeps the focus so a bonus can follow; Escape closes the list; any other text stays accepted as typed. Spell damage and healing lines use the same field and suggestions (FR-character-magic-list-card)., **Description** (full width).
  - Ability: **General** (name, description), **Uses** (counter toggle, max uses, current uses — session rules unchanged — and rest resets).
  - Rest-reset options (short / long): icon, checkbox and label are vertically centered in their tile, and the checkbox shows the pointer cursor like its label (all enabled `Checkbox` controls do).
  - Section titles are small uppercase muted headings (`h3`); field labels stay visible (or screen-reader only when the section title already names the single field).
- **Add**: appends a new row at the end, expands it, scrolls it into view and moves focus to its name field.
- **Validation**: a row with an invalid field shows a destructive ring on the row and keeps its errors next to the fields (FR-form-field-validation); the row auto-expands when the form is submitted with errors.
- **Bounded list, read and edit modes** (FR-character-general-bento-layout, FR-character-battle-bento-layout): the rows area has a max height and scrolls inside the card, so long lists never push the following cards down. The rows area fills the card height left under the header (never smaller than its card; on the General tab, from `@sheet-md` where the Abilities card is stretched beside Skills, the `20rem` cap gives way to filling the card, the card height staying driven by its neighbours) and keeps a small inner padding so focus and error rings are not cropped. Read mode uses the shared bounded height (`28rem`); edit mode uses a taller cap (`min(40rem, 70dvh)`) so an expanded form stays usable. Exception: Abilities on the General tab use `20rem` in both modes (FR-character-general-bento-layout). Exception: from `xl` the Magic tab Spells list fills the remaining panel height instead (FR-character-magic-list-card). Dropdowns of the form (usage type, damage type) render in a portal and are never clipped by the scroll area. Add scrolls the new row into view inside the area; submitting with errors scrolls to the first invalid row.
- **Empty list**: the header stays visible (FR-character-detail-view) and the body shows a one-line empty state (e.g. "Aucune action").
- **Single shared implementation** used by `AbilitiesSection`, `ActionSection`, `AbilitiesUpdateSection` and `ActionUpdateSection`, so both lists cannot drift apart again.

**Accessibility (FR-frontend-design)**:

- The card is a `region` labelled by its heading; rows are accordion triggers with an accessible name (item name + type or counter); the bounded scroll area is focusable and labelled.
- Delete and Add buttons have explicit accessible names; focus moves to the new row's name field on Add and to the next row (or the Add button) after Delete.
- No information conveyed by color only (usage type is text, errors have text).

**Prohibitions**:

- Nested cards inside a list card (per item or per field).
- Different row anatomy between actions and abilities.
- Separate header card and list card for the same list.

**Tests**:

- Nominal: actions and abilities lists (read and edit) render one card with header + rows and no nested `data-slot="card"` inside rows; collapsed action row shows usage type, attack/DC and damage; collapsed ability row shows remaining uses.
- Edge: empty list keeps header and shows the empty-state line; Add expands the new row and focuses its name field; long names truncate collapsed and wrap expanded.
- Failure: a row with an invalid field shows the error ring and its error text; delete button accessible name identifies the item.
- Dice: `2d` suggests `2d4`…`2d12`, `2d1` suggests `2d10` and `2d12`, `1d6+3` or plain text suggests nothing; the dice help button has an accessible name and opens its explanation.

**References**:

- `services/web/client/src/components/character/tabContents/shared/AbilitiesSection.tsx`, `AbilitiesUpdateSection.tsx`
- `services/web/client/src/components/character/tabContents/battle/shared/ActionSection.tsx`, `ActionUpdateSection.tsx`
- `docs/functional-rules.md` — FR-character-general-bento-layout, FR-character-battle-bento-layout, FR-character-detail-view, FR-character-ability-counter-display, FR-character-action-dual-range, FR-form-field-validation, FR-frontend-design
- `docs/design.md` — §5.3 cards (rows inside a card are plain rows, never nested cards)

---

## FR-character-statistics-card: Compact Statistics Card (PC and NPC)

**Rule**: The Statistics card (General and Combat tabs, PC and NPC, read mode) MUST present armor class, initiative, size and speeds in a compact layout that fills its width at every breakpoint: a fixed row of three key stats and one inline speed line, instead of wrapping white pills.

**Requirements**:

- **Key stats row**: armor class, initiative and size in a 3-column row of equal cells (always one row, so no orphan cell). Each cell: short visible label (muted, small: `CA`, `Init.`, `Taille`) and the value (bold), with the existing icon. Size shows its full localized name (e.g. "Moyenne"), the abbreviation is no longer needed.
- **Speeds line** (decision 2026-11-13 amended): one label/value line `Vitesses : 🏃 9 m · ⛰ 4,5 m · 🌊 9 m` listing only non-zero speeds, each with its icon and an accessible name (e.g. "Vitesse d'escalade 4,5 m"); it wraps like text, never as boxes. Units follow FR-distance-unit-conversion (secondary unit kept when the user enabled both units). When every speed is 0 the line is omitted. The speeds block MUST be separated from the key stats row by a **thin horizontal line** (`border-t border-border pt-3`, parent `gap-4`).
- **Visual weight** (functional decision 2026-11-13: tinted cells inside cards read as nested cards, « poupée russe »; amended 2026-11-13): cells are **fact cells** with no background, never a tinted box (`bg-gray-middle-light/*` + radius) nor white pills. **One style everywhere**: cells have **no delimiter** (spacing and typography only), including when they wrap on several rows (« Personnage » facts, appearance, spell traits, PC classes list…); never a vertical rule; values `text-base`/`sm:text-lg`; no "?" tooltip buttons — the visible label replaces them (tooltip texts stay available as accessible names).
- **NPC passive perception** (General tab only, decision 2026-11-04): a 4th key stat cell « Perc. passive » (Eye icon) next to CA / Init. / Taille; the row shows 2 × 2 cells below `sm` and one row of 4 from `sm`. In edit mode the passive perception override field and its mismatch warning sit at the bottom of the NPC statistics edit card. The Combat tab keeps 3 cells.
- **Rest of the card unchanged**: health bar (session HP dialog), hit dice (PC) or hit points roll (NPC), rest controls / session note (PC). Long rest availability and effects for PC and NPC are owned by FR-character-long-rest.
- **Short rest dialog — healing line** (decision 2026-11-12): when the PC has hit dice left to spend, the « Hit points recovered: +N » line is always shown below the hit dice section, from the dialog opening, so the layout does not shift. N is the sum of the dice values already entered (empty or invalid entries count as 0), so it reads `+0` before any die is added or filled. Without hit dice to spend the line is not shown. The line is announced politely to assistive technologies (`aria-live="polite"`) when N changes.
- **Edit mode — hit points fields** (PC and NPC edit forms, decision 2026-11-13): the fields read **current HP, max HP, temporary HP**, in this visual and tab order. Current HP is never above max HP and max HP never below current HP (existing clamp and info toast). When max HP changes to a number while current HP is **empty or equal to the previous max HP** (character at full health, e.g. the 10 / 10 creation defaults), current HP takes the new max value; in that case the max field does not clamp to current HP, so a lower max can be typed digit by digit. Otherwise current HP is left untouched.
- **Fill** (FR-character-general-bento-layout, FR-character-battle-bento-layout): when the card is stretched, its blocks spread from top to bottom (`justify-between`); the key stats row never leaves a hole on mobile.

**Accessibility (FR-frontend-design)**:

- Each key stat cell is a `group` with an accessible name `label + value` (e.g. "Classe d'armure 15"); speed icons are `aria-hidden` and each speed item has an accessible name.
- Contrast of muted labels on the card surface stays WCAG AA; the speeds divider is decorative (meaning carried by the visible label).

**Prohibitions**:

- Wrapping pill/badge rows for these stats (they leave ragged holes on narrow widths).
- Icon-only "?" buttons as the only way to know what a value means.

**Tests**:

- Nominal: PC and NPC cards render exactly three key stat cells (CA, initiative, size) with visible labels, and one speeds line listing non-zero speeds; the NPC General-tab card renders a 4th passive perception cell.
- Guard (decision 2026-11-13 amended): key stat cells use `FACT_CELL_CLASS` with no row delimiter and carry no `bg-gray-middle-light` background, no `rounded-[10px]` and no vertical rule (`border-l`).
- Guard: « Personnage » facts, classes and appearance use no horizontal rules between rows.
- Nominal (decision 2026-11-13 amended): the speeds line sits under `border-t border-border pt-3` below the key stats row.
- Edge: all speeds 0 → no speeds line; dual units → secondary unit shown in the speed line.
- Failure: no "?" tooltip buttons and no white pill (`bg-white`) in the card.
- HP edit fields: PC and NPC forms render current, max, temp in this order; max 10 → 45 with current 10 sets current to 45; current empty takes the new max; current 7 with max 10 stays 7 when max becomes 45, and max cannot go below 7.
- Short rest: opening the dialog with hit dice left shows « +0 »; filling one die updates N; an empty or invalid die counts as 0; no hit dice left → no healing line.

**References**:

- `services/web/client/src/components/character/tabContents/shared/Statistics.tsx`, `NpcStatistics.tsx`, `StatisticsUpdate.tsx`, `NpcStatisticsUpdate.tsx`
- `docs/functional-rules.md` — FR-distance-unit-conversion, FR-character-general-bento-layout, FR-character-battle-bento-layout, FR-frontend-design

---

## FR-character-inventory-bento-layout: Inventory Tab Bento Layout (PC and NPC)

**Rule**: The character sheet **Inventory** tab (Player and NPC, read and edit modes, including the Codex monster preview) MUST use the same bento grid and card primitives as the General and Combat tabs (FR-character-general-bento-layout, FR-character-battle-bento-layout): one grid container whose direct children are the cards, one uniform gap, explicit spans per breakpoint, no empty cell and no card showing a blank area below its content. Data and in-session editing behavior are unchanged.

**Requirements**:

- **Same grid and tokens**: 2 columns below `sm`, 4 from `sm`, 12 from `xl`; gap `gap-3 md:gap-4`; card padding `p-4 md:px-6`; cards are `GeneralSectionCard` (region labelled by its own heading, accent color `yellow`). The former `lg` flex columns (2/5 – 3/5) MUST NOT remain.
- **Cards** (DOM order = reading order): Coins · Equipment · Treasure.
- **Placement intent**:
  - `≥ sm` (functional decision 2026-11-04: a full-width strip took too much room for five numbers): two equal columns (`sm` 2 + 2 of 4, `xl` 6 + 6 of 12). Left column: Coins, then Equipment right under it. Right column: Treasure, spanning both rows (explicit start `col 2 / row 1`, `row-span-2`; DOM order unchanged, no `order-*`). Rows are `auto 1fr`: the Coins row keeps its content height; when Treasure grows, only the Equipment row (and card) grows with it.
  - `< sm`: every card full width.
- **Coins card, read mode** (same visual language as FR-character-statistics-card): the five coins (pp, gp, ep, sp, cp, in this order) are five equal cells with no delimiter nor background (fact cells). **Responsive layout** (decision 2026-11-13 amended, card is a size container via `GeneralSectionCard`): **from `@sm` card width** → one row of five when it fits; **below `@sm`** only → a `grid-cols-3` grid (rows of 3 then 2, no orphan cell). Each cell: coin icon, value (bold), short visible label (`po`, `pa`…, muted small), not bordered pills nor tinted boxes. In session, the coin buttons show a background only on hover (`hover:bg-gray-middle-light/50`) and a visible focus ring. Values ≥ 1 000 are abbreviated (`formatCompactNumber`); the full value stays available as the cell accessible name and, outside session, as a tooltip (`InfoTooltip`, FR-tooltip-accessibility) only when the displayed value is abbreviated (in session, the coin dialog shows the full current value).
- **Coins card, read mode in session** (behavior unchanged): when the sheet allows in-session updates, each cell is a button that opens the existing coin dialog (subtract / add / set, value floored at 0, error toast on failure). Outside session, cells are not interactive and not focusable.
- **Equipment and Treasure cards, read mode**: free text with `whitespace-pre-wrap wrap-break-word`; an empty value shows the existing muted empty-state line (`noEquipment`, `noTreasure`). Long text is **bounded** (`BENTO_BOUNDED_LIST_CLASS`: max height + inner scroll, focusable, labelled by the card heading) so a long inventory does not push the page; the two paired cards end at the same height past the max height. In session, the existing **Modifier** button stays in the card header and the inline editor (textarea + Cancel / Save) replaces the text in place; only one text field is edited at a time.
- **Edit mode**: same cards, same order, same zones as read mode so the tab does not reshuffle when toggling edit.
  - Coins: five labelled number inputs (icon adornment, `min=0`), one row of five from the card width `@2xl`, otherwise one input per line with its visible label (never a partial row leaving a hole). Validation errors stay under the inputs (FR-form-field-validation).
  - Equipment / Treasure: one textarea each that fills the card height (minimum height kept), label visually hidden because the card heading names the field (accessible label kept).
- **Fill**: grid children never use `h-fit`; cards spread their content over the track height (coins row centered vertically, text and textarea start under the heading).
- **Single render per card**, `min-w-0` on every grid child, no duplicated mobile/desktop markup, no `order-*`.
- **Cleanup**: the unused duplicate component `tabContents/CharacterInventoryTabContent.tsx` (root, superseded by `tabContents/inventory/…`) is removed.

**Accessibility (FR-frontend-design)**:

- Every card is a `region` with `aria-labelledby` pointing to its own unique heading (`coins-heading`, `equipment-heading`, `treasure-heading`), in read **and** edit modes.
- Each coin cell has an accessible name with the full value and full coin name (e.g. "1 250 pièces d'or"); coin icons are `aria-hidden`. The invalid `role="text"` and the focusable non-interactive spans are removed.
- In session, coin buttons announce the dialog (`aria-haspopup="dialog"`) and their action (`editCoinAmountAria`); the dialog's −, +, = buttons keep explicit accessible names.
- The bounded text area is keyboard-focusable and labelled; contrast of values and muted labels stays WCAG AA.

**Prohibitions**:

- Flex columns or several stacked grids to place top-level Inventory cards.
- Coin pills with borders, or a coin row that wraps leaving an orphan cell.
- Changing the inventory data model (`treasure`: cp, sp, ep, gp, pp, equipment, treasure) or the session update path as part of this layout change.

**Tests**:

- Nominal: Inventory tab (read and edit) renders one grid container whose direct children are the three cards with their slot classes; read mode shows five coin cells in pp → cp order with accessible full values.
- Edge: slot spans fill every row at 2 / 4 / 12 columns; a value ≥ 1 000 is abbreviated with the full value in its accessible name; empty equipment / treasure shows the empty-state line.
- Edge (session): in session, a coin cell is a button opening the dialog; outside session it is not focusable.
- Failure / guard: heading ids are unique and every `aria-labelledby` resolves; an invalid amount (non-numeric, negative) counts as 0 and subtracting never goes below 0 (a failed session update keeps the error toast, checked manually: no DOM test runner in the web client).

**References**:

- `services/web/client/src/components/character/tabContents/inventory/view/CharacterInventoryView.tsx`
- `services/web/client/src/components/character/tabContents/inventory/form/CharacterInventoryTabEdit.tsx`
- `services/web/client/src/components/character/tabContents/general/shared/generalBentoLayout.ts`, `GeneralSectionCard.tsx`
- `docs/functional-rules.md` — FR-character-general-bento-layout, FR-character-battle-bento-layout, FR-character-statistics-card, FR-form-field-validation, FR-tooltip-accessibility, FR-frontend-design
- `docs/design.md` — §5.3 cards, §5.3.1 bento grid, §6 responsive, §9 accessibility

---

## FR-character-history-bento-layout: History Tab Bento Layout (PC and NPC)

**Rule**: The character sheet **History** tab (Player and NPC, read and edit modes, including the Codex monster preview) MUST use the same bento grid and card primitives as the General, Combat and Inventory tabs (FR-character-general-bento-layout): one grid container whose direct children are the cards, one uniform gap, explicit spans per breakpoint, no empty cell and no card showing a blank area below its content. It supersedes FR-character-detail-view. Data is unchanged.

**Requirements**:

- **Same grid and tokens**: 2 columns below `sm`, 4 from `sm`, 12 from `xl`; gap `gap-3 md:gap-4`; card padding `p-4 md:px-6`; cards are `GeneralSectionCard` (region labelled by its own heading, accent color `green`). The former nested grids (`lg` 2 columns / `xl` 4 columns, `xl:row-span-2` Appearance, inner 2-column grids) MUST NOT remain.
- **Cards** (DOM order = reading order): Appearance (fields + description) · Personality traits · Ideals · Bonds · Flaws · Allies and organizations · Backstory. The description is part of the Appearance card (functional decision 2026-11-04): a long description must not stretch a sibling card.
- **Placement intent**:
  - `≥ xl`: Band 1: Appearance (12, full width). Band 2: Personality traits, Ideals, Bonds, Flaws (3 each). Band 3: Allies and organizations (4) · Backstory (8).
  - `sm` → `xl`: Appearance full width; the four personality cards half width (two rows of two); Allies and organizations and Backstory full width.
  - `< sm`: every card full width.
- **Appearance card** (read mode): the six fields (eyes, age, skin, height, weight, hair) are label/value stacked fact cells (FR-character-statistics-card, decision 2026-11-13: line between rows, no background), small muted uppercase label with its icon, value below. Cells follow the card width (container queries): 2 columns in a narrow card, 3 from `@sm`, all 6 on one row from `@3xl`. The card is alone on its band, so its height is its content (no stretch, no blank area). Long values wrap (`wrap-break-word`), are never truncated and never overflow. Height and weight follow FR-preferred-measurement-unit / FR-distance-unit-conversion (secondary unit kept). The size category next to the height shows its full localized name (e.g. "Moyenne") instead of an abbreviation in a raw tooltip. An empty value shows a muted dash (`—`) with an accessible "not specified" name.
- **Appearance description** (read mode): below the cells, a sub-section with a small uppercase muted heading `h3` (« Description », `history-description-heading`), then the free text over the full card width, with the same bounded / empty-state behavior as the text cards.
- **Text cards** (read mode): free text with `whitespace-pre-wrap wrap-break-word`; long text is **bounded** (`BENTO_BOUNDED_LIST_CLASS`: max height + inner scroll, focusable, labelled by the card heading); an empty value shows a muted empty-state line (i18n `characterDetail.history.notSpecified`, every supported locale) instead of a blank card.
- **Edit mode**: same cards, same order, same zones as read mode so the tab does not reshuffle when toggling edit.
  - Appearance: six single-line inputs (eyes, skin, hair text; age, height, weight number, height/weight in the preferred unit) with their visible label and icon, laid out in 2 columns in a narrow card and 3 from `@sm`; validation errors stay under their input (FR-form-field-validation).
  - Appearance description: a textarea under the appearance inputs, full card width, with a **visible** label styled like the read-mode sub-heading (minimum height kept).
  - Text cards: one textarea each that fills the card height (minimum height kept); label visually hidden because the card heading names the field (accessible label kept — no placeholder-only labelling).
  - Positive `tabIndex` values and the wrapper `role="main"` are removed: tab order follows the DOM order.
- **Fill**: grid children never use `h-fit`; text and textareas start under the heading and fill the remaining height.
- **Single render per card**, `min-w-0` on every grid child, no duplicated mobile/desktop markup, no `order-*`.
- **Cleanup**: the unused duplicate component `tabContents/CharacterHistoryTabContent.tsx` (root, superseded by `tabContents/history/…`) is removed.

**Accessibility (FR-frontend-design)**:

- Every card is a `region` with `aria-labelledby` pointing to its own unique heading (`history-{field}-heading`), in read **and** edit modes; heading and control `id`s appear once in the DOM. The appearance description area is labelled by its `h3` sub-heading (heading level under the card `h2`).
- Appearance cells are `group`s with an accessible name `label + value` (e.g. "Yeux : bleus"); icons are `aria-hidden`.
- Every textarea and input has an associated `<label>`; error text stays linked with `aria-describedby`.
- Contrast of muted labels and empty-state lines stays WCAG AA on the card and cell surfaces.

**Prohibitions**:

- Nested grids or flex columns to place top-level History cards.
- `h-fit` / `self-start` on grid children, `order-*` reordering.
- Truncating appearance values; raw `Tooltip` for the size abbreviation.
- Positive `tabIndex`, placeholder-only labelled fields.

**Tests**:

- Nominal: History tab (read and edit) renders one grid container whose seven direct children are the cards; the Appearance card contains the six cells and the description with their slot classes; slot spans fill every row at 2 / 4 / 12 columns.
- Edge: a long appearance value wraps without truncation; empty text fields show the empty-state line; long text is in the bounded area; the size shows its full name.
- Failure / guard: heading ids are unique and every `aria-labelledby` resolves; no positive `tabindex`, no `h-fit`, no `role="main"`; every textarea has a label.

**References**:

- `services/web/client/src/components/character/tabContents/history/view/CharacterHistoryView.tsx`
- `services/web/client/src/components/character/tabContents/history/form/CharacterHistoryTabEdit.tsx`
- `services/web/client/src/components/character/tabContents/general/shared/generalBentoLayout.ts`, `GeneralSectionCard.tsx`
- `docs/functional-rules.md` — FR-character-general-bento-layout, FR-character-inventory-bento-layout, FR-character-detail-view (superseded), FR-distance-unit-conversion, FR-form-field-validation, FR-tooltip-accessibility, FR-frontend-design
- `docs/design.md` — §5.3 cards, §5.3.1 bento grid, §6 responsive, §9 accessibility

---

## FR-character-magic-list-card: Magic Tab as Bento Grid and Spell List Card (PC and NPC)

**Rule**: The character sheet **Magic** tab (Player and NPC, read and edit modes, including the Codex monster preview) MUST drop the list / detail split and use the bento grid (FR-character-general-bento-layout) with two cards: a **Spellcasting** card and one **Spells** list card following FR-character-list-card. A spell is a row of that list: it expands in place to show its details (read) or its form (edit). Data model, slot rules, preparation rules and in-session casting behavior are unchanged. Exception (functional decision 2026-11-04, see « Wide mode »): from `xl`, read and edit modes show the selected spell's details (read) or form (edit) in a side panel next to the list, so spells stay visible and do not look secondary.

**Requirements**:

- **Layout** (same grid and tokens as the other tabs: 2 / 4 / 12 columns, gap `gap-3 md:gap-4`, `GeneralSectionCard`, accent `pink`):
  - Order, all full width at every breakpoint: the **block selector** (when shown), then Spellcasting as a **compact band** (heading and key stats on as few lines as the width allows), then Spells. The selector sits **above** the Spellcasting card, outside it, because it switches both cards (functional decision 2026-11-01). The Spellcasting card MUST NOT hold the slot list nor stretch to the height of the spell list (functional decision 2026-11-01: the side card took too much space).
  - No inner screen switching: the « back to list » view and `showMobileDetails` are removed in read and edit modes; the list is never hidden to show a spell.
  - **Wide mode** (functional decisions 2026-11-04: rows collapsed by default made spells look hidden and secondary; edit mode follows the same layout): from `xl`, in **read and edit modes**, the Spellcasting band and the Spells list stack in a left column of the same width (`xl:col-span-5`, decision 2026-11-04) and a **spell detail panel** (`xl:col-span-7`) spans both rows on the right; the block selector (when shown) stays full width above. The Spells list and the panel fill the remaining panel height and scroll inside. List rows become selectable rows (same name / summary / trailing tags, prepared marker and, in edit mode, delete button and error ring; no chevron, no expand / collapse all): selecting a row shows that spell in the panel. The first spell in display order is selected by default; switching spellcasting block selects its first spell again. The selected spellcasting block and spell are **kept when switching between read and edit modes**, including when saving the sheet returns to read mode (functional decisions 2026-11-04: entering edit mode used to jump back to the first spell; 2026-11-12: saving used to jump back to the first spell). The panel heading is the spell name (with the in-session cast controls at the end of its line), then the same content as an expanded read row (traits, description; its level / uses cells give the group) or, in edit mode, the spell form (same sections as an expanded edit row). Selection never moves focus. In wide edit mode: « Add a spell » and Codex import select the new spell (instead of expanding it) with the same focus rules; deleting the selected spell selects the spell that receives focus; changing a spell's level moves its row to the new group while the panel keeps the form and the focus; submitting with errors selects the first invalid spell and scrolls its row into view. Below `xl`, rows expand in place as described below.
  - **Height fill from `xl`** (functional decision 2026-11-04, exception to the bounded caps of FR-character-list-card): from `xl` the Magic tab panel fills the remaining height of the sheet scroll area (what is left under the app header / navbar, the sheet header and above the sheet footer — derived from the layout, never a hard-coded viewport offset), with a `28rem` minimum below which the sheet scrolls; the grid takes that height, the selector and Spellcasting rows keep their content height and the Spells card fills the remaining height (read and edit). Its rows area absorbs that height and scrolls inside the card (header outside the scroll, sticky level headers unchanged). Below `xl` the shared caps stay (`28rem` read, `min(40rem, 70dvh)` edit) and the page scrolls.
- **Spellcasting card** (one per active spellcasting block):
  - **Block selector** (above the card, see Layout) when the character has several spellcasting blocks, or in edit mode when a class can still be added: a segmented toggle (FR-frontend-button-system: active = primary white, inactive = secondary) labelled with the class name and level (PC) or the block name (NPC). Edit mode ends the selector with « Add a class »; « Remove this class » stays in the Spellcasting card header (existing rules on available classes unchanged).
  - **Key stats row** (same cell style as FR-character-statistics-card): spellcasting ability, spell attack bonus, save DC and, for PC classes that prepare spells, prepared count `current / max`. Each cell has a visible short label and an accessible full name (fixes the read-mode cell that showed the attack label next to the ability).
  - **Edit mode**: class name and ability selects; save DC and attack bonus inputs with the existing auto-calculated value and « sync » action (behavior unchanged).
  - Spell slots are **not** shown in this card: they live on the level groups of the Spells list (below).
- **Spells list card** (FR-character-list-card: one card, header, plain rows, bounded):
  - **Header**: title « Spells », total count badge, expand / collapse all. Edit mode shows **two visible buttons**: « Add a spell » (primary action of the card) and « Add from Codex » (secondary, disabled with its explanation when the Codex is unavailable). No add action hidden in a menu.
  - **Toolbar line** (PC classes that prepare spells): the existing « change prepared spells » toggle (`secondary` + pressed state) and its status banner.
  - **Level groups inside the single list**: rows are grouped by level (cantrips, level 1…9) or, for innate blocks, by uses per day. Each group starts with a **group header** (`h3`, tinted bar, sticky at the top of the scroll area while its rows are visible) so spells are easy to scan by level. A group appears only when it has at least one spell (FR-magic-spell-level-categories). Groups are not collapsible; rows are.
  - **Slots on the group header** (by-level blocks, level ≥ 1): read mode shows the castable count `remaining / total` next to the level name (cantrips show « ∞ »); edit mode shows the `total` number input there (`used` stays driven by casting and rests, as today). **Innate blocks**: each spell row shows its own `used / uses per day` counter.
  - **Collapsed row**: line 1 the name (« New spell » when empty); line 2 the key traits as **small pills** that wrap instead of being truncated (functional decision 2026-11-04: the muted ` · ` line was cut and hard to read in the narrow list): casting time · range · effect dice (damage entries joined with ` + ` without their type, FR-character-spell-multi-damage, else healing); innate blocks add the `used / uses per day` pill. School and damage types stay in the details. Right side: « Concentration » text tag when the spell requires it, prepared marker for prepared classes (level ≥ 1), chevron; edit mode adds the delete button.
  - **Expanded row, read mode** (same content in the wide read panel): first, when the spell has damage or healing, a **damage cell** (functional decision 2026-11-04): same cell style as the traits, placed first, on the **full line**, entries side by side (dice formula + damage type as a muted text pill, type shown as entered, first letter capitalized) and wrapping to the next line when there are many. Then the other key traits in the same definition list of stacked fact cells (FR-character-statistics-card, decision 2026-11-13: line between rows, no background), label above value, empty traits hidden. Cells are laid out in **wrapping lines without holes**, whatever is filled in (functional decision 2026-11-04: a fixed-column grid left gaps): short traits (level, school, casting time, range, attack bonus, uses per day for NPC) share lines and grow to fill them (minimum width about `8.5rem`); then **duration, components and healing** start a line of their own together (decision 2026-11-04), growing the same way; classes take a full line at the end, then the **description** (pre-wrap) in its own section, separated by a rule and introduced by a visible « Description » label, so it reads clearly apart from the traits (functional decision 2026-11-04). In session, the existing **cast controls** (slot choice with upcast, cantrip cast, concentration prompt — FR-tracker-concentration) are aligned with the spell name (decision 2026-11-09, replaces « under the description »): in the wide read panel they sit at the end of the panel heading line (right of the spell name, outside the scrolling details); in an expanded row (below `xl`, the name being the row trigger, which cannot hold a button) they come first in the details, right-aligned. Out of session they leave no empty space. Their behavior and session messages are unchanged.
  - **Expanded row, edit mode** (tinted row, `ListFormSection` groups): **General** (name — wide —, level, school, effect type; NPC innate: uses per day), **Casting** (casting time, range, duration, components), **Effects** (damage entries — one line each, add / remove, FR-character-spell-multi-damage —, healing dice). Each damage or healing line is entered **like a combat action damage line** (functional decision 2026-11-09, replaces the `[count] d [die ▾] + [bonus]` fields of 2026-11-04): one free-text **dice field** (`8d6+2`, with the same non-blocking dice suggestions and dice help as actions), then for damage the damage type field and the remove button, **always on one line** in this order: dice · damage type · delete (functional decision 2026-11-09: the type no longer wraps under the dice on narrow widths). There is no AUTO ability bonus on spells (FR-character-spell-multi-damage). The typed formula is stored in the structured fields (`diceCount`, `diceType`, `bonus`); spaces are ignored and the die must be one of d4, d6, d8, d10, d12, d20, d100 (`d%` = d100). A non-empty text that is not a valid formula is shown as an error on leaving the field (`aria-invalid` + linked message with an example) and is not stored (the entry stays incomplete, hence hidden in view / PDF); a valid or emptied text clears the error. Loading or importing a spell shows its stored dice as a formula in the field, **Description** (full width).
  - **Preparation mode** (PC prepared classes): each level ≥ 1 row shows a labelled prepare toggle; the max prepared limit is enforced as today (blocked toggle with its explanation).
- **Focus and stable rows (fixes the broken autofocus)**:
  - Expanding a row never moves focus by itself; focus stays on the row trigger.
  - **Spell order** (decision 2026-12-10, #1537): read and edit modes MUST list the spells of each group in the same order: for by-level blocks, prepared spells first (level ≥ 1, prepared classes), then by name; innate blocks by name. In edit mode, a row MUST NOT move while its name field is being typed in or right after its prepared toggle is changed: the order is refreshed when focus leaves the name field, when the prepared toggle loses focus, and when a spell is added or deleted. A new spell is sorted the same way (an empty name sorts first).
  - « Add a spell » appends the spell in its level group, expands it, scrolls it into view inside the bounded list and moves focus to its **name** field — every time, on every breakpoint.
  - « Add from Codex »: when the dialog closes after an import, the imported row is expanded, scrolled into view and focused (row trigger).
  - Changing a spell's level in edit mode moves the row to its new group **without remounting it**: the row stays expanded and focus stays in the level field (rows are siblings of one list with a stable key).
  - Deleting a spell moves focus to the next row, else the previous row, else « Add a spell » (FR-character-list-card). Switching spellcasting block moves focus to the selected toggle option.
- **Validation** (FR-form-field-validation): a spell with an invalid field gets the row error ring, auto-expands on submit and the first invalid row is scrolled into view; group sub-headings and the block selector show the existing error indicator (text + icon) when they contain errors.
- **Single render per card**, `min-w-0`, long names and values wrap (expanded) or truncate (collapsed), no duplicated mobile / desktop markup.

**Accessibility (FR-frontend-design)**:

- Spellcasting and Spells cards are `region`s labelled by their headings; group sub-headings are real headings; rows are accordion triggers with an accessible name (spell name + level or uses group, + « contains errors » when invalid).
- The block selector is a toggle group with `aria-pressed`; key stat cells are `group`s with full accessible names.
- Every add / delete / prepare / cast control has an explicit accessible name including the spell name; no information by color only (concentration and prepared state are text or labelled icons).
- Tab order follows the DOM; no positive `tabIndex`; keyboard users can add, fill, reorder by level and remove spells without the mouse.

**Prohibitions**:

- List / detail split below `xl` or in edit mode, « back to list » screens or hiding the list to show a spell.
- Programmatic focus on selection or expansion (focus moves only on add, Codex import and delete).
- An add action reachable only through a dropdown.
- Nested cards inside the Spells list (per spell, per field or per level).
- Changing slot, preparation, Codex import or session cast behavior as part of this layout change.

**Tests**:

- Spell order — nominal: read and edit modes list the same spells in the same order (prepared first, then by name).
- Spell order — edge: typing a new name keeps the row in place until the name field loses focus, then the row moves to its sorted place; deleting a spell keeps the others in order.
- Spell order — guard: a spell with an empty name keeps its place while being edited and sorts first once focus leaves.
- Nominal: from `xl` the Magic grid takes the panel height with a last `minmax(0, 1fr)` row for the Spells card, whose rows area fills the card (read and edit).
- Nominal: read and edit render one grid with the Spellcasting and Spells cards; when shown, the block selector is the grid child before the Spellcasting card; spells are rows grouped by level with only non-empty groups; collapsed row shows school · casting time · range · damage; expanded read row shows, in session, the cast controls first (right-aligned), then the definition list; the wide read panel shows the cast controls on its heading line, next to the spell name.
- Edge: the grid rows match the presence of the block selector; below `xl` the Spells rows keep the shared read / edit caps.
- Nominal (wide read mode): from `xl` read mode renders Spellcasting and the Spells list in a 5-column left column and the detail panel as a sibling grid card on 7 columns spanning both rows; the first spell in display order is shown by default; rows are selectable (`aria-pressed`), without accordion or expand / collapse all.
- Edge (wide read mode): an empty block shows no detail panel; a selected index out of range falls back to the first spell.
- Nominal (wide edit mode): from `xl` edit mode renders Spellcasting and the Spells list on the left 5 columns and the form of the first spell in the right panel; rows are selectable with their delete buttons; only one spell form is rendered.
- Nominal (effect cell): damage entries are rendered side by side (formula + type pill) in a full-line cell placed first; short traits grow to fill their lines; duration, components and healing share a line of their own; classes take the last full line.
- Edge (effect cell): a legacy damage string is parsed into formula + type; a spell without damage or healing shows no effect cell.
- Nominal (spell dice field): typing `8d6+2` in a spell damage line stores `diceCount 8`, `diceType d6`, `bonus 2`; a stored entry is shown as `8d6+2` in the field; healing uses the same field.
- Edge (spell dice field): `2d6 - 1` and `1d%` are accepted (`bonus -1`, `d100`); emptying the field clears the dice.
- Failure (spell dice field): `abc` or `2d7` shows the linked error on blur and stores no dice.
- Edge: « Add a spell » expands the new row and focuses its name field without any prior selection; changing a spell level keeps the same row element expanded under its new group; innate block groups by uses per day; several spellcasting blocks switch through the toggle.
- Failure / guard: list cards without the fill option (Actions, Abilities) stay bounded at every breakpoint.
- Failure / guard: an invalid spell gets the error ring; heading ids are unique, every `aria-labelledby` resolves, no positive `tabindex`, no nested `data-slot="card"` inside rows. Focus moves (Add, Codex import, Delete, level change) are checked manually: the web client has no DOM test runner.

**References**:

- `services/web/client/src/components/character/tabContents/magic/view/CharacterMagicView.tsx`
- `services/web/client/src/components/character/tabContents/magic/form/CharacterMagicTabEdit.tsx`
- `services/web/client/src/components/character/tabContents/magic/SpellCastControls.tsx`, `SpellPreparedPill.tsx`, `CodexSpellSearchDialog.tsx`
- `services/web/client/src/components/character/tabContents/shared/listCard/ListCard.tsx`, `ListRow.tsx`, `ListFormSection.tsx`
- `docs/functional-rules.md` — FR-character-list-card, FR-character-general-bento-layout, FR-character-statistics-card, FR-magic-spell-level-categories, FR-character-spell-multi-damage, FR-tracker-concentration, FR-form-field-validation, FR-frontend-button-system, FR-frontend-design
- `docs/design.md` — §5.3 cards, §5.3.1 bento grid, §5.3.3 list card, §9 accessibility

---

## FR-character-sheet-skeleton: Character Sheet Skeleton Loading State

**Rule**: While a character sheet is loading (both routes of FR-character-detail-view), the page MUST show a skeleton of the sheet instead of a centered spinner. The skeleton reproduces the sheet frame and the layout of the tab that will open, guessed from information available before the backend responds.

**Requirements**:

- **Tab**: the skeleton shows the tab read from the `tab` URL parameter, with the same fallback as the sheet (unknown or missing value → General). The tab bar skeleton marks that tab as active (domain color, `docs/design.md` §5.2.1).
- **Character kind** (guessed from the route, never from the backend):
  - Campaign route (`/campaigns/{id}/groups/{id}/characters/{id}`) → NPC layout.
  - Player space route (`/characters/{id}`) → PC layout (most likely case; an NPC opened there briefly shows the PC skeleton, accepted).
  - `tab=companions` → PC layout (only PCs have that tab).
- **Tab bar**: 5 tabs for NPC; 6 tabs (with Companions) for PC in the player space.
- **Frame**: tab bar, tab content, footer actions bar (the sheet has no identity header), using the same containers, paddings and scroll area as the sheet, so the page does not jump when the data arrives.
- **Tab content**: placeholder cards placed with the tab's own bento slots (`generalBentoLayout`, `battleBentoLayout`, `inventoryBentoLayout`, `historyBentoLayout`, `spellList`) for the guessed kind, in read mode. Card shapes match the sheet cards (`bg-card`, same radius and padding as `GeneralSectionCard`), headings tinted with the tab domain color; inner placeholders use the existing `Skeleton` primitive. Companions tab: a simple list of card placeholders.
- **States**: the skeleton covers every non-ready state the spinner covered (auth loading, user transition, fetch in progress, error pending redirect, missing character pending redirect). The error / redirect behavior is unchanged.
- **Refresh of a displayed sheet** (functional decision 2026-11-12): refetching the sheet already displayed (after saving, real-time sync) MUST NOT show the skeleton nor unmount the sheet: tab state (e.g. the selected spell, FR-character-magic-list-card) is kept. A failed refresh keeps the displayed sheet, except an access denial, which keeps the existing redirect behavior. Only a first load or a switch to another character shows the skeleton.
- **Motion**: the pulse animation is disabled under `prefers-reduced-motion` (static placeholders).
- **Companions tab loading**: once the sheet is shown, the Companions tab still fetches its linked NPCs; while it does, the tab shows the same Companions placeholders as the sheet skeleton (one shared component), without the two action button placeholders when liaison actions are disabled (GM in session) — never a spinner.
- **Single source**: one skeleton component shared by both routes; no duplicated markup per route.

**Accessibility (FR-frontend-design)**:

- The skeleton container is a `role="status"` region with `aria-busy="true"` and a translated `sr-only` label (every supported locale) announcing that the sheet is loading.
- All placeholder shapes are `aria-hidden`; the skeleton contains no focusable element (fake tabs and buttons are not buttons).
- Placeholder contrast stays visible on every surface level of the dark theme.

**Prohibitions**:

- Centered spinner as the sheet loading state.
- Fetching anything (character kind, etc.) only to choose the skeleton.
- Interactive elements inside the skeleton, or text content other than the `sr-only` label.
- Changing the redirect / access-denied behavior of the sheet pages.

**Tests**:

- Nominal: the variant resolver returns NPC + requested tab on the campaign route and PC + requested tab on the player space route.
- Edge: missing or unknown `tab` → General; `tab=companions` → PC with 6 tabs; `tab=companions` on the campaign route → PC (companions kept).
- Nominal / edge (refresh): refetching the loaded character is a background refresh (no loading state); a first load or another character id shows the skeleton.
- Failure (refresh): a failed background refresh keeps the sheet (no error state) unless access is denied.
- Failure / guard: each tab skeleton uses only slots defined in the matching bento layout file; the skeleton exposes `role="status"`, `aria-busy` and no focusable element. The Companions tab loading skeleton exposes `role="status"`, `aria-busy`, no focusable element, and the action placeholders only when liaison actions are enabled. Visual fidelity and reduced motion are checked manually (the web client has no DOM test runner).

**References**:

- `services/web/client/src/app/[locale]/characters/[idCharacters]/page.tsx`
- `services/web/client/src/app/[locale]/campaigns/[idCampaign]/groups/[idGroup]/characters/[idCharacter]/page.tsx`
- `services/web/client/src/components/character/CharacterDetailView.tsx`, `CharacterTabs.tsx`
- `services/web/client/src/components/character/skeleton/CharacterSheetSkeleton.tsx`, `characterSheetSkeletonLayout.ts`
- `services/web/client/src/components/ui/skeleton.tsx`
- `docs/functional-rules.md` — FR-character-detail-view, FR-character-general-bento-layout, FR-character-battle-bento-layout, FR-character-inventory-bento-layout, FR-character-history-bento-layout, FR-character-magic-list-card, FR-frontend-design
- `docs/design.md` — §5.2.1 tabs, §5.3 cards, §5.3.1–5.3.7 bento grids, §9 accessibility

---

## FR-auth-loading-skeleton: App Shell Skeleton While Authentication Initializes

**Rule**: While Keycloak initializes (and during a user transition), the web client MUST show a skeleton of the application shell instead of the full-screen spinner, so the page already looks like Chariot before the app is authenticated. On a character sheet route, the content area shows the sheet skeleton of FR-character-sheet-skeleton, so the user sees one continuous skeleton from first paint to data.

**Requirements**:

- **Scope**: the loading screen of `KeycloakProvider` (`loading || userTransitioning`). Authentication behavior (`login-required`, redirects, token refresh, user change purge) is unchanged.
- **Shell**: sidebar placeholder (same width and surface as `AppSidebar`, hidden below `md` like the off-canvas sidebar), header placeholder (same height as `Header`), then the content area. No Redux, no API call, no Keycloak data is used to render it (the providers are not ready yet).
- **Content area**, chosen from the URL only:
  - Character sheet routes (`/{locale}/characters/{id}`, `/{locale}/campaigns/{id}/groups/{id}/characters/{id}`): the sheet skeleton, with the variant rules of FR-character-sheet-skeleton (`?tab=`, route → PC / NPC).
  - Any other route: a neutral content placeholder (heading bar + a few cards).
- **Escape hatch**: the "log out" button of the current loading screen stays reachable (visible, focusable, same action), so a user stuck in initialization can still leave.
  - It is shown only to a user who is, or is presumed, signed in: once authenticated, or while Keycloak initializes when the hint cookie of **FR-public-site** (`chariot_signed_in`) is present. It is hidden when the user is known to have no session: redirect to the SSO login page, guest frame loading (**FR-character-builder-guest**), initialization without the hint (decision 2026-12-11). The hint is read from `document.cookie` only (no Redux, no API).
- **Motion**: pulse disabled under `prefers-reduced-motion`.

**Accessibility (FR-frontend-design)**:

- One `role="status"` region with `aria-busy="true"` and the translated loading label (`auth.loading`) in `sr-only`; placeholder shapes are `aria-hidden`.
- When shown, the escape-hatch button is the only focusable element and keeps its accessible name and visible focus; without it the skeleton has no focusable element.

**Prohibitions**:

- Full-screen spinner as the authentication loading state.
- Reading Redux, persisted state or calling an API to shape the skeleton.
- Rendering app children (sidebar, header, pages) before authentication is ready.
- Two different skeletons in a row on a sheet route (the auth skeleton and the sheet skeleton MUST match).

**Tests**:

- Nominal: the content resolver returns the sheet variant on both sheet routes (with `tab`) and the generic content elsewhere.
- Edge: locale-only path, trailing slash, sheet sub-path without id → generic content; `tab=companions` on the campaign route → PC sheet variant.
- Failure / guard: the auth skeleton exposes `role="status"` + `aria-busy`, contains exactly one focusable element (the log out button) and no spinner (`animate-spin`).
- Escape hatch visibility: shown with the hint during initialization and when authenticated; hidden without the hint, during the redirect to the SSO login page and on the guest frame loading.

**References**:

- `services/web/client/src/providers/KeycloakProvider.tsx`
- `services/web/client/src/app/[locale]/layout.tsx`, `services/web/client/src/components/layout/Header.tsx`, `services/web/client/src/components/layout/Sidebar/`
- `services/web/client/src/components/character/skeleton/`
- `docs/functional-rules.md` — FR-character-sheet-skeleton, FR-frontend-design

## FR-character-identity-card: « Personnage » Card Visual Hierarchy (Read Mode, PC and NPC)

**Rule**: In read mode, the « Personnage » card of the General tab MUST present the character identity with a visual hierarchy (who → what → classes), not as a flat list of `Label : value` lines of equal weight.

**Requirements**:

- **Scope**: read mode of `PlayerGeneralTabContent` and `NpcGeneralTabContent`. Card slot, heading (« Personnage », accent color), avatar placement and edit mode are unchanged (FR-character-general-bento-layout, FR-character-detail-view).
- **Level 1 — Name**: first name + last name on one line, the most prominent text of the card (`text-lg sm:text-xl font-bold`). The nickname (`surname`), when present, sits right below in muted italic between « ». No visible « Prénom / Nom / Surnom » labels.
- **Long names** (functional decision 2026-11-12, replaces the 2026-11-04 touch compromise): on every screen size, the name line and the nickname are each clamped to **two lines** with an ellipsis (`TruncatedText`, `lines={2}`). When — and only when — the text is actually cut, its full value is shown in the app tooltip (`TooltipContent`, `truncatedTextTooltipClassName`) on mouse hover, and toggled by a tap on touch devices (the name is not interactive, so the tap has no other effect; FR-tooltip-accessibility). Text that fits shows no tooltip and no `cursor-help`. Truncation is visual only: the full text stays in the DOM for screen readers. No native `title` attribute.
- **Level 2 — Key facts**: a grid of fact cells, more prominent than the nickname and using the card width. Each cell is a stacked fact cell (design.md §5.3.4, decision 2026-11-13: line between rows, no left rule, no background, small uppercase muted label + bold value `text-base sm:text-lg`), with an optional muted secondary info. The secondary info sits **on the value line**, right after the value (smaller, muted, normal weight), wrapping only when too long, so every cell is two lines (label + value) and cells side by side keep the same height (decision 2026-11-13: a 3-line cell next to a 2-line one looked uneven):
  - PC: « Race » → race, subrace as secondary line · « Niveau » → global level, « X XP » as secondary line · « Alignement » → alignment · « Historique » → background. **Full card width** below the name/avatar row: **two columns** whenever at least two cells are shown (`denseColumns` / `grid-cols-2`; odd last cell spans the row). Single visible cell stays one column.
  - NPC: « Type » → type, subtype as secondary line · « Alignement » → alignment · « Facteur de puissance » → formatted challenge rating (`1/4`, `2`…), « X XP » as secondary line. Same two-column full-width grid as the PC. The challenge rating cell is always rendered (CR `0` included).
  - Alignment and background live in this card (decision 2026-11-04): they are identity data and no longer get their own General-tab tiles, which stretched to their row height for a single value. In edit mode their fields (alignment select, background combobox) sit in the « Personnage » edit card, after race and level and **before the classes**.
  Empty secondary info is omitted; a cell whose value is empty is not rendered. « secondary line » below means this inline secondary info.
- **Level 3 — Classes (PC only)**: small uppercase muted label « Classes », then one plain row per class, rows separated by a thin line (design.md §5.3.4, decision 2026-11-13: no left rule, no background): class name in bold + a level badge, subclass in muted text under the class name when set. This replaces both the « Classes : » line and the « Sous-classe de X : » lines (each class is shown once). The block is hidden when the PC has no class.
- **Layout**: only the name block (level 1) sits next to the avatar (reserved nickname min-height when absent); key facts (level 2) use the **full card width** below that row (two-column fact grid when possible — same `denseColumns` helper as Companions, but **not** stacked under the surname in the avatar column). **Classes** (level 3, PC only) stay **full card width** below the facts.
- **Bento fill**: the PC card spans two rows; name and key facts stay at the top and the classes block is pushed to the bottom (`justify-between`), so the card has no blank bottom (FR-character-general-bento-layout).
- **Style**: only documented tokens (design.md §2, §4); no new colors, no nested cards.

**Accessibility (FR-frontend-design)**:

- The card keeps `role="region"` + `aria-labelledby="character-heading"`.
- Identity data stays a definition list: fields whose label is no longer visible keep an `sr-only` `<dt>` (first name, last name, nickname, race, level, type), so screen readers still announce « Prénom : … ».
- Classes are a list (`role="list"` / `<ul>`); each row's accessible text includes class, level and subclass.
- Muted texts keep WCAG AA contrast on `bg-card`.

**Prohibitions**:

- Flat `Label : value` rows of identical weight for the identity.
- Showing a class twice (classes line + subclass line).
- Truncating the name or nickname without the app tooltip carrying the full text, or opening that tooltip when nothing is cut.
- Clamping the name differently by screen size or pointer type.
- Fixed heights or inner scroll on the card.

**Tests**:

- Nominal: PC with name, nickname, race/subrace, level/XP and two classes renders the full name, the nickname, two fact cells (race, level) and two class rows with their subclass.
- Edge: no last name / no nickname / no subrace / class without subclass → the part is omitted (no empty secondary line, no empty parentheses); NPC renders name + one type cell and no classes block.
- Edge: a long name and nickname are clamped to two lines on every screen size (`line-clamp-2`, no hover-only variant) and carry no native `title`; the tooltip content is the full text.
- Edge: a name that fits shows no `cursor-help` and its tooltip cannot open; a touch tap on a cut name toggles the tooltip (`TruncatedText` tests).
- Nominal: NPC with type, CR `1/4` and 50 XP renders a « Facteur de puissance » cell with `1/4` and « 50 XP » as secondary line; NPC with CR 0 still renders the cell (`0`, « 0 XP »).
- Failure / guard: PC with an empty class list renders no classes block; the `sr-only` labels are present for the identity fields.

**References**:

- `services/web/client/src/components/character/tabContents/general/view/PlayerGeneralTabContent.tsx`
- `services/web/client/src/components/character/tabContents/general/view/NpcGeneralTabContent.tsx`
- `services/web/client/src/components/ui/truncated-text.tsx`
- `docs/design.md` — §4.1, §5.3, §5.3.1, §5.3.4, §6.4
- `docs/functional-rules.md` — FR-character-general-bento-layout, FR-character-detail-view, FR-frontend-design

---

## FR-welcome-onboarding-fallbacks: Welcome Page and Empty-Space Fallback Pages

**Status**: Proposed (pending functional confirmation). Amends the « Fallback - Welcome Page » clauses of FR-post-auth-navigation and FR-session-end-navigation.

**Rule**: A user who has no character to land on is sent to the fallback page of the space they are in, not to a global page. `/{locale}/welcome` is the onboarding page of a user who has **neither a campaign nor a character in the Player space**.

**Pages**:

| Page | Route | Shown when |
| --- | --- | --- |
| Welcome | `/{locale}/welcome` | The user has no campaign **and** no Player-space character |
| Player space fallback | `/{locale}/characters` | Player space context, no character without group |
| Campaign fallback | `/{locale}/campaigns/{campaignId}` | In a campaign, no character in any of its groups (active or archived) |

**Destination resolution** (extends `NavigationService`; reasons `no-characters-player-space` and `no-characters-campaign` are added to `no-characters`):

1. Post-login / default: character without group → character in a campaign → otherwise, if the user has at least one campaign → the fallback of its first campaign; otherwise → `/welcome`.
2. Leaving a Player-space sheet (deleting the last character, access denied): Player space fallback if the user still has a campaign or arrived from the Player space; `/welcome` only if the user has no campaign.
3. Leaving a campaign sheet or deleting a group / character in a campaign: another character of the campaign if any, else the **Campaign fallback of that campaign** (never `/welcome`).
4. End of session: same resolution as FR-session-end-navigation, with the fallbacks above replacing `/welcome`.
5. Resolution failure, 404 catch-all, Keycloak `redirectUri`, logo click outside a session, checkout return, profile guard: unchanged, they keep targeting `/welcome`. `/welcome` itself MUST redirect an authenticated user who has a campaign or a Player-space character to their resolved destination (no dead-end for users who already have data).

**Welcome page content**:

- Options: **Create a campaign** and **Create a character**. The option **Join a session** is not offered on this page: the user has no Player-space character, so it cannot be used.
- Each option shows a concise paragraph (1-2 sentences) under its title, explaining what it does:
  - Campaign: become Game Master, create a universe, invite players, prepare sessions.
  - Character: create a hero in the Player space, alone or to join a campaign.
- Texts are i18n keys (every supported locale) under `welcome.<option>.description`.
- Query `?join={code}` (legacy session link) keeps opening the join flow; if the user has no Player-space character, the join dialog shows the existing « at least one character required » guidance with a link to character creation.

**Player space fallback content**:

- Title, short explanation (« Your Player space has no character yet »), primary action **Create a character**, secondary action **Join a session** only once the user has a character (not applicable here), so it is not shown; a link to the campaigns the user belongs to is shown when any exist.

**Campaign fallback content**:

- Title with the campaign name, short explanation (« No character in this campaign yet »), actions by role: GM → **Create a group** / **Create a character for a group**; player → **Create a character** (campaign group flow). Actions already forbidden to the role by existing rules stay hidden.

**Accessibility (FR-frontend-design)**:

- One `h1` per page; option lists use `role="list"` / `listitem`; each option's description is linked with `aria-describedby`.
- Descriptions and fallback texts keep WCAG AA contrast; actions are keyboard reachable with visible focus; layout follows `docs/design.md` (Welcome: `grid-cols-1`, `xl:grid-cols-2`).
- Interactive elements follow the UI consistency checks (cursor, hover, contrast, scrollbar).

**Prohibitions**:

- Redirecting to `/welcome` a user who has a campaign or a Player-space character.
- Showing an option that is unusable for the current user (disabled or hidden-by-tooltip is replaced by omission).
- Hardcoded `router.push('/welcome')` in place of the destination resolution.
- Relative imports (AGENTS.md §11.1).

**Tests**:

- Nominal: no campaign + no character → `/welcome` with 2 options, each with a description; player-space-only user with no character → Player space fallback; campaign with empty groups → Campaign fallback.
- Edge: empty first group but second group has a character → character (not fallback); archived-only characters → character; user with a campaign but no character at login → first campaign fallback, not `/welcome`; deleting the last character of a campaign → Campaign fallback of that campaign.
- Edge: `/welcome` visited by a user who has data → redirected to their destination; `?join=` still opens the join flow.
- Failure / guard: resolution throws → `/welcome`; GM vs player actions on the Campaign fallback; descriptions linked via `aria-describedby`.

**References**:

- `services/web/client/src/app/[locale]/welcome/page.tsx`
- `services/web/client/src/components/layout/Welcome/Choice.tsx`
- `services/web/client/src/services/NavigationService.ts`
- `services/web/client/src/lib/sessionEndNavigation.ts`
- `services/web/client/src/components/PostLoginNavigator.tsx`
- `docs/functional-rules.md` — FR-post-auth-navigation, FR-session-end-navigation, FR-session-lobby-navigation, FR-frontend-design

### Amendment — FR-welcome-onboarding-fallbacks (2026-11-05)

Supersedes the conflicting clauses above and the logo clause of FR-session-lobby-navigation (« logo click outside a session redirects to `/welcome` »).

- **Logo click outside a session**: the app MUST resolve the destination (character without group → character in a campaign → campaign fallback → `/welcome`) and navigate there **directly**, with no intermediate display of `/welcome`. `/welcome` is reached only when the user has neither campaign nor Player-space character.
- **Fallback imagery**: the Player space fallback and the Campaign fallback MUST show the same illustration as the matching Welcome option (`public/welcome/character.webp`, `public/welcome/campaign.webp`), decorative (`alt=""`).
- **Fallback CTAs**: on the Campaign fallback, the two actions MUST differ visually: « Créer un groupe » is the primary call to action (violet accent), « Créer un personnage » is secondary (`variant="secondary"`).
- **Welcome → campaign**: after a campaign is created from the Welcome page, the app MUST navigate to the Campaign fallback of that campaign.
- **Welcome → character**: the Welcome « Create a character » CTA opens the creation form in Player space context; cancelling it while the user has no Player-space character MUST land on the Player space fallback (not back to Welcome).
- **Player space fallback without campaign**: when the user is in Player space with no character, the destination is the Player space fallback **even without a campaign** (the « welcome when no campaign » clause of the destination resolution above no longer applies to Player space resolution). `/welcome` remains the first-arrival page (post-login with no data, logo click).
- **Tests**: logo click resolves a destination without pushing `/welcome` first (nominal); user with no data → `/welcome` (edge); resolution failure → `/welcome` (failure); creation cancel with no character → Player space fallback.

### Amendment 2 — Logo click and welcome visibility (FR-welcome-onboarding-fallbacks)

Supersedes the logo clauses of the first amendment. **Welcome MUST NEVER be displayed to a user who has at least one campaign or at least one Player-space character**; `/welcome` itself MUST redirect such a user (character if any, else the campaign fallback). Outside a session, a logo click MUST resolve: (1) the **current space first** (campaign context → first character of that campaign; Player space → first Player-space character); (2) otherwise any character of the other space; (3) otherwise the fallback of the current campaign, else of the first campaign; (4) `/{locale}/welcome` **only when the user has no campaign and no Player-space character** (or on resolution error). Tests: current space with character wins (nominal); empty current space + character elsewhere → that character (edge); empty campaign + empty Player space → campaign fallback, never welcome (edge); no campaign/no character or error → welcome (failure).

### Amendment 3 — Logo resolution matrix (FR-welcome-onboarding-fallbacks)

Corrects Amendment 2 step (3): when neither space holds a character but the user has a campaign, the logo goes to the fallback of the **current space** (Player space → `/{locale}/characters`; campaign context → `/{locale}/campaigns/{id}`), never to the other space's fallback. Welcome only when the user has no campaign and no Player-space character. Full resolution order: current space character → other space character → current space fallback → welcome.

| Current space | Player char | Campaigns | Destination |
| --- | --- | --- | --- |
| Player | yes | any | first Player-space character |
| Player | no | one empty | Player space fallback |
| Player | no | one with a character | that character |
| Player | no | none | welcome |
| Campaign A | any | A has a character | A's character |
| Campaign A (empty) | yes | any | Player-space character |
| Campaign A (empty) | no | B has a character | B's character |
| Campaign A (empty) | no | all empty | A's fallback |
| none | yes | any | Player-space character |
| none | no | one empty | its fallback |
| none | no | none | welcome |

Guards: welcome is never returned when a campaign or a Player-space character exists; an unavailable current campaign (deleted / error) falls back to the post-login resolution. Covered by `NavigationService.logo.test.ts` (13 matrix cases + 2 guards).


---

## FR-sidebar-group-collapsed-active-indicator: Collapsed group containing the displayed character

**Rule**: In the GM campaign sidebar (`GroupList`), a group MUST always be collapsible by the user. When a group is collapsed and one of its characters is the currently displayed sheet, the group header MUST be rendered in the selected style so the user knows where the active sheet lives.

**Requirements**:

- Collapsed + contains the displayed character: header uses the selected row style (`bg-white/15`, white text; label already bold per `docs/design.md` §5.5).
- Expanded, or collapsed without the displayed character: header keeps its default style (hover `bg-white/10`).
- The collapsed highlighted header MUST expose a concise tooltip (i18n: "Displayed character: {name}") and an accessible text announcing the displayed character. `aria-current` stays on the character link only.
- Collapsing MUST NOT be blocked or reverted by selection changes.
- Color MUST NOT be the only channel: tooltip and accessible text are mandatory (FR-frontend-design).

**Prohibitions**:

- Forcing a group open because it contains the displayed character.
- Applying this rule to companion nests (see FR-sidebar-linked-npc-nesting-collapse, which uses a distinct style).

**Tests**:

- Nominal: collapsed group containing the selected character gets the selected header style and tooltip.
- Edge: expanding the group removes the highlight; selecting another group character keeps collapse state.
- Failure: collapsed group without the displayed character keeps the default style.

**References**:

- `services/web/client/src/components/layout/Sidebar/GroupList.tsx`
- `docs/design.md` §5.5


---

## FR-web-first-load-performance: First-Load Weight of the Web Client and SSO Login Page

**Rule**: On a first visit over a slow network, the web client and the SSO login page MUST NOT ship code or assets that the displayed screen does not need. Secondary dialogs and edit-only forms are loaded on demand; the SSO login page loads only the Chariot theme stylesheet; static brand images are optimized. The authentication flow itself (Keycloak `onLoad: "login-required"`) is unchanged. The round trip app → SSO → app on slow networks is covered by the sub-section *Slow-network authentication round trip* below.

**Scope**: production build of `services/web/client` (routes under `/[locale]`) and the `chariot` Keycloak login theme. Measured baseline (prod, 2026-11-03): `/fr` ≈ 595 KB transferred JS+CSS; Keycloak login page ≈ 235 KB transferred, of which ≈ 202 KB PatternFly.

**Requirements**:

1. **On-demand dialogs (layout)** — The following dialogs MUST NOT be part of the initial JS of any `/[locale]` route; their code MUST be fetched only when the user opens them (or on hover/focus of their trigger as a prefetch):
   - Session community library dialog (Header button).
   - Character sheet PDF export dialog (sidebar, both lists).
   - Release notes modal (loaded only when there are unseen release notes to show).
   - Duplicate character, delete player with companions, and join session dialogs (sidebar).
2. **On-demand edit forms (character sheet)** — Character sheet tab edit forms (general, battle, magic, inventory, history, for players and NPCs) and the Codex spell search dialog MUST be fetched only when the user enters edit mode or opens the search. The read-only view of the sheet MUST NOT depend on them.
3. **Loading feedback** — While an on-demand dialog or edit form is being fetched, the trigger or target area MUST expose a visible, accessible loading state (`aria-busy` or a status region). A fetch failure MUST show a toast and leave the screen usable (no blank page, the trigger can be retried).
4. **Behavior parity** — Opening, closing, focus management (focus moves into the dialog, returns to the trigger on close, Escape closes), and the data shown by each dialog/form MUST be identical to the pre-change behavior.
5. **SSO preconnect** — The app layout MUST declare a `preconnect` hint to the configured Keycloak origin (`NEXT_PUBLIC_KEYCLOAK_URL`) so the connection is opened while the app loads.
6. **Login page stylesheet** — The `chariot` login theme MUST NOT load the Keycloak common PatternFly stylesheets (`stylesCommon`); all login theme pages (login, register, reset password, update password, error/info messages) MUST render correctly with the theme stylesheet only.
7. **Brand images** — `favicon.svg` and `logo.svg` (web client `public/` and login theme) and the login theme `background.svg` MUST be optimized without visible change (including the favicon light/dark variant).
8. **Budget** — After the change, the initial JS+CSS of `/[locale]` (outside character sheet routes) MUST be at least 25 % smaller (gzip) than the measured baseline; the login page assets MUST transfer less than 50 KB.

**Prohibitions**:

- Switching Keycloak initialization to `check-sso` / silent iframe (measured slower on high-latency networks and worse for users without an SSO session).
- Changing the post-login return URL behavior (FR-codex-share-link-preselection, FR-post-auth-navigation).
- Changing session/WebSocket logic (`sessionSocketPool`, `useSessionValidation`, gateway handlers, battle/sheet sync) as part of this rule (separate, high-attention domain). Deferring the mount of the authenticated shell that contains the session clients (Requirement 11) is allowed; their behavior is not.
- Persisting tokens (access or refresh) in browser storage to skip the SSO redirect.
- Server-side session / BFF architecture (separate rule if pursued).

**Tests**:

- Nominal: each listed dialog opens from its trigger, shows the same content as before, and closes with focus returned to the trigger.
- Nominal: entering edit mode on a character sheet tab shows the edit form; leaving edit mode returns to the view.
- Edge: opening a dialog twice quickly renders it once (no duplicate fetch side effects).
- Edge: the release notes modal still opens automatically after login when unseen notes exist, and is not fetched when none exist.
- Failure: a failed chunk fetch shows an error toast, the page stays usable, and a second click retries.
- Build check: a production build report shows none of the listed dialog/form modules in the initial chunks of `/[locale]`.

**References**:

- `services/web/client/src/app/[locale]/layout.tsx`
- `services/web/client/src/components/layout/Header.tsx`, `services/web/client/src/components/layout/SessionCommunityLibraryButton.tsx`
- `services/web/client/src/components/layout/Sidebar/GroupList.tsx`, `services/web/client/src/components/layout/Sidebar/CharactersWithoutGroupList.tsx`, `services/web/client/src/components/layout/Sidebar/ActionButton.tsx`
- `services/web/client/src/components/ReleaseNotesProvider.tsx`
- `services/web/client/src/components/character/tabContents/**`
- `services/sso/keycloak/themes/chariot/login/theme.properties`
- `docs/functional-rules.md` — FR-codex-share-link-preselection, FR-post-auth-navigation, FR-frontend-design

### Slow-network authentication round trip

The path app → Keycloak login page → back in the app MUST use as few sequential round trips and as little blocking code as possible. Authentication model (`login-required`, PKCE, tokens in memory only), the auth skeleton (FR-auth-loading-skeleton) and the destination priority (FR-post-auth-navigation) are unchanged.

**Reference profile**: 400 kbps down / 400 kbps up / 2000 ms RTT, cold cache, against a production build (`next build && next start` locally, and production). `next dev` measurements are not a reference.

**Requirements**:

9. **Measurement** — A reproducible script (Playwright, throttled at the reference profile) records: time to Keycloak redirect, time to login page rendered, time from login submit to first meaningful content (destination page with its data). Baseline and post-change values are reported in the pull request.
10. **CORS preflight caching** — Every API reached directly by the browser with an `Authorization` header (gateway and any other cross-origin API) MUST return `Access-Control-Max-Age` (target 7200 s) on preflight responses.
11. **Auth gate first** — The initial JS of any `/[locale]` route MUST contain only Keycloak initialization and the auth skeleton (FR-auth-loading-skeleton). The authenticated shell (Redux store and persistence, sidebar, header, session/sheet sync clients, post-login navigator, release notes, locale syncs, toasts) MUST be fetched once authenticated; on the return from Keycloak, its download MUST start in parallel with the authorization code exchange. Modules only needed on logout (persisted-state purge) are loaded on demand.
12. **API preconnect** — In addition to Requirement 5, the layout MUST declare a `preconnect` hint to the API origin (`NEXT_PUBLIC_API_URL`).
13. **Post-login resolution** — Destination requests are issued in parallel (FR-post-auth-navigation); data not needed to decide the destination (sidebar NPC lists) MUST NOT delay the navigation; the destination route SHOULD be prefetched as soon as it is known.
14. **No duplicate startup calls** — During the first authenticated render, the same endpoint with the same parameters MUST NOT be requested more than once by different components.
15. **Login page first paint** — The login theme renders without waiting for a non-critical request: critical CSS inlined or a single stylesheet; the background shows its solid/gradient fallback immediately and the image loads without blocking; `favicon.svg` and `logo.svg` (login theme and web client) reduced to the path precision that keeps rendering unchanged (pixel comparison at 1× and 3×, light and dark), with duplicated variants factored; icon fonts unused by the theme pages are not referenced. Existing login accessibility (password toggle `aria-pressed`, visible focus) is unchanged.
16. **Dev environment** — The dev Keycloak caches theme static resources by default; disabling it for theme work is an explicit opt-in.
17. **Budget** — At the reference profile (no typing time), against the Requirement 9 baseline: time to Keycloak redirect −35 % or better; login page rendered −35 % or better; login submit → first meaningful content no slower than the baseline; whole journey (visit → content after login) −25 % or better. The auth gate (Requirement 11) is kept even though it moves the shell download after login on a cold cache: the time saved before the login page is not traded back.
18. **Same-origin API** — The browser MUST reach the gateway through the app origin under a dedicated path prefix (e.g. `/gateway/*` → gateway, prefix stripped), so authenticated calls need no CORS preflight and no extra TLS connection. The prefix MUST NOT collide with the web client's own `/api/*` routes (health, ready, metrics, logs). In production, the gateway's own host stays available for other clients; its CORS (Requirement 10) is kept. In integration, the gateway has no host of its own: every client (web, admin, webhooks, load tests) uses the prefix on the app origin (decision 2026-12-30, #1661). Safeguards: in deployed environments (Traefik), the app-origin route MUST drop the `Cookie` request header and the `Set-Cookie` response header (the API authenticates with the bearer token only; app cookies never reach the backends and the API cannot set cookies on the app origin); the web client's own middleware MUST NOT handle the prefix. Outside Traefik (local dev, local production build), a Next.js rewrite to the gateway MAY provide the same prefix. The session WebSocket and the Codex service are out of scope.

**Tests**:

- Nominal: unauthenticated visit reaches Keycloak without fetching shell chunks (chunk/import guard); after login the FR-post-auth-navigation destination is displayed with its data.
- Nominal: gateway preflight response carries `Access-Control-Max-Age`; layout declares preconnect to the API and Keycloak origins.
- Nominal: with the same-origin prefix configured, an authenticated API call from the app sends no preflight and reaches the gateway (adventure, payment and media routes); the web client's `/api/health` still answers from Next.js.
- Edge: user change at init (FR-user-cache-isolation) still recreates the store once the shell is loaded; page refresh during an active session reconnects the socket once (no duplicate connection, no false disconnect toast).
- Edge: a startup endpoint used by two components is fetched once.
- Failure: shell chunk fetch failure shows an accessible error with a retry inside the auth skeleton frame, not a blank page.

**References** (sub-section): `services/web/client/src/providers/KeycloakProvider.tsx`, `services/web/client/src/components/layout/AppShellSkeleton.tsx`, `services/web/client/src/components/PostLoginNavigator.tsx`, `services/web/client/src/services/NavigationService.ts`, `services/gateway/api/src/main.ts`, `services/sso/keycloak/themes/chariot/login/**`, `services/sso/compose.dev.yml` — FR-auth-loading-skeleton, FR-post-auth-navigation, FR-user-cache-isolation, FR-session-websocket-lifecycle

---

## FR-character-long-rest: Long Rest (PC and NPC, single and group)

**Rule**: A long rest restores a character's hit points, ability counters and spell resources. The GM MUST be able to apply it to a single NPC or PC sheet in and out of session, and to every character of a group at once from the sidebar group menu.

**Scope**: Owns long rest availability and effects. Complements FR-character-statistics-card (where the rest controls sit), FR-sidebar-context-actions (group menu entry), FR-session-combat-sync (live propagation in session) and FR-session-lobby-navigation (lobby gating). Short rest is not changed: it stays session-only and PC-only.

**Requirements**:

### Effects
- **Common (PC and NPC)**: current HP set to max HP; temporary HP set to 0; every ability counter flagged « réinitialisation au repos long » set back to full; every spell slot (by level and by uses) and every per-day spell use set back to full.
- **PC only**: exhaustion level decreased by 1 (minimum 0); hit dice remaining set to the class level, per class.
- Conditions, death saves, inventory, concentration and initiative tracker effects are NOT changed.
- The confirmation dialog lists only the effects that actually change something for that character; when nothing changes it says so and the action can still be confirmed.

### Ability counter flags (edit form, PC and NPC)
- Checking « Réinitialisation au repos court » MUST automatically check « Réinitialisation au repos long » (a short-rest recharge also recharges on a long rest); unchecking it does not uncheck the long rest flag.
- Checking or unchecking « Réinitialisation au repos long » does not change the short rest flag.
- Existing data is not migrated.

### Single character (sheet, Statistics card)
- **NPC sheet**: a « Repos long » button is shown to the GM (sheet editor) **in and out of session**.
- **PC sheet, GM space**: the « Repos long » button is shown to the GM **in and out of session** for the GM's own PCs.
- **PC sheet, player space**: unchanged — a PC owned by a player space MUST NEVER get any rest (short or long) out of session, from any surface; the existing « session only » note stays.
- **NPC sheet, player space** (decision 2026-11-20): an NPC viewed in player space (`contextMode = "player"`, own NPCs and companions) MUST NEVER get any rest, in or out of session; the sheet shows no rest control. The session GM rests a player's companion from GM space (FR-session-player-companion-combatants).
- Being in the lobby only (not launched) counts as out of session (FR-session-lobby-navigation); the GM-space long rest is allowed there as an out-of-session action.

### Group (sidebar)
- Right-click (desktop) / overflow menu (touch) on an **active** group exposes « Repos long du groupe », in and out of session (exception recorded in FR-sidebar-context-actions). Disabled when the group has no character. Not offered on archived groups.
- It opens a confirmation dialog stating the group name and the number of PCs and NPCs concerned; Enter confirms, Escape cancels (blocked while running).
- On confirm, the long rest is applied to every PC and NPC of the group **owned by the GM** (GM-space characters). Characters owned by a player space are never rested out of session; in session they are rested only when the session authorizes the GM to edit them.
- Characters that cannot be edited or whose update fails are skipped; the others are still rested.
- At the end, one toast summarizes the result: « N personnages reposés » plus, when applicable, « M ignorés ». The sidebar and any open sheet of a rested character reflect the new values without reload.
- In session, each rested character is propagated to connected clients through the existing sheet / combat sync (FR-session-combat-sync); a PC's player sees the update on their sheet.

**Prohibitions**:
- Offering the long rest to a player on their own sheet out of session.
- Aborting the whole group rest because one character fails.
- Changing anything else than the listed effects.

**Tests**:
- Nominal: NPC payload restores HP, clears temp HP, resets long-rest counters and spell slots/uses; PC payload also lowers exhaustion and restores hit dice.
- Nominal: GM sees the NPC long rest button out of session; GM sees the PC long rest button out of session in GM space.
- Nominal: group rest on a group of 2 PCs + 1 NPC rests all 3 and shows « 3 personnages reposés ».
- Edge: character with nothing to recover → dialog shows the « no effect » text; exhaustion 0 stays 0; ability without counter untouched.
- Edge: in session, group menu shows only « Repos long du groupe » enabled; empty group → entry disabled.
- Edge (race): a rested character updated in session is broadcast once; a reconnecting client gets the rested values.
- Failure: one character update rejected (403 / network) → others are rested, toast reports « 1 ignoré »; dialog cannot be closed by Escape while running.
- Failure: player space out of session → no long rest button; group rest out of session skips a player-space PC (counted as ignored).
- Failure: NPC sheet in player space → no rest control (long or short), in or out of session.
- Nominal: checking the short rest flag checks the long rest flag; Edge: checking the long rest flag leaves the short rest flag unchanged.

**References**:
- `services/web/client/src/utils/rest.utils.ts`
- `services/web/client/src/components/character/tabContents/shared/AbilitiesUpdateSection.tsx`
- `services/web/client/src/components/character/LongRestButton.tsx`
- `services/web/client/src/components/character/tabContents/shared/Statistics.tsx`, `NpcStatistics.tsx`
- `services/web/client/src/components/layout/Sidebar/GroupList.tsx`, `shared/SidebarItemWithActions.tsx`, `shared/sidebarActionIcons.ts`
- `services/web/client/src/services/CharacterService.ts`

---

## FR-user-email-verification: E-mail Address Verification and Account Access Gate

**Rule**: A user MUST have a verified e-mail address to use the application; verification status is stored by Keycloak, and no address is considered verified merely because it exists in the database.

**Scope**: complements FR-user-profile-keycloak (name rules and the shared blocking gate) and FR-post-auth-navigation (destination after the gate). Does not cover newsletter consent (FR-profile-gdpr) or password reset.

**Requirements**:

- **Source of truth**: Keycloak `emailVerified` (`verified` / `unverified`). The Keycloak `VERIFY_EMAIL` required action is enabled and applied to new registrations; verification is by link sent by e-mail (themed in every supported locale, reusing the realm SMTP configuration).
- **New accounts (two-step registration in the SSO)**: registration is a two-step form in the Keycloak theme. Step 1 is the registration form; step 2 is the Keycloak verification screen: under its title, a single text level states to which address the link was sent and that opening it gives access to Chariot, then one muted hint (spam folder), a centered « Resend e-mail » button, and « Wrong address? Back to sign in ». « Back to sign in » always lands on the sign-in screen: it first ends any session opened meanwhile (for example by validating the link in another tab), so it never signs the user in directly. Each screen shows its position (« Step 1 of 2 », « Step 2 of 2 »). The verification e-mail is sent on submitting step 1. Keycloak issues no token before the link is used, so a new account never reaches the application unverified. Technically, the `VERIFY_EMAIL` required action is enabled and set as a default action for new accounts, while the realm-wide « verify e-mail » login check stays off so existing accounts are not caught by the SSO screen. The password stays on step 1 (Keycloak 26.8 would otherwise move it after the verification: the registration Password Validation execution keeps `always_set_password_on_register_form=true`). Resending from step 2 follows Keycloak's own cooldown. When the link is opened in another browser or after the registration session expired, the validation goes through without an intermediate page (see « Link landing »).
- **Existing accounts (migration)**: a one-off migration sets every existing account to `unverified` (no address is trusted because it was already stored). No e-mail is sent by the migration itself.
- **Existing users on next login**: they get the blocking account gate (shared with the name step, see FR-user-profile-keycloak) with a validation step that explains why validation is required (security and communication) without presenting it as a change, shows the address, offers « Send me the validation e-mail » (as long as no mail was sent) then « Resend the e-mail », and offers to correct the address if wrong. Logout stays available.
- **Resend**: possible at any time from the waiting screen or gate step; rate-limited server-side (at least 60 seconds between sends per account) with a visible cooldown shown in the disabled send button's label (« Resend the e-mail (31 s) ») until it re-enables, no separate countdown text, and a neutral confirmation message.
- **Gate release**: once the link is confirmed, the gate closes without manual reload (the client re-checks the verification status from the API, not from a possibly stale token; refresh of the token as needed) and the post-authentication navigation resumes.
- **Address change**: changing the e-mail through `PUT /users/me` resets the status to `unverified`, sends a new verification e-mail and re-enables the gate. Duplicate e-mails remain rejected.
- **API**: `GET /users/me` exposes the account status (`emailVerified`). The Adventure API MUST refuse protected resources for an authenticated user whose e-mail is unverified (403 with an explicit code), except the endpoints needed by the gate (read/update own profile, resend verification, logout); the client gate is never the only protection. Internal/service accounts are excluded.
- **Accessibility**: waiting screen and gate step have a clear heading, a live region for send/resend/cooldown feedback, keyboard-operable actions, and are translated in every supported locale.
- **In-app e-mail step (existing accounts)**: the « E-mail » step of the account gate serves accounts that reach the application unverified (migrated accounts, address changed through `PUT /users/me`). Its text states that validation is required for every account (never « now » or « from now on ») and that access stays locked until it is done. When a mail has already been sent, the step says so and the resend cooldown is computed from the API (`accountStatus.verificationEmailSentAt`).
- **Address shown once, editable in place**: the address is shown once, in a disabled field with no surrounding box, visibly dimmed while disabled (the app's standard disabled look), with an « Edit e-mail address » icon button next to it, outside the field. Activating it enables the field and focuses it; the icon is then replaced by « Save and send » (✓) and « Cancel » (✕) icon buttons, also outside the field, with accessible names; Enter saves, Escape or Cancel restores the address and returns focus to the edit button. While editing, the send button and logout are disabled. There is no second address field and no manual « I already validated » action: the step re-checks the status on its own (polling and window focus).
- **Gate footer**: logout on the left and, on the e-mail step, the send button on the right, on one line; the footer divider spans the full modal width with the structural modal divider color (`border-frame`).
- **Link landing**: opening the link validates the address and lands on Chariot with no intermediate Keycloak page: the « confirm this address is yours » page proceeds on its own (its button stays as a no-script fallback) and the « account updated » / « address validated » page redirects to the application. Chariot then shows a toast « E-mail address validated », or « E-mail address changed and validated » when the address was just changed in this browser. When the link is opened in the browser that registered, Keycloak completes the registration and returns to the application directly (no theme page, so no marker): the first `GET /user/me` of an account already validated (the one that creates its Chariot profile) reports it (`accountStatus.justValidated`), and the application shows the same toast. The tab where the gate was waiting shows the same toast when the gate releases. One toast per validation (a shared toast id absorbs the marker and the flag arriving together); the landing marker is removed from the URL.
- **Wording**: French texts say « valider » (« Validez votre adresse e-mail », « Valider mon adresse e-mail »), never « confirmer », for the e-mail address.
- **Verification e-mail layout**: the verification and password-reset e-mails follow the design baseline (`docs/design.md`): the Chariot logo as a PNG (mail clients block SVG) hosted at a public URL set per environment, dark background and card, a solid primary button, links in primary-light, secondary text muted, no gradient and no warning box. The layout uses tables and inline styles so that common mail clients render it.
- **Link host**: every link Keycloak puts in a mail points to the public SSO URL, including mails sent from the API through the admin API (Keycloak's hostname is configured as a full URL, never inferred from the internal request).
- **Irregular accounts**: Keycloak refuses any update of an account whose names break the person name rules (FR-user-profile-keycloak), so the migration cannot reset them. Such an account predates the rules, so the API resets its status to `unverified` in the same update that fixes the names through the gate.
- **Prompt release after validation**: the gate is decided on a fresh account status. When the cached user (persisted in the browser) has a gate step, the client re-reads `GET /user/me` before opening the modal, so a tab opened by the link never shows a validation already done. Once a tab sees the address validated, it tells the other tabs of the same browser at once (they re-check immediately instead of waiting for their next poll, which browsers slow down in background tabs).
- **E-mail language**: every e-mail sent to a user (verification, password reset, any other Keycloak action e-mail) is written in one language, resolved as follows.
  - **Known account**: the account language (`preferredLocale`, FR-profile-language-preference); else the language the account was registered in (Keycloak `locale` attribute); else the site language at the time of sending. The realm default language (English) is only the last resort when none is known.
  - **No account yet** (registration step 1, password reset requested for an unknown address): the site language at the time of sending (the SSO page locale passed by the web client, FR-profile-language-preference « Keycloak SSO sync »).
  - **Site language** = the locale prefix of the page the user is on; the web client sends it with every API call (`Accept-Language`), so mails sent by the API on behalf of the user (resend from the gate, first connection, address change) use it as fallback.
  - **Keycloak kept in sync**: Keycloak picks a mail's language from the account's `locale` attribute. Before the API sends a Keycloak e-mail, it writes the resolved language there (other attributes kept) when it differs; changing the language in the profile also writes it, so mails sent by Keycloak itself (« forgot password » from the sign-in page) follow the account language. A failure to write the attribute never blocks the send nor the profile change: it is logged and corrected at the next send.
- **Flows held behind the gate**: the post-authentication navigation (FR-post-auth-navigation) and the release notes wait until the user is loaded and the gate is closed; a failed user fetch does not hold them.

**Prohibitions**:

- Marking an existing account as verified without a confirmed link.
- Granting application access to an unverified account, whether through the UI or by calling the API directly.
- Revealing, on resend, whether an address belongs to another account.
- Unlimited resends.

**Tests**:

- Nominal: registering (step 1) sends the verification e-mail and shows the SSO verification screen (step 2); no token is issued before confirming; after confirming, the application opens at the usual post-login destination without the in-app e-mail step.
- Edge: an existing unverified account logs in without the SSO verification screen and gets the in-app e-mail step.
- Nominal: migration marks all existing accounts `unverified`; an existing user sees the explanatory gate step and, after verifying, enters the app.
- Edge: resend inside the cooldown is refused (client disabled, API 429); changing the e-mail resets to `unverified` and re-locks; user who is both irregular on names and unverified sees the two steps in one modal.
- Edge (race): verifying in another tab/window releases the gate here without reload.
- Nominal: editing the address in place saves it and sends a new mail; edge: Cancel or Escape restores the address and returns focus to the edit button, and send and logout are disabled while editing; failure: an address already in use shows the error under the field.
- Nominal: opening the link lands on Chariot with the « validated » toast and no Keycloak page; edge: after an address change in this browser the toast says « changed and validated », and a single toast shows per validation; failure: a missing or unknown landing marker shows no toast.
- Nominal: a mail sent from the in-app step links to the public SSO URL, not to the internal port.
- Failure: e-mail sending fails → error message with retry, no state change; a direct API call with an unverified account returns 403 except on gate endpoints; an expired/invalid link shows a message with a resend action.
- E-mail language — nominal: an account whose language is French gets the resend from the in-app gate in French, even when the browser or the realm default is English; changing the profile language to Spanish makes the next « forgot password » mail Spanish.
- E-mail language — edge: an account without a language preference gets mails in its registration language, else in the site language of the page it is on.
- E-mail language — failure: writing the Keycloak `locale` attribute fails → the e-mail is still sent and the profile change still saved, and the error is logged.
- Release — nominal: a tab opened by the link with a cached unverified user does not show the e-mail step once the account is validated.
- Release — race: two tabs on the gate; the address is validated and one tab detects it → the other re-checks and releases without waiting for its poll.
- Release — failure: the fresh read fails → the gate falls back to the cached user (fails open as before, the API still enforces the verification).

**References**:

- `services/sso/keycloak/realm.yml`
- `services/adventure/api/src/resources/user/email-locale.ts` (e-mail language)
- `services/sso/keycloak/themes/chariot/email/`, `services/sso/keycloak/themes/chariot/login/` (`register.ftl` step 1, `login-verify-email.ftl` step 2, `info.ftl` link confirmation, `logout-confirm.ftl` « Back to sign in »)
- `services/adventure/api/src/resources/user/` (controller, service, `keycloak.service.ts`)
- `services/web/client/src/providers/KeycloakProvider.tsx`
- `services/web/client/messages/{locale}.json`
- `services/adventure/api/src/common/guards/keycloak-auth.guard.ts` (403 `EMAIL_NOT_VERIFIED`), `@AllowUnverifiedEmail()` on gate endpoints
- `services/adventure/api/src/scripts/email-verification-reset/` and `docs/development/EMAIL_VERIFICATION_RESET.md` (migration)
- `services/web/client/src/components/account-gate/EmailVerificationStep.tsx`, `EmailAddressField.tsx`, `services/web/client/src/components/dialogs/AccountGateModal.tsx` (footer), `services/web/client/src/lib/accountGate.ts`
- Link landing: `services/sso/keycloak/themes/chariot/login/info.ftl` (auto-continue, `emailValidated` marker), `services/web/client/src/components/EmailValidatedParamListener.tsx`, `services/web/client/src/lib/emailValidationToast.ts`
- Mail layout: `services/sso/keycloak/themes/chariot/email/html/template.ftl` (shared frame), logo `services/web/client/public/assets/email/logo.png` via theme property `logoUrl` (`CHARIOT_EMAIL_LOGO_URL`); public SSO URL: `KC_HOSTNAME` in `services/sso/compose.*.yml`
- Dev mail catcher: Mailpit in `services/sso/compose.dev.yml` (inbox `http://localhost:8025`)

---

## FR-admin-user-directory: Admin User Directory and Newsletter Export

**Rule**: The admin client MUST expose a read-only user directory that merges Keycloak identity and Chariot account data in a searchable, sortable table, with a detail panel per user and a CSV export of newsletter subscribers. It complements the Keycloak console, it does not replace it: every change to an account stays in Keycloak.

**Scope**: new admin route and its admin API. Reuses FR-admin-table-deep-links (Keycloak link), FR-admin-sidebar-links (navigation), FR-profile-gdpr (newsletter consent and opt-out feedback, read only here), FR-user-email-verification (verified status). Does not cover editing, deleting, impersonating or e-mailing users, nor the AARRR Acquisition metric of FR-admin-business-kpis.

**Requirements**:

**Navigation**:
- Sidebar folder **Utilisateurs** with route `/users`; existing Business and Paiement folders unchanged.

**Table (one row per Keycloak realm user)**:
- Columns: display name (first + last name, or username), e-mail, e-mail verified (badge Vérifié / Non vérifié, from Keycloak `emailVerified`), newsletter (Inscrit / —), language, registration date, last login, last activity.
- Registration date is the Keycloak account creation date. A Keycloak user with no Chariot account yet (never called the API) still appears, with Chariot fields empty.
- Search is one text field matching, case-insensitive and partial, e-mail, username, first name, last name and Keycloak ID. Filters: e-mail verified (all / yes / no), newsletter (all / subscribed / not subscribed).
- Sortable by registration date, last login and last activity, ascending or descending; default sort registration date descending. Empty dates sort last in both directions.
- Server-side pagination (25 per page) with the total count; search, filters and sort apply to the whole directory, not only the current page.

**Activity dates (stored on the Chariot account)**:
- **Last login** (`lastLoginAt`): the Keycloak authentication time (`auth_time` claim of the access token) seen on an authenticated API call; updated only when the token carries a more recent `auth_time`. No Keycloak event store is required; the realm MUST put `auth_time` in access tokens (mapper on the `openid` client scope, defined in `services/sso/keycloak/realm.yml`).
- **Last activity** (`lastSeenAt`): time of the last authenticated API call, written at most once per hour per user so it never adds a write to every request.
- Both start empty for existing accounts (no backfill); the UI shows « — » and a tooltip « Pas encore mesuré ». Failing to write them MUST NOT fail the user's request.

**Detail panel (click on a row or Enter on a focused row)**:
- Side panel showing identity (name, username, e-mail, verified status, Keycloak ID as deep link per FR-admin-table-deep-links), registration / last login / last activity dates, language and units, newsletter status with consent date and the user's opt-out feedback entries (date, reasons, comment), wheel balance and transaction history.
- Read only: no action other than the external Keycloak link.

**Newsletter export**:
- Button « Exporter les inscrits newsletter » downloads `chariot-newsletter-YYYY-MM-DD.csv` (UTF-8 with BOM, `;` separator, header row) with columns e-mail, first name, last name, language, consent date, e-mail verified.
- Contains every account with `newsletterOptIn=true`, independent of the table's current search, filters and page. Source of truth is the Chariot account (FR-profile-gdpr); the e-mail comes from Keycloak.
- Values starting with `=`, `+`, `-` or `@` are escaped to prevent CSV formula injection.

**Data contract**:
- Adventure API exposes `GET /admin/users` (search, filters, sort, page, limit), `GET /admin/users/:keycloakId` and `GET /admin/users/newsletter-export`, all guarded by the realm role `admin` (`@IsAdmin()`), called by the admin client through the gateway.
- Keycloak is read with the existing service account; Keycloak user listings MAY be cached server-side for at most 60 seconds.

**Accessibility**:
- Table has column headers; sortable headers are buttons announcing the current sort (`aria-sort`); rows open the panel with mouse and keyboard, with visible focus and `cursor-pointer`.
- Search and filters have visible labels; loading, empty (« Aucun utilisateur ») and error states are announced in text.
- The detail panel uses the Dialog/Sheet primitive (focus trap, Escape closes, focus returns to the row). Verified/newsletter status is never conveyed by color alone.
- Export button shows `aria-busy` while generating and a success or error toast.

**Prohibitions**:
- Any write to Keycloak or to the Chariot account from this view.
- Exposing these endpoints without the admin role guard, or returning passwords, credentials, tokens or Keycloak internal attributes beyond those listed.
- Exporting users who are not opted in.

**Tests**:
- Nominal: merged list returns Keycloak + Chariot fields; search on e-mail, first name and Keycloak ID finds the user; sort by registration / last login / last activity orders the whole set; export contains exactly the opted-in accounts with the listed columns.
- Edge: Keycloak user without Chariot account appears with empty fields; empty dates sort last; `lastSeenAt` is not rewritten within the hour; `lastLoginAt` only moves forward; CSV escapes formula-like values and `;`.
- Failure/guard: non-admin JWT receives 403 on the three endpoints; Keycloak unavailable → 502 and the page shows an error state; activity-date write failure does not fail the API call.

**References**:
- `services/admin/client/src/config/navigation.ts`
- `services/admin/client/src/app/users/page.tsx`
- `services/adventure/api/src/resources/admin-users/`
- `services/adventure/api/src/resources/user/schemas/user.schema.ts` (`lastLoginAt`, `lastSeenAt`)
- `services/adventure/api/src/resources/user/keycloak.service.ts`
- `services/adventure/api/src/resources/user/user-activity.ts`, `user-activity.service.ts`, `user-activity.interceptor.ts`
- `services/sso/keycloak/realm.yml` (`auth_time` mapper)

---

## FR-ruleset-character-builder: Data-Driven Ruleset for the Character Builder

**Rule**: Game logic used by the step-by-step character builder (catalog of races, classes, levels, features, the builder pages and their business rules) MUST be stored as data in the adventure service, in two collections `rulesets` and `ruleset_entries`, and MUST NOT be hardcoded. Adding or changing a ruleset MUST NOT require a code change.

**Scope**:
- Complements **FR-game-system**: a ruleset belongs to one `gameSystem` (enum unchanged, `DND_5E`); the edition is carried by the ruleset `key` (e.g. `dnd5e-2014`, later `dnd5e-2024`).
- Delivered stages: the data model, its validation, the admin write API and the read API; the full D&D 5e 2014 content seed and its import; the four stages of the builder evaluation engine (generic core, declarative primitives, `dnd5e-2014` migration, spellcasting) (see « Builder engine » and « Engine delivery stages »). Delivered: the web builder UI, lots A and B (see « Web builder UI »). Out of scope (later stages): the admin panel UI. Storing builder choices on `Player` and the level-up mode in the UI are owned by **FR-character-level-up-draft**.

### Collection `rulesets` (one document per ruleset version)
- **Meta**: `key` (kebab-case, e.g. `dnd5e-2014`), `gameSystem` (FR-game-system enum), `version` (integer ≥ 1), `status` (`draft` | `published` | `archived`), `name` and `description` as translated labels.
- **Flow** (`flow.steps[]`), ordered pages of the builder. Each step has: `id` (unique within the ruleset), `order`, `title`, `breadcrumb`, optional `description`, `modes` (`creation` and/or `levelUp`), optional `visibleWhen`, optional `repeat` (generates one page per item, e.g. per level gained), `fields[]` and optional `cards[]` (`{ id, title, description?, fields[] }`, translated texts): fields listed in a card are shown together in that titled card (e.g. « Classe et niveau », « Identité », « Apparence »); every field id of a card belongs to the step and to one card at most.
- **Field**: `id` (unique within the ruleset), `type`, `label`, optional `help`, optional `placeholder` (`number` and `text` fields only), optional `sheetHelp` (decision 2026-12-09: the id of the character sheet field help shown by a « ? » button next to the field title, FR-character-field-help; a plain identifier, letters only, ignored by the client when it names no sheet help), and optional logic: `visibleWhen`, `requiredWhen`, `default`, `optionsFilter`, `validation`. Allowed types: `entitySelect`, `multiSelect`, `grantedChoices`, `abilityAllocation`, `number`, `text`, `computed`, `summary`, `entryOverview`, `levelGains`, `avatar`, `checkbox`. Type-specific config: `source` (entry type and filter) for selects, `count` for multi-choice, `method` for ability allocation (point buy, standard array, roll), `formula` for computed.
- **Formulas** (`formulas[]`): named derived values (`id`, `expression`), e.g. ability modifier, proficiency bonus, hit points. Formulas may reference field values, entry effects and other formulas.
- **Projection** (`projection[]`): mapping from builder values or formulas to a target path of the `Player` sheet (e.g. `stats.abilityScores.dex`). Stored here, applied in a later stage.

### Collection `ruleset_entries` (one document per catalog item)
- `rulesetId`, `type` (free kebab-case string: `race`, `subrace`, `class`, `subclass`, `background`, `feat`, `feature`, `spell`, `item`, …), `key` (unique per ruleset + type), optional `parentKey` (e.g. subrace → race, subclass → class), `label`, optional `description`, optional `level` (for leveled features), `tags[]`, free `data` object for system-specific attributes.
- `effects[]`: applied when the entry is selected. Each effect has `op` (`add` | `set` | `grant` | `remove`), `target` (path in the builder state), `value`, optional `when`.
- `grants[]`: choices the entry gives to the player (e.g. a race grants a subrace choice, a class grants N skills at level 1). Each grant has `id`, `kind` (`choose`), `from` (entry type + filter or explicit list), `count`, an optional translated `label` naming the choice for the player (e.g. « Sous-race », « Compétences de classe »), optional `default`, optional `level` and optional `when`. A grant may also carry a translated `description` explaining what the choice is and what it implies (e.g. « Tu ajoutes ton bonus de maîtrise aux tests de ces compétences »). A grant may carry `effects` applied once per chosen option, where `{key}` stands for the chosen option key (e.g. `+1` to the chosen ability, proficiency in the chosen skill). These choices are shown by `grantedChoices` fields, which is how the builder evolves based on previous choices without hardcoded steps. A grant of kind `give` (decision 2026-12-01) gives every option of its explicit `from.keys` with no choice: each option is applied with the grant `effects` like a chosen one and its own grants are offered, but the grant is never shown as a choice card and has no count issue (`count` stays required by the schema and is ignored); a `give` grant without `from.keys` is rejected on write.

### Logic and expressions
- Every condition, filter, validation and formula (`visibleWhen`, `requiredWhen`, `optionsFilter`, `validation`, `formula`, `expression`, `when`) MUST be a **JSON Logic** expression.
- An expression may read any builder value, whichever page it comes from, so a field can influence any other field or step.
- A `var` path MUST start with a field id, a formula id or a reserved root: `state` (builder state produced by entry effects, e.g. `state.abilities.dex`), `repeat` (current repetition, `repeat.index`) `context` (builder context, e.g. `context.mode`) or `option` (the candidate entry while an `optionsFilter` is evaluated). Reserved roots cannot be used as field or formula ids. Vars evaluated per item inside `map`, `filter`, `reduce`, `all`, `some`, `none` are not checked.
- Executable code (JavaScript strings, `eval`, functions) MUST NOT be stored or accepted.

### Translations
- Every user-facing text (`name`, `description`, `title`, `breadcrumb`, `label`, `help`, `placeholder`) is a translated object stored in the document, with one key per locale supported by Chariot (**FR-profile-language-preference**, aligned with `services/web/client/src/i18n/request.ts`). `en` (the application default locale) is mandatory; the others are optional and clients fall back to `en` when the user's locale is missing. Unknown locale keys are rejected.

### Integrity (validated on write)
- `rulesets`: (`key`, `version`) is unique; at most one `published` version per `key`.
- Step ids and field ids are unique within a ruleset; every `id` referenced by `repeat`, a `grantedChoices` field or an expression variable resolves to an existing field, formula or entry type.
- Every expression is valid JSON Logic; unknown operators (and `log`) are rejected.
- Formulas MUST NOT reference each other in a cycle.
- Type-specific config is required: `source` for `entitySelect`/`multiSelect`, `count` for `multiSelect`, `from` (an existing select field) for `grantedChoices`, `methods` for `abilityAllocation`, `formula` for `computed`.
- An entry referenced as `parentKey` by other entries cannot be deleted.
- `ruleset_entries`: (`rulesetId`, `type`, `key`) is unique; `parentKey` resolves to an existing entry of the same ruleset.
- A `published` ruleset and its entries are immutable: any change goes through a new `draft` version (copy then edit). This keeps the characters created with a given version consistent.

### Access
- Write endpoints (create, update, delete draft, publish, archive, create new version, CRUD on entries) are restricted to the Keycloak `admin` role (`@IsAdmin()`), used by the admin panel.
- Read endpoints are available to any user, signed in or not (**FR-character-builder-guest**), and return only `published` rulesets (admins also see `draft` and `archived`):
  - list rulesets (filter by `gameSystem`), without the catalog;
  - get a ruleset by `key` (latest published) or by id, with its flow, formulas and projection;
  - list entries of a ruleset, filterable by `type`, `parentKey`, `level` and `tags`, paginated;
  - get the whole catalog of a ruleset version in one response (`GET /rulesets/:id/catalog`): every entry, unpaginated, in the same shape as the entries list. A `published` version never changes, so its catalog is built once and cached by the service, and the response carries a strong `ETag` and `Cache-Control: private, max-age=31536000, immutable`; a matching `If-None-Match` gets `304`. A `draft` catalog (admins only) is never cached.
- Swagger documents every endpoint and schema.

### Suggested values, never imposed
- Every value the ruleset derives (field `default`, `computed` fields, effects, projection) is a **suggestion** pre-filled in the builder: the player can always change it. Only the structural constraints stay enforced (required choices, the number of options to choose, at most two classes, level 1–20).
- `computed` fields show the suggested value and stay editable unless the field declares `locked: true`.
- Counts given by grants or fields (skills to pick, tools, languages, spells known, …) are imposed (decision 2026-11-30, replacing « guide but never block »): fewer or more choices is an error on the field that disables « Next »; once a multiple choice reaches its count, the options not chosen are disabled (unchecking one frees them). Options already acquired elsewhere cannot be picked, so the count never requires more than the options left.

### Spells
- Field type `spellSelect`: the player picks spells from the **Codex** (named « Librairie communautaire » in the builder UI, decision 2026-12-10) (search filtered by class and spell level computed by the ruleset) or enters a spell **manually** with the same fields as the sheet Magic tab. Both sources are equivalent in the builder.
- Suggested counts and maximum spell level come from the ruleset (cantrips known, spells known or prepared, slots by level).

### Builder engine
- The engine runs **in the web client only** (`services/web/client/src/lib/rulesetEngine/`), as pure, synchronous functions without UI, network or store access: the UI recomputes it on every input. The server does not re-evaluate a creation at this stage.
- The engine is **generic**: it MUST NOT contain any game-system knowledge (no ability, class, race, feature, entry type or sheet path written in code). Everything specific to D&D 5e is in the ruleset data, through the declarative primitives below. A field or state path the engine does not produce and no data declares is a seed error, not an engine feature.
- **Input**: a ruleset (flow, formulas, declarations, projection), its entries, the raw answers (`answers[fieldId]`, and `answers[fieldId][index]` for a field of a repeated step), the context (`mode` `creation` | `levelUp`, `currentLevel`, `locale`) and, in `levelUp` mode, the answers previously saved for the character.
- **Output** (one evaluation = one immutable snapshot):
  - the visible pages in flow order, repeated steps expanded (one page per `repeat.index` from `repeat.from` to `repeat.to`, `{repeat.index}` replaced in texts), each with its visible fields; in `levelUp` mode only the `levelUp` pages after `currentLevel` are shown, the saved answers still feed the state;
  - per field: label and help in the user's locale (fallback `en`), required flag, filtered options (entries matching `source` and `optionsFilter`), suggested value (`default` or `formula`), value in effect (answer if the player gave one, suggestion otherwise), `locked`, expected count and current count for multi-choices, and the pending granted choices for `grantedChoices` fields;
  - `state`, the formula values and the projected `Player` sheet;
  - a list of issues `{ fieldId, index?, code, severity }`: `error` only for structural constraints (missing required choice, failed `validation`, unknown entry key, unevaluable expression), `warning` for counts not reached or exceeded. A page with no error is complete.
- **Expressions**: evaluated with the standard JSON Logic operators accepted by the validation, no custom operator. A field id reads the value in effect; outside its repeated page, a repeated field id reads the array of its values. Entries read in an expression (`state.entries`, `state.selected`, `option`, `self`) expose `label` and `description` already resolved in the user's locale. An expression that fails gives `null` and an `error` issue on its field, never an exception.
- **Progressive state**: the state is built page by page in flow order (repeated pages by increasing index). The expressions of a page see the state produced by the previous pages **and** by the page itself; the projection and the summary see the final state. Within a page the state is recomputed until stable (fixed maximum of passes, then an `error` issue), because `when`, `optionsFilter` and grants may read the state.
- **Effects**: for each visible select field, apply the effects of the chosen entry, then those of its attached children, then those of the options chosen through its grants (`{key}` replaced by the option key). An entry chosen several times (same class on several level pages) applies its own effects once, at its first selection; its children and grants follow its level. An effect whose `when` is false is skipped. Ops: `add` sums a number or appends to a list; `set` replaces; `grant` appends the keys not already present; `remove` removes the given keys or deletes the target; `max` keeps the highest number (e.g. skill masteries 1/2/3).
- **Obvious choices are suggested**: a grant without answer whose options are not more than its expected count, or that declares a `default` (keys or JSON Logic giving keys), pre-selects them as a suggestion (effects applied, editable); an `entitySelect` with a single option suggests it. An explicit empty answer (all unchecked) is kept, the suggestion does not come back.
- **Grants**: a grant is identified by the chain of choices that offers it (owner, then each grant and option leading to it), so a repeatable option (e.g. the same ability score improvement at levels 4 and 8) offers its nested grants again. A grant is offered on the first page where its owner is selected, its `level` is reached (owner level, see `levels`) and its `when` holds. The chosen options are stored in the `grantedChoices` field answer, keyed by grant `id`; a `grantedChoices` field shows the grants of its `from` entry, of its attached children and, recursively, of the entries chosen through those grants. A choice removed upstream (e.g. another race) drops the dependent answers and their effects.
- **Grant `optionsFilter`** (decision 2026-12-01): a grant may declare `optionsFilter` (JSON Logic with `option`, like a field `optionsFilter`); only the options passing it are offered. It is evaluated on the state **as it was when the grant is offered**: previous pages, then the fields and grants processed before it on the page, never the effects of its own choices (so a choice cannot make itself valid). An answer whose option no longer passes (e.g. the skill proficiency it relied on was unchecked) is dropped with the usual « answer-dropped » warning and no longer applied. Validated on write like the other grant expressions.
- **Generic state** produced by the engine, whatever the game system:
  - `state.entries.<fieldId>`: entry chosen in a select field (array outside its repeated page);
  - `state.choices.<grantId>`: entries chosen through a grant;
  - `state.selected.<type>`: every entry of that type currently selected, chosen or attached;
  - `state.labels.<path>`: for any state list of keys (or of objects with a `key`), the same list resolved to labels in the user's locale;
  - `state.spells.<group>`: the spells chosen in `spellSelect` fields, grouped by the field `spellGroup` (JSON Logic evaluated on the field page; default: its `spellFilter.className`, else the field id);
  - `ruleset.data` (root `ruleset`, with `key` and `version`): static data stored on the ruleset (tables such as XP by level or multiclass spell slots), never computed;
  - `state.page`: what the effects applied on the current page produced (e.g. a feat granting spells on this level page only);
  - `self`: the entry concerned while evaluating its effects `when`, its `values`, a `levels` expression or an attachment `when`; for a grant (`when`, `count`, effects) it is the entry that owns the grant. It carries `self.field` (field of its first selection; for an option chosen through a grant, the `grantedChoices` field, plus `self.grant`), `self.level` (declared level, else the catalog `level`), `self.values`, `self.parent` (the entry named by its `parentKey`) and `self.children` (selected entries whose `parentKey` is its key). Every exposed entry (`option`, `item`, `state.entries`, `state.choices`, `state.selected`) carries the same lazy `level`, `values`, `parent` and `children`.

### Declarative primitives
New ruleset and entry properties, validated on write like the rest of the ruleset (JSON Logic, references, reserved roots `self` and `item` added to `state`, `repeat`, `context`, `option`):
- **Entry `values`**: `{ <identifier>: JSON Logic }` stored on an entry (e.g. `multiclassAllowed`, `uses`), evaluated lazily with `self` = the entry in the scope of the reader. Read as `option.values.*`, `self.values.*`, `item.values.*` and on the entries of `state.entries`, `state.choices`, `state.selected`; the options of a field output carry their evaluated `values`. Expressions MUST NOT be stored in `data`, which stays static.
- **`levels[]`** (ruleset): `{ type, expression }`, at most one per entry type, evaluated with `self` = the entry (e.g. `class`: its count in a `classes` counter; `subclass`: the count of its `parentKey`). A grant with a `level` is offered once its owner's declared level reaches it; an owner type without declaration ignores the grant `level`.
- **`attachments[]`** (ruleset): `{ childType, parentType, when? }` (types differ). Entries of `childType` whose `parentKey` is a selected `parentType` entry are attached (selected, effects applied once, grants offered with the parent's), by increasing `level` then `key`, when the child has no `level`, the parent type declares no level, or the parent level reaches it; `when` is evaluated with `self` = the child. On each page, already selected parents attach the children their new level reaches.
- **`counters[]`** (ruleset): `{ id, fields[] }` over `entitySelect`/`multiSelect` fields counts the values in effect up to the current page; `state.<id>` = `{ keys[] (order of first choice), distinct, total, of: { <key>: n } }` (e.g. classes taken and class levels).
- **`collections[]`** (ruleset): `{ id, from: { types[] } | { path }, where?, sort?, item }` builds `state.<id>` (computed on read) as an array of objects. `from.types` takes the selected entries of these types, `from.path` a state list, where an element that is an entry key becomes that entry and an object with a `key` gets its `entry`; `where` filters; `sort` gives an ascending sort key (missing keys last); `item` maps dotted target paths (e.g. `uses.max`, `damage.0.dice`, a new container being an array when the next segment is `0`, an object otherwise, so `spellSlotsByLevel.3.total` stays an object keyed by spell level) to JSON Logic evaluated per element with `item` = the element and full access to fields, formulas and state; a `null` result writes nothing. It produces the sheet-shaped arrays (classes, abilities with counter and reset, attack actions, spellcasting) that the projection writes to the `Player` sheet.
- **`entryFacts[]`** (ruleset, decision 2026-11-30): technical summary of what choosing an entry implies, shown in the option details. Each fact is `{ id, types[], label, source, format, labelsFrom?, valueLabels? }`: `types` the entry types it applies to; `label` translated (« Vitesse », « Langues »); `source` either `{ path }`, a dotted path in the **entry preview** (the state produced by applying that entry alone, its own effects then its attached children reached at the current level, at least level 1 for an option not chosen yet, with `self` as in a real selection), `{ data }`, a path in the entry `data`, or `{ children: types[] }`, the attached children of these types; `format` one of `bonuses` (key → number map, « Dextérité +2 »), `keys` (list of keys, or map whose truthy keys are kept), `value` (scalar), `distance` (feet), `keyDistances` (list of `{ key, value }`, « Vision dans le noir (18 m) »), `die` (« d10 »), `labels` (children labels), `keyParams` (list of `key` or `key:param` strings, decision 2026-12-05: the key label, then a `a/b` param shown as a range in the distance unit, « Lancer (6 m/18 m) », any other param in parentheses, « Polyvalente (1d10) »). Keys are shown with the label of the catalog entry of type `labelsFrom` (fallback: the key), scalars with `valueLabels` (translated map, e.g. `Medium` → « M »). A fact whose source is empty is not shown. Validated on write like the other declarations (known formats, `labelsFrom` and children types among the entry types). A fact may set `shownIn` (`details`, `overview`, default both): the option details only keep what the player does not see elsewhere in the form, suggested data (primary abilities, saving throws) being left to the overview page (decision 2026-11-30).
- **Ids**: counter and collection ids are unique together and cannot be a generic state key (`entries`, `choices`, `selected`, `labels`, `page`, `spells`).
- **Ruleset `data`** and field **`spellGroup`** (`spellSelect` only) are validated on write; `ruleset` is a reserved root.
- **Projection**: each `projection[]` item writes its evaluated `source` to its `target` path of a partial `Player`; an `undefined` source writes nothing. The result is a suggestion the UI shows and the player can still change before saving.
- **Dice**: the engine never generates a random value; `roll` allocation only takes the six results entered by the player.

### Web builder UI
The step-by-step builder of the web client runs the engine on the published ruleset and turns its result into a `Player` draft. Delivered in two lots: **A** (everything but spells) then **B** (`spellSelect`: Codex search or manual entry). Level-up mode (stored builder choices, draft, apply) is specified by **FR-character-level-up-draft**.

**Entry point and routes** (complements **FR-player-space-codex-character-creation**):
- The create-character dialog (Player space and campaign group) offers, next to the manual Player form, a **builder** choice (Player only, hidden when the dialog is limited to NPCs). It opens `/characters/new/builder` in Player space or `/campaigns/{id}/groups/{idGroup}/characters/new/builder` in a group. Its icon is neutral like the other choices of the dialog (no accent color, decision 2026-12-01).
- Default choice (decision 2026-12-10, ticket #1537): the builder is the **first** choice of the dialog and receives the initial focus, labelled « PJ avec l'assistant » with a « Recommandé » text badge and the line « Pas à pas, pour les personnages joueurs » (it is for Player characters only); the manual forms follow, renamed « PJ – fiche vierge » and « PNJ – fiche vierge ». The recommendation is carried by text, never by color only. When the dialog is limited to NPCs, the builder is absent and the first manual choice takes the initial focus.
- The builder loads the published rulesets (no game system written in the client); with one ruleset it starts directly, with several the player picks one (name and description in their locale). Then it loads the ruleset and its catalog (`/catalog`) once.
- In a campaign group, the builder starts directly on the campaign ruleset (**FR-game-system**, Ruleset reference): the campaign `rulesetId`, or the published version of its `key` when that version is archived, or, when the campaign has no `rulesetId`, the published ruleset of the campaign `gameSystem`. Only when none of them resolves does it fall back to the choice above. A saved progress on another ruleset is not restored in that campaign.
- « Continue » sends the `rulesetId` of the ruleset used with the `Player` draft, so the created character keeps it.
- Loading, error (with retry) and empty states (no published ruleset) are shown in place of the pages; the loading state is announced (`aria-busy`, status region).

**Pages and breadcrumb**:
- The builder shows one page at a time, in the order and with the titles returned by the engine (repeated pages included, e.g. « Niveau 3 »); the breadcrumb lists every page with its `breadcrumb` label and its state: current, complete, with errors, not visited.
- **Previous / Next** move one page. **Next** is disabled while the current page has an error (missing required choice or value, failed `validation`, unknown entry), the errors being shown on the fields themselves (decision 2026-11-27, no summary message above the buttons). A count not reached or exceeded (« Encore 1 à choisir ») is an error and blocks it too (decision 2026-11-30). A visited page can be reopened from the breadcrumb; a page not yet reached cannot be skipped to; a visited page that became incomplete after an upstream change is marked « à corriger » and the final « Continue » stays disabled until it is fixed.
- Changing an answer re-evaluates the builder immediately: pages, options, suggestions and counters follow (e.g. choosing a target level adds or removes level pages); answers dropped by an upstream change are signalled once (warning) and no longer applied.
- Progress (selected ruleset, answers, current page) is kept in the browser session storage per route, so a reload resumes the builder; leaving with « Cancel » or finishing clears it.
- « Cancel » drops the whole progress, so it is a critical action: `destructive` button (red, docs/design.md §2.3). Once the player has given at least one answer, it opens a confirmation (`ConfirmDialog`: « Abandonner la création ? », the choices made will be lost) whose `destructive` « Abandonner » clears the progress and leaves, while « Continuer la création » (or Escape) closes it and keeps the builder as it was, focus back on « Cancel ». Without any answer yet, « Cancel » leaves at once (nothing to lose).
- Footer on a phone (below `sm`, decision 2026-12-11): on the pages before the summary the footer stays on one line, « Annuler », « Précédent » and « Suivant » with their labels. The creation summary uses **two lines**, every button keeping its icon (docs/design.md §5.1): line 1 « Annuler » (critical action, label kept) on the left, then on the right « Précédent » and, for a guest (**FR-character-builder-guest**), « PDF » (short label, accessible name « Télécharger en PDF »); line 2 the final action alone over the full width with its full label (« Continuer vers la fiche », « Enregistrer mon personnage »). No button is icon-only and no label overflows another button. From `sm`, the footer is one line with the full labels. The level-up summary keeps its own layout (**FR-character-level-up-draft**).

**Fields**:
- `entitySelect`: list of options (label, description on demand) as a radio group or a searchable select when the list is long; `multiSelect` and each grant of `grantedChoices`: checkbox group with the counter « n / expected » (owner label shown for grants).
- `abilityAllocation`: one row per ability (base score control, bonus, total, modifier) in a single table: `config.totals` maps each ability to a `computed` field of the page, shown in its row (bonus = total − base) instead of a separate field. Modifier column (decision 2026-12-05, to help beginners): `config.modifiers` maps each ability to a ruleset formula (D&D 5e: `strengthModifier`…, the sheet computation, +0 at 10–11 then +1 per 2 points, −1 at 8–9) computed on the total, shown signed (« +2 », « +0 », « −1 ») and updated with every score change; « — » while the base score is not set. The column header reads « Modificateur » (« Mod. » on a phone, full name for screen readers); without `config.modifiers` the column is not shown. On a phone (below `sm`, decision 2026-12-05, the base score control had no room left), each ability is shown by its sheet abbreviation (« FOR », « DEX »…, full name for screen readers; an ability without abbreviation keeps its name) so the base score column keeps about half the table width; the ability column header then reads « Carac. » (decision 2026-12-11, the full header overflowed onto « Base »; full name for screen readers); from `sm` the full names and header are shown. Each method is explained from its config (point buy: budget and value range with the remaining points; standard array: the values to place once each; dice roll: the dice to roll with the player's own dice).
  - Method choice (decision 2026-11-30, tabs tried then reverted to radios): above the table, the method block is headed « Méthode de répartition » with a one-line intro (« Trois façons d'attribuer tes valeurs de base : choisis-en une. »); the methods are radio cards (Chariot radio, `components/ui/radio.ts`) whose choice shows the method explanation and the table. Each method keeps its own scores in the answer: switching method never loses what was entered in another method, and the scores in effect are those of the chosen method.
  - Point buy is interactive: a budget gauge above the table (« 19 / 27 points dépensés · 8 restants », bar filled accordingly, red when over budget); each row has a − / + stepper on the base score instead of a select, with the cost of the next point shown next to it (« +1 : 2 pts »); + is disabled at the maximum value or when the remaining points do not cover the next step, − at the minimum; the row shows what the current score costs.
  - Standard array: the values to place are chips above the table (« 15 14 13 12 10 8 »), a placed value being shown as used (dimmed, struck through, with its ability); each row keeps its select of the values left.
  - Dice roll: the explanation states the roll to make with the player's own dice (« Lance 4d6, garde les 3 meilleurs, 6 fois ») and each row is a number input within the configured range; no value is ever rolled by Chariot. The score inputs accept digits only (decision 2026-12-01): a typed or pasted letter, sign, decimal separator or exponent (`e`) is ignored and the field keeps its previous value; arrows, the stepper, deletion and keyboard shortcuts (copy, paste, select all, Tab) work unchanged. An impossible value is blocked too (decision 2026-12-01): a typed, pasted or dropped value that no further digit can bring into the configured range (`config.roll.min`–`max`, D&D 5e 3–18) is ignored: above the maximum (« 19 », « 25 »), a leading zero, or too small with no valid continuation (« 2 » with 3–18). A prefix of a valid value stays typable (« 1 » on the way to « 15 »); if the field is left with an incomplete value below the minimum, the usual field error applies.
- `number` / `text` (with the background suggestions as pickable chips when `config.suggestionsFrom` is set) / `computed` (suggested value shown, editable unless `locked`, with a « reset to suggestion » action).
- The « Suggestion : … · Revenir à la suggestion » line shows only when the answer differs from the suggestion, and never for a field whose config sets `hideSuggestion` (decision 2026-11-30: the target level starts at 1 but is not a suggestion; the player may create a level 4 character directly).
- Typing a number (decision 2026-12-05): a `number` field with a starting value (e.g. the class levels, starting at 1) can be emptied while typing, so the player types « 5 » directly instead of stepping up; each valid digit is applied at once. Left empty (focus leaves the field), it shows its starting value again; it never stays empty.
- Placeholder: an empty `number` or `text` field shows its `placeholder` (user's locale, fallback `en`) as a short muted example of the expected value (e.g. « Ex. : Brannok », « Ex. : 1,35 m »). It is never a value (not saved, not projected, does not satisfy a required field) and never replaces the label or the help. Without a `placeholder`, an empty `number` field with `config.min` and `config.max` shows the range (« 1 – 20 »); other fields show none. The D&D 5e ruleset gives a placeholder to each of its `text` fields.
- `summary`: one card per builder page (accent title = page title) recalling its answers (chosen options and grant choices with their labels, values), each with a « Modify » button that opens that page, plus a « Statistiques du personnage » card (the abilities listed by the ruleset `abilityAllocation` config with their catalog labels, hit points, armor class, proficiency bonus) computed from the projected sheet; no ability list is written in the client.
- `entryOverview` (transition page, decision 2026-11-30): read-only page explaining everything the entries chosen in select fields imply (`from`: one field, or `fromFields`: several, e.g. race, class and background). For each chosen entry (one block per class taken), it shows its title, its description, every `entryFacts` shown in `overview`, then « Capacités et traits »: each attached child reached at the level given by `config.level` (JSON Logic, e.g. the target level, since the level pages come later; default level 1), its chosen descendants included (a subclass chosen through a grant, then its features), as a plain row (docs/design.md §5.3: rows inside a card, never nested cards) with its label, the level it is gained at and the intermediate parent when there is one (« via Champion »), in level order. Decision 2026-12-05 (a dense page discourages beginners): the rows are **collapsed** by default, like the sheet list rows (FR-character-list-card): name and a muted summary line (level · via …); a row opens on click or keyboard (Enter / Space, `aria-expanded`) to show its full description, several rows may be open at once. The entry description and its facts stay visible. Nothing to fill: the page never blocks « Next » and the `summary` has no card for it. The D&D 5e seed places it right after the Choices page (« Aperçu de ton personnage », creation mode, `config.level` = the target level).
- `avatar` (decision 2026-12-01): optional character photo, so the player learns a photo is available and does not have to open the sheet edit form after creation to add one. It reuses the sheet upload control (`MediaAvatarUpload`, size `sheet`, 4:5 frame, deferred upload) with its requirements hint (extensions, 5 Mo, 400×500 px, FR-media-avatars), a « Choisir une photo » action, then « Changer » / « Retirer » once a photo is picked. Nothing is uploaded by the builder (the character does not exist yet): the picked file stays in the browser with a local preview. A file of an unaccepted format or over 5 Mo is refused on the field (field error naming the accepted extensions and the maximum size) and the previous photo is kept. Never required, never blocks « Next »; not projected into the sheet. The `summary` shows the photo (thumbnail) in the card of its page, or « Aucune photo » with its « Modify » button. The file is kept in memory only: after a full reload of the builder the field is empty again (the other answers are restored) and the player may pick it again.
- `levelGains` (decision 2026-12-01): read-only card « Ce que tu gagnes au niveau {n} » shown **last** on a level page, after every choice (decision 2026-12-08, replacing « first, before its choices »: a choice at the bottom must never change a summary above it), so the player reads what the level brings, choices included, even when there is nothing to choose. It never blocks « Next », the `summary` has no card for it, and it does not keep a `hideWhenEmpty` page shown. It lists:
  - **Capacités et traits**: every entry of the attachment child types (`config.featureTypes`, default every `attachments[].childType`) attached for the first time on this page: class features of the class level reached, the level-1 features of a class taken for the first time, the features of a subclass chosen on this very page (shown as soon as it is chosen), racial traits of that level. Same plain rows as `entryOverview` (label, level, parent « via … », full description), in level order.
  - **Nouvelle classe** (`from`: the select field of the page, e.g. the class gaining the level): when its chosen entry is selected for the first time on this page (multiclass), a block with its label, description and its `entryFacts` shown in `overview`, read as selected from that field (multiclass proficiencies only, no saving throws).
  - **Progression** (`config.facts[]`: `{ id, label, format, value, previous? }`, `format` among `value`, `die`, `bonus`; `value` and `previous` are JSON Logic on the page): fact cells, « previous → value » when `previous` is set; a fact is omitted when `value` is null, or when `previous` equals `value`.
  - With nothing of the above, a short muted line (« Rien de nouveau à ce niveau, hormis tes points de vie. ») instead of an empty card.
- Option order and fixed columns (decision 2026-12-05): options follow the ruleset order of their family: entries with a numeric `data.order` first, in that order, then the others in catalog order. A choice field may set `config.columns` (2 or 3): its options are a single list on a phone and exactly that many columns from `md`, filled row by row, and the field takes the full card width (never beside the photo). The D&D 5e alignments use it as the conventional 3 × 3 table: Loyal Bon, Neutre Bon, Chaotique Bon / Loyal Neutre, Neutre, Chaotique Neutre / Loyal Mauvais, Neutre Mauvais, Chaotique Mauvais (same order in the list).
- Every suggestion pre-fills the field and stays editable; warnings (counts, point budget) are shown as hints, errors as field errors. « Reset to suggestion » is a link under the field, so the field never changes width.
- Layout (docs/design.md §5.3): the step `cards` group their fields in one titled card (each field keeps its own label inside); any other field (or each grant of a `grantedChoices` field) is its own card with an accent-colored heading; every card has a title. The grant heading is its `label`, with the owner and the number to choose as secondary text (« via Nain · choisis 2 ») and its `description` as help. Option cards are clickable and hoverable on their whole surface (only the « Details » button stays separate). An option description opens from a help button (« ? », the same `CircleHelp` icon and size as the sheet field help, decision 2026-12-09 replacing the ⓘ icon; named « Détails : {option} ») in a popover anchored to the card (decision 2026-11-30): titled by the option label, scrollable when long, closed by Escape or a click outside, focus back on the button. Opening it never changes the size of any card nor the grid. Under the description, the popover lists the entry `entryFacts` as sheet fact cells (docs/design.md §5.3: small muted uppercase label above its value, like « CARACTÉRISTIQUES / Dextérité +2 »), on two columns in fact order: short values pair up, a long value or a short one that cannot pair with the next takes the full row, so no row keeps a hole (decision 2026-11-30); the popover is about 24rem wide, distances in the user's distance unit (FR-distance-unit-conversion, same conversion and secondary unit as the sheet). An option with facts but no description gets its « ? » too. The D&D 5e seed declares facts for races and subraces (traits first, renamed « Capacités et traits », then ability bonuses, size, speed, senses, languages, proficiencies, resistances), classes (« Capacités et traits » first, then hit die, armor, weapon and tool proficiencies in the details; primary abilities and saving throws on the overview page only) and backgrounds (skills, tool proficiencies, languages, equipment, gold). Every single or multiple choice is shown the same way, as a list of option cards (no drop-down), on up to three columns. No option list scrolls inside the page (decision 2026-12-05, a scroll area inside the scrolling form traps the finger on mobile and hides the remaining options): every list is shown in full and only the builder page scrolls; the details popover (« ? »), a layer above the page, keeps its own bounded scroll.
- Field widths (decision 2026-11-30, same wrap as the Combat tab action items, docs/design.md §5.3.2): inside a step card, fields wrap as many per row as the card width allows and the fields of a row grow to fill it, so no row keeps a hole. Short `text` fields take about 14rem (Prénom, Nom and Surnom on one row on a wide card; the six appearance fields on two or three rows), long texts (`multiline`) about 28rem (two per row on a wide card: Traits / Idéaux, Liens / Défauts, Histoire / Alliés); choice lists, ability allocation, spells and summaries keep the full width. Consecutive fields of the same width form a run that starts a new row, so a long text never shares a row with short inputs (Apparence below Peau / Cheveux). A `number` or editable `computed` input is never wider than its value needs (about 10rem), standalone or in a card (« Niveau du personnage », « Points de vie gagnés »), its label, help and messages keeping the card width. On a phone every field takes the full width.
- Skill choices: a grant whose `from.type` is `skill` is shown like the skills of the character sheet (General tab, FR-character-universal-fields): each option card shows the skill icon of the sheet (matched by the entry `data.sheetKey`), its label and the sheet mastery pastille in the General tab color (blue) instead of a checkbox or a radio: an empty circle while the skill is not chosen (not mastered yet), then the level the grant gives (value of its `set` effect on `{key}`: blue full circle for proficiency `2`, expertise icon for `3`) with the name in italics, like a mastered sheet skill (decision 2026-11-30, replacing the pastille shown on every offered skill). Skill cards have a light hover (border unchanged) and no tinted selected state. The card keeps its whole-surface click and « Details » button; an option without a known icon keeps the pastille alone. The control stays a native checkbox (or radio when the grant count is 1), visually hidden, so keyboard use, focus ring and names are unchanged; the pastille is decorative (`aria-hidden`). Other choices (race, class, languages, tools…) keep their checkbox or radio.
- Option sections (decision 2026-12-01): in a single or multiple choice, options whose `parentKey` names a catalog entry are grouped under that entry's label as a sub-heading (e.g. tools: « Outils d'artisan », « Instruments de musique », « Jeux », « Kits et outils spécialisés », « Véhicules »), sections in the order of their first option; options without such a parent come last without sub-heading. Sub-headings are shown only when at least two sections exist (a subrace or subclass list keeps no heading). Each section is a named group (`role="group"`, `aria-labelledby` its sub-heading) inside the choice group; the counter, the imposed count, the « Déjà acquis » locks and the radio arrow navigation work across sections unchanged.
- Reset a choice (decision 2026-12-01): every choice card (single or multiple choice, grant, class slots, spells) has a « Réinitialiser » button in its header next to the counter, named « Réinitialiser : {card title} ». It unchecks every option the player chose in that field or grant (an explicit empty answer: the obvious or suggested choice of a grant or multiple choice does not come back); « Déjà acquis » options stay locked and checked. A single choice goes back to no answer, so only a choice imposed by the ruleset (single option or declared suggestion) applies again. No confirmation (one field, easy to redo). With nothing to reset, the button stays in place but is inert (`aria-disabled`, dimmed) so the header never moves and focus is kept after a reset.
- Skill icons in facts (decision 2026-12-01): wherever `entryFacts` list skills (details popover « ? », `entryOverview` page), each skill is preceded by its sheet icon (matched by the entry `data.sheetKey`, same icons as the Skills page), decorative (`aria-hidden`), so players learn the Chariot icons; a value without a known icon stays text only.
- Already acquired options (decision 2026-11-30): in any choice card, an option whose effect is already written by another source (a language already known, a skill already mastered at the level the grant gives or above, from the `breakdowns` writers) is shown chosen and locked (disabled control, dimmed card) with « Déjà acquis : {sources} », so it cannot be picked twice; a skill mastered by proficiency stays choosable for an expertise grant. In a single choice (radios), a locked option is out of the choice group, so the real choice and the locked options all show checked.
- Count errors give the numbers: « Encore 1 à choisir (2 au total) », « 1 de trop (2 au maximum) ». Required fields are not marked with an asterisk (same as the other forms): the requirement is announced to assistive technologies and a missing value is a field error.

**Spells (lot B)**:
- A `spellSelect` field lists the chosen spells (name, level, source « Librairie communautaire » or « manual ») with a counter « n / expected », the class list and level range of its `spellFilter` as a hint, and per spell a remove action (and edit for a manual spell).
- The word « Codex » is never shown in the builder (decision 2026-12-10, ticket #1537): the community library is named « Librairie communautaire », like the create-character dialog (search button « Librairie communautaire », spell source « Librairie communautaire », Spells page description).
- The add buttons come first (« Search the Codex » then « Add manually », always in this order), then the chosen spells. The manual dialog has an accent title and no description.
- « Search the Codex » opens the Codex spell search of the Magic tab (FR-codex-search-filters), pre-filtered on the field class (when it is a Codex class) and on the level when `minLevel` = `maxLevel` (cantrips); every selected spell (queue included) is added. The control is disabled when the Codex is down, the existing « Codex unavailable » message being its tooltip and accessible description (`aria-describedby`), not a text below.
- « Add manually » opens a dialog with the same spell fields as the Magic tab edit form; saving adds the spell, cancelling adds nothing. Manual entry stays fully available when the Codex is down.
- The same spell (name and level) is added once. A spell outside the level range of the field is kept but flagged with a warning (suggestion, never blocking); the counter follows the expected count.
- Chosen spells keep the Codex data and are written to the matching `spellcasting[]` block of the draft (engine stage 4).

**End of the builder**:
- « Continue » on the summary stores the projected sheet as a `Player` draft (with `groups` set to the current group in a campaign, empty in Player space) and opens the existing Player creation form pre-filled, like a Codex premade player (`?fromBuilder=1`), replacing the builder in the browser history. « Cancel » in the form, like « Cancel » in the builder, goes back to the page shown when the builder was opened (an existing character, a group), saved in the session when the builder is chosen in the create dialog, whatever the browser history (a full load of the builder or an SSO round trip adds history entries); without saved page it goes to the Player space (`/characters`) or the campaign. Never back to the builder. A successful creation forgets the saved page. The player reviews and saves there; nothing is saved by the builder itself.
- Photo (decision 2026-12-01): the photo picked in the builder is handed to the Player creation form opened by « Continue », which shows it in its avatar block (preview, « Changer » / « Retirer »). Once the `Player` is created, the photo is uploaded to the new character (`scope character`, FR-media-avatars), then the sheet opens. If the upload fails, the character stays created (no rollback), an error toast says the photo was not saved and can be added from the sheet. A photo removed in the form is not uploaded.
- Leaving the form without saving drops the draft, like the Codex flow (photo included).
- Without an account (Player space route only), the summary offers « Enregistrer mon personnage » and « Télécharger en PDF » in place of « Continue », and the photo is disabled: see **FR-character-builder-guest**.

**Accessibility (mandatory, docs/design.md §9)**:
- Breadcrumb as a `nav` with an ordered list; the current page has `aria-current="step"`; state is not conveyed by color only (icon and text).
- Each page title is the `h1`/`h2` of the region and receives focus when the page changes; the evaluation result changes are announced through a polite status region (e.g. « 2 pages added »).
- Radio and checkbox groups use `fieldset`/`legend`; counters and errors are linked with `aria-describedby`; invalid fields carry `aria-invalid`.
- Full keyboard operation (Tab, arrows in groups, Enter/Space), visible focus on dark surfaces, no keyboard trap; layout responsive from mobile (breadcrumb collapses into a toggle with a menu) to desktop. Mobile toggle (decision 2026-12-05, replacing « Step n of N » alone, which did not match the step names of the menu it opens): the current step state icon and `breadcrumb` label, like its row in the menu (one line, cut with « … » when long), and under it, smaller and muted, « Étape n sur N » to keep the bearings; its accessible name is « {label}, étape n sur N, afficher / masquer les étapes ».
- An option card shows the focus ring only when its radio or checkbox has the focus (the « Details » button has its own ring). Every region has a unique name: the page container is not a region, and grant cards sharing a label are numbered (« Arme (1) », « Arme (2) »); the seed gives distinct labels to grants offered together (checked by the seed spec).
- Verification (2026-11-27): axe-core 4.11 (WCAG 2.0/2.1/2.2 A and AA + best practices) reports no violation on every page of the builder, color contrast included (all text nodes pass, none undetermined); keyboard pass done (tab order, arrows in radio groups, Space on checkboxes, focus moved to the page title on page change).

**Tests (UI)**:
- Nominal (create dialog, 2026-12-10): the builder is the first choice « PJ avec l'assistant », focused on open, with its « Recommandé » badge; the manual choices read « PJ – fiche vierge » and « PNJ – fiche vierge ». Edge: limited to NPCs, the builder is absent and « PNJ – fiche vierge » is focused. Failure: Codex down still disables only the library browse.
- Nominal (lot A): from the create dialog, the builder choice opens the builder; a level-1 Hill Dwarf Fighter goes through every page and « Continue » opens the Player form pre-filled with the projected sheet (race, class, ability scores, hit points, features).
- Edge (lot A): « Next » is disabled on a page whose required choice is missing or whose count is not reached (error shown on the field); it becomes available once the choices are made.
- Nominal (ability methods): the three methods are radio cards; in point buy, + on Force from 8 to 9 shows « 1 / 27 points dépensés », and + is disabled once the remaining points cannot pay the next step; switching to Tableau standard then back to Achat de points restores the point-buy scores.
- Edge (ability methods): in Tableau standard, placing 15 on Force shows the chip 15 as used by Force and removes 15 from the other selects.
- Nominal (multiclass): on Choices, checking Guerrier then Roublard shows « Guerrier », « Roublard » and « Niveau total » on one row; 3 and 2 levels give « Niveau total : 5 »; the level pages 2–3 are pre-filled Guerrier and 4–5 Roublard; the Overview shows a Roublard block.
- Edge (multiclass): with 8 in Wisdom, Druide is shown on a level page with « Caractéristique conseillée : Sagesse » and no warning on its card (still selectable), every class showing its recommended abilities; with Guerrier and Roublard checked the other classes are disabled; unchecking Roublard brings the level back to the starting class levels; unchecking Guerrier makes Roublard (with its levels) the starting class.
- Failure (multiclass): Roublard planned with 10 in Dexterity: the Ability scores page shows no multiclass warning and « Next » stays enabled; on a level page Roublard shows no prerequisite (no « conseillé pour multiclasser ») and stays selectable.
- Edge (multiclass, level pages): Guerrier + Roublard planned: the level pages list only Guerrier and Roublard; Guerrier alone: every class is listed.
- Edge (total level): Guerrier 15 + Roublard 8 shows « Le niveau total ne peut pas dépasser 20. » on Choices and the breadcrumb stops at level 20 (no level 21–23 pages).
- Edge (level spells): a level where a Ranger learns no new spell shows no « Nouveaux sorts » field.
- Edge (counts): with « choisis 1 » for a tool, once one is chosen the other tools are disabled; unchecking it frees them.
- Edge (lot A): changing the target level from 1 to 3 adds two level pages to the breadcrumb; changing the race drops the subrace choice with a warning; a reload resumes on the same page with the same answers.
- Edge (lot A): the breadcrumb, field groups and errors pass the keyboard and naming checks (current step, legends, `aria-invalid`).
- Nominal (placeholder): an empty « Prénom » field shows its ruleset placeholder in the user's locale; typing hides it; the empty required « Niveau » field shows « 1 – 20 » and still raises its error.
- Failure (placeholder): a ruleset `placeholder` on a non-`number`/`text` field, or with an unknown locale key, is rejected on write.
- Nominal (UX): choosing a race whose grant offers exactly its count of options pre-selects them; unchecking them keeps them unchecked; a grant heading shows its label and owner.
- Edge (UX): the ability table shows base, bonus and total per ability on one row; the reset link does not move the field.
- Nominal (lot B): a level-1 wizard adds three cantrips from the Codex (pre-filtered on wizard, level 0) and one spell manually; the counters show 3 / 3 and 1 / 6 and the draft wizard block holds the four spells.
- Edge (lot B): a spell already chosen is not added twice; a level-2 spell in a level-1 field is kept with a warning; removing a spell updates the counter.
- Failure (lot B): Codex down disables the search with its message; cancelling the manual dialog adds nothing.
- Edge (lot A): opened from a character, « Continue » then « Cancel » in the form returns to that character, also after a reload of the builder; without saved page it goes to `/characters`.
- Nominal (skill pastilles): the class skill grant shows each skill with its sheet icon and the blue proficiency pastille; choosing Athlétisme puts its name in italics and rings its pastille in blue, the card keeping its neutral border; an expertise grant shows the expertise icon on each offered skill.
- Nominal (photo): on Details, picking a PNG shows its preview in the « Identité » card; the summary shows it; « Continue » then saving the form creates the character with that avatar (uploaded once, after creation).
- Edge (photo): no photo → « Next » and « Continue » work, the summary shows « Aucune photo », nothing is uploaded; « Retirer » in the creation form → nothing uploaded; reload of the builder → the photo field is empty, other answers restored.
- Failure (photo): a `.gif` or a 6 Mo file → field error naming the accepted extensions and 5 Mo, previous photo kept; upload failing after creation → character created, error toast, sheet opened without avatar.
- Nominal (alignment table): on Details, the alignments read Loyal Bon, Neutre Bon, Chaotique Bon, Loyal Neutre, Neutre, Chaotique Neutre, Loyal Mauvais, Neutre Mauvais, Chaotique Mauvais, on three columns from `md` and the full width of the « Identité » card, below the photo and the name fields.
- Edge (alignment table): below `md` the same nine alignments are one list in the same order; a family without `data.order` keeps the catalog order.
- Failure (alignment table): an unsupported `config.columns` value falls back to the default wrap (up to three columns).
- Nominal (widths): on a wide screen, the « Identité » card shows Prénom, Nom and Surnom on one row then Alignement full width; the « Personnalité » card shows its four texts two by two; « Points de vie gagnés » is a narrow input.
- Edge (widths): a lone short field on the last row of a card fills the row (no hole); on a phone each field takes the full width.
- Nominal (facts): the « ? » of « Elfe » shows its description then Capacités et traits …, Caractéristiques Dextérité +2, Taille Moyenne, Vitesse 9 m, Vision dans le noir (18 m), Langues Commun, Elfique; « Drow » shows Charisme +1 and Vision dans le noir (36 m); « Guerrier » shows Capacités et traits first and Dé de vie d10, without Caractéristiques principales nor Jets de sauvegarde.
- Nominal (flow): on the Choices page the player picks Elfe (subrace Drow), Guerrier level 1 and Acolyte; « Aperçu de ton personnage » shows the blocks (Elfe / Drow, Guerrier, Acolyte); Ability scores shows the « Bonus de race » column (Dextérité +2, Charisme +1); Skills shows Perception (Elfe), Perspicacité and Religion (Acolyte) acquired and the fighter skill choice (2); Tools and languages shows the Acolyte language choice (2) with Commun and Elfique shown « Déjà acquis : Elfe » and locked; Class options shows the fighter fighting style.
- Edge (flow): at target level 4 the level pages come after Spells (or Equipment for a non-caster) and the level 4 improvement is in the ability bonuses; a class without option choices has no Class options page; the subrace choice stays on Choices.
- Failure (flow): a grant is never offered twice nor lost: each race, class and background grant appears on exactly one page.
- Nominal (overview): after choosing Guerrier level 3, the recap page shows the fighter description, Dé de vie, Jets de sauvegarde Force, Constitution, the proficiencies, then each feature up to level 3 (Style de combat, Second souffle, Fougue; the subclass, chosen on the level 3 page, is not known yet) with its level and description; « Next » is enabled.
- Edge (overview): a feature above the chosen level is not shown; changing the level from 1 to 3 adds the level 2 and 3 features; a multiSelect `from` shows one block per chosen entry.
- Failure (overview): an `entryOverview` or `grantedChoices` without `from` nor `fromFields`, or reading a field that is not a select field, is rejected on write.
- Edge (dice roll): typing « 1a » or « e » in a dice roll score keeps « 1 » / an empty field; pasting « 15 » fills it; pasting « -3 », « 1.5 » or « 1e2 » is ignored; Backspace, arrows and Tab still work.
- Nominal (expertise): a level-1 Rogue with Acrobaties and Discrétion (class) and Tromperie and Escamotage (Charlatan) is offered exactly those four skills for Expertise; checking Perception in the class skills adds it to the Expertise options.
- Edge (expertise, creation): a Bard 3 finds « Expertise » on the Niveau 3 page (not on the Skills page, which comes before), offering its three class skills and its background skills, like in levelUp mode from 2 to 3.
- Edge (multiclass grants, creation): a Fighter taking Roublard on the Niveau 2 page finds the Roublard multiclass skill choice on that page, not on the Skills page.
- Edge (expertise): unchecking a class skill already chosen for Expertise drops that Expertise answer with a warning and the sheet keeps proficiency only; a Bard 3 is offered the skills mastered at levels 1–2 only.
- Failure (expertise): an answer naming a skill not mastered (saved progress, crafted answer) is dropped, never applied (no level 3 on an unmastered skill); a grant `optionsFilter` with an unknown variable is rejected on write.
- Failure (dice roll, range 3–18): typing « 9 » then « 9 » keeps « 9 »; typing « 2 », « 0 » or pasting « 25 » is ignored; typing « 1 » then « 5 » gives « 15 »; leaving « 1 » shows the field error.
- Nominal (level gains): on the level 2 page of a Fighter, the « Ce que tu gagnes » card lists Fougue with its description and « Dé de vie d10 », after the choices (last card of the page); on the level 5 page, Attaque supplémentaire and « Bonus de maîtrise +2 → +3 ».
- Edge (level gains): a Fighter 3 / Rogue 1 taking Roublard on the level 4 page shows a « Roublard » block (multiclass proficiencies, no saving throws) and its level-1 features (Attaque sournoise, Expertise, Jargon des voleurs); choosing the subclass on the level 3 page adds its level-3 features; a feature gained on an earlier page is never repeated.
- Failure (level gains): a level with no feature and no changing fact shows the « Rien de nouveau » line, never an empty card; a `levelGains` field with an unknown fact `format` or an invalid fact expression is rejected on write.
- Edge (facts): a fact with an empty source is omitted; with feet as distance unit, Vitesse shows 30 ft; an entry with facts and no description still has its « ? ».
- Failure (facts): a ruleset `entryFacts` with an unknown `format` or `labelsFrom` type is rejected on write.
- Nominal (details): the « ? » of an option opens its description in a popover; the cards of the row keep their height; Escape closes it, focus back on « ? », the option not toggled.
- Edge (details): an option without description has no « ? »; clicking « ? » does not select the option.
- Edge (skill pastilles): a language grant keeps its checkboxes; the skill cards stay checkable with the keyboard (Space) and keep the focus ring.
- Nominal (option sections): a « choisis 1 outil d'artisan ou instrument de musique » grant shows the sub-headings « Outils d'artisan » then « Instruments de musique », each tool under its category; choosing one disables the others in both sections.
- Edge (option sections): a subrace choice (all options under one race) shows no sub-heading; an option whose `parentKey` names no catalog entry is listed last without sub-heading.
- Nominal (skill icons in facts): the Acolyte details list « Compétences » with the Perspicacité and Religion icons before their names.
- Edge (skill icons in facts): a fact without skills (languages, gold) shows no icon; a skill entry without known `sheetKey` icon stays text only.
- Nominal (reset): with two languages chosen, « Réinitialiser » empties the language grant (counter « 0 / 2 », « Next » disabled by the count error) and the languages are choosable again; on Choices it clears the chosen race.
- Edge (reset): a « Déjà acquis » language stays checked and locked after a reset; a grant whose obvious choice was pre-selected stays empty after a reset; the button keeps the focus.
- Failure (reset): with nothing chosen, the button is inert (`aria-disabled`) and changes no answer.
- Nominal (equipment packs): a Fighter sees « Pack A » (suggested), « Pack B » and « Choix manuel », each pack listing its contents; with « Pack A » the summary equipment holds chain mail, a light crossbow with 20 bolts and the dungeoneer's pack, and a card asks which martial weapon; with « Choix manuel » the four line choices are shown.
- Edge (equipment packs): a class line with a single option is in both packs; a Rogue third adventuring pack option (explorer's pack) is offered only in « Choix manuel ».
- Failure (equipment packs): a `give` grant without `from.keys` is rejected on write; a `give` grant never raises a count issue nor appears as a choice card.
- Nominal (weapon choices): with STR 16 and proficiency +2, a longsword option reads « 1d8 + 3 · 1d10 + 3 à deux mains · Tranchant · +5 au toucher » and a greataxe « 1d12 + 3 · Tranchant · +5 au toucher »; a rapier uses DEX when DEX is higher; a longbow always uses DEX; its details list « Finesse, Légère » or « Munitions (45 m/180 m) » ranges converted.
- Edge (weapon choices): without ability scores, a dagger reads « 1d4 · Perforant · +2 au toucher » (no damage bonus shown); a negative modifier reads « 1d6 − 1 ».
- Failure (weapon choices): a weapon without damage (net) shows no summary line; an `optionSummaries` expression with an unknown variable is rejected on write.
- Nominal (ability choices): a Fighter with STR 14 choosing « +2 à une caractéristique » at level 4 sees « 14 (+2) » under each ability, and « 14 (+2) → 16 (+3) » under Force once chosen.
- Edge (ability choices): with « +1 à deux caractéristiques », DEX 15 chosen reads « 15 (+2) → 16 (+3) »; at level 6 the improvement of level 4 is part of the starting score.
- Failure (ability choices): the race ability choices (half-elf, Ability scores page) show no summary; `before` is rejected outside `optionSummaries`.
- Nominal (multiclass checkbox): a level-1 Fighter going to level 3 sees « Multiclasser à ce niveau » unchecked on page 2, Guerrier selectable and every other class disabled with its reason; checked, Roublard can take the level (no prerequisite warning, even with DEX < 13).
- Edge (multiclass checkbox): with Roublard planned on Choices, or once Roublard was taken on page 2, page 3 shows no checkbox and only Guerrier and Roublard.
- Failure (multiclass checkbox): unchecking after choosing Roublard gives the level back to Guerrier with an « answer-dropped » warning; a `checkbox` field with a non-boolean answer raises « invalid-value »; a `config.selectableWhen` with an unknown variable is rejected on write.
- Nominal (skills recap): a Soldier Fighter with Athlétisme and Perception sees them in white with their blue pastille and sources, under « Récapitulatif de tes compétences » and its read-only sentence.
- Edge (skills recap): an expertise shows the level-2 pastille; a skill not mastered shows the empty sheet pastille and is read « non maîtrisée ».
- Failure (skills recap): no row of the recap lacks a pastille, and none has a hover style, a pointer cursor or a focusable element.
- Nominal (builder icon): the builder choice of the create dialog shows its icon in the same neutral color as the Player and NPC choices.
- Nominal (cancel): with answers given, « Cancel » (red) opens the confirmation; « Abandonner » clears the progress and leaves to the saved page.
- Edge (cancel): without any answer, « Cancel » leaves at once with no confirmation.
- Nominal (phone footer): below `sm`, the creation summary shows « Annuler » and « Précédent » on a first line and « Continuer vers la fiche » over the full width of a second line, each with its icon; edge: on a page before the summary the footer is one line with the three labels; guard: no button of the creation summary is icon-only or hides its icon.
- Failure (cancel): « Continuer la création » or Escape closes the confirmation, answers and current page unchanged, nothing cleared.
- Failure (lot A): catalog loading error shows a retry; no published ruleset shows the empty state; « Continue » is disabled while a page has errors, which are listed with links to their pages.
- Nominal (API): `GET /rulesets/:id/catalog` returns every entry of a published version; a second call with `If-None-Match` gets `304`.
- Failure (API): a non-admin asking the catalog of a draft gets `404`.
- Nominal (pre-selection): `/fr/characters/new/builder?class=paladin` without progress opens the « Choix » page with Paladin selected; `?race=dwarf&class=fighter` selects both.
- Edge (pre-selection): with a builder progress already in the tab, the URL parameters are ignored and the progress is resumed; the parameters are removed from the address once applied.
- Failure (pre-selection): an unknown or non-selectable id (`?class=unknown`) is ignored without error; the builder opens with no answer for that field.

#### Pre-selection by URL (public pages, FR-public-site)
- The Player space builder (`/{locale}/characters/new/builder`) MAY receive `race`, `class` and `background` query parameters holding catalog entry ids of the default published ruleset.
- When no builder progress exists for the tab, each valid parameter is applied as the answer of its field, exactly as if the user had chosen it (same evaluation, same suggestions); the builder opens on its first page.
- An unknown id, an id of the wrong kind or an id not selectable by the ruleset is ignored silently. An existing progress always wins over the parameters.
- Once applied (or ignored), the parameters are removed from the address (history replaced) so a reload resumes the progress.
- Works with and without an account (**FR-character-builder-guest**).

### Engine delivery stages
1. **Generic core** (web client): expressions, flow and repeated pages, fields, suggestions and values in effect, options, formulas, progressive state, effects (`add`, `set`, `grant`, `remove`), grants with `{key}`, generic state, projection of simple paths, issues. Tested on a small synthetic ruleset.
2. **Declarative primitives** (adventure schema, DTO and validation, then engine): `max` op, entry `values`, `levels`, `attachments`, `counters`, `collections`, roots `self` and `item`. Tested on synthetic data.
3. **`dnd5e-2014` migration**: the seed only reads paths produced by effects, generic state or declarations (`state.multiclassing`, `classKeys`, `classLevels`, `multiclassEligible`, `sheetClasses`, `sheetAbilities`, `sheetActions`, `repeat.*` replaced); a seed check rejects any `state.*` root nobody produces; README updated. Tested with the real seed (non-spellcasting characters).
4. **Spellcasting** (`dnd5e-2014`): spellcasting state per class (`state.spellcasting.<classKey>`, Eldritch Knight and Arcane Trickster included with their third-caster slots); spells grouped by class; one `spellcasting[]` block per spellcasting class (class, ability, save DC, attack bonus, chosen spells, slots), plus an innate block for racial spells and one block per spell feat (Magic Initiate, Ritual Caster). Slots are written only for spell levels that hold at least one chosen spell (**FR-magic-spell-level-categories**). With two non-warlock spellcasting classes, slots come from the multiclass table of `ruleset.data` at the combined caster level (full + half rounded down, artificer half rounded up, third rounded down) and are written on the **first** spellcasting block only; warlock pact slots always stay on the warlock block.

**Tests (engine)**:
- Nominal (stage 1): on a synthetic ruleset, a race with a subrace grant and a `+2` effect, a class with a skill grant (`{key}`), a computed field and a projection produce complete pages, the expected state and the projected sheet with labels in `fr`.
- Edge (stage 1): a repeated step from 2 to target level 5 expands 4 pages; a repeated field read outside its page is the array of its 4 values; a page sees the state of previous pages but not of the next ones.
- Edge (stage 1): a suggested value overridden by the player stays in effect after another answer changes; changing the race drops the subrace answer and its effects; a count not reached gives a `warning`, not an `error`.
- Edge (stage 1): in `levelUp` mode from level 4, only the level-5 `levelUp` pages are produced and the saved answers feed the state.
- Failure (stage 1): an unknown entry key, an unevaluable expression or an unstable state gives an `error` issue without throwing; `roll` allocation without the six entered results stays incomplete and no value is generated.
- Nominal (stage 2): a counter over two fields gives `keys`, `distinct` and `of`; a child with `level` 2 is attached only from parent level 2 and a grant with `level` 3 is offered on the page where the parent reaches level 3; a collection builds sheet-shaped objects from attached entries and from a state list.
- Edge (stage 2): `max` keeps 3 over a later 2; `self.field` tells a first class from a class taken as multiclass; option `values` are evaluated even when they read a field of a later page.
- Failure (stage 2): a second class whose entry `values` prerequisites are not met, or a third class, fails the `validation` written with a counter and entry values.
- Failure (stage 2): an entry `values` name that is not an identifier or an expression with an unknown operator, a duplicated `levels` type, an attachment with the same child and parent type, a counter on an unknown or non-select field, a collection with both or neither `types` and `path`, an invalid `item` path or unknown variable, or a counter/collection id that is duplicated or a generic state key is rejected on write; a seed declaring an entry type it does not contain fails its check.
- Nominal (stage 3): a level-1 Hill Dwarf Fighter (standard array, Soldier) projects race and subrace labels in `fr`, CON +2 / WIS +1, saving throws STR/CON, the two chosen skills at 2, proficiency bonus 2, hit points 10 + CON modifier + 1, `class[]` = Fighter level 1 hit die 10, its level-1 features in `abilities[]` (Second Wind with 1 use reset on a short rest, no level-2 feature), the longbow of its pack as a DEX attack, its equipment as text and 0 XP.
- Edge (stage 3): a level-5 Fighter offers the subclass grant (with the Battle Master level-3 grants) on page 3 and the ASI grant on page 4, and projects its subclass and 6,500 XP; the same ASI taken at levels 4 and 6 offers its ability choice twice; a Fighter 4 / Rogue 1 gets only the multiclass proficiencies and skill of the rogue; in `levelUp` mode the saved creation is replayed and only the new level page is shown.
- Nominal (stage 4): a level-3 High Elf Wizard gets one wizard block (INT, save DC 8 + proficiency + INT modifier, its chosen cantrips and spells, slots 4/2 only on levels 1 and 2 that hold a spell) and an innate block with the racial cantrip; prepared casters (cleric) get `max(1, modifier + level)` spells to choose as a suggestion.
- Edge (stage 4): a Paladin 2 / Sorcerer 3 (caster level 4) gets the multiclass slots on the first block only; a Warlock 2 / Sorcerer 1 keeps its pact slots on the warlock block and the sorcerer its own table; a Fighter 3 Eldritch Knight gets a fighter block with INT and 2 level-1 slots.
- Failure (stage 4): a spell level without chosen spell gets no slot entry; `spellGroup` on another field type, or a ruleset `data` that is not an object, is rejected on write.
- Failure (stage 3): a third class is refused (not offered on the level pages); a second class without 13 in its primary ability raises no issue (decision 2026-12-10); the seed check fails on a `state.*` root nobody produces, on a `state.page.*` / `state.labels.*` path no effect produces, or on a `repeat.*` value other than `repeat.index`.

### Seed `dnd5e-2014`
- One ruleset `dnd5e-2014` (`gameSystem: DND_5E`, version 20 since the equipment packs of 2026-12-01; earlier versions 1 to 4 (before the engine migration, without grant labels, without grant descriptions and step cards, with identical equipment grant labels) may exist in development databases) with its entries, stored as JSON files in `services/adventure/api/src/seeder/rulesets/dnd5e-2014/` (`ruleset.json` plus one file per entry type) and imported with status `published`. Every text is written in `en`, `fr` and `es`, with full descriptions.
- **Catalog**: the D&D 5e 2014 races and subraces; the 13 classes offered by Chariot (`Artificer` included) with their subclasses and class features from level 1 to 20; backgrounds; feats; the equipment packs of each class; reference entries for skills, languages, tools, weapons and armors.
- **Creation flow** (in order, decision 2026-11-30 replacing Race → Class → Ability scores → Background…): **Choices** (race, class and target level, background, with the identity choices they offer: subrace, level-1 subclass, draconic ancestry) → **Overview** (« Aperçu de ton personnage », breadcrumb « Aperçu », decision 2026-11-30 renaming « Récap » to avoid the confusion with the final Summary: read-only overview of race, class and background: features and traits, bonuses, proficiencies) → **Ability scores** → **Skills** → **Tools and languages** → **Class options** (fighting style, favored enemy, favored terrain, maneuvers…, only when there is one) → Equipment → Spells (level-1 spells only, shown only when there is at least one spell to choose, with the racial and feat spells) → level pages (levels 2 to the target level, `repeat`, also the `levelUp` mode pages) → Details (photo, name, alignment, personality, appearance; the `avatar` field opens the « Identité » card, beside the name fields like the sheet edit card) → Summary. The player picks a target level (1–20, default 1). Decision 2026-12-10 (ticket #1537, replacing the level pages right after Ability scores): every level-1 choice comes before the level pages, so a beginner builds the level-1 character first, then levels it up; the level pages then work as in `levelUp` mode.
- **Grouped choices** (decision 2026-11-30): a grant is no longer shown on the page of its owner but on the page of its kind. A `grantedChoices` field may read several select fields (`fromFields`) and keep only the grants whose options are of given entry types (`config.optionTypes`); a field without `optionTypes` takes the grants not offered by an earlier page. `config.minGrantLevel` (JSON Logic) skips the grants of a lower explicit level: the level pages use 2 in creation (the level-1 grants of a class taken on a level page go to the thematic pages) and 0 in `levelUp` mode. A step with `hideWhenEmpty` is not shown when there is nothing to choose on it: its `grantedChoices` fields offer nothing and its other fields only display (skills list, overview, summary) (decision 2026-11-30: a page without choice is not shown; D&D 5e: Skills, Tools and languages, Class options). `config.excludeOptionTypes` (JSON Logic giving a list of entry types) skips the grants whose options are of these types, so a later thematic page offers them (decision 2026-12-01). A grant is offered on one page only. In the D&D 5e seed: subrace, subclass, draconic ancestry on Choices; ability choices (half-elf, variant human) on Ability scores; skill choices (class, race, feat, expertise) on Skills; tool and language choices on Tools and languages; every other race, class and background choice on Class options. Level pages keep every choice of their level, in creation as in `levelUp` mode (decision 2026-12-10, replacing the skill exclusion of 2026-12-01, now pointless since the Skills page comes first): the skill choices gained at level 2 or above (Bard and Rogue Expertise at 3, 6, 10, a feat such as Skilled) are on their level page, the class skills being already known; a class taken for the first time on a level page (multiclass) offers its level-1 grants (multiclass skill, tools) on that level page, since the thematic pages only read the race, the starting class and the background.
- **Ability scores page**: the allocation table keeps its base / bonus / total columns, the bonus column being titled « Bonus de race » (decision 2026-11-30: no source list under the ability names). The bonus is always shown, even before a base score is entered: it is read from the state path named by the allocation field `config.bonusPath` (D&D 5e: `abilityBonuses`), else total − base. The ability choice cards (half-elf, variant human: « Caractéristiques (+1 chacune) ») come first, above the allocation table (decision 2026-11-30).
- **Breakdowns**: ruleset `breakdowns[]` (`{ id, path }`) make the engine record which selected entry or grant choice wrote under `path` (skills, proficiencies, languages): they feed the sources of the Skills page and the « Déjà acquis » locks. A grant choice is labelled by its owner and the grant label, or by its owner and the level page (« +2 à une caractéristique · Niveau 4 »).
- **Skills page**: every skill of the catalog (entry type from the field config, never a list in the client) as a sheet row (icon, label, mastery pastille) with its sources on the same line as the label (muted, truncated, full text as title) so every row keeps the same height; above them the skill choice grants (counters, pastilles); a skill already acquired from another source is locked in the choice cards. Read-only recap (decision 2026-12-06, the list looked editable): titled « Récapitulatif de tes compétences » with « Lecture seule : tes choix se font dans les cartes ci-dessus. » under the title (field `help`); a skill not mastered shows its icon and name muted and the **empty sheet pastille**, like every unmastered skill of the app (decision 2026-12-07, replacing the hidden pastille of 2026-12-06: consistency with the sheet wins; the read-only sentence and the absence of hover, pointer and focus keep it from reading as a radio button), read « non maîtrisée » by screen readers; a mastered skill shows its name, its sources and its blue pastille (mastery level read); no row has a hover, a pointer cursor or a focus stop other than its skill help button (FR-character-field-help, decision 2026-12-09).
- **Expertise** (decision 2026-12-01): the Bard (levels 3 and 10) and Rogue (levels 1 and 6) Expertise grants only offer skills the character already masters (proficiency, from any source: class, race, background, feat, a choice made earlier on the page); a skill not mastered is not offered. Thieves' tools, listed by the Rogue grants, are a tool and not a skill entry, so they are not offered (expertise on tools is not handled by the builder). Grants that give proficiency and expertise together (Knowledge Domain, « Bénédictions du savoir ») are unchanged.
- **Equipment page** (decision 2026-12-01): the « Pack d'équipement de classe » field offers, for the starting class, « Pack A » (the first option of every equipment line), « Pack B » (the second option) and « Choix manuel » (every line as a choice card, the third options included), in that order, « Pack A » being the default suggestion. Packs A and B are `equipment-pack` entries whose lines are `give` grants; their contents are listed under the option label (`config.optionHint` on a translated `data.contents`, « Cotte de mailles · Une arme de guerre et un bouclier · … »), a line with one option being in both packs. The sub-choices of a given item stay choice cards (e.g. which martial weapon). Changing pack drops the line choices of the previous one (« answer-dropped »). **Weapon choices** (decision 2026-12-05, a beginner cannot compare weapons from their names): each weapon option card shows, under its name, its damage and attack computed for the character as the sheet attack does (same ability: DEX for a ranged weapon, the better of STR and DEX for a finesse weapon, STR otherwise; damage bonus = that modifier, shown only when non-zero; attack bonus = proficiency bonus + that modifier), e.g. « 1d8 + 3 · Tranchant · +5 au toucher »; a versatile weapon adds its two-handed damage (« 1d8 + 3 · 1d10 + 3 à deux mains · … »); a weapon without damage (net) shows no line; without ability scores yet, modifiers are those of a score of 10. Its details popover (« ? ») lists its damage, damage type, kind (melee / ranged) and properties, translated (« Finesse, Légère, Lancer (6 m/18 m) »), ranges in the user's distance unit (FR-distance-unit-conversion); weight is not shown (no weight unit conversion). Engine primitive: a select or `grantedChoices` field may declare `config.optionSummaries[]` `{ types?, values?, texts[] }`: for an option of these types, the `values` (JSON Logic, evaluated in order with `option` and the previous values as `values`) feed the first `texts[]` item whose `when` passes (translated text with `{var:path}` and `{label:path}` tokens, the latter giving the catalog label of the key found at that path); the result is the option summary line. Validated on write (expressions with the `values` root, translated texts).
- **Tools and languages page** (« Outils et langues », decision 2026-11-30: no « Déjà acquis » card): the tool and language choice grants grouped, the known ones locked (« Déjà acquis : … »); the page is hidden when there is nothing to choose.
- **Overview** page (« Aperçu »): the `entryOverview` field reads the race, class and background fields (`fromFields`), one block per chosen entry (subrace with its race), each with its facts shown in `overview` and its « Capacités et traits » up to the target level (`config.level`).
- **Ability scores**: methods point buy (27 points, scores 8–15 before racial bonuses), standard array (15, 14, 13, 12, 10, 8) and dice roll; the result stays editable.
- **No virtual dice**: Chariot never rolls dice. Whenever a rule asks for a roll (4d6-drop-lowest ability scores, hit points at level-up, starting gold), the player rolls physical dice and **enters the result**; the builder only explains the roll to make and, when relevant, suggests the fixed alternative (e.g. average hit points).
- **Level-up**: hit points (level 1: max hit die + CON modifier; next levels: the player chooses, the average `die / 2 + 1 + CON` is suggested), new class features, subclass at the level defined by the class, Ability Score Improvement at the class levels (+2 to one score, +1 to two scores, or a feat), new spells. **Ability choices of a level page** (decision 2026-12-05, to choose an improvement knowing the current scores): each ability option card of the level choices (ASI +2 / +1 +1, a feat raising an ability of your choice) shows under its name the score before this level page and its modifier, « 14 (+2) » (score from the base scores and every bonus of the previous pages, never from later level pages; modifier as on the sheet and the Ability scores page); a chosen card also shows the score and modifier with this page's choices, « 14 (+2) → 16 (+3) », the arrow read « passe à » by screen readers. The race ability choices (half-elf, on the Ability scores page) show nothing: the scores table beside them already shows totals and modifiers. Engine primitives for `config.optionSummaries`: `option.chosen` (the option is chosen in this field or grant) and the `before` root (formulas as they were before the page).
- **Level gains** (decision 2026-12-01): every level page starts with the class taking the level (`levelClass`), then its choices (subclass, ASI, spells… and the sub-choices they unlock), and ends with a `levelGains` field reading them (decision 2026-12-08: every choice first, the summary last; the class is pre-filled, so the gains of the offered class show at once and follow any change), with the progression facts « Bonus de maîtrise » (`bonus`, shown only when it rises: levels 5, 9, 13, 17), « Dé de vie » (`die`, the hit die of the class gaining the level) and « Niveau de sort maximal » (`value`, only when the class reaches a new spell level). Values that scale without a new feature (sneak attack dice, rages, ki points…) are not in the catalog and are not shown (later stage: class progression tables).
- **Choices page order** (decision 2026-12-05): Race, then right under it the race choices (subrace, draconic ancestry: `raceChoices`, a `grantedChoices` field on `race`), then « Classes et niveaux », Background and the other choices they give (subclass, dragon ancestor: `identityChoices`). A race without such a choice shows no empty card; changing the race drops its subrace choice (warning, see Edge lot A).
- **Multiclass in creation** (decision 2026-11-30, replacing the single class of the Choices page):
  - Choices page, one « Classes et niveaux » card (decision 2026-12-01, replacing the « Classe et niveau » card and the optional « Deuxième classe » card): every class as a **checkbox** option card, each showing its **recommended abilities** under its label (« Caractéristique conseillée : Dextérité », « Caractéristiques conseillées : Force ou Dextérité », translated `data.recommendedAbilities`, from its primary abilities), shown whether the class is checked or not (decision 2026-12-05, replacing the multiclass prerequisite on the card: a class never requires a score, the PHB prerequisite only matters for a second class and is a warning on the Ability scores and level pages), at most two checked (once two are checked the others are disabled, unchecking stays possible). The **first class checked is the starting class** (said by the card description, no badge, decision 2026-12-01); under the list, **on one row**: the number of levels of each checked class, labelled with the class name, starting class first (1–20 for the starting class, starts at 1, 1–19 for the second, no suggestion line), then the computed total level. Unchecking the starting class makes the second class (with its levels) the starting class. The character level is computed (« Niveau total : 5 », at most 20, error beyond) and drives the level pages, which never go beyond level 20 even while the total is in error (decision 2026-12-01).
  - The second class chosen on Choices is a plan: its effects only apply through the levels taken in it on the level pages (no double application); the Overview shows a block for it, with its features up to its own number of levels (`entryOverview` `config.levelByField`: a level expression per source field, the starting class using its own levels).
  - Level pages: the class of each level is pre-filled in order (the starting class levels, then the second class levels) and stays editable. Offered classes (decision 2026-12-01): with two classes already taken or planned, **only those two**; with a single class, that class (to raise it) and every other class (to add it). **« Multiclasser à ce niveau »** (decision 2026-12-06, replacing every other class selectable by default: a beginner must not add a class by mistake): with a single class and no second class planned on Choices, the level page shows above the class list a checkbox « Multiclasser à ce niveau », unchecked by default; unchecked, every other class stays listed but **disabled**, its card saying why (« Coche « Multiclasser à ce niveau » pour prendre une autre classe », read by screen readers), only the current class can take the level; checked, the other classes become selectable (with their multiclass advice warning below). Unchecking after choosing another class gives the level back to the current class (the other class answer and its page choices are dropped with the usual « answer-dropped » warnings). The checkbox is not shown when two classes are taken or planned; it is a page answer (one per level page), never in the summary. Every offered class shows its recommended abilities, like the Choices page (« Caractéristique conseillée : Sagesse »). A new class whose **own** multiclass prerequisite is not met stays selectable and its card keeps the same recommended abilities hint as every other class. No multiclass prerequisite is ever shown, on the card or on the field (decision 2026-12-10, ticket #1537, replacing the field warning « Druide : 13 en Sagesse conseillé pour multiclasser » of 2026-12-08): the recommended abilities are the only guidance.
  - Ability scores page: no multiclass prerequisite warning (decision 2026-12-10, ticket #1537, replacing the warning of 2026-12-01 naming each class): the PHB prerequisites are neither enforced nor reminded by the builder.
  - Data: each class entry carries its prerequisite advice (translated `data.multiclassPrerequisite`, « 13 en Dextérité conseillé pour multiclasser », never « Nécessite ») and its recommended abilities text (translated `data.recommendedAbilities`, the `optionHint` of the class field); engine and API primitives: a step card `selectSlots` (ordered slots `{ select, fields }`: the slot selects, which share the options of the first one, are shown as one checkbox list filled in slot order; the fields of each filled slot, labelled with the chosen option, share one row with the other card fields; unchecking shifts the next slots' answers up), a select whose choice applies no effect (`config.noEffects`), options shown disabled instead of hidden (`optionsEnabled`, with `config.disabledReason`, a data path of the option giving the text; with `config.optionsEnabledSeverity: "warning"` they stay selectable, the reason shown as a warning, and choosing one raises a warning), a field `validationMessage` (translated) and `config.validationSeverity: "warning"` (a failed `validation` warns instead of blocking). Decision 2026-12-06: a `checkbox` field type (boolean answer, `default` false unless declared, a real labelled checkbox, never in the summary) and select options locked by `config.selectableWhen` (JSON Logic with `option`; a failing option is disabled whatever `optionsEnabledSeverity`, its reason the translated `config.unselectableReason`).
  - Level-up of an existing character from its sheet stays out of the UI for now.
- **Multiclass**: at most two classes (FR-character-general-bento-layout); the PHB asks 13 in the primary abilities of both classes for a second class: the builder neither warns nor blocks (decision 2026-12-10, replacing the warning of 2026-12-01). The starting class has no prerequisite.
- **Level-page spells** (decision 2026-12-01): a spell choice (new spells, new cantrips, feat spells) is shown on a level page only when it has at least one spell to choose (never « 0 / 0 »); same on the Spells page, which is not shown at all when none of its spell choices has a spell to choose (decision 2026-12-10, ticket #1537: a Paladin or Ranger 1 has spellcasting but nothing to pick at level 1, so no empty Spells page).
  - Tests: Nominal: a Wizard 1 sees the Spells page with cantrips and spells. Edge: a Paladin 1 and a Ranger 1 have no Spells page; a Paladin 2 gets its spells on the Niveau 2 page, all of them new (a level without spell slot prepares no spell: Charisme 14 gives 3 spells, not 3 − 1). Failure: a Fighter 1 (no spellcasting) has no Spells page.
- **Projection to the Player sheet** (FR-character-universal-fields, FR-character-general-bento-layout):
  - race, subrace, background (`profile.history`), subclass, languages and proficiencies (`armors`, `weapons`, `tools`) are written as **labels in the user's locale** at creation time, like the rest of the sheet;
  - class name, level, hit die and remaining hit dice go to `class[]`; global level and minimum XP to `progression`;
  - ability scores, saving throw proficiencies (`masteriesAbility`), skill masteries (`masteries`: 1 half, 2 proficient, 3 expertise), proficiency bonus, passive perception, speeds, size and senses go to `stats`;
  - racial traits, class and subclass features and feats go to `abilities[]` with their description and, when limited, their counter and short/long rest reset;
  - the chosen equipment pack is written to `treasure.equipment`, its weapons are suggested as attack `actions[]`;
  - spellcasting classes get a `spellcasting[]` entry (class, ability, save DC, attack bonus, slots by level) holding the chosen spells (engine stage 4);
  - player alignments only (no « Unaligned » nor « Any … »).

### Seed import
- The command `npm run ruleset:import` (adventure service) loads every seed folder of `src/seeder/rulesets/` into `rulesets` and `ruleset_entries`. Options: `--key=<key>` to import one ruleset, `--dry-run` to validate without writing.
- The seed JSON files are build assets (`nest-cli.json`), so the command also runs in the integration and production images, which hold only `dist/` (no npm, no ts-node): the image puts the `ruleset-import` command on its `PATH` (`docker exec <adventure-container> ruleset-import [--dry-run] [--key=<key>]`, no repository checkout needed); from a repository checkout, `make ruleset-import ENV=<dev|integ|prod> [ARGS="--dry-run"]`. It is run after each deployment that changes a seed.
- Before writing, the seed is checked with the same DTO and integrity rules as the admin API (plus parents and grant targets); an invalid seed writes nothing and the command exits with an error.
- Each imported ruleset stores a content hash. For a seed (`key`, `version`):
  - not in the database: it is created, its entries inserted, then it is published and the previously published version of the key is archived;
  - already in the database with the same content: nothing is written (idempotent);
  - already in the database with a different content: the import fails, asking to raise `version` in the seed (a published version is never modified);
  - a higher version of the key already exists: the import fails (no downgrade).
- If a write fails midway, the draft and its entries are removed so no partial ruleset remains.
- Integration and production imports are run manually; no deployment hook runs it automatically.

**Prohibitions**:
- Hardcoding races, classes, features or builder steps in the services or clients.
- Storing executable code in a ruleset or an entry.
- Modifying a `published` ruleset or its entries in place.
- Exposing `draft` or `archived` rulesets to non-admin users.
- Allowing non-admin users to write rulesets or entries.

**Tests**:
- Nominal: an admin creates a draft ruleset with one step and one field, adds a `race` entry with an effect and a grant, publishes it; an authenticated user reads it by `key` and lists its `race` entries.
- Nominal: a new version is created from a published ruleset as a draft; the published version stays unchanged and still served.
- Edge: two drafts of the same `key`; publishing the second archives the first published version so only one stays `published`.
- Edge: entries list filtered by `type` + `parentKey` returns only the matching subraces; pagination respects the limit.
- Edge: translated labels with only `en` are accepted; with every supported locale are accepted.
- Failure: translated labels without `en`, or with an unknown locale key (e.g. `de`), are rejected.
- Failure: a non-admin user calling a write endpoint gets 403.
- Failure: a non-admin user reading a draft ruleset gets 404.
- Failure: updating a published ruleset or one of its entries is rejected.
- Failure: invalid JSON Logic, unknown operator, duplicate step/field id, unresolved field reference or unresolved `parentKey` is rejected by validation.
- Failure: duplicate (`key`, `version`) or duplicate (`rulesetId`, `type`, `key`) is rejected.
- Failure: a formula cycle, a reserved id used as field id, or a missing type-specific config is rejected.
- Nominal (seed): the `dnd5e-2014` files import as one published ruleset; every expression and reference passes the integrity checks; the 13 Chariot classes are present.
- Edge (seed): a level-5 Fighter creation goes through the level-up pages 2–5 (subclass at 3, ASI at 4); a second class without 13 in its primary ability is refused.
- Edge: a suggested value (hit points, passive perception) changed by the player is kept; a non-`locked` computed field is editable.
- Edge: a spell can be added from the Codex or manually in the same `spellSelect` field.
- Edge: the dice-roll method only asks for the six results rolled by the player; no value is generated by the application.
- Nominal (import): an empty database gets the current `dnd5e-2014` version published with all its entries; a database holding an older version gets the current one published and the older one archived.
- Edge (import): a second run with the same seed writes nothing; `--dry-run` validates without writing; a seed with a higher version publishes it and archives the previous one.
- Failure (import): same version with a different content, a higher version already in the database, or an invalid seed fails without writing; a failed entry insertion removes the draft.

**References**:
- `services/adventure/api/src/common/constants/game-system.constant.ts`
- `services/adventure/api/src/common/decorators/is-admin.decorator.ts`
- `services/web/client/src/i18n/request.ts` (supported locales)
- `services/adventure/api/src/resources/ruleset/` (module, schemas, DTOs, services, controller)
- `services/adventure/api/src/resources/ruleset/validation/` (JSON Logic analysis, integrity checks)
- `services/adventure/api/src/seeder/rulesets/dnd5e-2014/` (seed files and engine conventions README)
- `services/adventure/api/src/seeder/rulesets/dnd5e-2014.seed.spec.ts` (seed integrity tests)
- `services/adventure/api/src/seeder/rulesets/import-rulesets.ts`, `ruleset-import.service.ts`, `ruleset-seed.loader.ts` (import command)
- `services/web/client/src/lib/rulesetEngine/` (generic builder evaluation engine)
- `services/web/client/src/components/characterBuilder/fields/LevelGainsField.tsx` (level gains card)
- `services/web/client/src/components/characterBuilder/`, `src/hooks/useCharacterBuilder.ts`, `src/lib/characterBuilder/`, `src/services/RulesetService.ts` (web builder UI)
- `services/web/client/src/app/[locale]/characters/new/builder/page.tsx`, `src/app/[locale]/campaigns/[idCampaign]/groups/[idGroup]/characters/new/builder/page.tsx` (builder routes)
- `services/web/client/src/components/character/tabContents/magic/CodexSpellSearchDialog.tsx` (`initialClasses` / `initialLevel` pre-filters), `.../magic/form/SpellEditForm.tsx` (manual spell fields)
- `services/web/client/src/lib/__tests__/rulesetEngine.test.ts`, `rulesetEngineEffects.test.ts`, `rulesetEngineDeclarations.test.ts`, `rulesetEngineFixture.ts` (engine tests on a synthetic ruleset), `rulesetEngineDnd5eSeed.test.ts` (engine on the real seed)

---

## FR-security-internal-routes: Internal Service-to-Service Routes Restricted to the Internal Network

**Rule**: Routes reserved for service-to-service calls (any path containing an `internal` segment, protected by `InternalGuard` and the `x-internal-service-secret` header) MUST only be reachable from the internal network. The public gateway is a second line of defence on top of the inter-service secret: it never exposes these routes and never relays the secret header.

**Context**: internal routes exist on **adventure only**, which has no public Traefik router. Every backend (payment, media, session) reaches it directly through their internal URLs (`ADVENTURE_SERVICE_URL`, `ADVENTURE_INTERNAL_URL`, …), never through the gateway. The gateway proxied `/api/*`, `/payment/*`, `/session/*`, `/api/media/*` verbatim, so `/api/user/internal/tokens` was reachable from the Internet and protected by the secret alone.

**Requirements**:

### Gateway
- The gateway MUST answer `404 Not Found` (without contacting any backend) to any request whose path contains a segment equal to `internal`, whatever the HTTP method and the proxied prefix.
- The segment check MUST be performed on the path only (query string ignored), after percent-decoding each segment, case-insensitively (`/api/user/INTERNAL/tokens`, `/api/user/%69nternal/tokens` are blocked). A segment that merely contains the word (`/api/internals`, `/api/international`) is not blocked.
- The gateway MUST strip the `x-internal-service-secret` request header before forwarding any request to a backend.

### Services exposed directly by Traefik
- payment and session are published on their own public hosts (`PAYMENT_HOST`, `SESSION_HOST`), bypassing the gateway. They MUST NOT expose any `internal` route (decision 2026-12-02: the unused `POST /payments/internal/complete` was removed; payments are recorded by the Stripe webhook flow only).
- A new service-to-service route MUST live on a service without a public router, or the exposure MUST be closed at the Traefik level first.

### InternalGuard (adventure)
- The guard MUST compare the received secret with `INTERNAL_SERVICE_SECRET` in constant time (`crypto.timingSafeEqual` on equal-length digests), never with `===` / `!==`.
- The guard MUST reject with `403` when the expected secret is not configured (empty), when the header is missing, is not a single string (repeated header), or does not match.

### Internal token credit (`POST /user/internal/tokens`, adventure)
- The body MUST be validated by a DTO: `userId` required non-empty string; `amount` required integer, strictly positive. No upper bound is enforced (decision 2026-12-02): the amount is computed by the payment service from Stripe data.
- Unknown body properties MUST be stripped; an invalid body MUST be rejected with `400` before any balance change.
- The ledger behaviour (balance + history entry) stays owned by FR-user-balance-history.

**Prohibitions**:
- Proxying any `internal` path through the gateway.
- Forwarding a client-supplied `x-internal-service-secret` header to a backend.
- Comparing the inter-service secret with a non-constant-time comparison.
- Crediting tokens with a missing user or a zero / negative / decimal / non-numeric amount.

**Tests**:
- Gateway nominal: `GET /api/user/me` is still forwarded; `x-internal-service-secret` is absent from the forwarded headers while other headers (authorization, user-agent) are kept.
- Payment: `POST /payments/internal/complete` no longer exists (404); no controller of payment or session declares an `internal` route.
- Gateway edge: `/api/user/internal/tokens`, `/payment/payments/internal/complete`, `/api/characters/internal/x/owner`, `/session/internal/x`, uppercase and percent-encoded variants → 404 and the backend is never called; `/api/internals` and `?q=internal` are not blocked.
- Guard nominal: matching secret → allowed.
- Guard failure: missing header, wrong secret, secret of a different length, array header, unconfigured secret → 403.
- Token credit nominal: valid `{ userId, amount: 10 }` → tokens credited.
- Token credit failure: missing `userId`, `amount` 0, negative, decimal, string → 400, `addTokens` not called.

**References**:
- `services/gateway/api/src/proxy/proxy.controller.ts`
- `services/gateway/api/src/proxy/proxy.service.ts`
- `services/adventure/api/src/common/guards/internal.guard.ts`
- `services/payment/api/src/resources/payment/payment.controller.ts`
- `services/adventure/api/src/resources/user/user.controller.ts`
- `docs/functional-rules.md` — FR-user-balance-history, FR-stripe-checkout, FR-media-service, FR-user-public-profile-read-access

---

## FR-character-level-up-draft: Level-Up Draft Prepared With the Builder

**Rule**: The owner of a player character MUST be able to prepare the next level with the builder in `levelUp` mode as a **draft** that changes nothing on the sheet, and MUST apply it only when they choose; applying adds the gains of that level to the current sheet without overwriting what was edited by hand.

**Scope**:
- Delivers the level-up mode of the web builder and the storing of builder choices on `Player`, both left out by **FR-ruleset-character-builder** (engine `levelUp` mode, « Builder engine »).
- Manual editing of the sheet (**FR-character-detail-view**) is unchanged and stays immediate; there is no manual draft (decision 2026-12-08).
- Re-running the whole creation builder on an existing character is out of scope (decision 2026-12-08).
- Out of scope (later): undoing an applied level, XP tracking and thresholds, GM milestone leveling, GM approval, rebuilding the choices of previous levels (subclass, feats, ASI) for a character without stored answers.
- Player characters only; NPCs have no level-up entry.

### Stored builder choices
- Creating a character with the builder (« Continue », **FR-ruleset-character-builder** « End of the builder ») MUST store on the `Player`, next to `rulesetId`, the builder answers and the level they cover.
- Applying a level-up MUST replace them with the answers of the new level, so the next level-up replays the full history.
- These answers are only builder input: editing the sheet by hand never changes them, and the sheet stays the source of truth for displayed values.
- The answers are not returned with the character (sheet reads, session payloads, PDF export): only the owner reads them, with the draft. The sheet exposes only the level they cover (`builderLevel`).
- Duplicating a character (**FR-character-duplicate**) copies the stored answers, never the draft; when the answers cannot be read (not the owner), the copy has none.

### Entry point (split button)
- In read mode, the sheet footer « Modifier » button becomes a split button (`components/ui/button-group.tsx`, docs/design.md §5.4): the main part keeps the current behavior; an arrow part opens a menu.
- The arrow part is shown only to the character owner, for a Player; a GM editing a foreign sheet (`canEditAsGm`) keeps the single « Modifier » button.
- Menu items:
  - without draft: « Préparer le niveau {n+1} » (opens the builder in `levelUp` mode);
  - with draft: « Modifier le niveau {n+1} » (reopens the draft in the builder; renamed from « Reprendre », decision 2026-12-08), « Valider le niveau {n+1} » (opens the preview), « Supprimer le brouillon » (destructive, `ConfirmDialog`).
- Each menu item has a leading icon: prepare = rising arrow, resume = pen, validate = check, delete = bin. The arrow points up while the menu is closed (the menu opens above the footer bar) and down while it is shown (decision 2026-12-08).
- When a draft exists, the arrow part shows no visual indicator (decision 2026-12-08); only its accessible name says so (« Plus d'options de modification, brouillon du niveau {n+1} prêt »), the menu items showing the draft once opened.
- The menu offers the global level of the sheet + 1. The level-up items are disabled, with a visible reason in the menu, while the status loads or fails.
- At the maximum level of the ruleset (20), no level-up is offered: no level-up item at all, not even disabled; only a leftover draft can still be deleted, and without one the arrow part is not shown (decision 2026-12-08).
- A character without stored answers, or whose level was edited by hand since, can level up too (decision 2026-12-08, replacing « Personnage créé sans l'assistant » / « Niveau modifié à la main »): see « Character without stored answers ».

### Character without stored answers
- When the character has no stored answers, or its level differs from the level they cover, the builder rebuilds base answers **from the sheet** through the `data.sheetImport` declaration of the ruleset (data, no game rule in code):
  - `fields[]`: `{ field, from, types?, dataKey?, required? }`: the sheet value at `from` (e.g. `profile.race`, `class.0.name`, `class.0.level`) becomes the answer of `field`; with `types` it is matched against the catalog entries of these types by key, label in any locale or `data[dataKey]` (case and spaces ignored); without `types` it is taken as a number;
  - `abilities`: `{ field, from, method }`: the sheet scores at `from` become the base scores of the `abilityAllocation` field, minus the bonuses the ruleset adds (racial…), so the projected scores equal the sheet.
- Choices of previous levels (subclass, feats, ASI, skills) are not rebuilt: the sheet already holds them and the gains are computed against it.
- Only the fields declared `required` block (in `dnd5e-2014`: the classes and their levels, decision 2026-12-08): a required sheet value that matches no entry (homebrew class) makes the level-up unavailable in the builder with « {value} n'existe pas dans les règles de création » and a link back to the sheet.
- Any other unmatched value (homebrew race, sub-race, background, subclass) is **ignored**: its field is left unanswered and the level-up goes on with the gains of the class; gains that depend on an ignored value (racial or subclass features of the new level) are not offered.
- Whenever the base comes from the sheet, the builder (and the menu preview) shows an information notice: the character was created without the builder or edited with data Chariot does not handle, so some values of the new level may be uncertain and should be checked on the sheet; ignored values are listed when there are any, each with what it is, named after the catalog type of its field (« Non reconnus par les règles, ignorés : Race : Forgelier ; Historique : Idiot du village »).
- The draft stores the base answers it was built on, so preview and validation use the same base even after hand edits. Once validated, the merged answers and the new level are stored: the character then levels up like a builder character.

### Builder in level-up mode
- Routes: `/characters/{id}/level-up` in Player space, `/campaigns/{id}/groups/{idGroup}/characters/{characterId}/level-up` in a group.
- It runs the engine on the character `rulesetId` with `mode: levelUp`, `currentLevel` = the level covered by the stored answers and the stored answers, so only the pages of the next level are shown (class gaining the level, its choices, hit points entered by the player, no virtual dice). Target level is limited to `currentLevel + 1`.
- The summary offers « Enregistrer le brouillon » (stores the draft, back to the sheet) and « Valider le niveau {n+1} ». On a phone the footer stays on one line: « Annuler », « Précédent » and « Enregistrer le brouillon » are icon-only (cross, arrow, draft = the pen-on-file icon of « Modifier le niveau », for consistency; their labels kept as accessible names) and « Valider le niveau {n+1} » keeps its label (decision 2026-12-08). In the builder the summary is the recap, so validating opens a **simple confirmation without recap** (« Valider le niveau {n+1} ? La fiche sera mise à jour. »), then stores the draft and applies it at once, and goes back to the sheet with a success message; on failure the builder stays open with the error, the draft being saved (decision 2026-12-08). « Cancel » keeps the previous draft if any.
- Pages, breadcrumb, fields, validation and accessibility are those of **FR-ruleset-character-builder** « Web builder UI ».

### Draft
- At most one draft per character, for the next level only, stored server-side (available on every device of the owner): answers of the new level, its base level, the ruleset version it was built on.
- The draft MUST NOT change the sheet, and MUST NOT be returned to anyone but the owner: not to the GM, not in session payloads or sheet sync (**FR-session-combat-sync**), not in the PDF export (**FR-character-sheet-pdf-export**), not used by a long rest (**FR-character-long-rest**).
- Editing the sheet by hand keeps the draft valid while the level is unchanged.
- The draft is **stale** when the character level changed since it was built; a stale draft can be neither resumed nor applied, only deleted (decision 2026-12-08).
- « Valider le niveau » from the menu (an existing draft) opens the detailed preview below.
- When the published ruleset changed and the draft no longer fills the level pages, the preview does not apply it and offers « Modifier le niveau » instead; the builder replays its answers on the current ruleset, dropped answers being signalled like in creation.

### Applying
- « Valider le niveau {n+1} » opens a preview dialog listing what will change on the sheet (level and class level, hit points max and current, proficiency bonus, hit dice, ability scores, new features, proficiencies and spells), each as « before → after » or « + added ».
- Applying computes the gains as the difference between the projection of the stored answers and the projection with the draft, and adds them to the current sheet:
  - numeric values are incremented (hit points max and current hit points by the hit points gained, class level and `progression.level` by 1, hit dice);
  - values replaced by the level (proficiency bonus, an ability score raised by an ASI) are written only when the sheet still holds the value the projection expected before the level; otherwise the preview flags the field and keeps the hand-edited value;
  - added entries (features, proficiencies, spells) are appended, never duplicated (same name already on the sheet is skipped and flagged);
  - nothing that is not part of the gains is changed.
- Sheet update, stored answers update and draft removal MUST happen in one save: on failure the sheet, the answers and the draft are unchanged and an error is shown with retry.
- During a session, the applied sheet is synchronized like any sheet save (**FR-session-combat-sync**); the draft itself never is.

**Prohibitions**:
- MUST NOT write the projected sheet as absolute values over the current sheet.
- MUST NOT roll dice for the player.
- MUST NOT apply a stale draft or a draft of a level other than `currentLevel + 1`.

**Tests**:
- Nominal: a level-4 Fighter created with the builder prepares level 5 from the arrow menu, saves the draft; the sheet still shows level 4; « Valider le niveau 5 » previews and applies: level 5, class level 5, hit points max and current increased by the entered value, Extra Attack added; the draft is gone and the menu offers « Préparer le niveau 6 ».
- Nominal (draft on another device): the draft saved on one browser is offered as « Modifier le niveau 5 » on another.
- Edge (hand edits): the player renamed a feature and set a homebrew hit point maximum after creation; applying adds the gained hit points to the homebrew value and keeps the renamed feature.
- Edge (ASI conflict): the sheet DEX was edited by hand to a value the projection did not expect; the preview flags DEX and applying keeps the hand-edited value.
- Edge (stale): the player changes the level by hand while a draft exists; « Modifier le niveau » and « Valider le niveau » are disabled with « Brouillon périmé », « Supprimer le brouillon » stays available; applying is refused by the API (conflict) and changes nothing.
- Nominal (without stored answers): a level-3 Hill Dwarf Fighter created by hand prepares level 4: the builder rebuilds race, class, level and scores from the sheet and shows only the level-4 page; validating stores the answers and level 4.
- Edge (scores): a sheet CON of 16 for a Hill Dwarf (+2 racial) is rebuilt as a base of 14, so the projected CON stays 16 and no score is flagged.
- Edge (homebrew data): a level-4 Warforged Bard (race « Forgelier », background « Idiot du village ») prepares level 5: the race and background are ignored and listed in the uncertainty notice, the class gains are offered.
- Failure (homebrew class): a sheet whose class matches no entry shows « … n'existe pas dans les règles de création » in the builder; nothing is saved.
- Nominal (builder validation): « Valider le niveau 5 » on the summary asks a simple confirmation, then the sheet opens at level 5 without the detailed preview; from the menu, « Valider le niveau 5 » opens the detailed preview.
- Race: the level changes between the preview and the save; the guarded update matches nothing, the sheet, answers and draft are unchanged.
- Edge (duplicate): duplicating a builder character copies its answers, not its draft; a duplicate made by someone else than the owner has no answers.
- Edge (multiclass): the level-up page offers a second class; applying adds a class entry at level 1 with its multiclass proficiencies only.
- Edge (visibility): a GM opening the sheet sees a single « Modifier » button and no draft in the API response, session payload or PDF export.
- Guard: an NPC shows no arrow; a level-20 character without draft shows a single « Modifier » button, with a leftover draft only « Supprimer le brouillon »; while the status loads, the items are disabled with « Vérification du niveau suivant… » and never show a wrong level.
- Failure: the apply save fails; the sheet, the stored answers and the draft are unchanged and the error offers retry.
- Accessibility: the arrow part has an accessible name, `aria-haspopup="menu"`, `aria-expanded`; the menu works with the keyboard; disabled items expose their reason; the preview dialog traps focus and returns it to the split button.

**References**:
- `services/web/client/src/components/character/CharacterDetailView.tsx`
- `services/web/client/src/components/ui/button-group.tsx`
- `services/web/client/src/hooks/useCharacterBuilder.ts`
- `services/web/client/src/lib/characterBuilder/builderDraft.ts`
- `services/web/client/src/components/character/levelUp/LevelUpEditButton.tsx`
- `services/web/client/src/components/character/levelUp/LevelUpPreviewDialog.tsx`
- `services/web/client/src/lib/characterBuilder/levelUpGains.ts`
- `services/web/client/src/lib/characterBuilder/levelUpPreview.ts`
- `services/web/client/src/services/LevelUpService.ts`
- `services/adventure/api/src/resources/character/player/schemas/player.schema.ts`
- `services/adventure/api/src/resources/character/player/level-up/level-up.service.ts`
- `docs/functional-rules.md` — FR-ruleset-character-builder, FR-character-detail-view, FR-character-duplicate, FR-character-sheet-pdf-export, FR-character-long-rest, FR-session-combat-sync

---

## FR-character-builder-guest: Character Builder Without an Account (Guest Sheet)

**Rule**: A visitor without an account MUST be able to create a player character with the builder, download it as a PDF and come back to it through the PDF QR code; the sheet is kept on the server as a **guest sheet** reachable by an unguessable link, until a signed-in user saves it to their account.

**Scope**:
- Complements **FR-ruleset-character-builder** (builder, its routes and its end) and **FR-character-sheet-pdf-export** (layout, theme picker, QR code). The builder engine, its pages and the Player PDF layout are unchanged.
- Only the Player space builder route `/{locale}/characters/new/builder` is open without an account; it is reached by URL only, no new link on the welcome page or elsewhere (decision 2026-12-09). The campaign group builder route, the rest of the app and every other API stay restricted to signed-in users.
- A signed-in user keeps the current end of the builder (« Continue » to the pre-filled Player form), with no PDF download on the summary (decision 2026-12-09).
- Out of scope: level-up of a guest sheet (**FR-character-level-up-draft** applies once saved), editing the full sheet as a guest, guest NPCs, bot protection (Cloudflare captcha, later stage, decision 2026-12-09).
- Closest rules considered: **FR-ruleset-character-builder** owns the builder but not a stored character outside an account; **FR-character-sheet-pdf-export** owns the PDF but not who can read the page its QR code opens; **FR-characters-without-group** and **FR-character-detail-view** own characters of an account. None owns a character without an owner, with its own lifecycle (create, update, claim), public access by link and API contract, hence a new rule.

### Access without an account
- On the guest routes (`/{locale}/characters/new/builder` and `/{locale}/characters/guest/{token}`), a visitor without a session MUST NOT be sent to the login page; signed-in users are recognized as usual (silent SSO check) and keep their account context.
- The guest pages show a minimal shell: Chariot logo and a « Se connecter » action, no sidebar, no account data. Nothing from a previous user is shown (**FR-user-cache-isolation**). The logo is centered in the header, at the size of the app header logo, « Se connecter » on the right (decision 2026-12-11).
- One icon per action on the guest pages (decision 2026-12-11): the login icon is kept for « Se connecter » only; « Modifier avec l'assistant » always shows the builder icon (the one of « PJ avec l'assistant »), with or without an account; « Enregistrer mon personnage » and « Enregistrer dans mes personnages » show the save icon, on the guest sheet page and on the builder summary.
- The published rulesets and their catalog are readable without an account (read endpoints of **FR-ruleset-character-builder**, « Access »); drafts and archived versions stay admin-only.
- The Codex read endpoints (spell search of lot B) stay available without an account.
- The builder « Details » page disables the photo for a visitor without an account: the avatar block is replaced by a short note that a photo can be added once signed in. No media request is made.
- Leaving the builder with « Cancel » without an account goes to the public home page `/{locale}` of the same site (**FR-public-site**; the welcome page needs an account).

### End of the builder without an account
- On the summary, a visitor without an account sees two actions in place of « Continue »:
  - « Enregistrer mon personnage » (primary): opens the SSO (login, with access to account creation), then comes back to the builder summary with the progress restored; the signed-in user then follows the current flow (« Continue » → pre-filled Player form).
  - « Télécharger en PDF » (secondary): opens the theme picker (**FR-character-sheet-pdf-export**), stores or updates the guest sheet, then generates and downloads the PDF of the projected sheet.
- The visitor is told that the download stores the sheet online (decision 2026-12-09):
  - before: the theme picker says that the sheet will be saved online and that the QR code of the PDF opens it;
  - after a successful download: the summary shows a status message « Fiche enregistrée en ligne » with a « Voir ma fiche en ligne » link to the guest sheet page; it stays while the summary is shown and follows the same guest sheet on a new download.
- The first download creates the guest sheet and keeps its link with the builder progress; a later download from the same progress (answers changed or not) **updates** the same guest sheet, so every PDF of that character has the same QR code.
- A visitor who downloaded the PDF then signs in from the summary and saves the pre-filled form saves **that guest sheet** to the account, so the QR code of the PDF already downloaded leads to the character.
- The PDF of a guest sheet follows the Player layout of **FR-character-sheet-pdf-export** (no avatar, no player name); its QR code and its link encode the guest sheet URL `{origin}/{locale}/characters/guest/{token}`. The file name follows the same pattern.
- If storing the guest sheet fails, no PDF is generated (a PDF whose QR code leads nowhere is never produced); an error message offers to retry and the builder progress is kept.

### Guest sheet
- A guest sheet holds: the projected `Player` sheet, the `rulesetId` and the builder answers with the level they cover (like the stored choices of **FR-character-level-up-draft**), creation and update dates, and, once saved to an account, the `characterId` of the saved character.
- Its `token` is random, at least 128 bits, URL-safe, the only way to reach it; it is never derived from data, never listed, never written in logs or analytics in clear. Only its hash is stored; the API receives it in a request header (`X-Guest-Token`), never in an API URL.
- Unsaved guest sheets are kept for life: no expiry, no automatic deletion (decision 2026-12-09).
- Anyone holding the link (the PDF) can read the guest sheet and download it again while it is not saved to an account. Changing it needs an account: the change ends by saving it to that account (decision 2026-12-09, replaces the editing without account of option a). Without an account, only the builder progress that created the guest sheet updates it (new download, same QR code).
- The server validates a guest sheet like a `Player` creation (same schema and limits, payload size cap); an invalid or oversized sheet is refused and nothing is stored.

### Anti-abuse (decision 2026-12-09, before public traffic)
- Creating a guest sheet without an account requires a valid Cloudflare Turnstile token, verified by the API with the secret key before anything is stored; a missing, invalid or already used token is refused (`403`) and nothing is stored.
- The widget runs in the PDF theme picker of the summary (« managed » mode, usually invisible); it is loaded only when the picker opens. Its failure shows the existing error with retry (no PDF, progress kept).
- Updating an existing guest sheet (`PUT`) needs no new Turnstile token (it already holds a token).
- Guest sheet creation and update are rate-limited per client IP (target: 10 creations and 60 updates per hour); beyond, the API answers `429` and the error with retry is shown.
- Without a configured secret key (local development, tests), the Turnstile check is skipped; production MUST have it configured.

### Guest sheet page (`/{locale}/characters/guest/{token}`)
- Not saved yet: shows the sheet in read mode (as **FR-character-detail-view**, without edit controls, session or level-up actions), with:
  - « Modifier avec l'assistant », shown with or without an account:
    - without an account: opens the SSO (login, with access to account creation), then back on the guest sheet page continues as signed-in;
    - signed-in: opens the Player space builder with the stored answers and ruleset, on the summary; « Continue » opens the pre-filled Player form, and saving it saves **this guest sheet** to the account (see below), so its QR code leads to the character; « Cancel » goes back to the guest sheet page, unchanged;
  - « Télécharger en PDF »: theme picker then download, same QR code;
  - « Enregistrer mon personnage » (visitor without an account) or « Enregistrer dans mes personnages » (signed-in user): saves it to the account (see below).
  - On a phone (below `sm`, decision 2026-12-11) these actions stay on one line: « Modifier avec l'assistant » and « Télécharger en PDF » are icon-only (labels kept as accessible names), the save action keeps its label, cut with « … » if it does not fit. From `sm`, every button shows its label.
- Saved to an account: the link redirects to `/{locale}/characters/{characterId}`; that page then follows the usual access rules (the owner sees the sheet, anybody else gets the usual not found or forbidden page). A guest link of a deleted character shows a « Cette fiche n'existe plus » page with a link to the welcome page.
- Unknown or malformed token: a « Fiche introuvable » page; the API answers the same not found for both (no hint whether a token exists).

### Saving a guest sheet to an account
- « Enregistrer dans mes personnages » (signed-in, or right after the SSO round trip from the guest page) opens the existing Player creation form pre-filled with the guest sheet, like the builder « Continue » (Player space, no group).
- Saving the form creates the `Player` with its `rulesetId` and stored builder answers (**FR-character-level-up-draft**), then marks the guest sheet as saved with the new `characterId`, in one guarded operation: a guest sheet is saved to an account at most once.
- From then on, the guest sheet can no longer be changed through its link and its link redirects to the character (above).
- Leaving the form without saving keeps the guest sheet unchanged and unsaved.

**Prohibitions**:
- Opening without an account any route or API other than the ones listed above (campaign builder, character pages, sidebar data, media upload, rulesets drafts).
- Generating a guest PDF whose QR code does not point to a stored guest sheet.
- Changing a guest sheet through its link once it is saved to an account, or saving it to two accounts.
- Exposing the token outside the guest URL (logs, analytics, error reports in clear).

**Tests**:
- Nominal (download): without an account, the builder opens on `/fr/characters/new/builder` without login; « Télécharger en PDF » on the summary stores a guest sheet and downloads a PDF whose QR code and link encode `/fr/characters/guest/{token}`.
- Edge (cancel): « Cancel » in the builder without an account goes to the public site; signed-in, « Cancel » in a builder reopened from a guest sheet goes back to that guest sheet, unchanged.
- Nominal (informed): the theme picker of the summary says the sheet will be saved online; after the download the summary announces « Fiche enregistrée en ligne » with a link to `/fr/characters/guest/{token}`.
- Nominal (comeback): opening the guest link without an account shows the sheet read-only; « Modifier avec l'assistant » opens the SSO; once signed in, it reopens the builder on the summary, then « Continue » and the form save this guest sheet to the account (the link now redirects to the character).
- Guard (edit): without an account, « Modifier avec l'assistant » never opens the builder.
- Nominal (save): a signed-in user opens a guest link, « Enregistrer dans mes personnages », saves the form; the `Player` is created with ruleset and answers, and the guest link now redirects to `/fr/characters/{characterId}`.
- Nominal (login from summary): « Enregistrer mon personnage » on the summary returns after SSO to the summary with the progress, then « Continue » opens the pre-filled form.
- Edge (signed-in builder): a signed-in user sees « Continue » only, no PDF action on the summary.
- Nominal (phone footers): below `sm`, the guest summary shows « Annuler », « Précédent » and « PDF » (named « Télécharger en PDF ») on a first line, then « Enregistrer mon personnage » alone over the full width, each with its icon; the guest sheet page shows « Modifier avec l'assistant » and « Télécharger en PDF » as icons and the save action with its label, on one line.
- Edge (photo): without an account the Details page shows the note in place of the avatar block; no media request is sent.
- Nominal (icons and header): without an account, the guest sheet page shows the builder icon on « Modifier avec l'assistant » and the save icon on « Enregistrer mon personnage », the login icon only on « Se connecter »; the guest header centers the logo; edge: signed in, the same icons are used.
- Edge (redirect): a saved guest link opened by another account or without an account ends on the usual not found / forbidden page of the character.
- Race: two saves of the same guest sheet at once create a single character; the second gets an error and the guest link redirects to the first.
- Guard: `PUT` on a saved guest sheet is refused; the campaign builder route and `/characters` still send a visitor to the login page; ruleset drafts are not readable without an account.
- Failure: storing the guest sheet fails → no PDF is downloaded, an error with retry is shown and the progress is kept; an unknown token shows the not found page.
- Failure (validation): an oversized or invalid sheet is refused by the server; nothing is stored.
- Guard (anti-abuse): creating a guest sheet without a Turnstile token, or with an invalid one, is refused and nothing is stored; the 11th creation within an hour from the same IP gets `429`; an update with the guest token needs no Turnstile token.
- Accessibility: the two summary actions and the guest page actions are reachable with the keyboard, have explicit accessible names; the photo note is read in place of the avatar block; errors are announced (status region).

**References**:
- `services/web/client/src/providers/KeycloakProvider.tsx`
- `services/web/client/src/app/[locale]/characters/new/builder/page.tsx`
- `services/web/client/src/app/[locale]/characters/guest/[token]/page.tsx`
- `services/web/client/src/components/characterBuilder/`
- `services/web/client/src/lib/characterSheetPdf/buildCharacterSheetPageUrl.ts`
- `services/adventure/api/src/resources/ruleset/`
- `services/web/client/src/components/guest/GuestCharacterView.tsx`, `src/components/layout/GuestShell.tsx`
- `services/web/client/src/lib/guest/`, `src/services/GuestCharacterService.ts`
- `services/adventure/api/src/resources/character/player/guest/` (guest sheet resource)
- `services/adventure/api/src/common/decorators/optional-auth.decorator.ts` (ruleset reads without an account)
- `docs/functional-rules.md` — FR-ruleset-character-builder, FR-character-sheet-pdf-export, FR-character-level-up-draft, FR-character-detail-view, FR-user-cache-isolation, FR-welcome-onboarding-fallbacks

---

## FR-public-site: Public Site, Single Domain and SEO of the Character Builder

**Rule**: The public site (home, legal pages, character builder landing pages) is part of the web client and served on the single domain `https://chariot.tools`, rendered on the server, indexable, translated in every supported locale (**FR-profile-language-preference**), and leads first to the character builder without an account (**FR-character-builder-guest**).

**Scope**: replaces the separate Landing Page repository (its rules FR-lp-* are carried over below and the repository is archived) and the `app.chariot.tools` domain. Complements **FR-character-builder-guest** (builder without an account), **FR-ruleset-character-builder** (pre-selection by URL), **FR-web-first-load-performance** (app routes), **FR-stripe-checkout** (packs). Closest rules considered: FR-welcome-onboarding-fallbacks (signed-in welcome page, not public), FR-character-builder-guest (builder and guest sheet only, no marketing or SEO pages), FR-i18n-navigation (internal links only); none owns public pages, domain or indexing. Out of scope: D&D 2024 rules, comparison pages naming a competitor (decision 2026-12-09: no offensive competition), a blog or guides maintained by hand (decision 2026-12-10: the site is refreshed by the app releases, not by editorial publishing).

### Domain and routes
- Every page is served on `https://chariot.tools`; `www.chariot.tools` and `app.chariot.tools` redirect with `301` to the same path on `chariot.tools` (query kept), so existing links and printed QR codes keep working.
- The legacy domain redirect is done at the DNS provider edge (decision 2026-12-14): a Cloudflare dynamic Redirect Rule on the proxied `app` and `www` records (target `concat("https://chariot.tools", http.request.uri.path)`, query string preserved, status `301`). No application or Traefik router handles these hosts; their DNS records MUST stay proxied as long as the redirect is needed. Integration follows the same pattern: the former integration app host redirects to `https://integ.chariot.tools`.
- Public routes (no account, no Keycloak at load): `/{locale}` (home), `/{locale}/TOU`, `/{locale}/TOS`, `/{locale}/privacyPolicy`, `/{locale}/legalNotice`, the builder landing pages (below), plus the guest routes of **FR-character-builder-guest**.
- `/{locale}` is the public home page; signed-in users reach the app through `/{locale}/welcome` (Keycloak return, **FR-post-auth-navigation** unchanged) and through the home page action « Ouvrir Chariot ».
- Every other route keeps its current access rules (login required).

### Authentication on public pages
- Public pages MUST NOT initialize Keycloak at load (neither `login-required` nor `check-sso`, **FR-web-first-load-performance**). Keycloak code is loaded only when the visitor uses « Se connecter » / « Créer mon compte ».
- A non-sensitive hint cookie (`chariot_signed_in=1`, no token nor personal data, same lifetime as the SSO session, removed on logout) is set by the app after login; with it, the public header shows « Ouvrir Chariot » (link to `/{locale}/welcome`) in place of « Se connecter ». The hint never grants access: the app still authenticates normally.
- Login started from a public page returns to `/{locale}/welcome`, except a pack purchase which returns to the checkout (below).
- **Referral link** (decision 2026-12-15): the profile referral link `/{locale}?ref=CODE` lands on the public home. The public pages keep the code on the device (same storage as the app, no Keycloak loaded, no cookie set) and the first login applies it (**FR-stripe-checkout** — Referral System); a later link replaces an earlier code. Test: a visitor opening `/fr?ref=CODE` then signing in from the home page gets the referee discount.
- No flow of the app sends a signed-in user to `/{locale}` by accident: the app's error page « Accueil », the Keycloak return and the e-mail verification link (**FR-user-email-verification**, Link landing) land on `/{locale}/welcome`; a cancelled Stripe Checkout returns to the public home page. Only logout lands on `/{locale}` on purpose.

### Home page (`/{locale}`)
- Section order (carries FR-lp-conversion-flow over, builder first):
  1. Hero: value proposition covering **all of Chariot**, not the builder alone: the `h1` speaks of the whole game (« Tout pour tes parties de D&D 5e »), the line under it names character sheets, initiative and combat, live sessions, for players and the GM, so a visitor who came for the GM tools (initiative, sessions) sees them at once (decision 2026-12-10, replaces « centred on the character sheet, main query in the `h1` »: the query « fiche de personnage D&D 5e » stays in the home `<title>` and is owned by the builder landing pages); **primary action « Créer ma fiche »** (opens the builder); secondary action « Créer mon compte gratuit »; no line of text under the actions (decision 2026-12-10, removes « Essaie l'assistant sans compte · Compte gratuit, ton premier Wheel est offert »). « Sans compte » is not the headline argument: the account is the goal (decision 2026-12-10, refines 2026-12-09, replaces FR-lp-primary-cta).
  2. Credibility strip.
  3. Key features, one section (decision 2026-12-10: merges the former « Encore plus avec un compte gratuit » cards and the showcase carousel, which repeated each other): a list of the key features, in this order: character builder, character sheets and statblocks, live sessions, combat and initiative, community library (decision 2026-12-10: the builder joins the list and its former « Une fiche D&D 5e complète en quelques minutes » section is removed; campaigns / groups / NPCs leave the list). They show as the same joined tab panel as the character sheet tabs in the app (one rounded frame, thin dividers, the selected tab filled with the feature's color, its label readable on it at 4.5:1 in dark: white on the violet tab, `on-accent` on the others, decision 2026-12-11; no number since the features are not steps, no icon) above the panel (decision 2026-12-10). Choosing one shows its screenshot in the decorative browser frame (address `https://chariot.tools`), with three key point cards (short title + one sentence, no icon): from `lg` the image is on the **left** and the cards stack on its **right**, below `lg` they come under it (decision 2026-12-11, replaces « cards left of the image »). The browser frame uses the Chariot colors (app surface tokens, never the stock Chrome palette) and keeps a few pixels of the Chariot background around the screenshot, which never touches the frame edges (decision 2026-12-11). Below `md` the screenshot shows the mobile app in a decorative phone frame instead of the browser frame (decision 2026-12-13: a desktop window around a phone screen does not look real): rounded body, camera island and a status bar (time, network, battery), all hidden from assistive technology, the screenshot keeping its alternative text; the phone is narrower than the section (at most about 18rem) and centred; the mobile screenshots are full phone screens, captured at a phone viewport (393×852), never cropped to another ratio. No icon tile on the public home page (decision 2026-12-10: colored icon tiles read as generated). The public site says « librairie communautaire » (« community library », « biblioteca comunitaria »), the name the app shows, never « Codex », which visitors do not understand (decision 2026-12-10). Public copy is written in plain sentences, without semicolons (decision 2026-12-10). Every key feature has a current French app screenshot, desktop and mobile, taken on demo data: the builder, a character sheet (General tab), the live session lobby (code, QR code, connected players), the initiative tracker during a combat, the community library monster search; no typographic stand-in remains (decision 2026-12-10). Keyboard: arrow keys, Home and End move between features (tabs pattern). Autoplay (decision 2026-12-10, replaces « No autoplay »): the selected feature moves to the next one every 5 seconds, looping, only while the section is on screen; it pauses while the pointer is over the section or focus is inside it, stops for good once the visitor chooses a feature, never runs with `prefers-reduced-motion: reduce`, and a visible pause / play button (accessible name per state), on the tab bar line at its right end, controls it (WCAG 2.2.2). Autoplay never moves focus. The account condition is said once in the section text; the section has no account action (decision 2026-12-11: the hero, the header and the final call to action carry it) and nothing opens the app.
  4. Persona split (GM / Player).
  5. Wheels explanation, then packs pricing. The « Payez uniquement lorsque vous jouez » cards carry no step number (they are not steps, decision 2026-12-11).
- **Language selector (decision 2026-12-11)**: the header language selector is the app language select (`LocaleSelect`, the one of the profile preferences): flag and language name of the current language on the trigger, every supported language with its flag in the menu; its accessible name stays « Changer de langue ». The public layout forwards the profile language names (`ProfilePage.languages`) for it.
- **Mobile menu (decision 2026-12-11)**: below `xl`, the burger opens a left drawer laid out like the app mobile sidebar: Chariot logo on top, the section links as menu rows (icon + label, the hover and keyboard highlight of the Chariot menus, no underline animation), then a footer pinned at the bottom with the language select and the account actions full width (main action `primary` white). Choosing a section closes the drawer then scrolls to it.
  6. What's new: a release notes viewer laid out as the app « What's new » popup (**FR-release-notes**, shared component): a side panel lists every release note of the locale, newest first (version, date, the latest one marked), and the selected note shows its title, date and all its highlights; below `sm` a version select replaces the side panel. The latest note is selected by default and rendered on the server, so the visible home content changes with every release; choosing another version swaps the note in place, without reload. No link to the « What's new » page under it: the viewer is self-sufficient (decision 2026-12-10, replaces « latest note, first 3 highlights »). It keeps the popup's behavior but takes the public page styles: version list as rounded items without the popup's side bar or frame, the note in a Chariot card (no border), highlights marked with a small colored dot (decision 2026-12-10).
  7. FAQ. The open question carries the section color (decision 2026-12-11): its chevron and a short bar on its left take the section tone; the « Nous contacter » icon takes it too. Questions and answers stay `text-white` / muted.
  8. Final call to action (builder first, account second), directly on its section, without card nor violet fill (decision 2026-12-11, replaces the violet banner then the card, judged too loud): a `background` section, unlike the `card` footer, content centered; the title highlights a few words in violet (`text-primary-light`, « prochain personnage », « next character », « próximo personaje »), like « D&D 5e » in the hero; muted text; the two buttons of FR-frontend-button-system. No gradient.
- Monetization sections MUST NOT appear before the key features section.
- Pack purchase: the pack action opens the app checkout `/{locale}/checkout` with the pack preselected; the checkout requires login and resumes after it (replaces FR-lp-checkout-auth-gate and FR-lp-auth-redirect: no auth modal on the home page).

### SEO pages
- **Builder landing pages**, one per locale with a translated slug: `/fr/creer-fiche-personnage-dnd-5e`, `/en/dnd-5e-character-builder`, `/es/crear-hoja-de-personaje-dnd-5e`, `/de/dnd-5e-charakterbogen-erstellen`, `/pt/criar-ficha-de-personagem-dnd-5e`, `/it/creare-scheda-personaggio-dnd-5e`. Content: heading and introduction targeting the main queries of the locale, call to action to the builder, strengths, the creation steps, an example sheet visual, FAQ.
- **No catalog, PDF or « What's new » page** (decision 2026-12-10: the site is the home page plus the builder landing pages): the class and race pages and their index, the PDF sheet page and the « What's new » page are removed; the release notes are read in the home page viewer (section 7). These pages were never served in production, so their URLs get no redirect: they fall into the app's not-found handling like any unknown path (`noindex`).
- Editorial text is written in every supported locale and reviewed before publication; ruleset-derived text follows the ruleset translations. Only SRD 5.1 content is published; the CC-BY-4.0 attribution of the SRD is shown in the footer of every public page.
- Content MUST NOT name or compare a competitor.
- **Translated slugs across locales**: a builder landing page reached with another locale's slug (e.g. `/en/creer-fiche-personnage-dnd-5e`) is permanently redirected (`308`) to the same page in the URL's locale (`/en/dnd-5e-character-builder`); the language switcher goes straight to the translated page. An unknown slug still answers `404`.
- **One target query per page**: the home page targets the brand and the tool as a whole (sheets, campaigns, combat, sessions); the builder landing page owns the « create a free D&D 5e character sheet without an account » query. Their titles and descriptions stay distinct.

### Indexing
- Every public page has a locale-specific title and description, a self-referencing canonical on `https://chariot.tools`, `hreflang` alternates for every supported locale and `x-default` (`en`, the locale `/` serves when the visitor states no language), Open Graph / Twitter images titled with the page's own title (SEO pages; the home and legal pages keep the locale card). Social images always use the URL the framework generates for the image route (hashed in production builds), never a hand-written `/{locale}/opengraph-image` path, which serves the app's HTML instead of the image. The home `SoftwareApplication` data declares a free offer (0 EUR: account and preparation are free) and points to the static app screenshots, never to the generated social card (decision 2026-12-10). The not found page has a localized title (« Page introuvable | Chariot ») and is `noindex`.
- `sitemap.xml` lists every public page of every locale with its alternates and a real `lastmod`, never the build date: the pages that describe the app (home, builder landing pages) take the date of the latest release note (**FR-release-notes**), so each release moves them; legal pages keep the date of their last editorial change; `robots.txt` allows the public pages and points to the sitemap on `https://chariot.tools`.
- Titles stay within 60 characters and descriptions within 160 (brand at the end of the title); legal pages have their own short description.
- `hreflang` is declared only in the page (`<link rel="alternate">`) and the sitemap: no `Link` hreflang header. Public responses set no cookie, so the CDN can cache them.
- Structured data (JSON-LD): `Organization`, `WebSite`, `SoftwareApplication` on the home page; `WebApplication`, `HowTo` and `FAQPage` on the builder landing pages; FAQ structured data matches the visible FAQ (carries FR-lp-seo-faq-sync over).
- App pages and guest sheet pages send `noindex` (meta robots) and are not in the sitemap; the builder route itself is `noindex` (its landing pages are the indexed entry).
- `llms.txt` at the root summarizes the public pages for AI assistants.
- Public pages are cacheable by the CDN (`s-maxage`): public pages are rebuilt on deploy; app pages keep `no-store`. The integration environment's `robots.txt` disallows everything.

### Performance and accessibility
- Public pages are rendered on the server; their initial JS MUST NOT contain Keycloak, the Redux store, the authenticated shell or the builder; images are optimized (AVIF/WebP, sized).
- Target: good Core Web Vitals on mobile (LCP < 2.5 s, CLS < 0.1, INP < 200 ms) for the home page and landing pages.
- Accessibility (WCAG 2.1 AA): one `h1` per page, landmarks, skip link, visible focus, keyboard-operable carousel and FAQ, `prefers-reduced-motion` respected.
- **One design system with the app**: public pages load the app stylesheet (tokens of `docs/design.md`) and use the app's shared components (`components/ui`: Button, Card, Accordion, Select, Sheet); buttons follow **FR-frontend-button-system** (main calls to action `primary` white, alternatives `secondary`, GM / Player selector as a segmented toggle). Only the public motion (reveal, hero, carousel) is specific to the public pages.
- **Chariot surfaces (decision 2026-12-11)**: sections and the footer have no border: they are told apart by their alternating surface only (decision 2026-12-11, replaces « section separators in `border-frame` »). Cards are the app `Card` (`rounded-[24px]`, no border, opaque surface), never a home-made bordered or translucent box. Sections alternate two opaque surfaces: `background` and `card`, alternating down to the footer (decision 2026-12-11): hero `background`; credibility strip and key features `card` (one block); personas `background`; how it works and pricing `card` (one pricing block); what's new `background`; FAQ `card`; final call to action `background`; footer `card`, so the last section never shares the footer surface (shared by every public page). A card follows the surface ladder one step above its section: `card` on a `background` section, `gray-middle-light` on a `card` section, so it always stands out.
- **Alignment (decision 2026-12-11)**: the home sections and the footer share one content width and side padding, so their left edges line up; they are left-aligned at every width, except the hero, the « Payez uniquement lorsque vous jouez » section and the final call to action, which stay centered.

### Analytics (carries FR-lp-analytics and FR-lp-analytics-consent-lifecycle over)
- PostHog (EU) only after explicit consent; same banner, expiry (refusal 6 months, acceptance 13 months), « Préférences cookies » link in the footer, masking of inputs, nothing loaded before consent (the PostHog library itself is fetched on demand, never in the initial bundle of the public pages).
- The consent covers the public pages and the app (one domain, one choice): the app sends the builder funnel events only when the visitor accepted on a public page, loads PostHog on demand, and shows no banner of its own.
- Funnel events: `public_page_viewed` (page type, locale), `builder_cta_clicked` (location), `builder_started`, `builder_summary_reached`, `guest_pdf_downloaded`, `guest_sign_in_clicked`, `guest_sheet_saved`, `register_cta_clicked`, `pack_cta_clicked`; plus the former LP events (`section_viewed`, `faq_item_expanded`, `showcase_slide_viewed`, `persona_selected`). No guest token, sheet content or personal data in event properties.

**Prohibitions**:
- Serving public pages from a second domain, or redirecting `app.chariot.tools` without keeping the path.
- Loading Keycloak, the store or the authenticated shell at load on a public page.
- Indexing app pages, guest sheets or the builder route.
- Publishing non-SRD content, or content naming a competitor.
- Tracking before consent.

**Tests**:
- Nominal (home): `/fr` without a session renders the home page server-side (title, `h1`, hero action « Créer ma fiche » linking to the builder), no Keycloak request is made at load.
- Nominal (hint): with `chariot_signed_in=1`, the header shows « Ouvrir Chariot » linking to `/fr/welcome`; without it, « Se connecter ».
- Nominal (SEO): each public page has its canonical on `https://chariot.tools`, one `hreflang` per supported locale plus `x-default` (English page), and appears in `sitemap.xml` with its alternates and `lastmod`; `robots.txt` points to `https://chariot.tools/sitemap.xml`; a public response carries no `Link` header and no `Set-Cookie`.
- Nominal (landing): `/es/crear-hoja-de-personaje-dnd-5e` renders in Spanish with `HowTo` and `FAQPage` JSON-LD matching the visible FAQ.
- Edge (redirect, manual check after the Cloudflare rule is created, e.g. `curl -I`): `https://app.chariot.tools/fr/characters/guest/{token}?x=1` answers `301` to `https://chariot.tools/fr/characters/guest/{token}?x=1`; same for `www.chariot.tools`.
- Edge (noindex): `/fr/welcome`, `/fr/characters/new/builder` and `/fr/characters/guest/{token}` carry `noindex` and are absent from the sitemap.
- Edge (pack): a pack action on the home page opens `/fr/checkout` with the pack preselected; without a session it goes through login and comes back to the checkout.
- Failure (unknown page): an unknown path, including a former class, race, PDF or « What's new » URL (`/fr/classes-dnd-5e/paladin`, `/fr/nouveautes`), is not a public page: no public redirect applies and the response carries `noindex`.
- Nominal (translated slug): `/en/creer-fiche-personnage-dnd-5e` answers `308` to `/en/dnd-5e-character-builder`; switching to Spanish on `/fr/creer-fiche-personnage-dnd-5e` opens `/es/crear-hoja-de-personaje-dnd-5e`; edge: a former guide URL (`/en/dnd-5e-guides/…`) answers `404`.
- Failure (consent): refusing the banner loads no PostHog script, request, cookie or storage entry; withdrawing removes them.
- Nominal (home features): `/fr` shows one key features section listing, in order, character builder, sheets, sessions, combat and the community library (no campaigns tab, no « Codex » wording, no separate builder section); choosing « Combats et initiative » shows the combat screenshot and its three key point cards (title + sentence), marked `aria-selected`; edge: a feature without screenshot shows its key point cards and a typographic stand-in (title + colored bar), never an empty frame, and ArrowDown on the last feature moves to the first; guard: no icon tile in the tabs, the cards or the stand-in; the selected violet tab label is `primary-foreground`, never `on-accent` (black on violet); the hero `h1` names the whole game, not the builder alone.
- Autoplay (home features): on screen, the selection moves to the next feature after 5 s and loops from the last to the first; edge: pointer over or focus inside the section pauses it, choosing a feature stops it for good, the pause button toggles it; guard: with `prefers-reduced-motion: reduce` nothing moves.
- Mobile frame (home features): below `md` the screenshot sits in the phone frame (island and status bar hidden from assistive technology, image alt kept, phone at most ~18rem and centred) and the browser frame is not shown; from `md` the browser frame shows and the phone frame does not; edge: every mobile screenshot keeps the 393×852 phone ratio
- Nominal (home what's new): `/fr` server-renders the latest release note selected (title, date, every highlight) beside a version panel listing every note, newest first, before the FAQ, without a link to `/fr/nouveautes`; choosing another version in the panel shows its title, date and highlights without reload and marks it `aria-current`; edge: below `sm` the panel is replaced by a labelled version select; failure guard: no release note → no section.
- Guard (surfaces): no public section, card or layout bar uses a border (`border-white/*`, `border-frame`, `border-y`) or a translucent card surface (`bg-card/*`); cards inside a `card` section use `gray-middle-light`; home surfaces follow the order above (how it works and pricing `card` with `gray-middle-light` cards, what's new `background`, FAQ `card`, final call to action `background`, footer `card`); the final call to action has no card, no violet fill, only violet accent words in its title, and the FAQ open question chevron and bar use the section tone.
- Guard (alignment): every home section but the hero, how it works and the final call to action uses the shared container and no centering class on its content (`text-center`, `justify-center`).
- Edge (social card): the Paladin page's `og:image` is its own card, titled with the page title; the home page keeps the locale card.
- Guard (social card): on a production build, every `og:image` / `twitter:image` of the sitemap pages answers an image (`image/png`), never HTML.
- Nominal (redirects): the verification e-mail link and the Keycloak return land on `/{locale}/welcome`, not on the public home page.
- Performance: a production build report shows no Keycloak, Redux or shell module in the initial chunks of the public routes.
- Accessibility: keyboard path through the home page (skip link, hero actions, carousel controls, FAQ), one `h1` per public page, axe check without serious violation.

**References**:
- `services/web/client/src/app/(public)/[locale]/` (home, legal pages, SEO pages; one folder per translated slug), `services/web/client/src/app/(app)/[locale]/` (app, `noindex`)
- `services/web/client/src/app/sitemap.ts`, `services/web/client/src/app/robots.ts`, `services/web/client/public/llms.txt`
- `services/web/client/src/lib/public/` (`seo.ts`, `publicRoutes.ts`, `authLinks.ts`, `rulesetContent.ts`), `services/web/client/src/content/public/` (editorial text)
- `services/web/client/src/components/public/`, `services/web/client/src/lib/analytics/funnel.ts`
- `services/web/client/src/proxy.ts`, `services/web/client/src/providers/KeycloakProvider.tsx` (hint cookie, `?auth=register`)
- `services/web/compose.prod.yml` (legacy domain redirects), `services/sso/keycloak/realm.yml`, `services/sso/compose.prod.yml` (redirect URLs)
- `services/payment/api/src/resources/stripe/stripe.service.ts`
- `services/web/client/src/data/release-notes/` (« What's new » content and `lastmod`), `services/web/client/src/content/public/contentDates.ts`
- `docs/functional-rules.md` — FR-release-notes, FR-character-builder-guest, FR-ruleset-character-builder, FR-web-first-load-performance, FR-post-auth-navigation, FR-stripe-checkout, FR-i18n-navigation

---

## FR-group-npc-encounter-builder: Encounter Builder

**Rule**: In a campaign, the Game Master MUST be able to open the **Encounter builder**, next to the group creation button, that guides them step by step: party, levels, difficulty, opponents by tier, choice of a community library monster for every slot, then the group name. Confirming MUST create the group with those NPCs.

**Naming**: « Encounter builder » is the official name of the feature. Translations: fr **Créateur de rencontres**, es **Creador de encuentros**. User-facing text MUST say « librairie communautaire » / « community library » / « biblioteca comunitaria », never « Codex » (« Codex » stays a technical name in code and API).

**Scope**:

- Applies to GM space, wherever the « Créer un groupe » button is shown (sidebar and campaign page). Does not apply to existing groups, Player space or in-session Codex browse (FR-session-gm-codex-library).
- `CreateGroupDialog` (classic group creation) stays unchanged: name only, no encounter option.
- Monsters stay NPCs (kind preserved, FR-player-space-codex-character-creation). NPC creation reuses the Codex-prefilled create mapping (FR-codex-search-filters, « Codex Character Search — Multi-Selection Queue »).
- Only the D&D 5e (2024) encounter budget is supported.
- Needs a Codex API change (Codex-API repository, `FR-api-monster-cr-filter`): `GET /monsters` MUST accept `minCr` and `maxCr` (inclusive, numeric, fractions as decimals `0.125`, `0.25`, `0.5`), combinable with `name`, `lang` and `gameSystem`.

**Entry**:

- An icon-only button MUST sit immediately to the right of each « Créer un groupe » button, with an icon consistent with the app and the feature (balancing an encounter against the party): `Scale`, next to the groups `LayersPlus` and the library `Book`; it never suggests starting a fight nor magic, an accessible name and a tooltip with the feature name (i18n).
- It MUST rank below « Créer un groupe »: `secondary` variant (the group creation button stays `primary`).
- When the community library is unavailable (`useCodexHealth`), the button MUST be disabled (grayed, not focus-trapped), and its tooltip MUST state that the community library is unavailable (reuse the existing `codexUnavailable` copy); the tooltip stays reachable on hover and keyboard focus.
- It opens a wide modal (Encounter builder).

**Closing**:

- The footer **Annuler** button is `destructive` (red), on the left.
- Every way of closing before creation (Annuler, ×, Escape, click outside) MUST ask for confirmation in a confirm dialog (« Quitter le créateur de rencontres ? Ce que vous avez saisi sera perdu. »), with a `destructive` confirm action and a `secondary` « Continuer » action that returns to the current step unchanged.
- Confirming discards every input and creates nothing. No confirmation is asked after a successful creation.

**Steps** (each step has a short explanatory text):

- A breadcrumb shows every step with its state (done, current, to come) and the total, reusing the character builder breadcrumb (`BuilderBreadcrumb`, FR-ruleset-character-builder). A step already reached MUST be selectable to go back (and forward again up to the furthest valid step); **Précédent** goes back one step.
- Going back MUST keep everything already entered, in every step. Monster choices (step 4) are kept as long as the opponents and the budget are unchanged; when they change, the options of the changed tiers are reloaded and their slots proposed again.

1. **Joueurs**: one page for the party: the number of PCs in the fight (1–10), then their levels. A **« Même niveau pour tous »** toggle, checked by default, shows a single level field (1–20) applied to every PC. Unchecking it shows one level field per PC, initialized with the shared level, labelled by letter in order: **Joueur A**, **Joueur B**, **Joueur C** … (up to **Joueur J**), never by number.
2. **Difficulté**: **Faible**, **Modérée** or **Élevée** (default: Modérée), each with a short description of two sentences (what the fight feels like, what it costs the party). Under the choices, a neutral information line (info icon, muted) states that the difficulty is indicative: the party's tactics, the dice and the terrain can make an easy encounter hard, or a hard one easy.
3. **Adversaires**: one to three tiers. By default a single tier **Adversaires**. Adding a tier turns the tiers into **Sbires** + **Boss**; a third tier gives **Sbires** + **Lieutenants** + **Boss**. Removing a tier goes back the same way. Each tier has a count: 1–20 for Adversaires and Sbires, 1–10 for Lieutenants, 1–5 for Boss. The live **encounter summary** (see Design) is shown on this step.
4. **Monstres**: one slot per monster, grouped by tier, each with a searchable select of community library monsters within the tier's CR range. The open list MUST float above the content (portalled popover): opening it MUST NOT change the height or the scroll of the modal or the page. Slots start **empty** (placeholder « Choisir un monstre »): the GM picks every monster among the options fitting the tier's range. Each slot looks like a select (same trigger as the app `Select`: height, fill, chevron), and the search field only appears once the list is open.
5. **Groupe**: group name (same validation as group creation, FR-form-field-validation « Group and campaign names ») and the **encounter summary** (see Design) with the chosen monsters. **Créer un groupe** creates the group then its NPCs.

- **Suivant** MUST stay disabled while the current step is invalid, and each invalid field MUST show its own message (FR-form-field-validation).
- Step 4 (Monstres) is valid only when every slot has a monster.

**Budget**:

- Total budget = sum, over each PC, of the XP per character for its level and the chosen difficulty (table below).
- Split by tier: one tier 100 %; two tiers Boss 60 % / Sbires 40 %; three tiers Boss 50 % / Lieutenants 30 % / Sbires 20 %.
- Per-monster budget = tier budget ÷ tier count (rounded down).
- Target CR range per tier: `maxCr` = highest CR whose XP value is ≤ the per-monster budget; `minCr` = the CR one step below `maxCr` on the CR scale (0, 1/8, 1/4, 1/2, 1, 2 … 30). When no CR fits, the range is CR 0 to CR 0.

XP per character (D&D 5e 2024):

| Level | Faible | Modérée | Élevée |
| --- | --- | --- | --- |
| 1 | 50 | 75 | 100 |
| 2 | 100 | 150 | 200 |
| 3 | 150 | 225 | 400 |
| 4 | 250 | 375 | 500 |
| 5 | 500 | 750 | 1100 |
| 6 | 600 | 1000 | 1400 |
| 7 | 750 | 1300 | 1700 |
| 8 | 1000 | 1700 | 2100 |
| 9 | 1300 | 2000 | 2600 |
| 10 | 1600 | 2300 | 3100 |
| 11 | 1900 | 2900 | 4100 |
| 12 | 2200 | 3700 | 4700 |
| 13 | 2600 | 4200 | 5400 |
| 14 | 2900 | 4900 | 6200 |
| 15 | 3300 | 5400 | 7800 |
| 16 | 3800 | 6100 | 9800 |
| 17 | 4500 | 7200 | 11700 |
| 18 | 5000 | 8700 | 14200 |
| 19 | 5500 | 10700 | 17200 |
| 20 | 6400 | 13200 | 22000 |

**Codex options**:

- Options of a tier MUST come from `GET /monsters` with the tier's `minCr` / `maxCr`, the current `gameSystem` and language.
- When a tier's range returns no result, the range MUST be widened one CR step down, once. If still empty, the step MUST show a blocking **information** for that tier (neutral style with an info icon and `role="status"`, not the error style), and **Suivant** stays disabled; the GM can go back and change the composition.
- If the community library cannot be reached, the step MUST show an error with a retry action.
- Each option shows the monster name and its challenge rating.
- The challenge rating is written in full in the UI: « facteur de puissance » (fr), « challenge rating » (en), « valor de desafío » (es), never the abbreviations FP / CR / VD.

**Confirmation**:

- Nothing is created before **Créer un groupe**.
- Confirming MUST create the group, then every NPC in it (`groups` = the new group id, full Codex monster data as in the Codex-prefilled create form), then open the group on its first NPC and close the modal.
- If the group creation fails on its name (HTTP 400), the error MUST be shown on the name field and nothing else is created.
- If the group is created but some NPCs fail, the group and the NPCs already created MUST be kept, and an error toast MUST state how many NPCs could not be created. The group MUST NOT be deleted silently.

**Design (docs/design.md)**:

- Sectioned dialog (`dialog-sections.ts`): header with the title only, `border-frame` dividers, footer `border-t border-frame`.
- **Fixed size**: the modal keeps the same width and height on every step (height `min(40rem, 90dvh)`); the header, the breadcrumb and the footer never move when changing step; only the step content scrolls.
- **Beta**: a discreet « Bêta » / « Beta » badge sits next to the title (muted pill, `text-xs`), telling the GM the feature is experimental.
- **Hierarchy**, top to bottom: title (header) → breadcrumb in its own fixed band under the header (no divider under it) → step title (`text-lg font-semibold`) with its muted help line → step content. The feature description is shown once, as the help of the first step, not repeated on every step.
- **Spacing** (one scale): step title to help `gap-1`; help to content `gap-6`; label to field `gap-2`; fields of one group `gap-4`; field groups (`fieldset`) `gap-6`, legend to its fields `mb-3`.
- Field groups are plain fields or `fieldset` + muted uppercase `legend`; **no bordered box in the body** (tracker / library dialog rule): the encounter summary is one shared component on steps 3 and 5: a white `font-semibold` title « Rencontre · {XP} XP » (same weight as the group name label), then one line per tier (tier ×count · XP per monster · challenge rating range) and, on step 5, the chosen monsters under each tier, each with its count even when single (« Gobelin ×2, Loup ×1 »), the blocking information and the unreachable library error are plain lines (icon + text, + retry). Option cards (difficulty) follow the builder option card pattern (`optionCardStateClass`).
- Monster slot labels use the singular tier name and a number (« Sbire 1 », « Boss 1 »); the tier legend carries the count and the CR range.
- Buttons through `Button` variants only; dialog validation violet; spacing, radius and colors from the design tokens; every interactive element has `cursor-pointer`, a hover state and `transition-colors`.

**Accessibility (FR-frontend-design)**:

- The icon button has an `aria-label` equal to its tooltip and a visible focus ring; disabled, the reason stays perceivable.
- The breadcrumb exposes the current step (`aria-current="step"`); moving to another step moves focus to its heading.
- Every input has a visible label; the « Même niveau pour tous » toggle is a labelled switch; tier counts expose their bounds.
- The budget summary MUST be announced with `aria-live="polite"` when it changes; loading Codex options exposes `aria-busy`.
- Tiers are named in text, never by color alone. Everything is keyboard-operable inside the Dialog focus trap.

**Prohibitions**:

- An encounter option inside `CreateGroupDialog`.
- The word « Codex » in user-facing text.
- Closing the modal with inputs without confirmation.
- Filtering monsters by CR on the client only (pagination would be wrong).
- Creating the group or NPCs before **Créer un groupe**.
- Turning a monster into a Player, or proposing premade players.
- Hardcoded labels bypassing i18n.

**Tests**:

- Nominal: 4 PCs level 3, Modérée → budget 900 XP; Sbires ×4 + Boss ×1 → boss 540 XP (CR 1 to 2), sbires 90 XP each (CR 1/8 to 1/4).
- Nominal: three tiers split 50 / 30 / 20; one tier takes 100 %.
- Nominal: adding then removing tiers gives Adversaires → Sbires + Boss → Sbires + Lieutenants + Boss and back.
- Nominal: confirming creates the group then one NPC per slot with `groups` = the new group id.
- Nominal: `CodexService.searchMonsters` forwards `minCr` / `maxCr`, and omits them when unset.
- Edge: unchecking « Même niveau pour tous » keeps the shared level on every PC, labelled Joueur A, Joueur B, Joueur C ….
- Nominal: entering the Monstres step leaves every slot empty and **Suivant** disabled until each slot has a monster.
- Edge: budget below CR 1/8 XP → range CR 0 to CR 0.
- Edge: empty range → widened once, then a blocking information (not an error) and **Suivant** disabled.
- Edge: going back from step 5 (Groupe) to step 1 (Joueurs) and forward again keeps every input and monster choice.
- Edge: community library unavailable → the button is disabled with the unavailability tooltip.
- Guard: Annuler / Escape ask for confirmation; « Continuer » keeps the current step and inputs.
- Failure: a PC level outside 1–20 or a tier count outside its bounds disables **Suivant**.
- Failure: one NPC creation fails → group kept, error toast with the failed count.
- Failure: a 400 on the group name shows the error on the field and creates no NPC.

**References**:

- `services/web/client/src/components/dialogs/EncounterBuilderDialog.tsx`
- `services/web/client/src/components/dialogs/EncounterBuilderButton.tsx`
- `services/web/client/src/components/characterBuilder/BuilderBreadcrumb.tsx`
- `services/web/client/src/components/layout/Sidebar/SidebarContext.tsx`
- `services/web/client/src/app/[locale]/campaigns/[idCampaign]/page.tsx`
- `services/web/client/src/lib/encounterBuilder.ts`
- `services/web/client/src/lib/encounterProposals.ts`
- `services/web/client/src/lib/codexBatchCharacterCreate.ts`
- `services/web/client/src/services/CodexService.ts`
- `services/web/client/src/utils/challengeRating.utils.ts`
- Codex-API: `services/codex/api/src/resources/monsters/dtos/find-all.dto.ts`
- `docs/functional-rules.md` — FR-codex-search-filters, FR-player-space-codex-character-creation, FR-form-field-validation, FR-frontend-design
- `docs/design.md`

---

## FR-character-field-help: Character Sheet Field Help

**Rule**: In edit mode and in read mode, every field of the character sheet (PC and NPC) MUST offer a help icon that explains, in the user's language, what the field means in the game and which technical rules apply to it, so a beginner can learn the game from Chariot.

**Scope**:

- Applies to the character sheet in **edit mode and read mode** (outside and in session), PC and NPC, every tab (General, Combat, Magic, Inventory, History, Companions when it has fields), including the nested spell and action edit forms and the expanded details of action, ability and spell rows in read mode.
- Applies to the character builder **through the ruleset** (decision 2026-12-09, option B): a builder field whose ruleset definition names a sheet help (`sheetHelp`, FR-ruleset-character-builder) shows the same help button and popover, and the ability and skill rows of the builder show the per-ability / per-skill help. The builder's own field `help` text stays owned by FR-ruleset-character-builder. Does **not** apply to the other forms of the application (separate ticket).
- The help display mechanism complies with FR-tooltip-accessibility; error messages stay owned by FR-form-field-validation.
- Decision 2026-12-08 (ticket #861): recommended options adopted — sheet only, edit mode only, one help per field with grouped help for repeated items, real constraints only, texts written by Claude in fr/en/es and validated in French by the product owner.
- Decision 2026-12-09 (ticket #861, option B, replacing « edit mode only » and « one help per group » for skills and abilities): the help is also shown in read mode, next to every labelled value that has an edit field; each skill and each ability has its own help, in both modes. docs/design.md §5.3.4 is amended accordingly.
- Decision 2026-12-09 (character builder, option B, replacing « does not apply to the character builder »): the builder shows the sheet help on the fields the ruleset maps to a sheet field, never through a list of builder field ids in the client.
- Decision 2026-12-09 (display preference): each user can turn the help off from the profile preferences and at registration; it is on by default, existing accounts included, so everyone discovers it (the release notes tell them they can turn it off).

**Requirements**:

### Help trigger
- Each field label MUST be followed by a help button (`CircleHelp` icon, « ? »), visible on every device (desktop, tablet, phone), never hidden behind hover. In read mode, the button follows the visible label of the value (fact cell label, row label, section title); the read popover has the same content as the edit one.
- The button MUST open a popover on click, tap or keyboard (Enter / Space), the same behavior on every device; Escape or a click outside closes it and the focus goes back to the button.
- The button accessible name MUST be « Aide : {field label} » (translated), so several help buttons of the same card are distinguishable by screen readers.
- The button MUST NOT be inside the `<label>` element (clicking the label still focuses the field) and MUST NOT shift the field width; it keeps a touch target usable on a phone.
- One shared primitive MUST be used for every help button of the sheet (generalising the existing dice help popover); no per-field ad hoc tooltip.

### Help content
- The popover MUST show, in this order:
  1. the field label as its title;
  2. a short business explanation (one to three sentences) of what the field represents in the game and how it is used, in plain words for a beginner;
  3. a « Règles » block listing the field technical rules: required or optional, accepted value range or minimum / maximum, maximum number of characters when one exists, expected format (e.g. dice notation « 3d8+2 »), computed or automatic value when applicable.
- Technical rules MUST state only the constraints actually enforced by the client or the API. A text field without a length limit shows « Facultatif · aucune limite de caractères ». Adding new limits is out of scope.
- The constraints shown MUST come from the same source as the validation (shared constants), so the help cannot drift from the real behavior.
- Repeated items of the same kind (the saving throws, the coins, the spell slots) MUST have one help on the group title, not one per item (same principle as the legend rule of FR-tooltip-accessibility). A field with a distinct meaning inside a repeated row (e.g. an action damage, range, attack bonus) keeps its own help once per field kind.
- **Skills and abilities** (decision 2026-12-09): each of the six abilities and each skill MUST have its own help, in edit and read mode, in addition to the group help on the section title (which explains the notion). An ability help says what it measures and what it affects; a skill help says what it covers in play and names its associated ability (e.g. « Athlétisme (Force) »).
- Texts MUST be written for Chariot (original wording, no copy of rulebook text) and MUST exist in every supported locale.
- Units in help texts MUST follow the user's measurement preference (FR-measurement-units) when a distance, height or weight is mentioned.

### Display preference
- The help is a **per-user preference** « Afficher l'aide des champs », stored on the Mongo `User` as `showFieldHelp` (boolean, schema default `true`). Existing accounts read as `true` with no migration script; the value is returned by `GET /user/me`, changed through `PUT /user/me` (like the other display preferences of FR-measurement-units) and included in the profile data export.
- **Off**: no help button is rendered anywhere on the character sheet (edit and read mode, PC and NPC, in and outside session) nor in the character builder (the ruleset `help` texts of the builder stay shown); labels, layout and input constraints are unchanged (the bounds stay enforced, only their display disappears). **On**: the behavior of the sections above.
- The change applies at once on every open sheet of the current user (no reload); before the user is loaded, the help is shown (default `true`).
- **Profile**: the **Preferences** card (FR-profile-gdpr) shows a switch « Afficher l'aide des champs » with a one-line hint, in its own sub-section « Fiche de personnage » placed beside the « E-mails » sub-section (side by side from `sm`, stacked on a phone). It saves immediately, without « Edit profile »; on API failure the switch reverts and an error toast is shown.
- **Registration**: the Keycloak registration form shows a switch « Afficher l'aide sur les champs de la fiche de personnage » (native checkbox with `role="switch"`, decision 2026-12-10), **on by default**, never required, translated (every supported locale), aligned like the newsletter switch and placed right under it. The choice travels as the Keycloak user attribute `showFieldHelp` (`true` / `false`, a switch turned off MUST send `false`); the API copies it when it creates the Mongo user on first connection. A missing or unreadable attribute (social login, account created in the console) means `true`.

**Prohibitions**:

- Using a hover-only tooltip as the field help, or hiding the help button on desktop.
- Announcing a constraint (length, range, required) that is not enforced, or omitting one that is.
- Hardcoding help strings in components or leaving a locale without the text.

**Tests**:

- Nominal: in edit mode, a field (e.g. « Classe d'armure ») shows its help button; clicking it opens a popover with the title, the business explanation and the « Règles » block; Escape closes it and focus returns to the button.
- Nominal: the help button accessible name contains the field label; keyboard Enter / Space opens it.
- Nominal: in read mode, a value (e.g. « Classe d'armure ») shows its help button next to its label, with the same popover.
- Edge: each skill and each ability shows its own help in edit and read mode (skill help names its ability); a repeated group without per-item help (saving throws, coins) shows one help on its title only.
- Edge: the « Règles » block matches the shared constraint constants (required flag, min / max, max length); a field without limit shows « aucune limite de caractères ».
- Builder — nominal: a builder field with `sheetHelp: "alignment"` shows « Aide : Alignement » next to its title with the sheet popover; each ability row of the ability allocation and each row of the skills recap shows its own help.
- Builder — edge: a field without `sheetHelp` (granted choices, spells, summary) shows no help button; an unknown `sheetHelp` id shows none and breaks nothing.
- Preference — nominal: turning the profile switch off hides every help button of the open sheet at once and stores `showFieldHelp=false`; turning it on shows them again.
- Preference — edge: an existing account without the field reads `true`; registering with the switch off stores `false`, with the attribute missing stores `true`.
- Preference — failure: the update API call fails → the switch reverts, an error toast is shown, the help display is unchanged.
- Failure / guard: a parity test fails when a help key exists in one locale and is missing in another, or when an edit-mode field declared in the help catalog has no text.

**References**:

- `services/web/client/src/components/ui/field-help.tsx`
- `services/web/client/src/components/character/fieldHelp/CharacterFieldHelp.tsx`
- `services/web/client/src/lib/characterFieldHelp.ts` (constraints catalog, `fieldBounds`)
- `services/web/client/src/components/ui/info-tooltip.tsx`
- `services/web/client/src/components/ui/popover.tsx`
- `services/web/client/src/components/character/tabContents/**/form/`
- `services/web/client/src/components/character/tabContents/**/view/`, `general/shared/` (read mode: identity card, skills, abilities, saving throws, senses), `shared/StatsSummary.tsx`, `shared/listCard/`
- `services/web/client/src/components/character/tabContents/shared/StatisticsUpdate.tsx`, `NpcStatisticsUpdate.tsx`, `AbilitiesUpdateSection.tsx`
- `services/web/client/messages/fr.json`, `en.json`, `es.json`
- `services/web/client/src/components/profile/ProfilePreferencesSection.tsx` (preference switch)
- `services/web/client/src/components/characterBuilder/` (builder help, `BuilderFieldHelp`), `services/adventure/api/src/seeder/rulesets/dnd5e-2014/ruleset.json` (`sheetHelp` of the D&D 5e fields)
- `services/adventure/api/src/resources/user/schemas/user.schema.ts`, `user.service.ts`, `dto/update-user-profile.dto.ts` (`showFieldHelp`)
- `services/sso/keycloak/themes/chariot/login/register.ftl`, `services/sso/keycloak/realm.yml` (registration checkbox and attribute)
- `docs/functional-rules.md` — FR-tooltip-accessibility, FR-form-field-validation, FR-ruleset-character-builder, FR-measurement-units, FR-profile-gdpr
