import type { User } from "@/types/user";

/**
 * Character sheet field help display preference (FR-character-field-help: Display preference).
 * On unless the account explicitly turned it off; before the user is loaded the help is shown.
 */
export function isFieldHelpShown(user: Pick<User, "showFieldHelp"> | null | undefined): boolean {
  return user?.showFieldHelp !== false;
}

interface SaveFieldHelpDeps {
  send: (showFieldHelp: boolean) => Promise<User>;
  onSaved: (user: User) => void;
  notifyError: () => void;
}

/**
 * Saves the preference; the store (and so every open sheet) only changes once the API confirms
 * it. Returns whether the change was saved.
 */
export async function saveFieldHelpPreference(
  showFieldHelp: boolean,
  { send, onSaved, notifyError }: SaveFieldHelpDeps,
): Promise<boolean> {
  try {
    onSaved(await send(showFieldHelp));
    return true;
  } catch {
    notifyError();
    return false;
  }
}
