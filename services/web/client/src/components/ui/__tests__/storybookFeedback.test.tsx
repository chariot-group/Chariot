import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

describe("field affordances (FR-frontend-design)", () => {
  it("nominal: a placeholder is muted, a value uses the strong text color", () => {
    const html = renderToStaticMarkup(<Input placeholder="Name" />);
    expect(html).toContain("placeholder:text-muted-foreground");
    expect(html).toContain("text-white");
  });

  it("edge: the label of an enabled checkbox or switch shows the pointer cursor, a disabled one does not", () => {
    const html = renderToStaticMarkup(<Label htmlFor="x">Option</Label>);
    expect(html).toContain("peer-enabled:cursor-pointer");
    expect(html).toContain("peer-disabled:cursor-not-allowed");
  });

  it("failure: an invalid field colors only its error message red, not its label", () => {
    const html = renderToStaticMarkup(
      <Field data-invalid>
        <FieldLabel htmlFor="x">Name</FieldLabel>
        <FieldError>Required</FieldError>
      </Field>,
    );
    expect(html.match(/text-destructive/g)).toHaveLength(1);
    expect(html).toMatch(/role="alert"[^>]*text-destructive/);
  });
});
