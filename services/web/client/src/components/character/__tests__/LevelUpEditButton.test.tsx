import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import messages from "@/../messages/fr.json";
import type { LevelUpStatus } from "@/services/LevelUpService";

// The menu is rendered open (static markup cannot open a Radix menu): items, disabled state and reasons are visible.
vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <div data-trigger="">{children}</div>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <div role="menu">{children}</div>,
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuItem: ({ children, disabled }: { children: React.ReactNode; disabled?: boolean }) => (
    <div
      role="menuitem"
      aria-disabled={disabled ? "true" : undefined}>
      {children}
    </div>
  ),
}));

import { hasLevelUpMenu, LevelUpEditButton } from "@/components/character/levelUp/LevelUpEditButton";

const status = (overrides: Partial<LevelUpStatus> = {}): LevelUpStatus => ({
  rulesetId: "r1",
  gameSystem: "dnd5e",
  builderLevel: 4,
  characterLevel: 4,
  answersSource: "stored",
  builderAnswers: { class: "fighter" },
  unavailableReason: null,
  draft: null,
  ...overrides,
});

const render = (value: LevelUpStatus | null, { characterLevel = 4, statusError = false } = {}) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <LevelUpEditButton
        onEdit={vi.fn()}
        status={value}
        statusError={statusError}
        characterLevel={characterLevel}
        onPrepare={vi.fn()}
        onPreview={vi.fn()}
        onDeleteDraft={vi.fn()}
      />
    </NextIntlClientProvider>,
  );

const items = (html: string) =>
  [...html.matchAll(/<div role="menuitem"( aria-disabled="true")?>(.*?)<\/div>/g)].map((match) => ({
    disabled: Boolean(match[1]),
    text: match[2].replace(/&#x27;/g, "'").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
  }));

describe("LevelUpEditButton — FR-character-level-up-draft (Entry point)", () => {
  it("nominal: « Modifier » stays the main action and the arrow offers to prepare the next level", () => {
    const html = render(status());

    expect(html).toContain('role="group"');
    // One joined frame: rounded outside, square inner corners, hairline divider (docs/design.md §5.2.1).
    expect(html).toContain("rounded-[13px] border border-frame");
    expect(html).toContain("border-l border-on-white/15");
    // Closed menu: the arrow points up.
    expect(html).toContain("lucide-chevron-up");
    expect(html).not.toContain("lucide-chevron-down");
    // Each item has its icon.
    expect(html).toContain("lucide-trending-up");
    expect(html).toContain("Modifier le personnage");
    expect(html).toContain('aria-label="Plus d&#x27;options de modification"');
    expect(items(html)).toEqual([{ disabled: false, text: "Préparer le niveau 5" }]);
  });

  it("nominal (draft): resume, apply and delete, the arrow name says a draft is ready", () => {
    const html = render(status({ draft: { baseLevel: 4, answers: {}, baseAnswers: null, updatedAt: null, stale: false } }));

    expect(html).toContain("brouillon du niveau 5 prêt");
    // No visual dot on the arrow: only its accessible name tells a draft is ready.
    expect(html).not.toContain("rounded-full");
    for (const icon of ["lucide-file-pen", "lucide-check", "lucide-trash"]) expect(html).toContain(icon);
    expect(items(html).map((item) => item.text)).toEqual([
      "Modifier le niveau 5",
      "Valider le niveau 5",
      "Supprimer le brouillon",
    ]);
  });

  it("nominal: a character created without the builder can prepare its next level too", () => {
    const html = render(status({ answersSource: "sheet", builderAnswers: null, builderLevel: null }));

    expect(items(html)).toEqual([{ disabled: false, text: "Préparer le niveau 5" }]);
  });

  it("guard: at level 20 no level-up is offered, a leftover draft can only be deleted", () => {
    const atMax = status({ characterLevel: 20, unavailableReason: "max-level" });
    expect(hasLevelUpMenu(atMax, 20)).toBe(false);
    // Before the status loads, the sheet level alone hides the menu: no flash of « Préparer le niveau 21 ».
    expect(hasLevelUpMenu(null, 20)).toBe(false);
    expect(hasLevelUpMenu(status(), 19)).toBe(true);

    const withDraft = status({
      characterLevel: 20,
      unavailableReason: "max-level",
      draft: { baseLevel: 19, answers: {}, baseAnswers: null, updatedAt: null, stale: true },
    });
    expect(hasLevelUpMenu(withDraft, 20)).toBe(true);
    const html = render(withDraft, { characterLevel: 20 });
    expect(items(html)).toEqual([{ disabled: false, text: "Supprimer le brouillon" }]);
    expect(html).not.toContain("niveau 21");
  });

  it("edge (stale): a draft after a level edited by hand cannot be resumed nor applied, only deleted", () => {
    const html = render(
      status({
        characterLevel: 6,
        draft: { baseLevel: 4, answers: {}, baseAnswers: null, updatedAt: null, stale: true },
      }),
    );

    expect(items(html).map((item) => item.disabled)).toEqual([true, true, false]);
    expect(html).toContain(messages.characterDetail.levelUp.staleDraft);
  });

  it("edge: the offered level is the global level of the sheet + 1", () => {
    const html = render(status({ characterLevel: 6 }), { characterLevel: 6 });

    expect(items(html)).toEqual([{ disabled: false, text: "Préparer le niveau 7" }]);
  });

  it("guard: while the status loads the arrow stays usable and the item says why it is disabled", () => {
    const html = render(null);

    expect(html).not.toMatch(/<button[^>]*disabled=""/);
    expect(items(html)).toEqual([{ disabled: true, text: "Préparer le niveau 5 Vérification du niveau suivant…" }]);
  });

  it("failure: a status that cannot be loaded never shows a wrong level", () => {
    const html = render(null, { statusError: true });

    expect(items(html)).toEqual([
      { disabled: true, text: "Préparer le niveau 5 Impossible de vérifier le niveau suivant" },
    ]);
    expect(html).not.toContain("niveau 0");
  });
});
