import { Link } from "@tanstack/react-router";
import type { ReactNode, Ref } from "react";
import { vibeCodeWordmark } from "@/lib/brand";
import bookPdf from "@/assets/vibe-coding-book.pdf.asset.json";
import bookEpub from "@/assets/vibe-coding-book.epub.asset.json";

const PDF = bookPdf.url;
const EPUB = bookEpub.url;
const BOOK_TITLE = "From Idea to Launch and Beyond";
const navLinkClass =
  "inline-flex min-h-11 items-center text-base font-semibold text-foreground underline-offset-4 hover:underline aria-[current=page]:underline";
const reviewsQuery = 'vibecodebook.org OR ("vibe code book" AND alexmacgregor)';
export const reviews = `https://x.com/search?q=${encodeURIComponent(reviewsQuery)}&src=typd&f=live`;

function trackDownload(format: "pdf" | "epub", location: "header" | "hero") {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: `${format}_download`,
    file_name: `${BOOK_TITLE}.${format}`,
    file_extension: format,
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
  format = "pdf",
}: {
  size?: "xs" | "sm" | "md";
  tone?: "primary" | "header";
  location: "header" | "hero";
  format?: "pdf" | "epub";
}) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 sm:gap-3">
      <a
        href={format === "epub" ? EPUB : PDF}
        download={`${BOOK_TITLE}.${format}`}
        data-umami-event={format === "epub" ? "EPUB Download" : "PDF Download"}
        data-umami-event-location={location}
        onClick={() => trackDownload(format, location)}
        className={`inline-flex items-center whitespace-nowrap rounded-button font-medium transition-all duration-300 hover:opacity-85 ${tone === "header" ? "bg-header-secondary text-primary-foreground" : "bg-primary text-primary-foreground"} ${size === "xs" ? "min-h-8 px-2.5 py-1 text-[11px] sm:min-h-9 sm:px-3 sm:text-xs" : size === "sm" ? "min-h-11 px-3 py-2 text-xs sm:px-4 sm:py-1.5 sm:text-sm" : "min-h-11 px-6 py-3 text-base"}`}
      >
        Download {format.toUpperCase()}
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
        className={`sticky top-0 z-40 border-b bg-background/90 backdrop-blur transition-colors duration-300 sm:fixed sm:inset-x-0 ${scrolled ? "border-border" : "border-transparent"}`}
      >
        <div
          className={`flex w-full items-center justify-between gap-3 px-4 py-3 sm:gap-6 sm:pl-6 sm:pr-[clamp(2.5rem,4vw,4.5rem)] sm:transition-all sm:duration-300 ${scrolled ? "sm:py-3" : "sm:py-6"}`}
        >
          <a
            href={book ? "#top" : "/"}
            className={`min-w-0 whitespace-nowrap text-2xl font-bold leading-none text-header sm:mr-auto sm:transition-all sm:duration-300 ${scrolled ? "sm:text-3xl" : "sm:text-5xl md:text-7xl"}`}
          >
            {vibeCodeWordmark.split(" ").map((word) => (
              <span key={word} className="block">
                {word}
              </span>
            ))}
          </a>
          <nav
            className="flex items-center gap-5 whitespace-nowrap sm:gap-7"
            aria-label="Main navigation"
          >
            <Link
              to="/"
              activeOptions={{ exact: true, includeSearch: false }}
              className={navLinkClass}
            >
              Book
            </Link>
            <Link
              to="/index"
              activeOptions={{ exact: false, includeSearch: false }}
              className={navLinkClass}
            >
              Index
            </Link>
          </nav>
        </div>
        {children}
      </header>
      {/* Reserves the unscrolled header's height on desktop, where the
          header is fixed so shrinking it on scroll never shifts the page. */}
      <div className="header-spacer" aria-hidden="true" />
    </>
  );
}
