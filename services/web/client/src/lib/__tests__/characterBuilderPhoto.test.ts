import { describe, expect, it } from "vitest";
import { builderPhotoError, handOffBuilderPhoto, takeBuilderPhoto } from "@/lib/characterBuilder/builderPhoto";
import { pageRecap } from "@/lib/characterBuilder/summaryRecap";
import type { EvaluatedField, EvaluatedPage } from "@/lib/rulesetEngine/types";

/**
 * Character photo picked in the builder: same formats and size as the sheet, handed once to the creation form.
 * @see FR-ruleset-character-builder — Web builder UI (Fields: avatar, End of the builder: Photo)
 */

const MB = 1024 * 1024;
const file = (name: string, type: string, size = MB) => ({ name, type, size });

describe("builderPhotoError — FR-ruleset-character-builder (avatar)", () => {
  it("nominal: a PNG, a JPEG or a WebP under 5 Mo is accepted", () => {
    expect(builderPhotoError(file("thorin.png", "image/png"))).toBeNull();
    expect(builderPhotoError(file("thorin.jpg", "image/jpeg"))).toBeNull();
    expect(builderPhotoError(file("thorin.webp", "image/webp"))).toBeNull();
  });

  it("edge: a HEIC without MIME type is accepted from its extension; exactly 5 Mo is accepted", () => {
    expect(builderPhotoError(file("thorin.HEIC", ""))).toBeNull();
    expect(builderPhotoError(file("thorin.png", "image/png", 5 * MB))).toBeNull();
  });

  it("failure: a GIF is refused for its format, a 6 Mo PNG for its size", () => {
    expect(builderPhotoError(file("thorin.gif", "image/gif"))).toBe("invalidType");
    expect(builderPhotoError(file("thorin.png", "image/png", 6 * MB))).toBe("tooLarge");
  });
});

describe("builder photo hand-off — FR-ruleset-character-builder (End of the builder: Photo)", () => {
  it("nominal: the photo handed by « Continue » is taken by the creation form", () => {
    const photo = new File(["x"], "thorin.png", { type: "image/png" });
    handOffBuilderPhoto(photo);
    expect(takeBuilderPhoto()).toBe(photo);
  });

  it("edge: it is taken once, so a later creation never reuses it", () => {
    handOffBuilderPhoto(new File(["x"], "thorin.png", { type: "image/png" }));
    takeBuilderPhoto();
    expect(takeBuilderPhoto()).toBeNull();
  });

  it("edge: « Continue » without photo hands nothing", () => {
    handOffBuilderPhoto(null);
    expect(takeBuilderPhoto()).toBeNull();
  });
});

describe("summary recap of the photo — FR-ruleset-character-builder (avatar)", () => {
  it("edge: the photo field adds no answer row (the summary card shows the photo itself)", () => {
    const avatar = {
      id: "avatar",
      type: "avatar",
      label: "Photo",
      required: false,
      locked: false,
      suggestion: null,
      value: null,
      answered: false,
    } as EvaluatedField;
    const name = { ...avatar, id: "firstname", type: "text", label: "Prénom", value: "Thorin" } as EvaluatedField;
    const page = { key: "details", fields: [avatar, name] } as unknown as EvaluatedPage;
    expect(pageRecap(page, (key) => key)).toEqual([{ key: "firstname", label: "Prénom", value: "Thorin" }]);
  });
});
