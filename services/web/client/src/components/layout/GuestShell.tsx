"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { LogIn } from "lucide-react";
import { useTranslations } from "next-intl";
import Logo from "@public/logo.svg";
import ReduxProvider from "@/providers/ReduxProvider";
import ToastContainer from "@/components/ToastContainer";
import { Button } from "@/components/ui/button";
import { useKeycloak } from "@/providers/KeycloakProvider";

export interface GuestShellProps {
  children: ReactNode;
}

/**
 * Minimal frame of the pages open without an account: Chariot logo (centered) and « Se connecter », no sidebar,
 * no account data, no session client. Loaded on demand like the authenticated shell.
 * @see FR-character-builder-guest — Access without an account
 */
export default function GuestShell({ children }: GuestShellProps) {
  const t = useTranslations("guest");
  const { loginHere } = useKeycloak();

  return (
    <ReduxProvider>
      <div className="flex h-dvh min-h-0 flex-col overflow-hidden">
        <ToastContainer />
        {/* Three columns so the logo is truly centered, like the app header (FR-character-builder-guest). */}
        <header className="grid w-full shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 px-2 sm:px-4">
          <Image
            src={Logo}
            alt={t("logoAlt")}
            width={70}
            height={70}
            className="col-start-2 h-16 w-16 sm:h-20 sm:w-20 md:h-22.5 md:w-22.5"
            priority
          />
          <Button
            type="button"
            variant="secondary"
            className="min-w-0 justify-self-end"
            onClick={loginHere}>
            <LogIn aria-hidden="true" />
            <span className="truncate">{t("signIn")}</span>
          </Button>
        </header>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
      </div>
    </ReduxProvider>
  );
}
