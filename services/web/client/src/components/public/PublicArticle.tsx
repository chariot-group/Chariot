import type { ReactNode } from "react";

/**
 * Frame of a public SEO page: main landmark (skip link target), visible breadcrumb, one `h1`.
 * @see FR-public-site — SEO pages, Performance and accessibility
 */
export function PublicArticle({
  breadcrumb,
  breadcrumbLabel,
  title,
  intro,
  children,
}: {
  breadcrumb: { name: string; href?: string }[];
  breadcrumbLabel: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main
      id="main-content"
      className="w-full bg-background pt-28 pb-16 sm:pt-32">
      <article className="mx-auto flex max-w-4xl flex-col gap-8 px-4 sm:px-6 md:px-8">
        <nav aria-label={breadcrumbLabel}>
          <ol className="flex flex-wrap items-center gap-1 text-sm text-white/70">
            {breadcrumb.map((item, index) => (
              <li
                key={`${item.name}-${index}`}
                className="flex items-center gap-1">
                {index > 0 ? <span aria-hidden="true">/</span> : null}
                {item.href ? (
                  <a
                    href={item.href}
                    className="underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-white rounded-sm">
                    {item.name}
                  </a>
                ) : (
                  <span aria-current="page">{item.name}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <header className="flex flex-col gap-4">
          <h1 className="text-3xl font-bold leading-tight text-white sm:text-4xl md:text-5xl">{title}</h1>
          {intro ? <div className="text-base text-white/80 sm:text-lg">{intro}</div> : null}
        </header>
        {children}
      </article>
    </main>
  );
}

/** A titled section of a public SEO page. */
export function PublicSection({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="flex flex-col gap-4">
      <h2
        id={headingId}
        className="text-2xl font-bold text-white sm:text-3xl">
        {title}
      </h2>
      <div className="flex flex-col gap-3 text-base leading-relaxed text-white/80">{children}</div>
    </section>
  );
}
