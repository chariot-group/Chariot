import { describe, expect, it, vi } from "vitest";
import { buildNewsletterUnsubscribe, saveNewsletterChange } from "@/lib/newsletter";

// @see FR-profile-gdpr: Newsletter consent (profile switch and opt-out dialog)
describe("buildNewsletterUnsubscribe", () => {
  it("nominal: sends the ticked reasons in display order, with the trimmed « other » text", () => {
    expect(buildNewsletterUnsubscribe(["other", "too-many-emails"], "  Trop de mails  ")).toEqual({
      payload: { optIn: false, reasons: ["too-many-emails", "other"], comment: "Trop de mails" },
    });
  });

  it("edge: a leftover text is dropped once « other » is unticked", () => {
    expect(buildNewsletterUnsubscribe(["not-relevant"], "texte oublié")).toEqual({
      payload: { optIn: false, reasons: ["not-relevant"] },
    });
  });

  it("failure: no reason ticked blocks confirmation (FR-profile-gdpr, decision 2026-12-10)", () => {
    expect(buildNewsletterUnsubscribe([], "")).toEqual({ error: "reasonRequired" });
    expect(buildNewsletterUnsubscribe([], "texte sans motif")).toEqual({ error: "reasonRequired" });
  });

  it("guard: the dialog keeps Confirm disabled until a reason is ticked and explains why", async () => {
    const { readFileSync } = await import("node:fs");
    const dialog = readFileSync(`${process.cwd()}/src/components/profile/NewsletterUnsubscribeDialog.tsx`, "utf8");
    expect(dialog).toContain("disabled={isSubmitting || !hasReason}");
    expect(dialog).toContain("aria-describedby={reasonsHintId}");
  });

  it("failure: « other » with an empty or too long text blocks confirmation", () => {
    expect(buildNewsletterUnsubscribe(["other"], "   ")).toEqual({ error: "otherRequired" });
    expect(buildNewsletterUnsubscribe(["other"], "a".repeat(501))).toEqual({ error: "otherTooLong" });
  });
});

describe("saveNewsletterChange", () => {
  const makeDeps = (send: () => Promise<{ newsletterOptIn: boolean }>) => ({
    send: vi.fn(send),
    onSaved: vi.fn(),
    notifySuccess: vi.fn(),
    notifyError: vi.fn(),
  });

  it("nominal: stores the confirmed user and announces the new state", async () => {
    const deps = makeDeps(async () => ({ newsletterOptIn: true }));

    await expect(saveNewsletterChange({ optIn: true }, deps)).resolves.toBe(true);
    expect(deps.send).toHaveBeenCalledWith({ optIn: true });
    expect(deps.onSaved).toHaveBeenCalledWith({ newsletterOptIn: true });
    expect(deps.notifySuccess).toHaveBeenCalledWith(true);
    expect(deps.notifyError).not.toHaveBeenCalled();
  });

  it("failure: an API error keeps the previous state and shows an error", async () => {
    const deps = makeDeps(async () => {
      throw new Error("500");
    });

    await expect(saveNewsletterChange({ optIn: false, reasons: [] }, deps)).resolves.toBe(false);
    expect(deps.onSaved).not.toHaveBeenCalled();
    expect(deps.notifySuccess).not.toHaveBeenCalled();
    expect(deps.notifyError).toHaveBeenCalledOnce();
  });
});
