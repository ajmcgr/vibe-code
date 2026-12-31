import { Link } from "@tanstack/react-router";
import { ChevronDown, List } from "lucide-react";
import type { MouseEvent } from "react";

export type SectionNavItem = {
  id: string;
  label: string;
  marker?: string;
  to?: "/index" | "/index/reports" | "/index/methodology";
  hash?: string;
};

type NavigationProps = {
  items: readonly SectionNavItem[];
  active: string;
  label: string;
};

function closeMenu(event: MouseEvent<HTMLAnchorElement>) {
  event.currentTarget.closest("details")?.removeAttribute("open");
}

function SectionLink({
  item,
  selected,
  mobile = false,
}: {
  item: SectionNavItem;
  selected: boolean;
  mobile?: boolean;
}) {
  const className = mobile
    ? `flex min-h-11 items-center gap-3 border-b border-border px-2 text-sm last:border-0 ${selected ? "bg-accent font-semibold text-foreground" : "text-muted-foreground"}`
    : `flex items-center gap-2 rounded-md px-2 py-2 text-xs transition-colors ${selected ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`;
  const props = {
    title: item.label,
    className,
    "aria-current": selected ? (item.to && !item.hash ? "page" : "location") : undefined,
    onClick: mobile ? closeMenu : undefined,
  } as const;
  const content = (
    <>
      {item.marker && (
        <span
          className={`${mobile ? "w-5" : "w-4"} shrink-0 text-center tabular-nums`}
          aria-hidden="true"
        >
          {item.marker}
        </span>
      )}
      <span>{item.label}</span>
    </>
  );
  return item.to ? (
    <Link
      to={item.to}
      hash={item.hash ?? ""}
      activeOptions={{ exact: true, includeHash: true }}
      {...props}
    >
      {content}
    </Link>
  ) : (
    <a href={`#${item.id}`} {...props}>
      {content}
    </a>
  );
}

export function SectionNavigation({ items, active, label }: NavigationProps) {
  return (
    <nav
      aria-label={label}
      className="fixed left-3 top-[calc(50%+3rem)] z-30 hidden max-h-[calc(100dvh-11rem)] w-32 -translate-y-1/2 overflow-y-auto rounded-lg border border-border bg-background/95 p-1.5 backdrop-blur lg:block"
    >
      <ol>
        {items.map((item) => (
          <li key={item.id}>
            <SectionLink item={item} selected={active === item.id} />
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function MobileSectionNavigation({
  items,
  active,
  label,
  scrolled,
  fallback = "Contents",
}: NavigationProps & { scrolled: boolean; fallback?: string }) {
  return (
    <details
      className={`mobile-chapters relative border-t lg:hidden ${scrolled ? "border-border" : "border-transparent"}`}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-medium text-header-secondary">
        <List className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          {items.find(({ id }) => id === active)?.label ?? fallback}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
      </summary>
      <nav
        aria-label={label}
        className="absolute inset-x-0 top-full max-h-[60dvh] overflow-y-auto border-b border-border bg-background px-4 py-2"
      >
        {items.map((item) => (
          <SectionLink key={item.id} item={item} selected={active === item.id} mobile />
        ))}
      </nav>
    </details>
  );
}
