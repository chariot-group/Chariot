import { accountSlots, env, hasKeycloakAdmin, keycloakBase, testEmail, testUser, type Role, type TestUser } from "@/env";

export { hasKeycloakAdmin };

async function postForm(url: string, form: Record<string, string>): Promise<Response> {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(form),
  });
}

/** Token d'un compte de test via password grant (client public `chariot-app`, direct access activé). */
export async function getUserAccessToken(role: Role, slot: number): Promise<string> {
  return getAccessToken(testUser(role, slot).username, env.password);
}

/** Token d'un compte quelconque (ex. compte jetable) via password grant. */
export async function getAccessToken(username: string, password: string): Promise<string> {
  const response = await postForm(`${keycloakBase}/realms/${env.keycloakRealm}/protocol/openid-connect/token`, {
    grant_type: "password",
    client_id: env.keycloakClientId,
    username,
    password,
  });
  if (!response.ok) {
    throw new Error(`Connexion Keycloak impossible pour ${username} (HTTP ${response.status})`);
  }
  const body = (await response.json()) as { access_token: string };
  return body.access_token;
}

/**
 * Indique si Keycloak accepte ce couple identifiant / mot de passe (password grant, client public).
 * Sert à vérifier un changement de mot de passe sans dépendre de l'app.
 */
export async function acceptsPassword(username: string, password: string): Promise<boolean> {
  const response = await postForm(`${keycloakBase}/realms/${env.keycloakRealm}/protocol/openid-connect/token`, {
    grant_type: "password",
    client_id: env.keycloakClientId,
    username,
    password,
  });
  if (response.ok) return true;
  // Keycloak répond 400 ou 401 `invalid_grant` selon la version pour des identifiants refusés.
  const body = (await response.json().catch(() => ({}))) as { error?: string; error_description?: string };
  if (body.error === "invalid_grant" && body.error_description === "Invalid user credentials") return false;
  throw new Error(
    `Vérification du mot de passe de ${username} impossible (HTTP ${response.status} ${body.error ?? ""} ${body.error_description ?? ""})`,
  );
}

/** Token admin mis en cache par worker, renouvelé 10 s avant expiration. */
let cachedAdminToken: { value: string; expiresAt: number } | undefined;

async function getAdminToken(): Promise<string> {
  if (cachedAdminToken && Date.now() < cachedAdminToken.expiresAt) return cachedAdminToken.value;
  const response = await postForm(`${keycloakBase}/realms/master/protocol/openid-connect/token`, {
    grant_type: "password",
    client_id: "admin-cli",
    username: env.keycloakAdminUser,
    password: env.keycloakAdminPassword,
  });
  if (!response.ok) {
    throw new Error(`Connexion admin Keycloak impossible (HTTP ${response.status}) — vérifier KEYCLOAK_ADMIN_*`);
  }
  const body = (await response.json()) as { access_token: string; expires_in?: number };
  const lifetimeMs = (body.expires_in ?? 60) * 1000;
  cachedAdminToken = { value: body.access_token, expiresAt: Date.now() + lifetimeMs - 10_000 };
  return body.access_token;
}

const adminBase = () => `${keycloakBase}/admin/realms/${env.keycloakRealm}`;

