import type { ReactNode } from "react";

export function SiteHero({
  eyebrow,
  title,
  description,
  topLine,
  children,
  titleClassName,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  topLine?: ReactNode;
  children: ReactNode;
  titleClassName?: string;
  className?: string;
}) {
  return (
    <section className={`site-hero bg-background px-5 ${className ?? ""}`}>
      <div className="mx-auto w-full max-w-[720px]">
        {topLine}
        {eyebrow && (
          <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className={`mt-4 text-4xl font-bold leading-[1.05] tracking-tight md:text-6xl ${titleClassName ?? ""}`}>
          {title}
        </h1>
        {description && (
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground md:text-xl">
            {description}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}
