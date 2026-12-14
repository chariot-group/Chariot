import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  builderHref,
  hasSignedInHint,
  isRegisterIntent,
  registerHref,
  withoutRegisterIntent,
  writeSignedInHint,
} from "@/lib/public/authLinks";

/** FR-public-site — Authentication on public pages */
/** Minimal cookie jar: `document.cookie` setter semantics (Max-Age=0 deletes). */
function stubBrowser() {
  const jar = new Map<string, string>();
  const doc = {
    get cookie() {
      return [...jar].map(([name, value]) => `${name}=${value}`).join("; ");
    },
    set cookie(raw: string) {
      const [pair, ...attributes] = raw.split(";").map((part) => part.trim());
      const [name, value] = pair.split("=");
      if (attributes.some((attribute) => attribute === "Max-Age=0")) jar.delete(name);
      else jar.set(name, value);
    },
  };
  vi.stubGlobal("document", doc);
  vi.stubGlobal("window", { location: { protocol: "https:" } });
}

describe("public auth links", () => {
  beforeEach(stubBrowser);
  afterEach(() => vi.unstubAllGlobals());

  it("nominal: the hint cookie is written after login and read by the public header", () => {
    writeSignedInHint(true);
    expect(hasSignedInHint(document.cookie)).toBe(true);
  });

  it("edge: logout removes the hint; another value is never a hint", () => {
    writeSignedInHint(true);
    writeSignedInHint(false);
    expect(hasSignedInHint(document.cookie)).toBe(false);
    expect(hasSignedInHint("chariot_signed_in=0; other=1")).toBe(false);
    expect(hasSignedInHint(undefined)).toBe(false);
  });

  it("register intent is detected and stripped, keeping the rest of the address", () => {
    expect(isRegisterIntent(`https://chariot.tools${registerHref("es")}`)).toBe(true);
    expect(withoutRegisterIntent("https://chariot.tools/es/welcome?auth=register&join=AB")).toBe(
      "https://chariot.tools/es/welcome?join=AB",
    );
  });

  it("failure: a malformed address is not a register intent", () => {
    expect(isRegisterIntent("not a url")).toBe(false);
  });

  it("builder links carry the pre-selection", () => {
    expect(builderHref("fr", { class: "paladin" })).toBe("/fr/characters/new/builder?class=paladin");
    expect(builderHref("en")).toBe("/en/characters/new/builder");
  });
});
