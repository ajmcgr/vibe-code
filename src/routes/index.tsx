import { createFileRoute } from "@tanstack/react-router";
import { ExpandedPlaybook } from "@/components/ExpandedPlaybook";
import { NewsletterPopup } from "@/components/NewsletterPopup";
import { NewsletterForm } from "@/components/NewsletterForm";
import alex from "@/assets/alex-macgregor-portrait.jpg.asset.json";
import { BookHeader, DownloadButton, reviews } from "@/components/BookHeader";
import { MobileSectionNavigation, SectionNavigation } from "@/components/SectionNavigation";
import { SiteHero } from "@/components/SiteHero";
import { ShareIcons, shareLinks } from "@/components/SocialShare";
import { useBookHeader } from "@/hooks/use-book-header";
import { ExternalLink } from "lucide-react";

const TITLE = "From Idea to Launch and Beyond";
const SITE_TITLE = "Vibe Code — From Idea to Launch and Beyond";
const SUB =
  "A structured 7-phase path for early-stage founders to go from idea to market, build momentum, and keep growing.";
const SITE = "https://vibecodebook.org";
const OG_IMAGE = `${SITE}/og-cover.png`;
const SHARE_DESC =
  "A free 7-phase playbook for early-stage founders: idea, build, brand, launch, PR, content and analytics. By Alex MacGregor.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: SITE_TITLE },
      { name: "description", content: SHARE_DESC },
      { property: "og:title", content: SITE_TITLE },
      { property: "og:description", content: SHARE_DESC },
      { property: "og:type", content: "article" },
      { property: "og:url", content: SITE },
      { property: "og:site_name", content: "Vibe Coding Apps Playbook" },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: TITLE },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: SITE_TITLE },
      { name: "twitter:description", content: SHARE_DESC },
      { name: "twitter:image", content: OG_IMAGE },
      { name: "twitter:creator", content: "@alexmacgregor__" },
    ],
  }),
  component: Index,
});

const CHAPTERS = [
  ["how-to-use", "Start here", "→"],
  ["idea", "Idea", "01"],
  ["build", "Build", "02"],
  ["brand", "Brand", "03"],
  ["launch", "Launch", "04"],
  ["pr", "PR", "05"],
  ["content", "Content", "06"],
  ["analytics", "Analytics", "07"],
  ["summary", "Summary", "↳"],
  ["thirty-days", "30-day plan", "↳"],
  ["glossary", "Glossary", "↳"],
  ["about", "Author", "↳"],
] as const;

const CHAPTER_NAV = CHAPTERS.map(([id, label, marker]) => ({ id, label, marker }));

const SHARE_TEXT =
  "From Idea to Launch and Beyond — a free 7-phase playbook for founders by Alex MacGregor";

const PHASES = [
  ["idea", "Idea", "top"],
  ["build", "Build", "bottom"],
  ["brand", "Brand", "top"],
  ["launch", "Launch", "bottom"],
  ["pr", "PR", "top"],
  ["content", "Content", "bottom"],
  ["analytics", "Analytics", "top"],
] as const;

