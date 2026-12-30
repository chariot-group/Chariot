import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DisabledTrigger } from "@/components/ui/disabled-trigger";

describe("FR-tooltip-accessibility — explanation of a disabled button", () => {
  it("takes focus, is named after the control and shows a focus ring", () => {
    const html = renderToStaticMarkup(
      <DisabledTrigger label="Repos court">
        <button disabled>Repos court</button>
      </DisabledTrigger>,
    );
    expect(html).toMatch(/^<span tabindex="0" role="group" aria-label="Repos court"/);
    expect(html).toContain("focus-visible:ring-2");
  });

  it("adds no tab stop while the control is enabled", () => {
    const html = renderToStaticMarkup(
      <DisabledTrigger label="Précédent" disabled={false}>
        <button>Précédent</button>
      </DisabledTrigger>,
    );
    expect(html).not.toContain("tabindex");
    expect(html).not.toContain("cursor-not-allowed");
  });
});
