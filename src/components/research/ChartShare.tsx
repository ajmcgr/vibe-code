import { shareLinks, socialIconClass } from "@/components/SocialShare";
import { cn } from "@/lib/utils";

export function ChartShareIcons({ title, url }: { title: string; url: string }) {
  return (
    <div
      role="group"
      aria-label={`Share ${title}`}
      className="my-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:my-5 sm:gap-x-4"
    >
      <span className="text-lg font-semibold">Share this:</span>
      {shareLinks(url, title + " | Vibe Code Index").map(([platform, href, Icon]) => (
        <a
          key={platform}
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={`Share ${title} on ${platform}`}
          title={`Share ${title} on ${platform}`}
          className={cn(socialIconClass, "h-12 w-12 sm:h-12 sm:w-12")}
        >
          <Icon className="size-6" />
        </a>
      ))}
    </div>
  );
}
