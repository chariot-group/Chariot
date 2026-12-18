import { expect, test, type Page } from "@playwright/test";
import { env } from "@/env";
import { deleteKeycloakUser, findKeycloakUserId, hasKeycloakAdmin } from "@/keycloak";
import { deleteMailsTo, extractActionLink, hasMailpit, waitForMail } from "@/mailpit";

/**
 * Inscription en deux étapes, validation de l'e-mail, consentement newsletter, règles de noms.
 * FR-user-email-verification (New accounts, Link landing, Back to sign in, Verification e-mail layout),
 * FR-profile-gdpr (Newsletter consent), FR-user-profile-keycloak (noms).
 * Contexte vierge : on passe par le vrai formulaire d'inscription Keycloak.
 */

type Registration = { username: string; email: string; password: string };

function newRegistration(): Registration {
  const username = `e2e-reg-${Date.now().toString(36)}`;
  return { username, email: `${username}@e2e.chariot.test`, password: `E2e-${crypto.randomUUID()}-Aa1!` };
}

async function openRegistration(page: Page): Promise<void> {
  await page.goto(`/${env.locale}/welcome`); // `/{locale}` est la page d'accueil publique (FR-public-site)
  await page.waitForURL((url) => url.href.startsWith(env.keycloakUrl), { timeout: 30_000 });
  await page.locator('a[href*="login-actions/registration"]').click();
  await expect(page.locator("#kc-form-card")).toBeVisible();
}

async function fillRegistration(
  page: Page,
  reg: Registration,
  names: { firstName: string; lastName: string },
  newsletter: boolean,
): Promise<void> {
  await page.locator("#username").fill(reg.username);
  await page.locator("#firstName").fill(names.firstName);
  await page.locator("#lastName").fill(names.lastName);
  await page.locator("#email").fill(reg.email);
  await page.locator("#password").fill(reg.password);
  await page.locator("#password-confirm").fill(reg.password);
  if (newsletter) await page.locator('label[for="newsletterOptIn"]').click();
  await page.locator('#kc-form-card input[type="submit"]').click();
}

async function cleanup(reg: Registration): Promise<void> {
  await deleteKeycloakUser(await findKeycloakUserId(reg.username));
  await deleteMailsTo(reg.email);
}

test.describe("Inscription", () => {
  test.skip(!hasKeycloakAdmin(), "nettoyage des comptes créés : administration Keycloak requise");

  test("un prénom avec un chiffre est refusé sur le formulaire", async ({ page }) => {
    const reg = newRegistration();
    try {
      await openRegistration(page);
      await fillRegistration(page, reg, { firstName: "Jean3", lastName: "Dupont" }, false);

      await expect(page.locator("#input-error-firstname")).toBeVisible();
      await expect(page.locator("#kc-form-card")).toBeVisible();
      expect(await findKeycloakUserId(reg.username)).toBeUndefined();
    } finally {
      await cleanup(reg);
    }
  });

  test.describe("avec validation de l'e-mail", () => {
    test.skip(!hasMailpit(), "lecture des mails : MAILPIT_URL requis (dev)");

    test("inscription en 2 étapes, lien du mail, toast et newsletter dans le profil", async ({ page }) => {
      const reg = newRegistration();
      try {
        await test.step("étape 1 : formulaire avec la newsletter cochée", async () => {
          await openRegistration(page);
          await expect(page.locator("#newsletterOptIn")).not.toBeChecked();
          await fillRegistration(page, reg, { firstName: "JEAN-pierre", lastName: "dupont" }, true);
        });

        await test.step("étape 2 : écran de validation, sans accès à l'app", async () => {
          await expect(page.locator("#kc-verify-email-form")).toBeVisible();
          await expect(page.locator(".verify-email__lead")).toContainText(reg.email);
          expect(page.url().startsWith(env.keycloakUrl)).toBeTruthy();
        });

        const mail = await test.step("le mail contient le logo et un lien vers l'URL publique", async () => {
          const message = await waitForMail(reg.email);
          expect(message.HTML).toMatch(/<img[^>]+src="[^"]*\/assets\/email\/logo\.png"/);
          const link = extractActionLink(message);
          expect(link.startsWith(env.keycloakUrl)).toBeTruthy();
          return link;
        });

        await test.step("le lien amène sur Chariot avec le toast", async () => {
          await page.goto(mail);
          await page.waitForURL((url) => url.href.startsWith(env.webUrl), { timeout: 30_000 });
          await expect(page.getByText("Adresse e-mail validée")).toBeVisible();
          await expect(page).not.toHaveURL(/emailValidated=/);
        });

        await test.step("le profil montre les noms normalisés et la newsletter", async () => {
          await page.goto(`/${env.locale}/profile`);
          await expect(page.getByLabel("Full name")).toHaveText("Jean-Pierre Dupont");
          await expect(page.getByText("Newsletter : inscrit")).toBeVisible();
        });
      } finally {
        await cleanup(reg);
      }
    });

    test("« Revenir à la connexion » après validation dans un autre onglet ramène au login", async ({ page }) => {
      const reg = newRegistration();
      try {
        await openRegistration(page);
        await fillRegistration(page, reg, { firstName: "Test", lastName: "Retour" }, false);
        await expect(page.locator("#kc-verify-email-form")).toBeVisible();

        await test.step("valider le lien dans un deuxième onglet", async () => {
          const link = extractActionLink(await waitForMail(reg.email));
          const other = await page.context().newPage();
          await other.goto(link);
          await other.waitForURL((url) => url.href.startsWith(env.webUrl), { timeout: 30_000 });
          await other.close();
        });

        await test.step("le premier onglet revient à l'écran de connexion, sans connecter", async () => {
          await page.locator("#kc-back-to-sign-in").click();
          await expect(page.locator("#kc-login")).toBeVisible({ timeout: 30_000 });
          expect(page.url().startsWith(env.keycloakUrl)).toBeTruthy();
        });
      } finally {
        await cleanup(reg);
      }
    });
  });
});
