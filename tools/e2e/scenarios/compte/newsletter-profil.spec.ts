import { env } from "@/env";
import { expect, test } from "@/fixtures";
import { findKeycloakUserId, getKeycloakUser, hasKeycloakAdmin } from "@/keycloak";

/**
 * Consentement newsletter depuis le formulaire du profil, base et Keycloak synchronisés.
 * FR-profile-gdpr (Newsletter consent, Keycloak kept in sync).
 */
test.describe("Newsletter dans le profil", () => {
  test("cocher puis décocher la newsletter met à jour le profil, l'API et Keycloak", async ({ player }) => {
    const initial = (await player.api.getMe()).newsletterOptIn === true;
    const page = player.page;

    const saveChoice = async (checked: boolean) => {
      await page.goto(`/${env.locale}/profile`);
      await page.getByRole("button", { name: "Mettre à jour le profil" }).click();
      const box = page.getByRole("checkbox", { name: "Recevoir la newsletter" });
      await expect(box).toBeVisible();
      if ((await box.getAttribute("aria-checked")) !== String(checked)) await box.click();
      await page.getByRole("button", { name: "Mettre à jour le profil" }).click();
      await expect(page.getByText(`Newsletter : ${checked ? "inscrit" : "non inscrit"}`)).toBeVisible();
    };

    try {
      for (const checked of [true, false]) {
        await test.step(`${checked ? "cocher" : "décocher"} la newsletter`, async () => {
          await saveChoice(checked);
          const me = await player.api.getMe();
          expect(me.newsletterOptIn).toBe(checked);
          expect(me.newsletterConsentAt).toBeTruthy();
          if (hasKeycloakAdmin()) {
            const id = await findKeycloakUserId(env.users.player.username);
            const kcUser = await getKeycloakUser(id!);
            expect(kcUser.attributes?.newsletterOptIn).toEqual([String(checked)]);
          }
        });
      }
    } finally {
      await player.api.updateMe({ newsletterOptIn: initial });
    }
  });
});
