/**
 * Link tokens of guest sheets kept in the tab session:
 * - the guest sheet of the builder progress, so every download of the same progress updates the same sheet (same QR
 *   code);
 * - the guest sheet whose save to the account is open in the creation form;
 * - the guest sheet the visitor asked to change before signing in (« Modifier avec l'assistant »).
 * @see FR-character-builder-guest — End of the builder without an account, Saving a guest sheet to an account
 */

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const GUEST_BUILDER_TOKEN_KEY = "chariot:guest-character:builder";
export const GUEST_PENDING_SAVE_KEY = "chariot:guest-character:pending-save";
export const GUEST_PENDING_EDIT_KEY = "chariot:guest-character:pending-edit";

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

const isGuestToken = (value: unknown): value is string => typeof value === "string" && TOKEN_PATTERN.test(value);

function read(storage: StorageLike | undefined, key: string): string | null {
  try {
    const value = storage?.getItem(key) ?? null;
    return isGuestToken(value) ? value : null;
  } catch {
    return null;
  }
}

function write(storage: StorageLike | undefined, key: string, token: string | null) {
  try {
    if (token && isGuestToken(token)) storage?.setItem(key, token);
    else storage?.removeItem(key);
  } catch {
    // Storage unavailable: a new download creates a new guest sheet, the save form falls back to a plain creation.
  }
}

export const loadGuestBuilderToken = (storage: StorageLike | undefined) => read(storage, GUEST_BUILDER_TOKEN_KEY);
export const saveGuestBuilderToken = (storage: StorageLike | undefined, token: string | null) =>
  write(storage, GUEST_BUILDER_TOKEN_KEY, token);

export const loadPendingGuestSave = (storage: StorageLike | undefined) => read(storage, GUEST_PENDING_SAVE_KEY);
export const savePendingGuestSave = (storage: StorageLike | undefined, token: string | null) =>
  write(storage, GUEST_PENDING_SAVE_KEY, token);

export const loadPendingGuestEdit = (storage: StorageLike | undefined) => read(storage, GUEST_PENDING_EDIT_KEY);
export const savePendingGuestEdit = (storage: StorageLike | undefined, token: string | null) =>
  write(storage, GUEST_PENDING_EDIT_KEY, token);

/**
 * What the guest sheet page does for a signed-in user back from the sign-in it asked: the builder (« Modifier avec
 * l'assistant ») or the save form (« Enregistrer mon personnage »); the edit request is consumed.
 * @see FR-character-builder-guest — Guest sheet page
 */
export function takeGuestReturnAction(storage: StorageLike | undefined, token: string): "edit" | "save" | null {
  if (loadPendingGuestEdit(storage) === token) {
    savePendingGuestEdit(storage, null);
    return "edit";
  }
  return loadPendingGuestSave(storage) === token ? "save" : null;
}
