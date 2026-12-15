import { accountSlot, env, testUser } from "@/env";
import { expect, test } from "@/fixtures";
import { findKeycloakUserId, getKeycloakUser, hasKeycloakAdmin } from "@/keycloak";

/**
 * Consentement newsletter depuis l'interrupteur des Préférences du profil, base et Keycloak synchronisés.
 * FR-profile-gdpr (Newsletter consent, Keycloak kept in sync).
 */
test.describe("Newsletter dans le profil", () => {
  test("activer puis couper la newsletter met à jour le profil, l'API et Keycloak", async ({ player }, testInfo) => {
    const username = testUser("player", accountSlot(testInfo.parallelIndex)).username;
    const initial = (await player.api.getMe()).newsletterOptIn === true;
    const page = player.page;

    // FR-profile-gdpr : interrupteur de la carte Préférences, hors du formulaire d'édition. L'inscription est
    // immédiate ; la désinscription ouvre une confirmation qui exige au moins un motif.
    const saveChoice = async (checked: boolean) => {
      await page.goto(`/${env.locale}/profile`);
      const toggle = page.getByRole("switch", { name: "Recevoir la newsletter" });
      await expect(toggle).toBeVisible();
      if ((await toggle.getAttribute("aria-checked")) === String(checked)) return;
      await toggle.click();
      if (!checked) {
        const dialog = page.getByRole("dialog", { name: "Se désinscrire de la newsletter ?" });
        await expect(dialog).toBeVisible();
        const confirm = dialog.getByRole("button", { name: "Me désinscrire" });
        await expect(confirm).toBeDisabled();
        await dialog.getByRole("checkbox", { name: "Je reçois trop d'e-mails" }).click();
        await confirm.click();
        await expect(dialog).toBeHidden();
      }
      await expect(
        page.getByText(checked ? "Vous êtes inscrit·e à la newsletter." : "Vous êtes désinscrit·e de la newsletter."),
      ).toBeVisible();
      await expect(toggle).toHaveAttribute("aria-checked", String(checked));
    };

    try {
      for (const checked of [true, false]) {
        await test.step(`${checked ? "activer" : "couper"} la newsletter`, async () => {
          await saveChoice(checked);
          const me = await player.api.getMe();
          expect(me.newsletterOptIn).toBe(checked);
          expect(me.newsletterConsentAt).toBeTruthy();
          if (hasKeycloakAdmin()) {
            const id = await findKeycloakUserId(username);
            const kcUser = await getKeycloakUser(id!);
            expect(kcUser.attributes?.newsletterOptIn).toEqual([String(checked)]);
          }
        });
      }
    } finally {
      await player.api.setNewsletter(initial);
    }
  });
});
