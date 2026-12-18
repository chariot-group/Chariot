"use client";

import Image from "next/image";
import { Star } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useMessages, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import Token from "@public/assets/token.svg";
import PaymentService from "@/services/public/payment.service";
import { ChariotProduct, Products } from "@/types/publicPayment.type";
import { cn } from "@/lib/utils";
import { PUBLIC_SECTION_SURFACE_CLASS, PublicCard, publicCardClass } from "@/components/public/PublicCard";
import { SectionAccent } from "@/components/public/home/publicTones";
import { PUBLIC_CONTAINER_CLASS } from "@/components/public/layout/publicContainer";

type PacksSectionProps = {
  onCheckout: (packId: string, displayName: string) => void;
};

const PACK_ORDER = ["explorator", "aventurer", "legendary"] as const;

function getPackSlug(name: string): string {
  return name.split(".")[0] ?? name;
}

function buildOrderedPacks(products: Products): ChariotProduct[] {
  const all = [...products.other];
  if (products.recommended) {
    all.push(products.recommended);
  }

  return PACK_ORDER.map((slug) => all.find((product) => getPackSlug(product.name) === slug)).filter(
    (product): product is ChariotProduct => Boolean(product),
  );
}

function formatPrice(unitAmount: number | null | undefined): string | null {
  if (!unitAmount) return null;
  return (unitAmount / 100).toFixed(2);
}

function formatPriceCompact(unitAmount: number | null | undefined): string | null {
  if (!unitAmount) return null;
  const euros = unitAmount / 100;
  return Number.isInteger(euros) ? String(euros) : euros.toFixed(2);
}

function computePerWheelAmount(
  packUnitAmount: number | null | undefined,
  wheelCount: string | undefined,
): number | null {
  if (!packUnitAmount || !wheelCount) return null;
  const count = Number.parseInt(wheelCount, 10);
  if (!Number.isFinite(count) || count <= 0) return null;
  return packUnitAmount / count;
}

function computeDiscountPercent(
  packUnitAmount: number | null | undefined,
  wheelCount: string | undefined,
  referenceUnitAmount: number | null | undefined,
): number | null {
  if (!packUnitAmount || !wheelCount || !referenceUnitAmount) return null;
  const count = Number.parseInt(wheelCount, 10);
  if (!Number.isFinite(count) || count <= 0 || referenceUnitAmount <= 0) {
    return null;
  }

  const packPerWheel = packUnitAmount / count;
  if (packPerWheel >= referenceUnitAmount) return null;

  const percent = Math.round((1 - packPerWheel / referenceUnitAmount) * 100);
  return percent > 0 ? percent : null;
}

function FreeWheelOffer() {
  const t = useTranslations("public.packsSection");

  return (
    <div className={cn("overflow-hidden", publicCardClass("card"))}>
      <div className="flex w-full items-center gap-3 px-5 py-3 md:px-6 md:py-3.5">
        <Image
          src={Token}
          alt=""
          width={22}
          height={22}
          className="size-5 md:size-6 shrink-0"
          aria-hidden="true"
        />
        <span className="text-sm md:text-base font-medium text-white">{t("freeWheelOffer")}</span>
      </div>
    </div>
  );
}

type PricingCardProps = {
  product: ChariotProduct;
  isRecommended: boolean;
  referenceUnitAmount: number | null | undefined;
  onCheckout: (packId: string, displayName: string) => void;
  pt: (value: string | null | undefined) => string;
};

function PricingCard({ product, isRecommended, referenceUnitAmount, onCheckout, pt }: PricingCardProps) {
  const t = useTranslations("public.packs");
  const displayName = pt(product.name);
  const unitAmount = product.prices[0]?.unit_amount;
  const price = formatPrice(unitAmount);
  const wheelCount = product.metadata?.token_number;
  const perPlayerPrice = formatPriceCompact(computePerWheelAmount(unitAmount, wheelCount));
  const discountPercent = computeDiscountPercent(unitAmount, wheelCount, referenceUnitAmount);

  return (
    <PublicCard
      surface="card"
      className="relative flex h-full flex-col gap-0 p-8 md:p-10 min-h-[420px] md:min-h-[460px]">
      {isRecommended && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground whitespace-nowrap">
          <Star
            className="size-3.5 fill-current"
            aria-hidden="true"
          />
          {t("recommended")}
        </span>
      )}

      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex flex-col gap-4 md:gap-5">
          <div className="flex flex-col gap-1">
            <h3 className="text-xl md:text-2xl font-semibold text-center text-white">{displayName}</h3>
            {discountPercent !== null && (
              <p className="text-center text-sm md:text-base font-semibold text-primary-light">
                {t("discountOffer", { percent: discountPercent })}
              </p>
            )}
          </div>

          {wheelCount && (
            <div className="flex justify-center">
              <div className="inline-flex items-center gap-1.5 text-2xl md:text-3xl font-bold text-white">
                {t("wheelsIncluded", { count: wheelCount })}
                <Image
                  src={Token}
                  alt=""
                  width={28}
                  height={28}
                  className="size-6 md:size-7"
                  aria-hidden="true"
                />
              </div>
            </div>
          )}
        </div>

        <div
          className="flex-1 min-h-4"
          aria-hidden="true"
        />

        {product.description && (
          <p className="text-base md:text-lg text-muted-foreground leading-snug">{pt(product.description)}</p>
        )}
      </div>

      <div className="mt-6 md:mt-8 flex flex-col items-center gap-4 border-t border-border pt-3 md:pt-4">
        {price ? (
          <div className="flex flex-col items-center gap-2">
            <p className="text-center text-xl md:text-2xl font-bold text-white">
              {price}€<sup className="ml-0.5 text-[0.55em] font-medium text-muted-foreground">1</sup>
            </p>
            {perPlayerPrice && (
              <p className="rounded-full bg-white/5 px-3 py-1 text-xs md:text-sm text-muted-foreground">
                {t("perPlayerPrice", { price: perPlayerPrice })}
              </p>
            )}
          </div>
        ) : (
          <p className="text-center text-sm text-muted-foreground">{t("priceUnavailable")}</p>
        )}

        <Button
          type="button"
          variant={isRecommended ? "primary" : "secondary"}
          size="lg"
          className="w-full"
          onClick={() => onCheckout(product.id, displayName)}>
          {t("cta")}
        </Button>
      </div>
    </PublicCard>
  );
}

