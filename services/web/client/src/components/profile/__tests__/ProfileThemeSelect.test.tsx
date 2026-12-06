import ProfileThemeSelect from "@/components/profile/ProfileThemeSelect";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

describe("ProfileThemeSelect", () => {
  it("nominal: renders a labelled theme select", () => {
    const html = renderToStaticMarkup(<ProfileThemeSelect />);

    expect(html).toContain('id="profile-theme-select"');
    expect(html).toContain('for="profile-theme-select"');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-label="themePreferenceAria"');
  });

  it("edge: server render shows the Dark default (stored value is read after mount)", () => {
    const html = renderToStaticMarkup(<ProfileThemeSelect />);

    expect(html).toContain("themes.dark");
  });
});
