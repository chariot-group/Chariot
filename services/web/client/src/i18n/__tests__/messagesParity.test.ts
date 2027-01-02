import fs from "node:fs";
import path from "node:path";
import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import { LOCALE_REGIONS, locales } from "@/i18n/request";

type Tree = { [key: string]: string | Tree };

const REFERENCE = "en";
const FOLDERS = ["messages", ".storybook/messages"];

const load = (folder: string, locale: string): Tree =>
  JSON.parse(fs.readFileSync(path.resolve(process.cwd(), folder, `${locale}.json`), "utf8"));

function flatten(tree: Tree, prefix = ""): Map<string, string> {
  const texts = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    if (typeof value === "string") texts.set(prefix + key, value);
    else for (const [childKey, text] of flatten(value, `${prefix}${key}.`)) texts.set(childKey, text);
  }
  return texts;
}

/** Content of every top-level `{…}` block of an ICU text. */
function blocks(text: string): string[] {
  const found: string[] = [];
  let depth = 0;
  let start = 0;
  [...text].forEach((char, index, chars) => {
    if (char === "{" && ++depth === 1) start = index + 1;
    if (char === "}" && --depth === 0) found.push(chars.slice(start, index).join(""));
  });
  return found;
}

/** Names of the ICU arguments, including those inside plural and select branches. */
function argumentNames(text: string): string[] {
  return blocks(text).flatMap((block) => {
    const [name, type, ...rest] = block.split(",");
    const branches = /plural|select/.test(type ?? "") ? blocks(rest.join(",")) : [];
    return [name.trim(), ...branches.flatMap(argumentNames)];
  });
}

const signature = (text: string) => ({
  args: [...new Set(argumentNames(text))].sort(),
  tags: [...new Set(text.match(/<\/?\w+>/g) ?? [])].sort(),
});

/** Differences between a locale and the reference: missing or extra keys, arguments and tags. */
function parityErrors(reference: Tree, candidate: Tree): string[] {
  const expected = flatten(reference);
  const actual = flatten(candidate);
  return [
    ...[...expected.keys()].filter((key) => !actual.has(key)).map((key) => `missing key ${key}`),
    ...[...actual.keys()].filter((key) => !expected.has(key)).map((key) => `extra key ${key}`),
    ...[...expected]
      .filter(
        ([key, text]) =>
          actual.has(key) && JSON.stringify(signature(actual.get(key)!)) !== JSON.stringify(signature(text)),
      )
      .map(([key]) => `arguments or tags of ${key}`),
  ];
}

/** @see FR-profile-language-preference — Supported locales */
describe("message parity between the supported locales", () => {
  for (const folder of FOLDERS) {
    it.each(locales)(`nominal: ${folder}/%s.json has the keys, arguments and tags of the reference`, (locale) => {
      expect(parityErrors(load(folder, REFERENCE), load(folder, locale))).toEqual([]);
    });

    it(`edge: ${folder} holds exactly one file per supported locale`, () => {
      const files = fs.readdirSync(path.resolve(process.cwd(), folder)).filter((file) => file.endsWith(".json"));
      expect(files.sort()).toEqual(locales.map((locale) => `${locale}.json`).sort());
    });

    it.each(locales)(`guard: every text of ${folder}/%s.json is a valid ICU message`, (locale) => {
      const errors: string[] = [];
      const messages = load(folder, locale);
      const t = createTranslator({
        locale: LOCALE_REGIONS[locale],
        messages,
        onError: (error) => {
          // Values are not given here: only syntax errors matter.
          if (error.code === "INVALID_MESSAGE") errors.push(error.message);
        },
      });
      for (const key of flatten(messages).keys()) t(key as never);
      expect(errors).toEqual([]);
    });
  }

  it("nominal: each language is named in every locale", () => {
    for (const locale of locales) {
      const texts = flatten(load("messages", locale));
      for (const target of locales) expect(texts.get(`ProfilePage.languages.${target}`), locale).toMatch(/\p{L}{4,}/u);
    }
  });

  it("failure: a missing key, a renamed argument and a lost tag are reported", () => {
    const reference: Tree = { a: "Hi {name}", b: { c: "<b>{n, plural, one {# day} other {{n} days}}</b>" }, d: "x" };
    expect(parityErrors(reference, reference)).toEqual([]);
    expect(
      parityErrors(reference, { a: "Hallo {nom}", b: { c: "{n, plural, one {# Tag} other {{n} Tage}}" }, e: "x" }),
    ).toEqual(["missing key d", "extra key e", "arguments or tags of a", "arguments or tags of b.c"]);
  });
});
