"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { LazyVideo } from "@/components/LazyVideo";
import type { FrameItem } from "@/data/portfolio";

export interface ResolvedFrameItem extends FrameItem {
  videoSrc: string;
  hasVideo: boolean;
}

interface FramesInMotionProps {
  items: ResolvedFrameItem[];
}

const INTRO_DURATION_MS = 750; // Quick black-screen logo flash before video fades in
const MIN_PLAY_LOCK_MS = 2000; // Keep scroll locked until video has played for 2 seconds

function getTimelineMetrics(count: number, vh: number) {
  const holdPx = Math.round(Math.min(Math.max(vh * 0.85, 560), 820));
  const movePx = Math.round(Math.min(Math.max(vh * 0.8, 520), 780));
  const maxScroll = Math.max(1, count * holdPx + Math.max(0, count - 1) * movePx);
  const totalHeight = vh + maxScroll;
  return { holdPx, movePx, maxScroll, totalHeight };
}

function smoothstep(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

function evaluateTimeline(
  scrolled: number,
  count: number,
  holdPx: number,
  movePx: number
): { slidePosition: number; holdingIndex: number } {
  if (count <= 1) {
    return { slidePosition: 0, holdingIndex: 0 };
  }

  const cycle = holdPx + movePx;
  const maxScroll = count * holdPx + (count - 1) * movePx;
  const s = Math.min(Math.max(scrolled, 0), maxScroll);

  for (let i = 0; i < count; i++) {
    const holdStart = i * cycle;
    const holdEnd = holdStart + holdPx;

    if (s <= holdEnd) {
      return { slidePosition: i, holdingIndex: i };
    }

    if (i < count - 1) {
      const moveEnd = holdEnd + movePx;
      if (s < moveEnd) {
        const t = (s - holdEnd) / movePx;
        return { slidePosition: i + smoothstep(t), holdingIndex: -1 };
      }
    }
  }

  return { slidePosition: count - 1, holdingIndex: count - 1 };
}

export function FramesInMotion({ items }: FramesInMotionProps) {
  const count = items.length;
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<(HTMLElement | null)[]>([]);
  const mediaWrapRefs = useRef<(HTMLDivElement | null)[]>([]);
  const edgeLineRef = useRef<HTMLDivElement | null>(null);

  const [isSectionLanded, setIsSectionLanded] = useState(false);
  const [holdingIndex, setHoldingIndex] = useState(0);
  const [revealedIndex, setRevealedIndex] = useState<number | null>(null);
  const [lastRevealedIndex, setLastRevealedIndex] = useState<number | null>(null);
  const [lockedSlide, setLockedSlide] = useState<number | null>(null);
  const [pinHeight, setPinHeight] = useState<number | null>(null);

  const landedRef = useRef(false);
  const holdingIndexRef = useRef(0);
  const lockedRef = useRef(false);
  const lockYRef = useRef(0);
  const completedSlidesRef = useRef<Set<number>>(new Set());
  const lastScrollYRef = useRef(0);
  const scrollDirRef = useRef<"down" | "up">("down");
  const metricsRef = useRef({ holdPx: 680, movePx: 640, maxScroll: 3320, totalHeight: 4130 });

  // Track vertical scroll direction and reset completed locks when user leaves the section completely
  useEffect(() => {
    const onScrollDir = () => {
      const y = window.scrollY;
      if (y > lastScrollYRef.current) scrollDirRef.current = "down";
      else if (y < lastScrollYRef.current) scrollDirRef.current = "up";
      lastScrollYRef.current = y;
    };
    window.addEventListener("scroll", onScrollDir, { passive: true });
    return () => window.removeEventListener("scroll", onScrollDir);
  }, []);

  // Hard-lock scroll (wheel, touchmove, scroll keys) while a video's 2-second playback hold is active
  useEffect(() => {
    if (lockedSlide === null) {
      lockedRef.current = false;
      return;
    }

    lockedRef.current = true;
    const lockedY = lockYRef.current;

    const blockWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (window.scrollY !== lockedY) {
        window.scrollTo({ top: lockedY, behavior: "auto" });
      }
    };

    const blockTouch = (e: TouchEvent) => {
      e.preventDefault();
    };

    const blockKeys = (e: KeyboardEvent) => {
      const blockedKeys = [
        "ArrowDown",
        "ArrowUp",
        "PageDown",
        "PageUp",
        " ",
        "Spacebar",
        "Home",
        "End",
      ];
      if (blockedKeys.includes(e.key)) {
        e.preventDefault();
      }
    };

    const pinScrollPosition = () => {
      if (lockedRef.current && Math.abs(window.scrollY - lockedY) > 1) {
        window.scrollTo({ top: lockedY, behavior: "auto" });
      }
    };

    window.addEventListener("wheel", blockWheel, { passive: false });
    window.addEventListener("touchmove", blockTouch, { passive: false });
    window.addEventListener("keydown", blockKeys, { passive: false });
    window.addEventListener("scroll", pinScrollPosition, { passive: true });

    return () => {
      lockedRef.current = false;
      window.removeEventListener("wheel", blockWheel);
      window.removeEventListener("touchmove", blockTouch);
      window.removeEventListener("keydown", blockKeys);
      window.removeEventListener("scroll", pinScrollPosition);
    };
  }, [lockedSlide]);

  // Sequence per slide: quick black logo -> fade into video -> lock scroll for 2s of playback -> unlock
  useEffect(() => {
    if (!isSectionLanded) {
      setRevealedIndex(null);
      setLastRevealedIndex(null);
      setLockedSlide(null);
      completedSlidesRef.current.clear();
      return;
    }

    if (holdingIndex < 0) {
      setRevealedIndex(null);
      setLockedSlide(null);
      return;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      setRevealedIndex(holdingIndex);
      setLastRevealedIndex(holdingIndex);
      setLockedSlide(null);
      return;
    }

    setRevealedIndex(null);
    setLastRevealedIndex((prev) => (prev === holdingIndex ? prev : null));

    const shouldLock =
      scrollDirRef.current === "down" && !completedSlidesRef.current.has(holdingIndex);

    if (shouldLock && wrapperRef.current) {
      const { holdPx, movePx } = metricsRef.current;
      const wrapperTop = wrapperRef.current.getBoundingClientRect().top + window.scrollY;
      const targetLockY = Math.round(wrapperTop + holdingIndex * (holdPx + movePx) + holdPx * 0.15);
      lockYRef.current = targetLockY;
      window.scrollTo({ top: targetLockY, behavior: "auto" });
      setLockedSlide(holdingIndex);
    } else {
      setLockedSlide(null);
    }

    let unlockTimer: number | null = null;
    const revealTimer = window.setTimeout(() => {
      setRevealedIndex(holdingIndex);
      setLastRevealedIndex(holdingIndex);

      if (shouldLock) {
        // Hold scroll strictly for 2 seconds while the video plays
        unlockTimer = window.setTimeout(() => {
          completedSlidesRef.current.add(holdingIndex);
          setLockedSlide(null);
        }, MIN_PLAY_LOCK_MS);
      }
    }, INTRO_DURATION_MS);

    return () => {
      window.clearTimeout(revealTimer);
      if (unlockTimer !== null) window.clearTimeout(unlockTimer);
    };
  }, [isSectionLanded, holdingIndex]);

  const updateFromScroll = useCallback(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const rect = wrapper.getBoundingClientRect();
    const vh = window.innerHeight;
    const { holdPx, movePx, maxScroll } = metricsRef.current;
    const scrolled = Math.min(Math.max(-rect.top, 0), maxScroll);

    const { slidePosition, holdingIndex: nextHolding } = evaluateTimeline(
      scrolled,
      count,
      holdPx,
      movePx
    );

    const baseIdx = Math.min(count - 1, Math.floor(slidePosition));
    const wipeT = slidePosition - baseIdx;

    for (let i = 0; i < count; i++) {
      const el = slideRefs.current[i];
      const mediaEl = mediaWrapRefs.current[i];
      if (!el) continue;

      if (i < baseIdx) {
        el.style.clipPath = "inset(0% 0% 0% 0%)";
        el.style.visibility = "hidden";
        if (mediaEl) mediaEl.style.transform = "scale(0.95)";
      } else if (i === baseIdx) {
        el.style.clipPath = "inset(0% 0% 0% 0%)";
        el.style.visibility = "visible";
        if (mediaEl) {
          const sc = 1 - wipeT * 0.05;
          mediaEl.style.transform = `scale(${sc.toFixed(4)})`;
        }
      } else if (i === baseIdx + 1) {
        const leftInset = (1 - wipeT) * 100;
        el.style.clipPath = `inset(0% 0% 0% ${leftInset.toFixed(2)}%)`;
        el.style.visibility = wipeT > 0.001 ? "visible" : "hidden";
        if (mediaEl) {
          const sc = 1.05 - wipeT * 0.05;
          mediaEl.style.transform = `scale(${sc.toFixed(4)})`;
        }
      } else {
        el.style.clipPath = "inset(0% 0% 0% 100%)";
        el.style.visibility = "hidden";
        if (mediaEl) mediaEl.style.transform = "scale(1.05)";
      }
    }

    if (edgeLineRef.current) {
      if (wipeT > 0.005 && wipeT < 0.995 && baseIdx < count - 1) {
        const leftPct = (1 - wipeT) * 100;
        edgeLineRef.current.style.left = `${leftPct.toFixed(2)}%`;
        edgeLineRef.current.style.opacity = "1";
      } else {
        edgeLineRef.current.style.opacity = "0";
      }
    }

    const landed = rect.top <= vh * 0.1 && rect.bottom >= vh * 0.9;
    if (landed !== landedRef.current) {
      landedRef.current = landed;
      setIsSectionLanded(landed);
    }

    if (!lockedRef.current && nextHolding !== holdingIndexRef.current) {
      holdingIndexRef.current = nextHolding;
      setHoldingIndex(nextHolding);
    }
  }, [count]);

  const measureAndSync = useCallback(() => {
    const vh = window.innerHeight;
    const metrics = getTimelineMetrics(count, vh);
    metricsRef.current = metrics;
    setPinHeight(metrics.totalHeight);
    updateFromScroll();
  }, [count, updateFromScroll]);

  useEffect(() => {
    let rafId = 0;

    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        updateFromScroll();
      });
    };

    const onResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        measureAndSync();
      });
    };

    measureAndSync();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [measureAndSync, updateFromScroll]);

  const scrollToSlide = useCallback(
    (index: number) => {
      if (lockedRef.current) return;
      const wrapper = wrapperRef.current;
      if (!wrapper || count <= 1) return;
      const clamped = Math.min(count - 1, Math.max(0, index));
      const { holdPx, movePx } = metricsRef.current;
      const wrapperTop = wrapper.getBoundingClientRect().top + window.scrollY;
      const targetOffset = clamped * (holdPx + movePx) + holdPx * 0.5;
      window.scrollTo({
        top: wrapperTop + targetOffset,
        behavior: "smooth",
      });
    },
    [count]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (lockedRef.current) return;
    const current = holdingIndex >= 0 ? holdingIndex : 0;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      scrollToSlide(Math.min(count - 1, current + 1));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      scrollToSlide(Math.max(0, current - 1));
    }
  };

  return (
    <section className="frames" aria-label="Frames in Motion">
      <div
        ref={wrapperRef}
        className="frames__pin"
        style={
          {
            "--frames-count": count,
            ...(pinHeight ? { height: `${pinHeight}px` } : {}),
          } as React.CSSProperties
        }
      >
        <div className="frames__sticky">
          <div
            className="frames__viewport"
            tabIndex={0}
            aria-label="Video projects, scroll down to reveal each film or use arrow keys"
            onKeyDown={handleKeyDown}
          >
            {items.map((item, index) => {
              const isHeld = isSectionLanded && holdingIndex === index;
              const isVideoRevealed = isHeld && revealedIndex === index;
              const isWipingOut = holdingIndex < 0 && lastRevealedIndex === index;
              const showCurtainLogo = isHeld || (holdingIndex < 0 && !isWipingOut);
              const curtainFaded = isVideoRevealed || isWipingOut;

              return (
                <article
                  key={item.id}
                  ref={(el) => {
                    slideRefs.current[index] = el;
                  }}
                  style={{ zIndex: index + 1 }}
                  className={`frame${isHeld ? " is-active" : ""}${isVideoRevealed ? " is-revealed" : ""}`}
                  aria-hidden={isSectionLanded && !isHeld}
                >
                  <div
                    ref={(el) => {
                      mediaWrapRefs.current[index] = el;
                    }}
                    className="frame__media"
                  >
                    <div className="frame__video">
                      <LazyVideo
                        src={item.videoSrc}
                        posterSrc={item.posterSrc}
                        alt={`${item.title} video showcase`}
                        sizes="(max-width: 1024px) 92vw, 81vw"
                        hasVideo={item.hasVideo}
                        isActive={isVideoRevealed}
                        checkViewport={false}
                        preload={isHeld ? "auto" : "none"}
                      />
                    </div>
                  </div>

                  {/* Quick pure-black title card curtain shows logo FIRST, then smoothly fades to video */}
                  <div
                    className={`frame__curtain${showCurtainLogo ? " is-showing" : ""}${curtainFaded ? " is-faded" : ""}`}
                    aria-hidden={curtainFaded}
                  >
                    {item.brand.type === "logo" ? (
                      <div className={`frame__brand frame__brand--${item.brand.variant}`}>
                        <Image
                          src={item.brand.src}
                          alt={item.brand.alt}
                          width={item.brand.width}
                          height={item.brand.height}
                          quality={85}
                          sizes="(max-width: 1024px) 280px, 18vw"
                          priority
                        />
                      </div>
                    ) : (
                      <p className="frame__brand frame__brand--text">
                        {item.brand.lines[0]}
                        <br />
                        {item.brand.lines[1]}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}

            <div ref={edgeLineRef} className="frames__clip-edge" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}
