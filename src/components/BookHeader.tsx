import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import type { ReactNode, Ref } from "react";
import bookPdf from "@/assets/vibe-coding-book.pdf.asset.json";

const PDF = bookPdf.url;
export const reviews =
  "https://x.com/search?q=vibecodebook.org%20OR%20vibecodebook.org%20OR%20((%22vibecode%20vibecodebook%22%20OR%20vibecodeindex)%20AND%20alexmacgregor__)&src=typd&f=live";

function trackPdfDownload(location: "header" | "hero") {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: "pdf_download",
    file_name: "Vibe Coding Apps: From Idea to Launch and Beyond.pdf",
    file_extension: "pdf",
    download_location: location,
  });
}

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

export function DownloadButton({
  size = "md",
  tone = "primary",
  location,
}: {
  size?: "xs" | "sm" | "md";
  tone?: "primary" | "header";
  location: "header" | "hero";
}) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 sm:gap-3">
      <a
        href={PDF}
        download="Vibe Coding Apps: From Idea to Launch and Beyond.pdf"
        data-umami-event="PDF Download"
        data-umami-event-location={location}
        onClick={() => trackPdfDownload(location)}
        className={`inline-flex items-center whitespace-nowrap rounded-button font-medium transition-all duration-300 hover:opacity-85 ${tone === "header" ? "bg-header-secondary text-primary-foreground" : "bg-primary text-primary-foreground"} ${size === "xs" ? "min-h-8 px-2.5 py-1 text-[11px] sm:min-h-9 sm:px-3 sm:text-xs" : size === "sm" ? "min-h-11 px-3 py-2 text-xs sm:px-4 sm:py-1.5 sm:text-sm" : "min-h-11 px-6 py-3 text-base"}`}
      >
        Download PDF
      </a>
    </span>
  );
}

export function BookHeader({
  book = false,
  scrolled,
  barRef,
  children,
}: {
  book?: boolean;
  scrolled: boolean;
  barRef: Ref<HTMLDivElement>;
  children?: ReactNode;
}) {
  return (
    <>
      <div
        ref={barRef}
        className="gradient-accent fixed inset-x-0 top-0 z-50 h-1 origin-left transition-transform duration-150"
        style={{ transform: "scaleX(1)" }}
      />
      <header
        className={`sticky top-0 z-40 border-b bg-background/90 backdrop-blur transition-colors duration-300 ${scrolled ? "border-border" : "border-transparent"}`}
      >
        <div
          className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 sm:flex sm:gap-6 sm:px-6 sm:transition-all sm:duration-300 ${scrolled ? "sm:py-3" : "sm:py-6"}`}
        >
          <a
            href={book ? "#top" : "/"}
            className={`min-w-0 whitespace-nowrap text-2xl font-bold leading-none text-header sm:mr-auto sm:transition-all sm:duration-300 ${scrolled ? "sm:text-3xl" : "sm:text-5xl md:text-8xl"}`}
          >
            Vibe Code
          </a>
          <nav
            className="col-span-2 row-start-2 flex items-center gap-2.5 whitespace-nowrap text-sm font-normal text-header-secondary sm:gap-3"
            aria-label="Main navigation"
          >
            <Link
              to="/"
              activeOptions={{ exact: true }}
              className="inline-flex min-h-10 items-center underline-offset-4 hover:underline"
            >
              Book
            </Link>
            <span aria-hidden="true" className="text-muted-foreground">
              /
            </span>
            <Link
              to="/index"
              activeOptions={{ exact: false }}
              className="inline-flex min-h-10 items-center underline-offset-4 hover:underline"
            >
              Index
            </Link>
            <span aria-hidden="true" className="text-muted-foreground">
              /
            </span>
            <a
              href={reviews}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-10 items-center gap-1 underline-offset-4 hover:underline"
            >
              Reviews
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </nav>
          <div className="col-start-2 row-start-1 justify-self-end">
            <DownloadButton size="sm" location="header" />
          </div>
        </div>
        {children}
      </header>
    </>
  );
}
