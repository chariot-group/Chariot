import { useEffect } from "react";
import { posthog } from "@/lib/public/posthog";

export function useSectionViewTracking() {
  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>(
      "[data-analytics-section]",
    );

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const section = entry.target.getAttribute(
              "data-analytics-section",
            );
            if (section) posthog.capture("section_viewed", { section });
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
}
