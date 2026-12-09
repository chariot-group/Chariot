import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import EmailAddressField from "@/components/account-gate/EmailAddressField";

// @see FR-user-email-verification: Address shown once, editable in place
const render = (editing: boolean, error?: { message: string }) =>
  renderToStaticMarkup(
    <EmailAddressField
      inputProps={{ value: "player@example.com", onChange: vi.fn(), name: "email" }}
      label="Address to validate"
      editing={editing}
      submitting={false}
      error={error}
      editLabel="Edit the e-mail address"
      saveLabel="Save and send"
      cancelLabel="Cancel"
      onEdit={vi.fn()}
      onCancel={vi.fn()}
    />,
  );

describe("EmailAddressField", () => {
  it("nominal: at rest, the field is disabled and ends with the edit button only", () => {
    const html = render(false);

    expect(html).toMatch(/<input[^>]*disabled=""/);
    expect(html).toContain('<label data-slot="field-label"');
    expect(html).toContain('aria-label="Edit the e-mail address"');
    expect(html).not.toContain('aria-label="Save and send"');
    expect(html).not.toContain('aria-label="Cancel"');
  });

  it("nominal: the buttons sit next to the field, not over it, and the disabled field keeps the dimmed look", () => {
    const html = render(false);

    expect(html).toMatch(/<input[^>]*class="[^"]*disabled:opacity-50[^"]*"/);
    expect(html).not.toContain("disabled:opacity-100");
    expect(html).not.toContain("absolute");
    expect(html).toMatch(/<\/input>|<input[^>]*\/?>[\s\S]*<button/);
  });

  it("edge: while editing, the field is enabled and the edit button gives way to save and cancel", () => {
    const html = render(true);

    expect(html).not.toMatch(/<input[^>]*disabled=""/);
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*aria-label="Save and send"/);
    expect(html).toMatch(/<button[^>]*type="button"[^>]*aria-label="Cancel"/);
    expect(html).not.toContain('aria-label="Edit the e-mail address"');
  });

  it("failure: an error is shown and linked to the field only while editing", () => {
    const editing = render(true, { message: "Already in use" });
    expect(editing).toContain("Already in use");
    expect(editing).toMatch(/aria-invalid="true"[^>]*aria-describedby="account-gate-email-error"/);

    expect(render(false, { message: "Already in use" })).not.toContain("Already in use");
  });
});
