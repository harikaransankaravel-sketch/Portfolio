"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronRightIcon } from "@/components/Icons";
import { LazyVideo } from "@/components/LazyVideo";
import { INITIAL_SNIPPET_INDEX, type SnippetItem } from "@/data/portfolio";
import { readUnitPx } from "@/lib/unit";

export interface ResolvedSnippetItem extends SnippetItem {
  videoSrc: string;
  hasVideo: boolean;
}

interface VisualSnippetsProps {
  items: ResolvedSnippetItem[];
}

function slotFor(index: number, active: number, count: number): number {
  let d = (index - active) % count;
  if (d < 0) d += count;
  if (d > Math.floor(count / 2)) d -= count;
  return d;
}

function buildGlassClipPath(w: number, h: number, scale: number): string {
  const cw = 383.625 * scale;
  const ch = 682 * scale;
  const r = 16 * scale;
  const x0 = (w - cw) / 2;
  const y0 = (h - ch) / 2;
  const x1 = x0 + cw;
  const y1 = y0 + ch;

  const outer = `M0 0H${w}V${h}H0Z`;
  const inner =
    `M${x0 + r} ${y0}` +
    `H${x1 - r}` +
    `A${r} ${r} 0 0 1 ${x1} ${y0 + r}` +
    `V${y1 - r}` +
    `A${r} ${r} 0 0 1 ${x1 - r} ${y1}` +
    `H${x0 + r}` +
    `A${r} ${r} 0 0 1 ${x0} ${y1 - r}` +
    `V${y0 + r}` +
    `A${r} ${r} 0 0 1 ${x0 + r} ${y0}Z`;

  return `path(evenodd, "${outer}${inner}")`;
}

