import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SessionWheelDepositBar } from "@/components/dialogs/SessionWheelDepositBar";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

const source = readFileSync(`${process.cwd()}/src/components/dialogs/SessionWheelDepositBar.tsx`, "utf8");
const noop = () => {};

function render(overrides: Partial<Parameters<typeof SessionWheelDepositBar>[0]> = {}) {
  return renderToStaticMarkup(
    <SessionWheelDepositBar
      totalDeposited={0}
      maxSlots={2}
      myDeposited={0}
      balance={100}
      maxAddable={2}
      isMJ={false}
      isLaunching={false}
      isLeaving={false}
      quotaFull={false}
      onAddOne={noop}
      onRemoveOne={noop}
      onRemoveAll={noop}
      onDepositRemaining={noop}
      onLaunch={noop}
      onLeave={noop}
      {...overrides}
    />,
  );
}

/** @see FR-session-lobby-wheel-deposit (Disposition des actions) */
describe("FR-session-lobby-wheel-deposit — action layout", () => {
  it("nominal: no button of the bar redefines its height or font size", () => {
    const buttons = render({ myDeposited: 2, maxAddable: 3 }).match(/<button[^>]*>/g) ?? [];

    expect(buttons.length).toBeGreaterThanOrEqual(4);
    for (const button of buttons) expect(button).not.toMatch(/\btext-xs\b/);
    // `h-8` comes from the `sm` size of the primitive; no local className may set it again.
    expect(source).not.toMatch(/[cC]lassName="[^"]*\bh-8\b/);
  });

  it("edge: below sm, the exit / launch actions form their own row sharing the width", () => {
    const html = render({ isMJ: true, quotaFull: true });

    expect(html).toContain("flex w-full flex-col gap-2 sm:flex-row");
    expect(html).toContain("max-sm:[&amp;&gt;*]:flex-1");
    expect(html).toContain("launchButton");
  });

  it("guard: a player never sees the launch button, only the leave action", () => {
    const html = render({ quotaFull: true });

    expect(html).not.toContain("launchButton");
    expect(html).toContain("players.leaveButton");
  });
});
