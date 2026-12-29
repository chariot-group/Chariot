import * as React from "react";
import type { Decorator, Preview } from "@storybook/nextjs-vite";
import { NextIntlClientProvider } from "next-intl";
import "@/app/(app)/[locale]/globals.css";
import enMessages from "../messages/en.json";
import esMessages from "../messages/es.json";
import frMessages from "../messages/fr.json";
import storyEn from "./messages/en.json";
import storyEs from "./messages/es.json";
import storyFr from "./messages/fr.json";

/** App messages plus the texts that only exist in stories (`storybook` namespace). */
const MESSAGES = {
  fr: { ...frMessages, ...storyFr },
  en: { ...enMessages, ...storyEn },
  es: { ...esMessages, ...storyEs },
} as const;
type StoryLocale = keyof typeof MESSAGES;

type AppContextProps = { theme: "dark" | "light"; locale: StoryLocale; children: React.ReactNode };

/** Applies the app theme (`data-theme` on <html>, same mechanism as `applyTheme`) and the next-intl locale. */
function AppContext({ theme, locale, children }: AppContextProps) {
  React.useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = locale;
  }, [theme, locale]);

  return (
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]}>
      <div className="min-h-screen bg-background p-6 font-sans text-foreground antialiased">{children}</div>
    </NextIntlClientProvider>
  );
}

const withAppContext: Decorator = (Story, context) => {
  const theme = context.globals.theme === "light" ? "light" : "dark";
  const locale = (context.globals.locale as StoryLocale) in MESSAGES ? (context.globals.locale as StoryLocale) : "fr";
  return (
    <AppContext theme={theme} locale={locale}>
      <Story />
    </AppContext>
  );
};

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
        items: [
          { value: "fr", title: "Français" },
          { value: "en", title: "English" },
          { value: "es", title: "Español" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "dark", locale: "fr" },
  parameters: {
    layout: "fullscreen",
    backgrounds: { disabled: true },
    a11y: { test: "todo" },
  },
};

export default preview;
