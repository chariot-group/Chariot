import { describe, expect, it, vi } from "vitest";
import { isFieldHelpShown, saveFieldHelpPreference } from "@/lib/fieldHelpPreference";
import type { User } from "@/types/user";

/** @see FR-character-field-help: Display preference */

const user = (showFieldHelp?: boolean) => ({ keycloakId: "k", showFieldHelp }) as User;

describe("isFieldHelpShown", () => {
  it("nominal: follows the stored preference", () => {
    expect(isFieldHelpShown(user(true))).toBe(true);
    expect(isFieldHelpShown(user(false))).toBe(false);
  });

  it("edge: an existing account without the field, or no user yet, shows the help", () => {
    expect(isFieldHelpShown(user())).toBe(true);
    expect(isFieldHelpShown(null)).toBe(true);
  });
});

describe("saveFieldHelpPreference", () => {
  it("nominal: the saved account is stored once the API confirms it", async () => {
    const saved = user(false);
    const onSaved = vi.fn();
    const notifyError = vi.fn();

    const ok = await saveFieldHelpPreference(false, {
      send: vi.fn().mockResolvedValue(saved),
      onSaved,
      notifyError,
    });

    expect(ok).toBe(true);
    expect(onSaved).toHaveBeenCalledWith(saved);
    expect(notifyError).not.toHaveBeenCalled();
  });

  it("failure: an API error stores nothing and shows the error", async () => {
    const onSaved = vi.fn();
    const notifyError = vi.fn();

    const ok = await saveFieldHelpPreference(false, {
      send: vi.fn().mockRejectedValue(new Error("network")),
      onSaved,
      notifyError,
    });

    expect(ok).toBe(false);
    expect(onSaved).not.toHaveBeenCalled();
    expect(notifyError).toHaveBeenCalledOnce();
  });
});
