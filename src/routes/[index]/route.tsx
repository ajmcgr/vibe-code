import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { chartVariables } from "@/lib/research/chart-design";
import { BookHeader } from "@/components/BookHeader";
import {
  MobileSectionNavigation,
  SectionNavigation,
  type SectionNavItem,
} from "@/components/SectionNavigation";
import { useBookHeader } from "@/hooks/use-book-header";
import "@/components/research/research.css";

export const Route = createFileRoute("/index")({ component: Layout });

const sections = [
  { id: "how-to-use", label: "Start here", marker: "→" },
  { id: "product-data", label: "Product data" },
  { id: "infographics", label: "Infographics" },
  { id: "directories", label: "Data sources" },
  { id: "downloads", label: "Download the data" },
  { id: "data", label: "Ecosystem growth" },
  { id: "monthly-report", label: "Reports", marker: "↳" },
  { id: "methodology", label: "Methodology", marker: "↳" },
  { id: "about", label: "Email", marker: "↳" },
] as const satisfies readonly SectionNavItem[];

const sectionAnchors = sections.map(({ id }) => [id] as const);
const indexLinks = sections.map((item) => ({ ...item, to: "/index" as const, hash: item.id }));

function Layout() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const page = pathname.split("/")[2];
  const isIndex = !page;
  const {
    active: visibleSection,
    scrolled,
    barRef,
  } = useBookHeader(isIndex ? sectionAnchors : undefined, isIndex);
  const items = isIndex ? sections : indexLinks;
  const destination = page === "reports" ? "monthly-report" : page;
  const active =
    (isIndex && visibleSection) ||
    sections.find(({ id }) => id === destination)?.id ||
    sections[0].id;
  return (
    <div className="research" style={chartVariables as CSSProperties}>
      <BookHeader scrolled={scrolled} barRef={barRef}>
        <MobileSectionNavigation
          items={items}
          active={active}
          label="Mobile Index navigation"
          scrolled={scrolled}
        />
      </BookHeader>
      <SectionNavigation items={items} active={active} label="Index navigation" />
      <div className="research-page">
        <Outlet />
      </div>
    </div>
  );
}
