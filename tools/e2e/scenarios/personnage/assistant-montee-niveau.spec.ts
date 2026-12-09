import type { Locator, Page } from "@playwright/test";
import type { PlayerSeed } from "@/api";
import { builderPageTitle, nextButton, requireBuilderRuleset } from "@/builder";
import { env, uniqueLabel } from "@/env";
import { deleteCharacters, gotoSettled } from "@/flows";
import { expect, test } from "@/fixtures";
import { SMOKE } from "@/tags";

/**
 * Montée de niveau préparée avec l'assistant, en brouillon, puis validée (FR-character-level-up-draft).
 * Couvre le bouton « Modifier » scindé (menu de la flèche, niveau global + 1, rien au niveau 20), le brouillon qui ne
 * change pas la fiche, la validation depuis le menu (aperçu détaillé) et depuis l'assistant (confirmation simple),
 * la suppression du brouillon, et un PJ créé sans l'assistant (base reconstruite depuis la fiche, données maison
 * ignorées et signalées). Une classe maison (seul cas bloquant) ne peut pas exister sur une fiche : l'API n'accepte que
 * les classes de sa liste ; ce cas reste couvert par le test unitaire de `sheetImport`.
 *
 * Prérequis : le ruleset du seed est publié (`npm run ruleset:import` dans adventure, v37 au moins pour `sheetImport`) ;
 * sinon les scénarios sont sautés. Hors `@smoke`, ils ne tournent que sur `desktop-chrome` (`FULL_MATRIX_ONLY`).
 */

/** Guerrier Nain des collines niveau 4 saisi à la main (libellés FR, nom de classe de la fiche). */
const HAND_MADE_FIGHTER: PlayerSeed = {
  profile: { race: "Nain", subrace: "Nain des collines", history: "Soldat" },
  progression: { level: 4, experience: 0 },
  class: [{ name: "Fighter", level: 4, hitDice: 10, hitDiceRemaining: 4 }],
  stats: {
    maxHitPoints: 44,
    currentHitPoints: 40,
    proficiencyBonus: 2,
    abilityScores: { strength: 16, dexterity: 14, constitution: 16, intelligence: 8, wisdom: 13, charisma: 10 },
  },
};

/** Même Guerrier, avec une race et un historique que les règles ne connaissent pas. */
const HOMEBREW_FIGHTER: PlayerSeed = {
  ...HAND_MADE_FIGHTER,
  profile: { race: "Forgelier", history: "Idiot du village" },
};

/** Points de vie entrés à la montée au niveau 5 (le Nain des collines y ajoute 1 : ténacité naine). */
const HIT_POINTS_GAINED = 7;

async function openSheet(page: Page, characterId: string): Promise<void> {
  await gotoSettled(page, `/${env.locale}/characters/${characterId}`, new RegExp(`/characters/${characterId}`));
  await expect(page.getByRole("button", { name: "Modifier le personnage", exact: true })).toBeVisible({
    timeout: 30_000,
  });
}

