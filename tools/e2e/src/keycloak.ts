import { env, keycloakBase, type Role } from "@/env";

async function postForm(url: string, form: Record<string, string>): Promise<Response> {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(form),
  });
}

/** Token utilisateur via password grant (client public `chariot-app`, direct access activé). */
export async function getUserAccessToken(role: Role): Promise<string> {
  const response = await postForm(`${keycloakBase}/realms/${env.keycloakRealm}/protocol/openid-connect/token`, {
    grant_type: "password",
    client_id: env.keycloakClientId,
    username: env.users[role].username,
    password: env.password,
  });
  if (!response.ok) {
    throw new Error(`Connexion Keycloak impossible pour ${env.users[role].username} (HTTP ${response.status})`);
  }
  const body = (await response.json()) as { access_token: string };
  return body.access_token;
}

async function getAdminToken(): Promise<string> {
  const response = await postForm(`${keycloakBase}/realms/master/protocol/openid-connect/token`, {
    grant_type: "password",
    client_id: "admin-cli",
    username: env.keycloakAdminUser,
    password: env.keycloakAdminPassword,
  });
  if (!response.ok) {
    throw new Error(`Connexion admin Keycloak impossible (HTTP ${response.status}) — vérifier KEYCLOAK_ADMIN_*`);
  }
  const body = (await response.json()) as { access_token: string };
  return body.access_token;
}

/**
 * Crée le compte de test s'il n'existe pas et réinitialise son mot de passe.
 * Idempotent : peut être relancé à chaque exécution.
 */
async function ensureUser(adminToken: string, role: Role): Promise<void> {
  const user = env.users[role];
  const adminBase = `${keycloakBase}/admin/realms/${env.keycloakRealm}`;
  const headers = { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" };

  const search = await fetch(`${adminBase}/users?exact=true&username=${encodeURIComponent(user.username)}`, {
    headers,
  });
  if (!search.ok) throw new Error(`Recherche utilisateur Keycloak impossible (HTTP ${search.status})`);
  const existing = (await search.json()) as Array<{ id: string }>;

  let userId: string | undefined = existing[0]?.id;
  if (!userId) {
    const created = await fetch(`${adminBase}/users`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        username: user.username,
        email: `${user.username}@e2e.chariot.test`,
        firstName: user.firstName,
        lastName: user.lastName,
        enabled: true,
        emailVerified: true,
        requiredActions: [],
      }),
    });
    if (created.status !== 201) {
      throw new Error(`Création de ${user.username} impossible (HTTP ${created.status})`);
    }
    userId = created.headers.get("location")?.split("/").pop();
    if (!userId) throw new Error(`Identifiant Keycloak introuvable pour ${user.username}`);
  }

  // Existing accounts may predate the name rules or the e-mail migration: bring them back to a
  // usable state (valid names, verified address, no pending Keycloak action), or the account gate
  // blocks every scenario (FR-user-profile-keycloak, FR-user-email-verification).
  const normalize = await fetch(`${adminBase}/users/${userId}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      email: `${user.username}@e2e.chariot.test`,
      firstName: user.firstName,
      lastName: user.lastName,
      emailVerified: true,
      requiredActions: [],
    }),
  });
  if (!normalize.ok) throw new Error(`Mise à jour de ${user.username} impossible (HTTP ${normalize.status})`);

  const reset = await fetch(`${adminBase}/users/${userId}/reset-password`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ type: "password", value: env.password, temporary: false }),
  });
  if (!reset.ok) throw new Error(`Mot de passe de ${user.username} non défini (HTTP ${reset.status})`);
}

/** Provisionne tous les comptes de test. Sans identifiants admin, on suppose qu'ils existent déjà. */
export async function ensureTestUsers(): Promise<void> {
  if (!env.keycloakAdminUser || !env.keycloakAdminPassword) return;
  const adminToken = await getAdminToken();
  for (const role of Object.keys(env.users) as Role[]) {
    await ensureUser(adminToken, role);
  }
}

/** Administration Keycloak disponible (provisioning local) : sinon les scénarios qui en dépendent sont ignorés. */
export const hasKeycloakAdmin = (): boolean => !!env.keycloakAdminUser && !!env.keycloakAdminPassword;

export type DisposableUser = { id: string; username: string; email: string; password: string };

async function adminFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getAdminToken();
  return fetch(`${keycloakBase}/admin/realms/${env.keycloakRealm}${path}`, {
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
export async function createDisposableUser(options: { emailVerified: boolean }): Promise<DisposableUser> {
  const suffix = Date.now().toString(36);
  const username = `e2e-tmp-${suffix}`;
  const email = `${username}@e2e.chariot.test`;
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
