import * as React from "react";
import { DocsContainer, type DocsContainerProps } from "@storybook/addon-docs/blocks";
import { GLOBALS_UPDATED } from "storybook/internal/core-events";
import { themes } from "storybook/theming";

import { toSettings } from "./settings";

/** Current toolbar values. Read from the store: the story context of a docs page keeps the initial ones. */
function toolbarGlobals(context: DocsContainerProps["context"]) {
  const { store } = context as unknown as { store: { userGlobals: { get: () => Record<string, unknown> } } };
  return { ...store.userGlobals.get() };
}

/** Docs pages follow the toolbar: Storybook chrome theme, plus `data-theme` / `lang` read by embedded stories. */
export function ThemedDocsContainer({ children, ...props }: React.PropsWithChildren<DocsContainerProps>) {
  const { context } = props;
  const [globals, setGlobals] = React.useState(() => toolbarGlobals(context));

  React.useEffect(() => {
    const update = () => setGlobals(toolbarGlobals(context));
    context.channel.on(GLOBALS_UPDATED, update);
    update(); // The toolbar may have changed before this listener existed.
    return () => context.channel.off(GLOBALS_UPDATED, update);
  }, [context]);

  const { theme, locale } = toSettings(globals.theme, globals.locale);

  // Layout effect: set before the embedded frames load.
  React.useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = locale;
  }, [theme, locale]);

  return (
    <DocsContainer
      {...props}
      theme={themes[theme]}>
      {children}
    </DocsContainer>
  );
}
