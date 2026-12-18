import type { BrowserContext, Page } from "@playwright/test";
import { env, testUser, type Role } from "@/env";

/**
 * Connexion via le vrai formulaire Keycloak (thème Chariot).
 * `/{locale}` est la page d'accueil publique (FR-public-site), qui ne charge pas Keycloak : on part de
 * `/{locale}/welcome`, la cible du lien « Se connecter » du site public, qui redirige vers le SSO.
 */
export async function loginThroughKeycloak(page: Page, role: Role, slot: number): Promise<void> {
  await loginWithCredentials(page, testUser(role, slot).username, env.password);
}

/**
 * Même parcours que `loginThroughKeycloak`, pour un compte quelconque (ex. compte jetable).
 * `landingPath` : page de l'app ouverte pour déclencher le SSO (par défaut `/{locale}/welcome`).
 * `waitForLanding: false` : attend seulement le retour sur l'app (compte bloqué par la porte
 * de validation d'e-mail, qui n'atteint pas de page d'atterrissage).
 */
export async function loginWithCredentials(
  page: Page,
  username: string,
  password: string,
  landingPath = `/${env.locale}/welcome`,
  { waitForLanding = true }: { waitForLanding?: boolean } = {},
): Promise<void> {
  await page.goto(landingPath);
  await page.waitForURL((url) => url.href.startsWith(env.keycloakUrl), { timeout: 30_000 });

  await page.locator("#username").fill(username);
  await page.locator("#password").fill(password);
  await page.locator("#kc-login").click();

  if (waitForLanding) {
    await waitForPostLoginLanding(page);
  } else {
    await page.waitForURL((url) => url.href.startsWith(env.webUrl), { timeout: 30_000 });
  }
}

/**
 * Attend la page d'atterrissage choisie par FR-post-auth-navigation (fiche, campagne ou accueil).
 * Le retour du SSO (`/fr#state=…&code=…`) déclenche encore une navigation : un `page.goto`
 * lancé avant serait interrompu (constaté sur WebKit mobile).
 */
export async function waitForPostLoginLanding(page: Page): Promise<void> {
  await page.waitForURL(
    (url) => url.href.startsWith(env.webUrl) && /\/(characters|campaigns|welcome)(\/|$|\?)/.test(url.pathname),
    { timeout: 30_000 },
  );
}

/**
 * FR-release-notes : la modale « Nouveautés » recouvre l'app au premier passage d'un compte.
 * Pour un compte créé pendant le scénario, l'identifiant n'est connu qu'après connexion :
 * on coupe la modale dès que l'app enregistre `chariot_user_id` (même clé que « ne plus afficher »).
 */
export async function muteReleaseNotes(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    const USER_ID_KEY = "chariot_user_id";
    const MUTED_KEY = "chariot_release_notes_muted";
    try {
      const storage = window.localStorage;
      const originalSetItem = Storage.prototype.setItem;
      const mute = (userId: string | null) => {
        originalSetItem.call(storage, MUTED_KEY, "true");
        if (userId) originalSetItem.call(storage, `${MUTED_KEY}_${userId}`, "true");
      };
      mute(storage.getItem(USER_ID_KEY));
      Storage.prototype.setItem = function (key: string, value: string) {
        originalSetItem.call(this, key, value);
        if (this === storage && key === USER_ID_KEY) mute(value);
      };
    } catch {
      // localStorage indisponible : la modale sera fermée par le scénario si besoin.
    }
  });
}
