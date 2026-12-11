import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const theme = `${process.cwd()}/../../sso/keycloak/themes/chariot/login`;
const ftl = readFileSync(`${theme}/register.ftl`, "utf8");
const css = readFileSync(`${theme}/resources/css/styles.css`, "utf8");

/** @see FR-frontend-button-system (Two-state controls), FR-profile-gdpr, FR-character-field-help (Registration) */
describe("FR-frontend-button-system — registration preferences are switches", () => {
  it("nominal: newsletter and field help are native checkboxes exposed as switches", () => {
    expect(ftl).toContain('<input type="checkbox" role="switch" id="newsletterOptIn"');
    expect(ftl).toContain('<input type="checkbox" role="switch" id="showFieldHelpChoice"');
    expect(css).toContain('.register-newsletter input[type="checkbox"][role="switch"]:checked');
  });

  it("edge: the field help switch still sends false when turned off, newsletter stays off by default", () => {
    expect(ftl).toContain("this.checked ? 'true' : 'false'");
    expect(ftl).not.toMatch(/id="newsletterOptIn"[^>]*\bchecked\b(?!<)/);
  });

  it("guard: the switch keeps a visible keyboard focus and theme colors readable in light mode", () => {
    expect(css).toContain('.register-newsletter input[type="checkbox"][role="switch"]:focus-visible');
    const label = css.slice(css.indexOf(".register-newsletter label {"));
    expect(label.slice(0, label.indexOf("}"))).toContain("color: var(--kc-text)");
  });
});
