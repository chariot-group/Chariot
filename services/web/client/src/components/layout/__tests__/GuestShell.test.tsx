import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import messages from "@/../messages/fr.json";

vi.mock("@/providers/ReduxProvider", () => ({ default: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("@/components/ToastContainer", () => ({ default: () => null }));
vi.mock("@/providers/KeycloakProvider", () => ({ useKeycloak: () => ({ loginHere: vi.fn() }) }));

import GuestShell from "@/components/layout/GuestShell";

const render = () =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <GuestShell>
        <main>page</main>
      </GuestShell>
    </NextIntlClientProvider>,
  );

const header = (html: string) => html.slice(html.indexOf("<header"), html.indexOf("</header>"));

describe("GuestShell — FR-character-builder-guest (Access without an account)", () => {
  it("nominal: three-column header with the logo in the middle column and « Se connecter » on the right", () => {
    const html = header(render());

    expect(html).toMatch(/<header[^>]*class="[^"]*grid-cols-\[1fr_auto_1fr\]/);
    expect(html).toMatch(/<img[^>]*alt="Chariot"[^>]*class="[^"]*col-start-2/);
    expect(html).toMatch(/<button[^>]*class="[^"]*justify-self-end/);
    expect(html).toContain(">Se connecter</span>");
  });

  it("edge: the logo has the app header sizes on every width", () => {
    const html = header(render());

    expect(html).toMatch(/class="[^"]*h-16 w-16 sm:h-20 sm:w-20 md:h-22\.5 md:w-22\.5/);
  });

  it("guard: the login icon is used by « Se connecter » only, and the page is rendered", () => {
    const html = render();

    expect(html.match(/lucide-log-in/g)).toHaveLength(1);
    expect(html).toContain("<main>page</main>");
  });
});
