import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { Sources } from "@/components/research/Research";
import "@/components/research/research.css";

export const Route = createFileRoute("/index")({ component: Layout });

function Layout() {
  return (
    <div className="research">
      <div className="gradient-accent h-1" aria-hidden="true" />
      <header className="research-header research-wrap">
        <Link to="/index" className="research-wordmark">
          Vibe Code <span>Index</span>
        </Link>
        <nav aria-label="Research navigation">
          <Link to="/">Book</Link>
          <Link to="/index/reports">Reports</Link>
          <Link to="/index/methodology">Methodology</Link>
        </nav>
      </header>
      <Outlet />
      <footer className="research-wrap research-footer">
        <Sources />
      </footer>
    </div>
  );
}