export function PacksSection({ onCheckout }: PacksSectionProps) {
  const t = useTranslations("public");
  const messages = useMessages();
  const [products, setProducts] = useState<Products | undefined>();
  const [productsError, setProductsError] = useState(false);

  const pt = useCallback(
    (value: string | null | undefined): string => {
      if (!value) return "";
      const parts = value.split(".");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let node: any = (messages as any)?.public?.packs;
      for (const part of parts) {
        if (node && typeof node === "object" && part in node) {
          node = node[part];
        } else {
          return value;
        }
      }
      return typeof node === "string" ? node : value;
    },
    [messages],
  );

  useEffect(() => {
    PaymentService.fetchProducts()
      .then(setProducts)
      .catch(() => setProductsError(true));
  }, []);

  const orderedPacks = useMemo(() => (products ? buildOrderedPacks(products) : []), [products]);

  const unit = products?.unit;
  const unitPrice = formatPrice(unit?.prices[0]?.unit_amount);

  return (
    <section
      id="packs"
      data-analytics-section="packs"
      aria-labelledby="packs-title"
      className={cn("py-12 md:py-16", PUBLIC_SECTION_SURFACE_CLASS.card)}>
      <div className={cn(PUBLIC_CONTAINER_CLASS, "flex flex-col gap-8 md:gap-10")}>
        <div className="flex flex-col gap-2 reveal">
          <h2
            id="packs-title"
            className="md:text-4xl text-xl font-bold">
            {t("packsSection.title")}
          </h2>
          <SectionAccent tone="violet" />
          <p className="text-base md:text-lg text-gray-light leading-relaxed w-full">{t("packsSection.description")}</p>
        </div>

        <div className="reveal reveal-d1">
          <FreeWheelOffer />
        </div>

        <div className="reveal reveal-d2 flex flex-col gap-4 md:gap-6">
          {productsError && (
            <div className="py-10">
              <p className="text-sm text-muted-foreground">{t("packs.loadError")}</p>
            </div>
          )}

          {!productsError && !products && (
            <div className="py-10">
              <p className="text-sm text-muted-foreground">{t("packs.loading")}</p>
            </div>
          )}

          {orderedPacks.length > 0 && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 items-stretch">
                {orderedPacks.map((product) => (
                  <PricingCard
                    key={product.id}
                    product={product}
                    isRecommended={product.id === products?.recommended?.id}
                    referenceUnitAmount={unit?.prices[0]?.unit_amount}
                    onCheckout={onCheckout}
                    pt={pt}
                  />
                ))}
              </div>
              <p className="text-xs md:text-sm text-gray-light/80 text-right">
                <sup>1</sup> {t("packs.pricingFootnote")}
              </p>
            </>
          )}

          {unit && (
            <PublicCard
              surface="card"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 md:p-6">
              <div className="flex flex-col gap-1">
                <h3 className="text-base md:text-lg font-semibold text-white">{t("packs.custom.title")}</h3>
                <p className="text-sm text-white/70">{t("packs.custom.description")}</p>
              </div>
              <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => onCheckout(unit.id, pt(unit.name))}>
                  {t("packs.custom.cta")}
                </Button>
                {unitPrice && (
                  <span className="text-sm text-white/70 text-center sm:text-right">
                    {t("packs.custom.fromPrice", { price: unitPrice })}
                  </span>
                )}
              </div>
            </PublicCard>
          )}
        </div>
      </div>
    </section>
  );
}
