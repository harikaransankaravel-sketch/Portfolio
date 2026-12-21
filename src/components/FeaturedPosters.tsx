"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { POSTERS, type PosterItem } from "@/data/portfolio";

/**
 * Parallax drift (px at one viewport-height from centre) for each column.
 * Different speeds per column make the posters slide past each other as the page scrolls.
 */
const DRIFT_PX: Record<PosterItem["row"], number> = {
  start: 70,
  center: 30,
  end: 115,
};

/** Phones only: the posters become a horizontal carousel that advances on its own. */
const CAROUSEL_MQ = "(max-width: 640px)";
const AUTO_ADVANCE_MS = 3200;
/** After a swipe or tap, wait this long before auto-advancing again. */
const RESUME_AFTER_MS = 4000;

function PosterCard({ poster, still = false }: { poster: PosterItem; still?: boolean }) {
  return (
    <div className={`posters__row posters__row--${poster.row}`} data-parallax-row>
      <figure
        className={still ? "poster poster--still" : "poster"}
        style={{ "--drift": DRIFT_PX[poster.row] } as CSSProperties}
      >
        <div className="poster__media">
          <div className="poster__parallax">
            <Image
              src={poster.src}
              width={366}
              height={457}
              alt={poster.alt}
              quality={82}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 366px, 24vw"
              loading="lazy"
            />
          </div>
        </div>
        <figcaption className="poster__meta">
          <span className="poster__name">{poster.title}</span>
          <span className="poster__year">{poster.year}</span>
        </figcaption>
      </figure>
    </div>
  );
}

export function FeaturedPosters() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  /** Pauses auto-advance briefly after a manual choice (set by the carousel effect). */
  const pauseRef = useRef<() => void>(() => {});
  const [active, setActive] = useState(0);
  const firstPoster = POSTERS[0];
  const groupedPosters = POSTERS.filter((p) => p.grouped);
  const lastPoster = POSTERS[POSTERS.length - 1];

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Measure the rows (never transformed) and move the posters inside them
    const rows = Array.from(section.querySelectorAll<HTMLElement>("[data-parallax-row]"));
    const cards = rows.map((row) => row.querySelector<HTMLElement>(".poster"));
    let inView = false;
    let rafId = 0;

    const paint = () => {
      rafId = 0;
      const vh = window.innerHeight;
      rows.forEach((row, i) => {
        const card = cards[i];
        if (!card) return;
        const rect = row.getBoundingClientRect();
        const progress = (rect.top + rect.height / 2 - vh / 2) / vh;
        card.style.setProperty("--p", Math.max(-1.2, Math.min(1.2, progress)).toFixed(4));
      });
    };
    const schedule = () => {
      if (inView && !rafId) rafId = requestAnimationFrame(paint);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        schedule();
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(section);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cards.forEach((card) => card?.style.removeProperty("--p"));
    };
  }, []);

  /* ---- Mobile carousel ---- */
  const slides = useCallback(
    () => Array.from(gridRef.current?.querySelectorAll<HTMLElement>("[data-parallax-row]") ?? []),
    [],
  );

  const goTo = useCallback(
    (index: number) => {
      const grid = gridRef.current;
      const slide = slides()[index];
      if (!grid || !slide) return;
      const padLeft = parseFloat(getComputedStyle(grid).paddingLeft) || 0;
      const left =
        grid.scrollLeft + slide.getBoundingClientRect().left - grid.getBoundingClientRect().left - padLeft;
      // Scroll the strip itself, never the page
      grid.scrollTo({ left, behavior: "smooth" });
    },
    [slides],
  );

  useEffect(() => {
    const grid = gridRef.current;
    const section = sectionRef.current;
    if (!grid || !section) return;
    const mq = window.matchMedia(CAROUSEL_MQ);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let timer = 0;
    let resumeTimer = 0;
    let rafId = 0;
    let visible = false;
    let userHold = false;
    let current = 0;

    // Which poster is at the left edge of the strip
    const readActive = () => {
      rafId = 0;
      const items = slides();
      if (!items.length) return;
      const max = grid.scrollWidth - grid.clientWidth;
      let index = 0;
      if (grid.scrollLeft >= max - 2) {
        index = items.length - 1;
      } else {
        const padLeft = parseFloat(getComputedStyle(grid).paddingLeft) || 0;
        const edge = grid.getBoundingClientRect().left + padLeft;
        let best = Infinity;
        items.forEach((item, i) => {
          const d = Math.abs(item.getBoundingClientRect().left - edge);
          if (d < best) {
            best = d;
            index = i;
          }
        });
      }
      current = index;
      setActive(index);
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(readActive);
    };

    const stop = () => {
      window.clearInterval(timer);
      timer = 0;
    };
    const start = () => {
      stop();
      if (!mq.matches || reduceMotion || !visible || userHold || document.hidden) return;
      timer = window.setInterval(() => {
        const count = slides().length;
        if (count > 1) goTo((current + 1) % count);
      }, AUTO_ADVANCE_MS);
    };

    // A swipe or tap pauses the auto-advance for a moment
    const hold = () => {
      userHold = true;
      window.clearTimeout(resumeTimer);
      stop();
    };
    const release = () => {
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => {
        userHold = false;
        start();
      }, RESUME_AFTER_MS);
    };

    pauseRef.current = () => {
      hold();
      release();
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        start();
      },
      { threshold: 0.35 },
    );
    observer.observe(grid);

    grid.addEventListener("scroll", onScroll, { passive: true });
    grid.addEventListener("pointerdown", hold);
    grid.addEventListener("pointerup", release);
    grid.addEventListener("pointercancel", release);
    grid.addEventListener("touchstart", hold, { passive: true });
    grid.addEventListener("touchend", release);
    document.addEventListener("visibilitychange", start);
    mq.addEventListener("change", start);

    return () => {
      stop();
      window.clearTimeout(resumeTimer);
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      grid.removeEventListener("scroll", onScroll);
      grid.removeEventListener("pointerdown", hold);
      grid.removeEventListener("pointerup", release);
      grid.removeEventListener("pointercancel", release);
      grid.removeEventListener("touchstart", hold);
      grid.removeEventListener("touchend", release);
      document.removeEventListener("visibilitychange", start);
      mq.removeEventListener("change", start);
    };
  }, [goTo, slides]);

  return (
    <section ref={sectionRef} className="posters" aria-labelledby="posters-title">
      <h2 id="posters-title" className="section-title">
        Featured Posters
      </h2>

      <div ref={gridRef} className="posters__grid">
        {firstPoster && <PosterCard poster={firstPoster} still />}

        <div className="posters__group">
          {groupedPosters.map((poster) => (
            <PosterCard key={poster.id} poster={poster} />
          ))}
        </div>

        {lastPoster && <PosterCard poster={lastPoster} />}
      </div>

      {/* Carousel position (phones only; hidden by CSS elsewhere) */}
      <div className="posters__dots" aria-label="Choose a poster">
        {POSTERS.map((poster, i) => (
          <button
            key={poster.id}
            type="button"
            className={i === active ? "posters__dot is-active" : "posters__dot"}
            aria-label={`Show ${poster.title} poster`}
            aria-current={i === active ? "true" : undefined}
            onClick={() => {
              pauseRef.current();
              goTo(i);
            }}
          />
        ))}
      </div>
    </section>
  );
}
