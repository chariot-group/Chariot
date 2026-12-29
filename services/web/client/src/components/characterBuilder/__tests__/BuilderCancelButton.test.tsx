import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

// The dialog only opens on a click (no DOM here): the stand-in records the props given to ConfirmDialog.
const confirmProps = vi.hoisted(() => ({ current: null as Record<string, unknown> | null }));
vi.mock("@/components/ui/confirm-dialog", () => ({
  ConfirmDialog: ({ children, ...props }: { children: React.ReactNode } & Record<string, unknown>) => {
    confirmProps.current = props;
    return <div data-testid="confirm-dialog">{children}</div>;
  },
}));
import messages from "@/../messages/fr.json";
import { BuilderCancelButton, hasBuilderProgress } from "@/components/characterBuilder/BuilderCancelButton";
import type { BuilderAnswers } from "@/lib/rulesetEngine/types";

/**
 * « Cancel » of the builder: red, confirmed once an answer was given.
 * @see FR-ruleset-character-builder — Web builder UI (Progress, « Cancel »)
 */

const render = (answers: BuilderAnswers, onCancel = vi.fn()) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <BuilderCancelButton
        answers={answers}
        onCancel={onCancel}
      />
    </NextIntlClientProvider>,
  );

describe("BuilderCancelButton — FR-ruleset-character-builder (cancel)", () => {
  beforeEach(() => {
    confirmProps.current = null;
  });

  it("nominal: with answers given, the red « Annuler » opens a confirmation whose « Abandonner » leaves", () => {
    const onCancel = vi.fn();
    const html = render({ race: "dwarf" }, onCancel);

    expect(html).toContain('data-testid="confirm-dialog"');
    expect(html).toContain("bg-destructive");
    expect(html).toContain('><span class="truncate">Annuler</span></button>');
    expect(confirmProps.current).toMatchObject({
      title: "Abandonner la création ?",
      description: "Les choix faits jusqu'ici seront perdus.",
      confirmLabel: "Abandonner",
      cancelLabel: "Continuer la création",
      onConfirm: onCancel,
    });
    // The confirm button keeps the dialog default: destructive.
    expect(confirmProps.current).not.toHaveProperty("confirmVariant");
  });

  it("edge: without any answer, « Annuler » (still red) leaves at once, with no confirmation", () => {
    expect(hasBuilderProgress({})).toBe(false);
    expect(hasBuilderProgress({ race: undefined, class: null })).toBe(false);
    const html = render({});

    expect(html).not.toContain('data-testid="confirm-dialog"');
    expect(html).toContain("bg-destructive");
    expect(confirmProps.current).toBeNull();
  });

  it("failure: opening the builder page never cancels by itself, the progress stays until « Abandonner »", () => {
    const onCancel = vi.fn();
    render({ targetLevel: 3 }, onCancel);

    expect(hasBuilderProgress({ targetLevel: 3 })).toBe(true);
    expect(onCancel).not.toHaveBeenCalled();
  });
});
