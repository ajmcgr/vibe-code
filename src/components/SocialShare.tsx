function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z" />
    </svg>
  );
}

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z" />
    </svg>
  );
}

function RedditIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <ellipse cx="12" cy="14.2" rx="8.4" ry="6.4" />
      <path d="M12.1 7.9 13.3 3.4l3.5.9" />
      <circle cx="17.4" cy="4.5" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="9.1" cy="13.2" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="14.9" cy="13.2" r="1.15" fill="currentColor" stroke="none" />
      <path d="M9.3 16.6c1.7 1.3 3.7 1.3 5.4 0" />
    </svg>
  );
}

export const socialPlatforms = [
  ["X", XIcon],
  ["Reddit", RedditIcon],
  ["LinkedIn", LinkedInIcon],
] as const;

export const socialIconClass =
  "inline-flex h-11 w-11 items-center justify-center rounded-button text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:h-7 sm:w-7";

export function shareLinks(url: string, text: string) {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(text);
  const destinations = {
    X: `https://twitter.com/intent/tweet?text=${t}&url=${u}`,
    Reddit: `https://www.reddit.com/submit?url=${u}&title=${t}`,
    LinkedIn: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
  };
  return socialPlatforms.map(([name, Icon]) => [name, destinations[name], Icon] as const);
}

export function ShareIcons({
  url,
  text,
  label = "Share this phase",
}: {
  url: string;
  text: string;
  label?: string;
}) {
  return (
    <span className="flex shrink-0 items-center gap-1">
      {shareLinks(url, text).map(([name, href, Icon]) => (
        <a
          key={name}
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={`${label} on ${name}`}
          title={`${label} on ${name}`}
          className={socialIconClass}
        >
          <Icon className="h-4 w-4" />
        </a>
      ))}
    </span>
  );
}