export function VisualSnippets({ items }: VisualSnippetsProps) {
  const count = items.length;
  const [active, setActive] = useState(INITIAL_SNIPPET_INDEX);
  const [scale, setScale] = useState(1);
  const [glassClipPath, setGlassClipPath] = useState<string | null>(null);
  const [pinHeight, setPinHeight] = useState<number | null>(null);
  const [isSectionLanded, setIsSectionLanded] = useState(false);
  const [wrappingIds, setWrappingIds] = useState<Set<string>>(new Set());
  const [motionTick, setMotionTick] = useState(0);
  const [motionDir, setMotionDir] = useState<"next" | "prev" | null>(null);
  const pinRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const landedRef = useRef(false);
  const prevSlotsRef = useRef<Map<string, number>>(new Map());
  const touchStartX = useRef<number | null>(null);
  const motionTimerRef = useRef<number | null>(null);

  const updateLandedState = useCallback(() => {
    const pin = pinRef.current;
    if (!pin) return;
    const rect = pin.getBoundingClientRect();
    const vh = window.innerHeight;
    // Play only while the carousel is landed/stuck on screen
    const landed = rect.top <= vh * 0.1 && rect.bottom >= vh * 0.9;
    if (landed !== landedRef.current) {
      landedRef.current = landed;
      setIsSectionLanded(landed);
    }
  }, []);

  useEffect(() => {
    let rafId = 0;

    const fit = () => {
      const vw = viewportRef.current?.clientWidth || window.innerWidth;
      const vh = window.innerHeight;
      // The stage is sized in CSS scale units (--u); fit it in those units
      const u = readUnitPx();
      const k = Math.min(1, vw / (900 * u), vh / (810 * u));
      const stageH = 810 * u * k;
      const holdPx = Math.round(Math.min(Math.max(vh * 0.52, 320), 540));

      setScale(k);
      setGlassClipPath(buildGlassClipPath(vw, stageH, k * u));
      setPinHeight(vh + holdPx);
      updateLandedState();
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        updateLandedState();
      });
    };

    const onResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        fit();
      });
    };

    fit();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [updateLandedState]);

  useEffect(() => {
    return () => {
      if (motionTimerRef.current !== null) {
        window.clearTimeout(motionTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const nextSlots = new Map<string, number>();
    const wrapped = new Set<string>();

    items.forEach((item, index) => {
      const next = slotFor(index, active, count);
      const prev = prevSlotsRef.current.get(item.id);
      if (prev !== undefined && Math.abs(next - prev) > 1) {
        wrapped.add(item.id);
      }
      nextSlots.set(item.id, next);
    });

    prevSlotsRef.current = nextSlots;

    if (wrapped.size > 0) {
      setWrappingIds(wrapped);
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setWrappingIds(new Set());
        });
      });
      return () => {
        cancelAnimationFrame(raf1);
        if (raf2) cancelAnimationFrame(raf2);
      };
    }
  }, [active, count, items]);

  const go = useCallback(
    (step: number) => {
      setActive((prev) => (prev + step + count) % count);
      setMotionDir(step > 0 ? "next" : "prev");
      setMotionTick((t) => t + 1);
      if (motionTimerRef.current !== null) {
        window.clearTimeout(motionTimerRef.current);
      }
      motionTimerRef.current = window.setTimeout(() => {
        setMotionDir(null);
        motionTimerRef.current = null;
      }, 950);
    },
    [count]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const dx = endX - touchStartX.current;
    if (Math.abs(dx) > 40) {
      go(dx < 0 ? 1 : -1);
    }
    touchStartX.current = null;
  };

  return (
    <section className="snippets" aria-labelledby="snippets-title">
      <h2 id="snippets-title" className="section-title snippets__title">
        Visuals Snippets
      </h2>

      <div
        ref={pinRef}
        className="snippets__pin"
        style={pinHeight ? { height: `${pinHeight}px` } : undefined}
      >
        <div className="snippets__sticky">
          <div
            ref={viewportRef}
            className="snippets__viewport"
            style={{ "--k": scale } as React.CSSProperties}
            onKeyDown={handleKeyDown}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            role="region"
            aria-roledescription="carousel"
            aria-label="Visual snippets video carousel"
          >
            <div
              className={`snippets__stage${motionDir ? ` is-moving is-moving--${motionDir}` : ""}`}
            >
              {items.map((item, index) => {
                const slot = slotFor(index, active, count);
                const isWrapping = wrappingIds.has(item.id);
                const isCenter = slot === 0;
                const isAdjacent = Math.abs(slot) === 1;

                return (
                  <div
                    key={item.id}
                    className={`snippets__card${isWrapping ? " no-anim" : ""}`}
                    data-slot={slot}
                    aria-hidden={!isCenter}
                  >
                    <LazyVideo
                      src={item.videoSrc}
                      posterSrc={item.posterSrc}
                      alt={item.title}
                      sizes={isCenter ? "384px" : isAdjacent ? "328px" : "272px"}
                      hasVideo={item.hasVideo}
                      isActive={isSectionLanded && isCenter}
                      checkViewport={false}
                      preload={isSectionLanded && isAdjacent ? "metadata" : "none"}
                    />
                  </div>
                );
              })}

              {/* Subtle cinematic aperture sweep when switching reels */}
              {motionTick > 0 && (
                <div
                  key={motionTick}
                  className={`snippets__aperture${motionDir ? ` snippets__aperture--${motionDir}` : ""}`}
                  aria-hidden="true"
                />
              )}
            </div>

            {/* Full-viewport frosted glass overlay covering both edges on any screen width */}
            <div
              className="snippets__glass"
              aria-hidden="true"
              style={glassClipPath ? { clipPath: glassClipPath, WebkitClipPath: glassClipPath } : undefined}
            />

            <button
              type="button"
              className="snippets__nav snippets__nav--prev"
              onClick={() => go(-1)}
              aria-label="Previous snippet"
            >
              <ChevronRightIcon />
            </button>
            <button
              type="button"
              className="snippets__nav snippets__nav--next"
              onClick={() => go(1)}
              aria-label="Next snippet"
            >
              <ChevronRightIcon />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
