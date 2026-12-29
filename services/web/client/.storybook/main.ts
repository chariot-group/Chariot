import type { StorybookConfig } from "@storybook/nextjs-vite";

// Local-only component catalog (FR-frontend-design, "Component catalog"): never built into an image or deployed.
const config: StorybookConfig = {
  stories: ["./introduction.stories.tsx", "../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-a11y", "@storybook/addon-docs"],
  framework: "@storybook/nextjs-vite",
  storySorts: [{ order: ["Introduction", "UI", ["Foundations", "Actions", "Forms", "Overlays", "Display", "Layout", "Templates"]] }],
  staticDirs: ["../public"],
  // Local tool: no telemetry, no announcements and no onboarding suggesting to publish it.
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  features: { sidebarOnboardingChecklist: false },
};

export default config;