function adminHeaders(adminToken: string): Record<string, string> {
  return { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" };
}

async function findUserId(adminToken: string, username: string): Promise<string | undefined> {
  const search = await fetch(`${adminBase()}/users?exact=true&username=${encodeURIComponent(username)}`, {
    headers: adminHeaders(adminToken),
  });
  if (!search.ok) throw new Error(`Recherche utilisateur Keycloak impossible (HTTP ${search.status})`);
  const existing = (await search.json()) as Array<{ id: string }>;
  return existing[0]?.id;
}

type NewUser = TestUser;

async function createUser(adminToken: string, user: NewUser): Promise<string> {
  // Champs listés un à un : Keycloak refuse (400) tout champ inconnu de UserRepresentation.
  const { username, email, firstName, lastName } = user;
  const created = await fetch(`${adminBase()}/users`, {
    method: "POST",
    headers: adminHeaders(adminToken),
    body: JSON.stringify({
      username,
      email,
      firstName,
      lastName,
      enabled: true,
      emailVerified: true,
      requiredActions: [],
    }),
  });
  if (created.status !== 201) {
    throw new Error(`Création de ${user.username} impossible (HTTP ${created.status})`);
  }
  const userId = created.headers.get("location")?.split("/").pop();
  if (!userId) throw new Error(`Identifiant Keycloak introuvable pour ${user.username}`);
  // VERIFY_EMAIL is a default action: Keycloak adds it at creation despite `requiredActions: []`, and the
  // password grant then answers 400 (account not fully set up). Drop it, like `createDisposableUser`.
  const cleared = await fetch(`${adminBase()}/users/${userId}`, {
    method: "PUT",
    headers: adminHeaders(adminToken),
    body: JSON.stringify({ requiredActions: [] }),
  });
  if (!cleared.ok) throw new Error(`Actions requises de ${user.username} non retirées (HTTP ${cleared.status})`);
  return userId;
}

/**
 * Existing accounts may predate the name rules or the e-mail migration: bring them back to a
 * usable state (valid names, verified address, no pending Keycloak action), or the account gate
 * blocks every scenario (FR-user-profile-keycloak, FR-user-email-verification).
 */
async function normalizeExistingUser(adminToken: string, userId: string, user: NewUser): Promise<void> {
  const { email, firstName, lastName } = user;
  const normalize = await fetch(`${adminBase()}/users/${userId}`, {
    method: "PUT",
    headers: adminHeaders(adminToken),
    body: JSON.stringify({ email, firstName, lastName, emailVerified: true, requiredActions: [] }),
  });
  if (!normalize.ok) throw new Error(`Mise à jour de ${user.username} impossible (HTTP ${normalize.status})`);
}

async function setPassword(adminToken: string, userId: string, username: string, password: string): Promise<void> {
  const reset = await fetch(`${adminBase()}/users/${userId}/reset-password`, {
    method: "PUT",
    headers: adminHeaders(adminToken),
    body: JSON.stringify({ type: "password", value: password, temporary: false }),
  });
  if (!reset.ok) throw new Error(`Mot de passe de ${username} non défini (HTTP ${reset.status})`);
}

/**
 * Crée le compte de test d'un worker s'il n'existe pas et réinitialise son mot de passe.
 * Idempotent : peut être relancé à chaque exécution. Sans identifiants admin, on suppose qu'il existe.
 */
export async function ensureTestUser(role: Role, slot: number): Promise<void> {
  if (!hasKeycloakAdmin()) return;
  const adminToken = await getAdminToken();
  const user = testUser(role, slot);
  const existingId = await findUserId(adminToken, user.username);
  const userId = existingId ?? (await createUser(adminToken, user));
  if (existingId) await normalizeExistingUser(adminToken, existingId, user);
  await setPassword(adminToken, userId, user.username, env.password);
}

/** Provisionne les comptes de test de tous les workers. */
export async function ensureTestUsers(): Promise<void> {
  for (const slot of accountSlots) {
    for (const role of Object.keys(env.users) as Role[]) {
      await ensureTestUser(role, slot);
    }
  }
}

/** Compte jetable propre à un scénario : il peut être modifié sans gêner les autres. */
export type TemporaryAccount = NewUser & { password: string };

/** Préfixe des comptes jetables, pour les repérer (et les purger) dans Keycloak. */
export const TEMPORARY_ACCOUNT_PREFIX = "e2e-tmp-";

/**
 * Données uniques d'un compte jetable (rien n'est créé). Identifiant ≤ 30 caractères, minuscules.
 * `realMail` : adresse de la vraie boîte `E2E_EMAIL` (scénarios qui envoient un mail), fictive sinon.
 */
export function temporaryAccountData(tag: string, options: { realMail?: boolean } = {}): TemporaryAccount {
  const suffix = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const username = `${TEMPORARY_ACCOUNT_PREFIX}${tag}-${suffix}`.toLowerCase();
  return {
    username,
    email: testEmail(username, options),
    firstName: "Temporaire",
    lastName: "Etedeuxe",
    password: env.password,
  };
}

/** Crée un compte jetable via l'API admin (nécessite `KEYCLOAK_ADMIN_*`). */
export async function createTemporaryAccount(tag: string): Promise<TemporaryAccount> {
  const account = temporaryAccountData(tag);
  const adminToken = await getAdminToken();
  const userId = await createUser(adminToken, account);
  await setPassword(adminToken, userId, account.username, account.password);
  return account;
}

/** Attribue un rôle de realm (ex. `admin`) à un compte existant. */
async function grantRealmRole(adminToken: string, userId: string, roleName: string): Promise<void> {
  const roleResponse = await fetch(`${adminBase()}/roles/${encodeURIComponent(roleName)}`, {
    headers: adminHeaders(adminToken),
  });
  if (!roleResponse.ok) throw new Error(`Rôle Keycloak « ${roleName} » introuvable (HTTP ${roleResponse.status})`);
  const role = (await roleResponse.json()) as { id: string; name: string };
  const granted = await fetch(`${adminBase()}/users/${userId}/role-mappings/realm`, {
    method: "POST",
    headers: adminHeaders(adminToken),
    body: JSON.stringify([{ id: role.id, name: role.name }]),
  });
  if (!granted.ok) throw new Error(`Attribution du rôle « ${roleName} » impossible (HTTP ${granted.status})`);
}

/**
 * Compte jetable avec le rôle de realm `admin` : sert uniquement à créer / supprimer
 * les codes promo et d'affiliation via l'API paiement (`@IsAdmin`). À supprimer dans un `finally`.
 */
export async function createTemporaryAdminAccount(tag: string): Promise<TemporaryAccount> {
  const account = temporaryAccountData(tag);
  const adminToken = await getAdminToken();
  const userId = await createUser(adminToken, account);
  await setPassword(adminToken, userId, account.username, account.password);
  await grantRealmRole(adminToken, userId, "admin");
  return account;
}

/** Supprime un compte Keycloak par identifiant. Sans effet s'il n'existe pas. */
export async function deleteKeycloakAccount(username: string): Promise<void> {
  const adminToken = await getAdminToken();
  const userId = await findUserId(adminToken, username);
  if (!userId) return;
  const deleted = await fetch(`${adminBase()}/users/${userId}`, {
    method: "DELETE",
    headers: adminHeaders(adminToken),
  });
  if (!deleted.ok) throw new Error(`Suppression de ${username} impossible (HTTP ${deleted.status})`);
}

export type DisposableUser = { id: string; username: string; email: string; password: string };

async function adminFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getAdminToken();
  return fetch(`${adminBase()}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
}

/** Mot de passe aléatoire conforme à la politique (jamais affiché, propre à chaque compte jetable). */
function randomPassword(): string {
  return `E2e-${crypto.randomUUID()}-Aa1!`;
}

/**
 * Compte jetable, comme un compte existant d'avant les règles : aucune action Keycloak en attente.
 * `emailVerified: false` reproduit un compte migré (FR-user-email-verification).
 */
export async function createDisposableUser(options: {
  emailVerified: boolean;
  /** Adresse de la vraie boîte `E2E_EMAIL` : l'app y envoie le mail de validation. */
  realMail?: boolean;
}): Promise<DisposableUser> {
  const suffix = Date.now().toString(36);
  const username = `e2e-tmp-${suffix}`;
  const email = testEmail(username, options);
  const password = randomPassword();
  const created = await adminFetch("/users", {
    method: "POST",
    body: JSON.stringify({
      username,
      email,
      firstName: "Test",
      lastName: "Jetable",
      enabled: true,
      emailVerified: options.emailVerified,
      requiredActions: [],
      credentials: [{ type: "password", value: password, temporary: false }],
    }),
  });
  if (created.status !== 201) throw new Error(`Création de ${username} impossible (HTTP ${created.status})`);
  const id = created.headers.get("location")?.split("/").pop();
  if (!id) throw new Error(`Identifiant Keycloak introuvable pour ${username}`);
  // VERIFY_EMAIL is a default action for every new account: drop it, like a migrated account.
  const cleared = await adminFetch(`/users/${id}`, { method: "PUT", body: JSON.stringify({ requiredActions: [] }) });
  if (!cleared.ok) throw new Error(`Actions requises de ${username} non retirées (HTTP ${cleared.status})`);
  return { id, username, email, password };
}

/** Représentation complète (attributs compris). */
export async function getKeycloakUser(id: string): Promise<{ emailVerified?: boolean; attributes?: Record<string, string[]> }> {
  const response = await adminFetch(`/users/${id}`);
  if (!response.ok) throw new Error(`Lecture de l'utilisateur ${id} impossible (HTTP ${response.status})`);
  return response.json();
}

export async function findKeycloakUserId(username: string): Promise<string | undefined> {
  const response = await adminFetch(`/users?exact=true&username=${encodeURIComponent(username)}`);
  if (!response.ok) return undefined;
  const users = (await response.json()) as Array<{ id: string }>;
  return users[0]?.id;
}

export async function setEmailVerified(id: string, emailVerified: boolean): Promise<void> {
  const response = await adminFetch(`/users/${id}`, { method: "PUT", body: JSON.stringify({ emailVerified }) });
  if (!response.ok) throw new Error(`Mise à jour de ${id} impossible (HTTP ${response.status})`);
}

/** Suppression best effort (nettoyage en `finally`). */
export async function deleteKeycloakUser(id: string | undefined): Promise<void> {
  if (!id) return;
  await adminFetch(`/users/${id}`, { method: "DELETE" }).catch(() => undefined);
}

/** Token d'un compte jetable (password grant, comme `getUserAccessToken`). */
export async function getAccessTokenFor(username: string, password: string): Promise<string> {
  const response = await postForm(`${keycloakBase}/realms/${env.keycloakRealm}/protocol/openid-connect/token`, {
    grant_type: "password",
    client_id: env.keycloakClientId,
    username,
    password,
  });
  if (!response.ok) throw new Error(`Connexion Keycloak impossible pour ${username} (HTTP ${response.status})`);
  return ((await response.json()) as { access_token: string }).access_token;
}
