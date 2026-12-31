import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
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
  { id: "overview", label: "Overview", to: "/index" },
  { id: "infographics", label: "Infographics", to: "/index", hash: "infographics" },
  { id: "reports", label: "Reports", to: "/index/reports" },
  { id: "methodology", label: "Methodology", to: "/index/methodology" },
] as const satisfies readonly SectionNavItem[];

function Layout() {
  const { scrolled, barRef } = useBookHeader();
  const active = useLocation({
    select: ({ pathname, hash }) => {
      const section = pathname.split("/")[2];
      if (section === "reports" || section === "methodology" || section === "infographics") {
        return section;
      }
      return hash === "infographics" ? "infographics" : "overview";
    },
  });
  return (
    <div className="research">
      <BookHeader scrolled={scrolled} barRef={barRef}>
        <MobileSectionNavigation
          items={sections}
          active={active}
          label="Mobile Index navigation"
          scrolled={scrolled}
        />
      </BookHeader>
      <SectionNavigation items={sections} active={active} label="Index navigation" />
      <div className="research-page">
        <Outlet />
      </div>
    </div>
  );
}
