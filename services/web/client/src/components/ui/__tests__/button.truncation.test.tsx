import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui/button";

describe("Button label truncation (FR-frontend-button-system)", () => {
  it("wraps a text label in a truncating span bounded by its container", () => {
    const html = renderToStaticMarkup(<Button>Save</Button>);
    expect(html).toContain('<span class="truncate">Save</span>');
    expect(html).toContain("max-w-full");
  });

  it("keeps consecutive text parts in a single span and leaves icons untouched", () => {
    const count = 3;
    const html = renderToStaticMarkup(
      <Button>
        <svg aria-hidden="true" />
        Add {count} items
      </Button>,
    );
    expect(html).toContain('<svg aria-hidden="true"></svg><span class="truncate">Add 3 items</span>');
  });

  it("leaves the label free to wrap when the button asks for several lines", () => {
    const html = renderToStaticMarkup(<Button className="h-auto whitespace-normal">A long suggestion</Button>);
    expect(html).not.toContain("<span");
    expect(html).toContain(">A long suggestion</button>");
  });

  it("does not wrap anything when rendering another element through asChild", () => {
    const html = renderToStaticMarkup(
      <Button asChild>
        <a href="https://example.com">Open</a>
      </Button>,
    );
    expect(html).not.toContain("<span");
    expect(html).toContain(">Open</a>");
  });
});