/** Flèche du bouton « Modifier » scindé (son nom dit si un brouillon est prêt). */
function levelUpArrow(page: Page): Locator {
  return page.getByRole("button", { name: /^Plus d'options de modification/ });
}

/** Ouvre le menu de la flèche et renvoie ses entrées, une fois le statut chargé (plus de « Vérification… »). */
async function openLevelUpMenu(page: Page): Promise<Locator> {
  await levelUpArrow(page).click();
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await expect(menu.getByText(/Vérification du niveau suivant/)).toHaveCount(0, { timeout: 20_000 });
  return menu;
}

/** Remplit la page « Montée au niveau 5 » puis avance jusqu'à la dernière page (Enregistrer / Valider). */
async function fillLevelFive(page: Page): Promise<void> {
  await expect(builderPageTitle(page, "Montée au niveau 5")).toBeVisible({ timeout: 30_000 });
  await page.getByRole("spinbutton", { name: /^Points de vie gagnés/ }).fill(String(HIT_POINTS_GAINED));
  while (await nextButton(page).isVisible()) await nextButton(page).click();
  await expect(page.getByRole("button", { name: "Valider le niveau 5", exact: true })).toBeVisible();
}

test.describe("Montée de niveau avec l'assistant", () => {
  test.beforeEach(async ({ player }) => {
    await requireBuilderRuleset(player.api);
  });

  test("un PJ créé à la main prépare le niveau 5 en brouillon puis le valide depuis le menu", async ({ player }) => {
    const name = uniqueLabel("Montée");
    const character = await player.api.createPlayer(name, HAND_MADE_FIGHTER);
    try {
      await openSheet(player.page, character._id);

      await test.step("la flèche propose le niveau global + 1", async () => {
        const menu = await openLevelUpMenu(player.page);
        await menu.getByRole("menuitem", { name: "Préparer le niveau 5" }).click();
        await expect(player.page).toHaveURL(new RegExp(`/characters/${character._id}/level-up`));
      });

      await test.step("l'assistant ne montre que le niveau 5 et signale une base reconstruite depuis la fiche", async () => {
        await expect(player.page.getByRole("heading", { level: 1, name: "Passage au niveau 5" })).toBeVisible({
          timeout: 30_000,
        });
        await expect(player.page.getByRole("note").filter({ hasText: "créé sans l'assistant" })).toBeVisible();
        await fillLevelFive(player.page);
      });

      await test.step("« Enregistrer le brouillon » revient à la fiche, qui ne change pas", async () => {
        await player.page.getByRole("button", { name: "Enregistrer le brouillon", exact: true }).click();
        await expect(player.page).toHaveURL(new RegExp(`/characters/${character._id}(?:[?#].*)?$`));
        const sheet = await player.api.getCharacter(character._id);
        expect(sheet.class?.[0]?.level).toBe(4);
        expect(sheet.stats?.maxHitPoints).toBe(44);
        await expect(levelUpArrow(player.page)).toHaveAccessibleName(
          "Plus d'options de modification, brouillon du niveau 5 prêt",
        );
      });

      await test.step("« Valider le niveau 5 » du menu ouvre l'aperçu détaillé puis applique les gains", async () => {
        const menu = await openLevelUpMenu(player.page);
        await expect(menu.getByRole("menuitem", { name: "Modifier le niveau 5" })).toBeVisible();
        await menu.getByRole("menuitem", { name: "Valider le niveau 5" }).click();
        const preview = player.page.getByRole("dialog", { name: "Valider le niveau 5" });
        await expect(preview).toBeVisible();
        await expect(preview.getByRole("note").filter({ hasText: "créé sans l'assistant" })).toBeVisible();
        await preview.getByRole("button", { name: "Valider le niveau 5", exact: true }).click();
        await expect(player.page.getByText(/passe au niveau 5/)).toBeVisible();
      });

      await test.step("la fiche passe au niveau 5 et le menu propose le niveau 6", async () => {
        await expect(async () => {
          const sheet = await player.api.getCharacter(character._id);
          expect(sheet.class?.[0]?.level).toBe(5);
          // Ajoutés aux valeurs de la fiche, pas recalculés : 44 + 7 + 1 (ténacité naine).
          expect(sheet.stats?.maxHitPoints).toBe(44 + HIT_POINTS_GAINED + 1);
          expect(sheet.stats?.currentHitPoints).toBe(40 + HIT_POINTS_GAINED + 1);
        }).toPass({ timeout: 15_000 });
        const status = await player.api.levelUpStatus(character._id);
        expect(status).toMatchObject({ characterLevel: 5, answersSource: "stored", draft: null });
        const menu = await openLevelUpMenu(player.page);
        await expect(menu.getByRole("menuitem", { name: "Préparer le niveau 6" })).toBeVisible();
      });
    } finally {
      await deleteCharacters(player.api, [character._id]);
    }
  });

  test(
    "valider depuis l'assistant demande une confirmation simple ; race et historique maison sont signalés",
    { tag: SMOKE },
    async ({ player }) => {
      const name = uniqueLabel("Forgelier");
      const character = await player.api.createPlayer(name, HOMEBREW_FIGHTER);
      try {
        await gotoSettled(
          player.page,
          `/${env.locale}/characters/${character._id}/level-up`,
          new RegExp(`/characters/${character._id}/level-up`),
        );

        await test.step("les valeurs inconnues des règles sont listées avec leur nature", async () => {
          await expect(builderPageTitle(player.page, "Montée au niveau 5")).toBeVisible({ timeout: 30_000 });
          const note = player.page.getByRole("note").filter({ hasText: "créé sans l'assistant" });
          await expect(note.getByRole("listitem")).toHaveText(["Race : Forgelier", "Historique : Idiot du village"]);
          await fillLevelFive(player.page);
        });

        await test.step("sur téléphone comme sur ordinateur, les 4 actions tiennent sur une ligne", async () => {
          const actions = ["Annuler", "Précédent", "Enregistrer le brouillon", "Valider le niveau 5"].map((label) =>
            player.page.getByRole("button", { name: label, exact: true }),
          );
          const tops = await Promise.all(actions.map(async (button) => (await button.boundingBox())?.y));
          expect(new Set(tops.map((top) => Math.round(top ?? -1))).size).toBe(1);
        });

        await test.step("une confirmation sans récapitulatif, puis retour à la fiche au niveau 5", async () => {
          await player.page.getByRole("button", { name: "Valider le niveau 5", exact: true }).click();
          const confirm = player.page.getByRole("dialog", { name: "Valider le niveau 5 ?" });
          await expect(confirm).toBeVisible();
          // Pas d'aperçu détaillé : le récapitulatif de l'assistant en tenait lieu.
          await expect(confirm.getByRole("list")).toHaveCount(0);
          await confirm.getByRole("button", { name: "Valider", exact: true }).click();
          await expect(player.page).toHaveURL(new RegExp(`/characters/${character._id}(?:[?#].*)?$`));
          await expect(player.page.getByText(/passe au niveau 5/)).toBeVisible();
        });

        await test.step("seuls les gains de la classe s'appliquent (aucune ténacité naine sans race reconnue)", async () => {
          await expect(async () => {
            const sheet = await player.api.getCharacter(character._id);
            expect(sheet.class?.[0]?.level).toBe(5);
            expect(sheet.stats?.maxHitPoints).toBe(44 + HIT_POINTS_GAINED);
            expect(sheet.profile).toMatchObject({ race: "Forgelier", history: "Idiot du village" });
          }).toPass({ timeout: 15_000 });
        });
      } finally {
        await deleteCharacters(player.api, [character._id]);
      }
    },
  );

  test("un brouillon se supprime depuis le menu, la fiche ne change pas", async ({ player }) => {
    const character = await player.api.createPlayer(uniqueLabel("Brouillon"), HAND_MADE_FIGHTER);
    try {
      await player.api.saveLevelUpDraft(character._id, 4);
      await openSheet(player.page, character._id);

      const menu = await openLevelUpMenu(player.page);
      await menu.getByRole("menuitem", { name: "Supprimer le brouillon" }).click();
      const dialog = player.page.getByRole("dialog", { name: "Supprimer le brouillon du niveau 5 ?" });
      await dialog.getByRole("button", { name: "Supprimer", exact: true }).click();
      await expect(player.page.getByText("Brouillon supprimé")).toBeVisible();

      expect((await player.api.levelUpStatus(character._id)).draft).toBeNull();
      expect((await player.api.getCharacter(character._id)).class?.[0]?.level).toBe(4);
      await expect(levelUpArrow(player.page)).toHaveAccessibleName("Plus d'options de modification");
    } finally {
      await deleteCharacters(player.api, [character._id]);
    }
  });

  test("au niveau 20, aucune montée de niveau n'est proposée", async ({ player }) => {
    const character = await player.api.createPlayer(uniqueLabel("Niveau 20"), {
      ...HAND_MADE_FIGHTER,
      progression: { level: 20, experience: 0 },
      class: [{ name: "Fighter", level: 20, hitDice: 10 }],
    });
    try {
      await openSheet(player.page, character._id);
      // Statut chargé (niveau maximum) : un seul bouton « Modifier », sans flèche ni entrée grisée.
      await expect.poll(async () => (await player.api.levelUpStatus(character._id)).unavailableReason).toBe("max-level");
      await expect(levelUpArrow(player.page)).toHaveCount(0);
      await expect(player.page.getByText("Préparer le niveau 21")).toHaveCount(0);
    } finally {
      await deleteCharacters(player.api, [character._id]);
    }
  });
});
