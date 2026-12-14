import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "@/../messages/fr.json";
import { AvatarField } from "@/components/characterBuilder/fields/AvatarField";
import { BuilderFieldRows } from "@/components/characterBuilder/BuilderCard";
import { BuilderPhotoContext } from "@/components/characterBuilder/BuilderPhotoContext";
import type { BuilderFieldProps } from "@/components/characterBuilder/builderFieldTypes";
import type { BuilderPhoto } from "@/lib/characterBuilder/builderPhoto";
import type { EvaluatedField } from "@/lib/rulesetEngine/types";

/**
 * Optional character photo of the builder (Details page, « Identité » card).
 * @see FR-ruleset-character-builder — Web builder UI (Fields: avatar)
 */

const field: EvaluatedField = {
  id: "avatar",
  type: "avatar",
  label: "Photo",
  help: "Facultatif : un portrait de ton personnage.",
  required: false,
  locked: false,
  suggestion: null,
  value: null,
  answered: false,
};

const render = (photo: BuilderPhoto | null, embedded = true, disabled = false) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <BuilderPhotoContext.Provider value={{ photo, setPhotoFile: () => {}, disabled }}>
        <AvatarField {...({ field, domId: "builder-details-avatar", embedded } as BuilderFieldProps)} />
      </BuilderPhotoContext.Provider>
    </NextIntlClientProvider>,
  );

describe("AvatarField — FR-ruleset-character-builder (avatar)", () => {
  it("nominal: without photo, a named group offers « Choisir une photo » with the upload requirements and the help", () => {
    const html = render(null);
    expect(html).toContain('role="group" aria-labelledby="builder-details-avatar-label"');
    expect(html).toContain("Choisir une photo");
    expect(html).not.toContain("Retirer la photo");
    expect(html).toContain('aria-label="Aucune photo"');
    // The choose button is described by the help and the requirements (formats, 5 Mo, 400×500 px).
    expect(html).toContain(
      'aria-describedby="builder-details-avatar-help avatar-requirements-character-builder-photo"',
    );
    expect(html).toContain("5 Mo max");
    expect(html).toContain("400×500 px");
    expect(html).toContain('accept="image/');
  });

  it("edge: with a photo, the preview is shown with « Changer la photo » and « Retirer la photo »", () => {
    const photo = { file: new File(["x"], "thorin.png", { type: "image/png" }), previewUrl: "blob:thorin" };
    const html = render(photo);
    expect(html).toContain('src="blob:thorin"');
    expect(html).toContain('alt="Photo du personnage"');
    expect(html).toContain("Changer la photo");
    expect(html).toContain("Retirer la photo");
    expect(html).not.toContain("Choisir une photo");
  });

  it("edge: standalone (not in a step card), the field is its own card titled by its label", () => {
    const html = render(null, false);
    expect(html).toContain('aria-labelledby="builder-details-avatar-card"');
    expect(html).toContain('class="sr-only">Photo</span>');
  });

  it("nominal: a photo opening a card sits beside the other fields", () => {
    const name = { ...field, id: "firstname", type: "text", label: "Prénom", help: undefined } as EvaluatedField;
    const html = renderToStaticMarkup(
      <BuilderFieldRows
        fields={[field, name]}
        renderField={(item) => <span>{item.id}</span>}
      />,
    );
    expect(html).toMatch(
      /^<div class="[^"]*sm:flex-row[^"]*"><div class="[^"]*sm:max-w-80"><span>avatar<\/span><\/div>/,
    );
    expect(html).toContain("<span>firstname</span>");
  });

  it("edge: a choice list after the photo takes the full card width below it, never the photo column", () => {
    const name = { ...field, id: "firstname", type: "text", label: "Prénom", help: undefined } as EvaluatedField;
    const alignment = { ...field, id: "alignment", type: "entitySelect", label: "Alignement" } as EvaluatedField;
    const html = renderToStaticMarkup(
      <BuilderFieldRows
        fields={[field, name, alignment]}
        renderField={(item) => <span>{item.id}</span>}
      />,
    );
    // Top level: the photo row (photo + name column) closes, then the full-width row of the alignment.
    expect(html).toMatch(
      /^<div class="[^"]*sm:flex-row[^"]*">.*<span>firstname<\/span><\/div><\/div><\/div><\/div><div class="flex min-w-0 flex-wrap gap-4"><div class="min-w-0 basis-full"><span>alignment<\/span><\/div><\/div>$/,
    );
    expect(html).toMatch(/<div class="min-w-0 basis-full"><span>alignment<\/span>/);
  });

  it("failure guard: a photo followed only by a choice list keeps the list below, with no empty side column", () => {
    const alignment = { ...field, id: "alignment", type: "entitySelect", label: "Alignement" } as EvaluatedField;
    const html = renderToStaticMarkup(
      <BuilderFieldRows
        fields={[field, alignment]}
        renderField={(item) => <span>{item.id}</span>}
      />,
    );
    expect(html).not.toContain("flex-1 flex-col gap-4");
    expect(html.indexOf("<span>avatar</span>")).toBeLessThan(html.indexOf("<span>alignment</span>"));
  });

  it("FR-character-builder-guest — edge: without an account, a note replaces the avatar block (no upload, no avatar)", () => {
    const html = render(null, true, true);
    expect(html).toContain('role="group" aria-labelledby="builder-details-avatar-label"');
    expect(html).toContain("Connecte-toi pour ajouter une photo à ton personnage.");
    expect(html).not.toContain("Choisir une photo");
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('aria-label="Aucune photo"');
  });
});
