import * as React from "react";
import type { Decorator, Preview } from "@storybook/nextjs-vite";
import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";
import "@/app/(app)/[locale]/globals.css";
import { interTight } from "@/lib/fonts";
import { ThemedDocsContainer } from "./docs-container";
import { embeddingSettings, LOCALE_NAMES, LOCALES, toSettings, type Settings, type StoryLocale } from "./settings";
import { shownCode } from "./story-source";

/** Raw text of every story file, for the « Show code » panel. */
const STORY_FILES = import.meta.glob<string>(["../src/**/*.stories.tsx", "./*.stories.tsx"], {
  query: "?raw",
  import: "default",
  eager: true,
});

/** App messages, and the texts that only exist in stories (`storybook` namespace), by file. */
const MESSAGE_FILES = import.meta.glob<AbstractIntlMessages>(["../messages/*.json", "./messages/*.json"], {
  import: "default",
  eager: true,
  exhaustive: true, // Without it, Vite skips hidden folders, `.storybook` included.
});

const storyMessages = (locale: StoryLocale): AbstractIntlMessages => ({
  ...MESSAGE_FILES[`../messages/${locale}.json`],
  ...MESSAGE_FILES[`./messages/${locale}.json`],
});

/** Applies the app theme (`data-theme` on <html>, same mechanism as `applyTheme`) and the next-intl locale. */
function AppContext({ fromGlobals, children }: { fromGlobals: Settings; children: React.ReactNode }) {
  const [inherited, setInherited] = React.useState(() => embeddingSettings(window));
  const { theme, locale } = inherited ?? fromGlobals;
  const messages = React.useMemo(() => storyMessages(locale), [locale]);

  // Embedded in a docs page: follow its theme and locale when the toolbar changes.
  React.useEffect(() => {
    if (!embeddingSettings(window)) return;
    const observer = new MutationObserver(() => setInherited(embeddingSettings(window)));
    observer.observe(window.parent.document.documentElement, { attributeFilter: ["data-theme", "lang"] });
    return () => observer.disconnect();
  }, []);

  // On <body>, so that portalled content (dialogs, menus) gets the app font too.
  React.useEffect(() => {
    document.body.classList.add(interTight.variable, "font-sans");
  }, []);

  React.useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = locale;
  }, [theme, locale]);

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <div className="min-h-screen bg-background p-6 font-sans antialiased">{children}</div>
    </NextIntlClientProvider>
  );
}

const withAppContext: Decorator = (Story, context) => (
  <AppContext fromGlobals={toSettings(context.globals.theme, context.globals.locale)}>
    <Story />
  </AppContext>
);

const preview: Preview = {
  decorators: [withAppContext],
  globalTypes: {
    theme: {
      description: "Color theme",
      toolbar: {
        title: "Theme",
        icon: "circlehollow",
        items: [
          { value: "dark", title: "Dark", icon: "moon" },
          { value: "light", title: "Light", icon: "sun" },
        ],
        dynamicTitle: true,
      },
    },
    locale: {
      description: "Interface language",
      toolbar: {
        title: "Locale",
        icon: "globe",
        items: LOCALES.map((value) => ({ value, title: LOCALE_NAMES[value] })),
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "dark", locale: "fr" },
  parameters: {
    layout: "fullscreen",
    backgrounds: { disabled: true },
    a11y: { test: "todo" },
    // Only stories driven by `args` enable them again (they would do nothing elsewhere).
    controls: { disable: true },
    docs: {
      container: ThemedDocsContainer,
      codePanel: true,
      source: {
        // "dynamic" also sends the transformed code to the « Code » panel, not only to the docs page.
        type: "dynamic",
        language: "tsx",
        transform: (code: string, context: { id: string; parameters: { fileName?: string } }) =>
          shownCode(STORY_FILES, context.parameters.fileName, context.id, code),
      },
    },
  },
};

export default preview;
