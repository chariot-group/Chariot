import { expect, test, type Page } from "@playwright/test";
import { loginWithCredentials, muteReleaseNotes } from "@/auth";
import { canReceiveMail, env, testUser } from "@/env";
import {
  deleteKeycloakAccount,
  findKeycloakUserId,
  hasKeycloakAdmin,
  setEmailVerified,
  temporaryAccountData,
  type TemporaryAccount,
} from "@/keycloak";

/**
 * Création de compte via la page d'inscription Keycloak (thème Chariot, `registrationAllowed`).
 * - FR-post-auth-navigation : un compte neuf, sans personnage, atterrit sur `/welcome`.
 * - FR-user-profile-keycloak : le profil affiche ensuite les informations saisies.
 * Contexte vierge (pas de storageState). Les champs Keycloak sont visés par `id` :
 * le thème n'a pas de `<label>`, seulement des placeholders traduits.
 */

async function openRegistrationPage(page: Page): Promise<void> {
  await page.goto(`/${env.locale}/welcome`); // `/{locale}` est la page d'accueil publique (FR-public-site)
  await page.waitForURL((url) => url.href.startsWith(env.keycloakUrl), { timeout: 30_000 });
  await page.locator("#kc-registration a").click();
  await expect(page.locator("#password-confirm")).toBeVisible();
}

async function fillRegistrationForm(page: Page, account: TemporaryAccount): Promise<void> {
  await page.locator("#username").fill(account.username);
  await page.locator("#firstName").fill(account.firstName);
  await page.locator("#lastName").fill(account.lastName);
  await page.locator("#email").fill(account.email);
  await page.locator("#password").fill(account.password);
  await page.locator("#password-confirm").fill(account.password);
  await page.locator("#kc-form-card input[type=submit]").click();
}

test.describe("Inscription", () => {
  test("un visiteur crée son compte et arrive sur l'accueil", async ({ page, context }) => {
    test.skip(!hasKeycloakAdmin(), "KEYCLOAK_ADMIN_* requis pour supprimer le compte créé");
    // Keycloak envoie le mail de validation dès l'inscription : il faut une boîte qui le reçoive.
    test.skip(!canReceiveMail(), "envoi du mail de validation : MAILPIT_URL (dev) ou E2E_EMAIL requis");
    const account = temporaryAccountData("inscription", { realMail: true });
    await muteReleaseNotes(context);

    try {
      await test.step("ouvrir la page d'inscription depuis le login", async () => {
        await openRegistrationPage(page);
      });

      await test.step("remplir et envoyer le formulaire", async () => {
        await fillRegistrationForm(page, account);
      });

      // FR-user-email-verification : VERIFY_EMAIL est une action par défaut, Keycloak affiche d'abord son écran
      // de validation (le lien du mail est couvert par compte/inscription.spec.ts, avec Mailpit).
      await test.step("écran de validation de l'e-mail, sans accès à l'app", async () => {
        await expect(page.locator("#kc-verify-email-form")).toBeVisible({ timeout: 30_000 });
        expect(page.url().startsWith(env.keycloakUrl)).toBeTruthy();
      });

      await test.step("arriver sur l'accueil (aucun personnage) une fois l'e-mail validé", async () => {
        await setEmailVerified((await findKeycloakUserId(account.username))!, true);
        await page.context().clearCookies();
        await loginWithCredentials(page, account.username, account.password);
        await expect(page).toHaveURL(new RegExp(`/${env.locale}/welcome`));
      });

      await test.step("retrouver ses informations sur le profil", async () => {
        await page.goto(`/${env.locale}/profile`);
        await expect(page.getByLabel("Username")).toHaveText(account.username);
        await expect(page.getByLabel("Full name")).toHaveText(`${account.firstName} ${account.lastName}`);
        await expect(page.getByLabel("Email address")).toHaveText(account.email);
      });
    } finally {
      await deleteKeycloakAccount(account.username);
    }
  });

  test("l'identifiant passe en minuscules pendant la saisie", async ({ page }) => {
    // FR-user-profile-keycloak, « Username rules » : Keycloak stocke l'identifiant en minuscules.
    await openRegistrationPage(page);
    const username = page.locator("#username");

    await test.step("une majuscule tapée devient une minuscule", async () => {
      await username.pressSequentially("Elvis");
      await expect(username).toHaveValue("elvis");
    });

    await test.step("un collage est converti et le curseur reste en place", async () => {
      await username.fill("JoHn_DOE");
      await expect(username).toHaveValue("john_doe");
      await username.evaluate((el: HTMLInputElement) => el.setSelectionRange(4, 4));
      await page.keyboard.type("X");
      await expect(username).toHaveValue("johnx_doe");
      await expect.poll(() => username.evaluate((el: HTMLInputElement) => el.selectionStart)).toBe(5);
    });
  });

  test("sans JavaScript, Keycloak enregistre quand même l'identifiant en minuscules", async ({ page, browser }) => {
    test.skip(!hasKeycloakAdmin(), "KEYCLOAK_ADMIN_* requis pour lire puis supprimer le compte créé");
    const account = temporaryAccountData("casse");
    const typed = account.username.toUpperCase();

    // URL d'autorisation obtenue avec JS, rejouée en page d'inscription dans un contexte sans JS.
    await page.goto(`/${env.locale}/welcome`); // `/{locale}` est la page d'accueil publique (FR-public-site)
    await page.waitForURL((url) => url.href.startsWith(env.keycloakUrl), { timeout: 30_000 });
    const registrationUrl = page
      .url()
      .replace("/protocol/openid-connect/auth?", "/protocol/openid-connect/registrations?");
    const noScript = await browser.newContext({ javaScriptEnabled: false });

    try {
      const raw = await noScript.newPage();
      await raw.goto(registrationUrl);
      await raw.locator("#username").fill(typed);
      await expect(raw.locator("#username")).toHaveValue(typed);
      await fillRegistrationForm(raw, { ...account, username: typed });

      await expect.poll(() => findKeycloakUserId(account.username), { timeout: 15_000 }).toBeDefined();
    } finally {
      await noScript.close();
      await deleteKeycloakAccount(account.username);
    }
  });

  test("un identifiant déjà pris reste sur Keycloak avec une erreur", async ({ page }) => {
    const account = { ...temporaryAccountData("doublon"), username: testUser("player", 0).username };

    await openRegistrationPage(page);
    await fillRegistrationForm(page, account);

    await expect(page).toHaveURL((url) => url.href.startsWith(env.keycloakUrl));
    await expect(page.locator("#input-error-username")).toBeVisible();
    await expect(page.locator("#username")).toHaveAttribute("aria-invalid", "true");
  });
});
