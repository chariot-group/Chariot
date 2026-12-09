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
 * Minimal frame of the pages open without an account: Chariot logo and « Se connecter », no sidebar, no account data,
 * no session client. Loaded on demand like the authenticated shell.
 * @see FR-character-builder-guest — Access without an account
 */
export default function GuestShell({ children }: GuestShellProps) {
  const t = useTranslations("guest");
  const { loginHere } = useKeycloak();

  return (
    <ReduxProvider>
      <div className="flex h-dvh min-h-0 flex-col overflow-hidden">
        <ToastContainer />
        <header className="flex w-full shrink-0 items-center justify-between gap-3 px-2 sm:px-4">
          <Image
            src={Logo}
            alt={t("logoAlt")}
            width={70}
            height={70}
            className="h-16 w-16 sm:h-20 sm:w-20"
            priority
          />
          <Button
            type="button"
            variant="secondary"
            onClick={loginHere}>
            <LogIn aria-hidden="true" />
            {t("signIn")}
          </Button>
        </header>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
      </div>
    </ReduxProvider>
  );
}
