"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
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

  return (
    <section ref={sectionRef} className="posters" aria-labelledby="posters-title">
      <h2 id="posters-title" className="section-title">
        Featured Posters
      </h2>

      <div className="posters__grid">
        {firstPoster && <PosterCard poster={firstPoster} still />}

        <div className="posters__group">
          {groupedPosters.map((poster) => (
            <PosterCard key={poster.id} poster={poster} />
          ))}
        </div>

        {lastPoster && <PosterCard poster={lastPoster} />}
      </div>
    </section>
  );
}
