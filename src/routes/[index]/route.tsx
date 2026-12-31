import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { BookHeader } from "@/components/BookHeader";
import { useBookHeader } from "@/hooks/use-book-header";
import { Sources } from "@/components/research/Research";
import "@/components/research/research.css";

export const Route = createFileRoute("/index")({ component: Layout });

function Layout() {
  const { scrolled, barRef } = useBookHeader();
  return (
    <div className="research">
      <BookHeader scrolled={scrolled} barRef={barRef} />
      <nav className="research-nav research-wrap" aria-label="Index navigation">
        <Link to="/index" activeOptions={{ exact: true }}>
          Overview
        </Link>
        <Link to="/index" hash="infographics" activeOptions={{ exact: true, includeHash: true }}>
          Infographics
        </Link>
        <Link to="/index/reports">Reports</Link>
        <Link to="/index/methodology">Methodology</Link>
      </nav>
      <Outlet />
      <footer className="research-wrap research-footer">
        <Sources />
      </footer>
    </div>
  );
}
