import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const appCss = readFileSync(`${process.cwd()}/src/app/(app)/[locale]/globals.css`, "utf8");
const keycloakCss = readFileSync(
  `${process.cwd()}/../../sso/keycloak/themes/chariot/login/resources/css/styles.css`,
  "utf8",
);

/** Block of the touch-device media query, up to the next top-level rule. */
function touchBlock(css: string) {
  const start = css.indexOf("@media (hover: none) and (pointer: coarse)");
  return start === -1 ? "" : css.slice(start, css.indexOf("\n}\n", start));
}

/** @see FR-frontend-design (Touch devices) */
describe("FR-frontend-design — no zoom on field focus on touch devices", () => {
  it("nominal: text fields get a 16px font on touch devices", () => {
    const block = touchBlock(appCss);

    expect(block).toContain("textarea");
    expect(block).toContain("select");
    expect(block).toMatch(/font-size:\s*16px/);
  });

  it("edge: the rule is outside any layer, so it wins over component classes like md:text-sm", () => {
    const start = appCss.indexOf("@media (hover: none) and (pointer: coarse)");
    const before = appCss.slice(0, start);
    const opened = (before.match(/@layer[^{]*\{/g) ?? []).length;

    expect(start).toBeGreaterThan(-1);
    expect(opened).toBe(0);
  });

  it("guard: pinch-to-zoom is not disabled and the login fields are at least 16px", () => {
    expect(appCss).not.toMatch(/maximum-scale|user-scalable/);
    const loginField = keycloakCss.slice(keycloakCss.indexOf('input[type="text"],'));
    expect(loginField.slice(0, loginField.indexOf("}"))).toMatch(/font-size:\s*1rem/);
  });
});
