import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";
import messages from "@/../messages/fr.json";
import { CharacterFieldHelp, LabelWithHelp } from "@/components/character/fieldHelp/CharacterFieldHelp";
import { KeyStat } from "@/components/character/tabContents/shared/StatsSummary";

/** @see FR-character-field-help */

// Static render: the popover content is rendered inline so its text can be checked.
vi.mock("radix-ui", () => ({
  Popover: {
    Root: ({ children }: { children: ReactNode }) => children,
    Trigger: ({ children }: { children: ReactNode }) => children,
    Close: ({ children }: { children: ReactNode }) => children,
    Portal: ({ children }: { children: ReactNode }) => children,
    Content: ({ children, className }: { children: ReactNode; className?: string }) => (
      <div
        data-testid="popover"
        className={className}>
        {children}
      </div>
    ),
  },
}));

const render = (node: ReactNode) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      timeZone="UTC"
      messages={messages}>
      {node}
    </NextIntlClientProvider>,
  );

describe("CharacterFieldHelp", () => {
  it("nominal: a button named after the field opens the title, explanation and rules", () => {
    const html = render(
      <CharacterFieldHelp
        field="armorClass"
        label="Classe d'armure"
      />,
    );

    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Aide : Classe d&#x27;armure"');
    expect(html).toContain("La classe d&#x27;armure (CA)");
    expect(html).toContain("Règles");
    expect(html).toContain("Facultatif");
    expect(html).toContain("Nombre, 0 minimum");
  });

  it("nominal: a required field lists « Obligatoire »", () => {
    const html = render(
      <CharacterFieldHelp
        field="actionName"
        label="Nom"
      />,
    );

    expect(html).toContain("Obligatoire");
    expect(html).not.toContain("Facultatif");
  });

  it("nominal: a dice field explains the dice notation in its rules", () => {
    const html = render(
      <CharacterFieldHelp
        field="actionDamage"
        label="Dégâts"
      />,
    );

    expect(html).toContain("3d8 = 3 dés à 8 faces");
  });

  it("edge: a free text field states it has no character limit", () => {
    const html = render(
      <CharacterFieldHelp
        field="backstory"
        label="Histoire"
      />,
    );

    expect(html).toContain("Aucune limite de caractères");
  });
});

describe("LabelWithHelp", () => {
  it("nominal: the help button sits next to the label, never inside it", () => {
    const html = render(
      <LabelWithHelp
        field="level"
        htmlFor="character-level">
        Niveau
      </LabelWithHelp>,
    );

    expect(html).toMatch(/<label[^>]*for="character-level"[^>]*>Niveau<\/label>/);
    const label = html.match(/<label[\s\S]*?<\/label>/)?.[0] ?? "";
    expect(label).not.toContain("button");
    expect(html).toContain('aria-label="Aide : Niveau"');
    expect(html).toContain("Nombre entre 1 et 20");
  });

  it("edge: a repeated row hides its help (showHelp false)", () => {
    const html = render(
      <LabelWithHelp
        field="damageType"
        htmlFor="damage-1-type"
        showHelp={false}>
        Type de dégâts
      </LabelWithHelp>,
    );

    expect(html).toContain("Type de dégâts");
    expect(html).not.toContain("<button");
  });
});

describe("read mode", () => {
  it("nominal: a fact cell shows its help next to the label, titled with the full field name", () => {
    const html = render(
      <KeyStat
        label="CA"
        accessibleLabel="Classe d'armure 15"
        icon={null}
        value={15}
        help="armorClass"
        helpLabel="Classe d'armure"
      />,
    );

    expect(html).toContain('aria-label="Aide : Classe d&#x27;armure"');
    expect(html).toContain("La classe d&#x27;armure (CA)");
  });

  it("edge: a fact cell without help renders no help button", () => {
    const html = render(
      <KeyStat
        label="CA"
        accessibleLabel="Classe d'armure 15"
        icon={null}
        value={15}
      />,
    );

    expect(html).not.toContain("<button");
  });

  it("nominal: a skill help names its ability", () => {
    const html = render(
      <CharacterFieldHelp
        field="skillAthletics"
        label="Athlétisme"
      />,
    );

    expect(html).toContain("Athlétisme (Force)");
    expect(html).toContain("bonus de maîtrise");
  });
});

describe("display preference (FR-character-field-help: Display preference)", () => {
  const storeWith = (user: { showFieldHelp?: boolean } | null) => {
    let state = { user: { user } };
    const listeners = new Set<() => void>();
    return {
      getState: () => state,
      subscribe: (listener: () => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      dispatch: vi.fn(),
      replace: (next: typeof state) => {
        state = next;
        listeners.forEach((listener) => listener());
      },
    };
  };
  const renderWithStore = (store: ReturnType<typeof storeWith>) =>
    render(
      <Provider store={store as unknown as Parameters<typeof Provider>[0]["store"]}>
        <LabelWithHelp
          field="armorClass"
          htmlFor="ac">
          Classe d&apos;armure
        </LabelWithHelp>
      </Provider>,
    );

  it("nominal: an account with the help on shows the button", () => {
    expect(renderWithStore(storeWith({ showFieldHelp: true }))).toContain('data-slot="field-help"');
  });

  it("edge: an existing account without the field, or no user loaded yet, shows the help", () => {
    expect(renderWithStore(storeWith({}))).toContain('data-slot="field-help"');
    expect(renderWithStore(storeWith(null))).toContain('data-slot="field-help"');
  });

  it("failure guard: an account with the help off renders no button, the label stays", () => {
    const html = renderWithStore(storeWith({ showFieldHelp: false }));

    expect(html).not.toContain('data-slot="field-help"');
    expect(html).toContain("Classe d&#x27;armure");
  });
});
