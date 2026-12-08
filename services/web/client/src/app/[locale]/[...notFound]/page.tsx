"use client";

import { useRouter, usePathname } from "next/navigation";
import { useToast } from "@/hooks/useToast";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

export default function NotFoundPage() {
  const router = useRouter();
  const pathname = usePathname();
  const locale = pathname.split("/")[1] || "fr";
  const { error } = useToast();
  const t = useTranslations("notFound");
  // One toast and one redirect per visit: the effect may run again (React strict mode, new `error` / `t` identity).
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    error(t("message"));
    // Prefer welcome over locale root — `/` re-triggers post-login and can loop (FR-post-auth-navigation).
    router.replace(`/${locale}/welcome`);
  }, [error, router, locale, t]);

  return null;
}
