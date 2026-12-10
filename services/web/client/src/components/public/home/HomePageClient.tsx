"use client";

import { CredibilityStrip } from "@/components/public/home/CredibilityStrip";
import { FaqSection } from "@/components/public/home/FaqSection";
import { FinalCtaSection } from "@/components/public/home/FinalCtaSection";
import { HeroSection } from "@/components/public/home/HeroSection";
import { HowWheelsSection } from "@/components/public/home/HowWheelsSection";
import { FeaturesSection } from "@/components/public/home/FeaturesSection";
import { PacksSection } from "@/components/public/home/PacksSection";
import { PersonaSection } from "@/components/public/home/PersonaSection";
import { useHomeCheckout } from "@/hooks/public/useHomeCheckout";
import { useScrollReveal } from "@/hooks/public/useScrollReveal";
import { useSectionViewTracking } from "@/hooks/public/useSectionViewTracking";

/** Public home page, builder first (FR-public-site — Home page, section order). */
export default function HomePageClient({ whatsNew }: { whatsNew?: React.ReactNode }) {
  const { handleCheckout } = useHomeCheckout();

  useScrollReveal();
  useSectionViewTracking();

  return (
    <main
      id="main-content"
      className="flex flex-col bg-background">
      <HeroSection />
      <CredibilityStrip />
      <FeaturesSection />
      <PersonaSection />
      <HowWheelsSection />
      <PacksSection onCheckout={handleCheckout} />
      {whatsNew}
      <FaqSection />
      <FinalCtaSection />
    </main>
  );
}
