import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  CREATE_CHARACTER_BUILDER_BUTTON,
  CREATE_CHARACTER_DIALOG_CONTENT,
  CREATE_CHARACTER_LIBRARY_SECTION,
  CREATE_CHARACTER_MANUAL_GROUP,
  CREATE_CHARACTER_NPC_BUTTON,
  CREATE_CHARACTER_PLAYER_BUTTON,
} from "@/components/dialogs/createCharacterDialogStyles";

const dialogSource = readFileSync(
  resolve(fileURLToPath(new URL("..", import.meta.url)), "CreateCharacterDialog.tsx"),
  "utf8",
);

describe("CreateCharacterDialog — styles", () => {
  it("nominal: player and NPC buttons share the same dark secondary hierarchy", () => {
    const player = cn(
      buttonVariants({
        variant: "secondary",
        className: CREATE_CHARACTER_PLAYER_BUTTON,
      }),
    );
    const npc = cn(
      buttonVariants({
        variant: "secondary",
        className: CREATE_CHARACTER_NPC_BUTTON,
      }),
    );

    expect(player).toBe(npc);
    expect(player).toContain("bg-gray-middle-light text-white");
    expect(player).not.toMatch(/(^|\s)bg-white(\s|$)/);
    expect(player).toContain("focus-visible:ring-2");
    expect(dialogSource).toMatch(/variant="secondary"\s+aria-label=\{t\("createCharacterPlayerAriaLabel"\)\}/);
    expect(dialogSource).toMatch(/variant="secondary"\s+aria-label=\{t\("createCharacterNpcAriaLabel"\)\}/);
    expect(dialogSource).not.toMatch(/variant="primary"/);
    expect(dialogSource).toMatch(/className=\{CREATE_CHARACTER_NPC_BUTTON\}/);
    expect(dialogSource).toMatch(/<Bot aria-hidden="true" \/>/);
  });

  it("edge: NPC-only mode keeps the NPC button alone on a single column", () => {
    expect(dialogSource).toContain('npcOnly && "sm:grid-cols-1"');
    expect(dialogSource).toMatch(/\{!npcOnly \? \(\s*<Button/);
  });

  it("edge: manual buttons stay on one line, side by side from sm and stacked on mobile", () => {
    const player = cn(
      buttonVariants({
        variant: "secondary",
        className: CREATE_CHARACTER_PLAYER_BUTTON,
      }),
    );

    expect(player).toContain("whitespace-nowrap");
    expect(player).toContain("h-9");
    expect(CREATE_CHARACTER_MANUAL_GROUP).toContain("grid-cols-1");
    expect(CREATE_CHARACTER_MANUAL_GROUP).toContain("sm:grid-cols-2");
    expect(CREATE_CHARACTER_DIALOG_CONTENT).toContain("gap-6");
    expect(CREATE_CHARACTER_DIALOG_CONTENT).not.toContain("dialog-close");
    expect(CREATE_CHARACTER_DIALOG_CONTENT).not.toMatch(/(^|\s)p-/);
    expect(dialogSource).toContain('<DialogTitle>{t("createCharacterDialogTitle")}</DialogTitle>');
  });

  it("failure guard: library section has no card frame and stays dimmed when the Codex is unavailable", () => {
    expect(CREATE_CHARACTER_LIBRARY_SECTION).not.toMatch(/(^|\s)(border|bg-|rounded|p-\d)/);
    expect(dialogSource).toContain('!isCodexAvailable && "opacity-60"');
    expect(dialogSource).toContain("aria-describedby={!isCodexAvailable ? libraryUnavailableMessageId : undefined}");
    expect(dialogSource).not.toContain("ring-1 ring-white/12");
  });

  it("edge: library icon sits on the title line and the description starts under the icon", () => {
    const titleLine = dialogSource.match(
      /<p className="flex items-center gap-2[^"]*">\s*<BookOpen[\s\S]*?createCharacterLibrarySectionTitle[\s\S]*?<\/p>/,
    )?.[0];

    expect(titleLine).toBeTruthy();
    expect(titleLine).not.toContain("createCharacterLibrarySectionDescription");
    expect(dialogSource).not.toMatch(/<BookOpen[\s\S]{0,120}\/>\s*<div/);
  });
});

describe("CreateCharacterDialog — builder icon (FR-ruleset-character-builder)", () => {
  it("nominal: the builder icon is neutral like the Player and NPC icons (no accent color)", () => {
    expect(dialogSource).toContain('<ScrollText aria-hidden="true" />');
    expect(dialogSource).not.toMatch(/<ScrollText[^>]*className=/);
  });
});

describe("CreateCharacterDialog — builder first (FR-ruleset-character-builder, Entry point, default choice)", () => {
  const builderAt = dialogSource.indexOf('aria-label={t("createCharacterBuilderAriaLabel")}');
  const playerAt = dialogSource.indexOf('aria-label={t("createCharacterPlayerAriaLabel")}');
  const npcAt = dialogSource.indexOf('aria-label={t("createCharacterNpcAriaLabel")}');

  it("nominal: the builder is the first choice (focused on open), before the blank Player and NPC sheets", () => {
    expect(builderAt).toBeGreaterThan(-1);
    expect(builderAt).toBeLessThan(playerAt);
    expect(playerAt).toBeLessThan(npcAt);
    // Nothing focusable between the header and the builder: Radix focuses it when the dialog opens.
    const beforeBuilder = dialogSource.slice(
      dialogSource.indexOf("</DialogHeader>"),
      dialogSource.lastIndexOf("{!npcOnly ? (", builderAt),
    );
    expect(beforeBuilder).not.toMatch(/<(Button|button|a|input)\b/);
  });

  it("edge: the recommendation is said in text (badge), not by color only, and the builder keeps a neutral button", () => {
    expect(dialogSource).toMatch(/<Badge\s+variant="outline"[\s\S]*?createCharacterBuilderRecommended/);
    expect(CREATE_CHARACTER_BUILDER_BUTTON).toContain("h-auto");
    expect(dialogSource).toMatch(/variant="secondary"\s+aria-label=\{t\("createCharacterBuilderAriaLabel"\)\}/);
  });

  it("failure guard: NPC-only mode renders no builder, so the NPC blank sheet is the first control", () => {
    const builderBlock = dialogSource.slice(dialogSource.lastIndexOf("{!npcOnly ? (", builderAt), builderAt);
    expect(builderBlock).toContain("{!npcOnly ? (");
  });
});