function PhaseTimeline() {
  return (
    <nav aria-label="The 7 phases" className="mt-10">
      <ol className="relative flex">
        <div className="absolute inset-x-0 top-12 h-px -translate-y-1/2 bg-border" aria-hidden="true" />
        {PHASES.map(([id, label, pos]) => (
          <li key={id} className="relative flex-1">
            <a href={`#${id}`} className="group flex flex-col items-center">
              {pos === "top" ? (
                <>
                  <span className="flex h-6 items-center text-[11px] font-semibold tracking-tight transition-colors group-hover:text-primary sm:text-sm md:text-base">{label}</span>
                  <span className="h-4 w-px bg-foreground/40" aria-hidden="true" />
                  <span className="relative my-1.5 h-2.5 w-2.5 rounded-full bg-foreground" aria-hidden="true" />
                  <span className="h-4 w-px" aria-hidden="true" />
                  <span className="h-6" aria-hidden="true" />
                </>
              ) : (
                <>
                  <span className="h-6" aria-hidden="true" />
                  <span className="h-4 w-px" aria-hidden="true" />
                  <span className="relative my-1.5 h-2.5 w-2.5 rounded-full bg-foreground" aria-hidden="true" />
                  <span className="h-4 w-px bg-foreground/40" aria-hidden="true" />
                  <span className="flex h-6 items-center text-[11px] font-semibold tracking-tight transition-colors group-hover:text-primary sm:text-sm md:text-base">{label}</span>
                </>
              )}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function ShareRow({ url, text, label = "Share", size = "sm" }: { url: string; text: string; label?: string; size?: "sm" | "md" }) {
  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      <span className="w-full text-xs font-medium tracking-[0.18em] text-muted-foreground sm:w-auto">{label.toUpperCase()}</span>
      {shareLinks(url, text).map(([name, href, Icon]) => (
        <a
          key={name}
          href={href}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex min-h-11 items-center gap-2 rounded-button border border-border transition-colors hover:bg-accent ${size === "md" ? "px-4 py-2 text-[15px]" : "px-3 py-1.5 text-sm"}`}
        >
          <Icon className={size === "md" ? "h-4 w-4" : "h-3.5 w-3.5"} />
          {name}
        </a>
      ))}
    </div>
  );
}

function Index() {
  const { active, scrolled, barRef } = useBookHeader(CHAPTERS);
  return (
    <div className="min-h-screen bg-background text-foreground">
      <NewsletterPopup><NewsletterForm popup /></NewsletterPopup>
      <BookHeader book scrolled={scrolled} barRef={barRef}>
        <MobileSectionNavigation items={CHAPTER_NAV} active={active} label="Mobile book chapters" scrolled={scrolled} />
      </BookHeader>

      <SectionNavigation items={CHAPTER_NAV} active={active} label="Book chapters" />

      <main id="top">
        <SiteHero
          title={TITLE}
          titleClassName="text-foreground"
          description={SUB}
          topLine={
            <div className="mb-8 text-left">
              <span className="inline bg-highlighter box-decoration-clone px-2 py-1 text-sm font-medium leading-7 text-foreground sm:text-base">
                #1 Vibe Coding Book read by thousands of indie makers -{" "}
                <a href={reviews} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 underline decoration-foreground/40 underline-offset-4 transition-colors hover:text-header hover:decoration-foreground">
                  reviews
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </span>
            </div>
          }
        >
          <PhaseTimeline />
          <a
            href="#about"
            className="mt-10 flex items-center gap-3 text-2xl font-bold tracking-tight text-header transition-opacity hover:opacity-80 sm:text-3xl"
          >
            <img
              src={alex.url}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="h-9 w-9 shrink-0 rounded-button border border-border object-cover sm:h-11 sm:w-11"
            />
            By Alex MacGregor
          </a>
          <div className="hero-actions mt-12 grid grid-cols-2 items-start gap-x-3 gap-y-5 sm:flex sm:flex-wrap sm:items-center sm:justify-start sm:gap-4">
            <DownloadButton location="hero" />
            <DownloadButton location="hero" format="epub" />
            <a href="#how-to-use" className="col-span-2 inline-flex min-h-11 items-center justify-center rounded-button border border-border px-4 py-3 font-medium transition-colors hover:bg-accent sm:px-6">
              Start reading
            </a>
          </div>
        </SiteHero>

        <ExpandedPlaybook share={(id, title, label) => (
          <ShareIcons url={`${SITE}/#${id}`} text={`${label}: ${title} — Vibe Coding Apps Playbook`} label="Share this chapter" />
        )} />

        <section id="about" className="border-t border-border bg-background px-5 py-20 md:py-28">
          <div className="mx-auto flex max-w-[420px] flex-col items-center gap-6 text-center">
            <img src={alex.url} alt="Portrait of Alex MacGregor" loading="lazy" className="h-20 w-20 shrink-0 rounded-button border border-border object-cover" />
            <div className="w-full min-w-0">
            <div className="text-xs font-medium tracking-[0.18em] text-muted-foreground">AUTHOR</div>
            <h2 className="mt-3 text-3xl font-bold tracking-tight">Alex MacGregor</h2>
            <ul className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[15px]">
              {[
                ["X", "https://x.com/alexmacgregor__"],
                ["Instagram", "https://instagram.com/alexmacgregor__"],
                ["YouTube", "https://youtube.com/@alexmacgregor"],
                ["TikTok", "https://tiktok.com/@alexmacgregor__"],
                ["LinkedIn", "https://linkedin.com/in/alexmacgregor2"],
              ].map(([l, h]) => (
                <li key={l}><a href={h} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline decoration-border underline-offset-4 hover:decoration-foreground">{l}</a></li>
              ))}
            </ul>
            <p className="mt-4 text-lg text-muted-foreground">Hi there 👋 My name is Alex. I moved from the UK to China over a decade ago to work in tech, and have lived across Asia ever since. I’ve built software, launched businesses and made plenty of mistakes. Now, I build apps with AI, help founders launch and share everything I learn along the way.</p>
            <NewsletterForm center />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border px-5 py-10">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
          <span>© Alex MacGregor</span>
          <span className="inline-flex flex-wrap items-center gap-4 sm:gap-6">
            <span className="inline-flex items-center gap-1.5">
              <span className="text-xs">Share:</span>
              <ShareIcons url={SITE} text={SHARE_TEXT} label="Share the book" />
            </span>
          </span>
        </div>
      </footer>
    </div>
  );
}
