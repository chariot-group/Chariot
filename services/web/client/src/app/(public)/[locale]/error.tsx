"use client";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { XCircle } from "lucide-react";
import { useTranslations } from "next-intl";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  const t = useTranslations("public.error");

  return (
    <div className="flex min-h-screen items-center justify-center">
      <Card className="max-w-lg w-full border-none p-6">
        <CardHeader>
          <CardTitle className="text-2xl text-white">{t("title")}</CardTitle>
          <CardDescription className="text-white">
            {t("description")}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-lg p-4">
            <p className="text-sm font-mono italic flex items-center gap-2">
              <XCircle className="text-destructive size-6" />
              {error.message || t("unknownError")}
            </p>
          </div>

          <div className="text-sm text-white space-y-2">
            <p>{t("suggestion")}</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t("suggestions.refresh")}</li>
              <li>{t("suggestions.retry")}</li>
              <li>{t("suggestions.contact")}</li>
            </ul>
          </div>
        </CardContent>

        <CardFooter className="flex gap-3">
          <button
            type="button"
            onClick={reset}
            className={buttonVariants({ variant: "secondary", className: "flex-1" })}
          >
            {t("actions.retry")}
          </button>
          <Link
            href="/"
            className={buttonVariants({ variant: "primary", className: "flex-1" })}
          >
            {t("actions.home")}
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
