import { useEffect, useRef, useState } from "react";

const noChapters: readonly (readonly [string, string, string])[] = [];

export function useBookHeader(chapters = noChapters) {
  const [active, setActive] = useState<string>("");
  const [scrolled, setScrolled] = useState(false);
  const barRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const h = document.documentElement;
        const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
        // At the very top show the full color stripe; once scrolled it
        // becomes the reading-progress bar.
        if (barRef.current) barRef.current.style.transform = `scaleX(${h.scrollTop < 80 ? 1 : p})`;
        // Hysteresis: shrink only well past the top, restore near it, so the
        // header never toggles back and forth mid-scroll (mobile flicker).
        setScrolled((s) => (h.scrollTop > 80 ? true : h.scrollTop < 30 ? false : s));
        let cur = "";
        for (const [id] of chapters) {
          const el = document.getElementById(id);
          if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) cur = id;
        }
        setActive(cur);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [chapters]);
  return { active, scrolled, barRef };
}
