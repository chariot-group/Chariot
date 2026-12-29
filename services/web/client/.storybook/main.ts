import type { StorybookConfig } from "@storybook/nextjs-vite";

// Local-only component catalog (FR-frontend-design, "Component catalog"): never built into an image or deployed.
const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-a11y", "@storybook/addon-docs"],
  framework: "@storybook/nextjs-vite",
  staticDirs: ["../public"],
};

export default config;
