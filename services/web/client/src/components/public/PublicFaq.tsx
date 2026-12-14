import { publicCardClass } from "@/components/public/PublicCard";
import { cn } from "@/lib/utils";

/** Visible FAQ of a public page; its `FAQPage` JSON-LD uses the same items (FR-public-site — Indexing). */
export function PublicFaq({ title, items }: { title: string; items: { question: string; answer: string }[] }) {
  return (
    <section
      aria-labelledby="faq-title"
      className="flex flex-col gap-4">
      <h2
        id="faq-title"
        className="text-2xl font-bold text-white sm:text-3xl">
        {title}
      </h2>
      <div className="flex flex-col gap-2">
        {items.map((item) => (
          <details
            key={item.question}
            className={cn("group px-5 py-4", publicCardClass())}>
            <summary className="cursor-pointer list-none text-base font-semibold text-white focus-visible:outline-2 focus-visible:outline-white rounded-sm [&::-webkit-details-marker]:hidden">
              <span className="flex items-center justify-between gap-4">
                {item.question}
                <span
                  aria-hidden="true"
                  className="text-white/60 transition-transform group-open:rotate-45">
                  +
                </span>
              </span>
            </summary>
            <p className="mt-3 text-white/80">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
