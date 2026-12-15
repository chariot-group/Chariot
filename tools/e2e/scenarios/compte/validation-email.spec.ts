import { expect, test } from "@playwright/test";
import { loginWithCredentials } from "@/auth";
import { canReceiveMail, env } from "@/env";
import {
  createDisposableUser,
  deleteKeycloakUser,
  getAccessTokenFor,
  hasKeycloakAdmin,
  setEmailVerified,
  type DisposableUser,
} from "@/keycloak";
import { deleteMailsTo } from "@/mailpit";

/**
 * Compte existant non validé (comme après la migration) : étape « E-mail » de la modale bloquante
 * et verrou de l'API. FR-user-email-verification (In-app e-mail step, Address shown once, Gate footer,
 * Resend, Gate release, API).
 */
test.describe("Validation de l'e-mail d'un compte existant", () => {
  test.skip(!hasKeycloakAdmin(), "compte jetable : administration Keycloak requise");

  let user: DisposableUser | undefined;

  test.afterEach(async () => {
    await deleteKeycloakUser(user?.id);
    if (user) await deleteMailsTo(user.email);
    user = undefined; // un test ignoré ne doit pas resupprimer le compte du test précédent
  });

  test("l'API refuse les routes protégées mais laisse celles de la modale", async () => {
    user = await createDisposableUser({ emailVerified: false });
    const token = await getAccessTokenFor(user!.username, user!.password);
    const call = (path: string) =>
      fetch(`${env.gatewayUrl}/api${path}`, { headers: { Authorization: `Bearer ${token}` } });

    const me = await call("/user/me");
    expect(me.status).toBe(200);
    const body = (await me.json()) as { data: { accountStatus?: { emailVerified?: boolean } } };
    expect(body.data.accountStatus?.emailVerified).toBe(false);

    const campaigns = await call("/campaigns");
    expect(campaigns.status).toBe(403);
    expect(await campaigns.text()).toContain("EMAIL_NOT_VERIFIED");
  });

  test("étape « E-mail » : adresse modifiable sur place, envoi dans le pied, libération automatique", async ({ page }) => {
    // La première connexion envoie le mail de validation : il faut une boîte qui le reçoive.
    test.skip(!canReceiveMail(), "envoi du mail de validation : MAILPIT_URL (dev) ou E2E_EMAIL requis");
    user = await createDisposableUser({ emailVerified: false, realMail: true });
    await loginWithCredentials(page, user.username, user.password, undefined, { waitForLanding: false });

    const gate = page.getByRole("dialog", { name: "Validez votre adresse e-mail" });
    const address = gate.locator("#account-gate-email");
    const edit = gate.getByRole("button", { name: "Modifier l'adresse e-mail" });
    const logout = gate.getByRole("button", { name: "Se déconnecter" });
    const send = gate.getByRole("button", { name: /M'envoyer l'e-mail de validation|Renvoyer l'e-mail/ });

    await test.step("l'adresse est affichée une fois, dans un champ désactivé", async () => {
      await expect(gate).toBeVisible({ timeout: 30_000 });
      await expect(address).toBeDisabled();
      await expect(address).toHaveValue(user!.email);
      await expect(logout).toBeEnabled();
    });

    await test.step("le compte à rebours est dans le bouton d'envoi tant qu'il est désactivé", async () => {
      // Première connexion : l'API envoie le mail tout de suite, le renvoi attend son délai.
      await expect(send).toBeDisabled();
      await expect(send).toHaveText(/\(\d+ s\)/);
    });

    await test.step("modifier : le champ s'active, envoi et déconnexion sont grisés", async () => {
      await edit.click();
      await expect(address).toBeEnabled();
      await expect(address).toBeFocused();
      await expect(gate.getByRole("button", { name: "Enregistrer et envoyer" })).toBeVisible();
      await expect(logout).toBeDisabled();
      await expect(send).toBeDisabled();
    });

    await test.step("Échap annule, restaure l'adresse et rend le focus au crayon", async () => {
      await address.fill("autre@e2e.chariot.test");
      await address.press("Escape");
      await expect(address).toBeDisabled();
      await expect(address).toHaveValue(user!.email);
      await expect(edit).toBeFocused();
      await expect(gate).toBeVisible();
      await expect(logout).toBeEnabled();
    });

    await test.step("validée ailleurs : la modale se ferme seule avec le toast", async () => {
      await setEmailVerified(user!.id, true);
      await expect(gate).toBeHidden({ timeout: 20_000 });
      await expect(page.getByText("Adresse e-mail validée")).toBeVisible();
    });
  });
});
