import { useEffect, useRef, useState } from "react";

const noChapters: readonly (readonly [string, ...string[]])[] = [];

export function useBookHeader(chapters = noChapters, selectLastAtBottom = false) {
  const [active, setActive] = useState<string>("");
  const [scrolled, setScrolled] = useState(false);
  const barRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const h = document.documentElement;
        const scrollDistance = h.scrollHeight - h.clientHeight;
        const p = h.scrollTop / Math.max(1, scrollDistance);
        // At the very top show the full color stripe; once scrolled it
        // becomes the reading-progress bar.
        if (barRef.current) barRef.current.style.transform = `scaleX(${h.scrollTop < 80 ? 1 : p})`;
        // Hysteresis: shrink only well past the top, restore near it, so the
        // header never toggles back and forth mid-scroll (mobile flicker).
        setScrolled((s) => (h.scrollTop > 80 ? true : h.scrollTop < 30 ? false : s));
        // At the top of the page the reader is at the first chapter, so the
        // contents menu shows a highlighted row just like the Index menu.
        let cur = chapters[0]?.[0] ?? "";
        for (const [id] of chapters) {
          const el = document.getElementById(id);
          if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) cur = id;
        }
        if (selectLastAtBottom && scrollDistance > 0 && scrollDistance - h.scrollTop <= 1) {
          cur = chapters.at(-1)?.[0] ?? cur;
        }
        setActive(cur);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [chapters, selectLastAtBottom]);
  return { active, scrolled, barRef };
}
