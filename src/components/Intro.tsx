"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { SITE_CONFIG } from "@/data/portfolio";
import { asset } from "@/lib/asset";

const START_CHANNEL = 176; // #b0b0b0 -> #000000
const SOFT_BAND = 4; // subtle soft edge across neighboring letters

/**
 * Pen-path mask strokes matching the real signature-mark.svg geometry (viewBox 0 0 37 36).
 * Each stroke reveals in handwriting order as `progress` crosses [start, end].
 */
const SIGNATURE_STROKES = [
  {
    id: "loop-left",
    d: "M10.2 11.2C6.8 10.6 2.8 13.8 1.5 21C1 24.4 2.4 26.6 4.8 26.2C7.4 25.8 9.2 19.6 9.5 14C9.5 12.2 10.2 11.2 10.2 11.2M1.2 21.8C4 20.5 7.4 19.6 10.8 18.8",
    width: 3.1,
    start: 0.62,
    end: 0.71,
  },
  {
    id: "stem-main",
    d: "M12 0.8C10.5 4.2 9.8 7.5 10.5 11.8C11.2 16.8 12.2 23.6 15 30.8",
    width: 4.8,
    start: 0.69,
    end: 0.77,
  },
  {
    id: "loop-center",
    d: "M11.2 18.4C14.8 17 18 15.4 20.8 14.1C20.2 16 19.4 17.8 19.1 19.3C20.8 19.1 22.4 18.6 23.3 18.1",
    width: 3.0,
    start: 0.75,
    end: 0.83,
  },
  {
    id: "loop-right",
    d: "M23.3 18.3C24 19.1 25 18.7 25.4 17.6C24.8 13.6 24.4 8.6 25.9 6.6C26.7 5.5 27.3 7.6 27.6 10.5C27.9 13.6 27 16.8 25.6 18.2C26 21.8 27.4 25.4 29 29.4",
    width: 3.5,
    start: 0.81,
    end: 0.89,
  },
  {
    id: "slash-underline",
    d: "M3.8 35.6C9 32.6 14.8 29.8 21.2 27.6C25.5 26.2 29.4 25.5 32.8 25.2",
    width: 3.0,
    start: 0.87,
    end: 0.945,
  },
  {
    id: "dot",
    d: "M35.1 24.9L36.2 24.8",
    width: 2.6,
    start: 0.94,
    end: 0.97,
  },
] as const;

export function Intro() {
  const maskId = useId().replace(/:/g, "");
  const pinRef = useRef<HTMLDivElement | null>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const signTextRef = useRef<HTMLSpanElement | null>(null);
  const strokeRefs = useRef<(SVGPathElement | null)[]>([]);
  const [pinHeight, setPinHeight] = useState<number | null>(null);

  const words = useMemo(() => SITE_CONFIG.statement.split(" "), []);

  const wordsWithOffsets = useMemo(() => {
    let cursor = 0;
    return words.map((word) => {
      const chars = Array.from(word);
      const entry = { word, chars, startIndex: cursor };
      cursor += chars.length;
      return entry;
    });
  }, [words]);

  const totalChars = useMemo(
    () => wordsWithOffsets.reduce((sum, w) => sum + w.chars.length, 0),
    [wordsWithOffsets]
  );

  const paintProgress = useCallback(
    (progress: number) => {
      const clamped = Math.min(1, Math.max(0, progress));

      // 0 -> 0.58: letter-by-letter grey -> black reveal
      const letterProgress = Math.min(1, clamped / 0.58);
      const head = letterProgress * (totalChars + SOFT_BAND);

      for (let i = 0; i < totalChars; i++) {
        const el = charRefs.current[i];
        if (!el) continue;
        const t = Math.min(1, Math.max(0, (head - i) / SOFT_BAND));
        const channel = Math.round(START_CHANNEL * (1 - t));
        el.style.color = `rgb(${channel}, ${channel}, ${channel})`;
      }

      // 0.56 -> 0.65: "-HK" label settles into solid black
      if (signTextRef.current) {
        const labelT = Math.min(1, Math.max(0, (clamped - 0.56) / 0.09));
        signTextRef.current.style.opacity = String(0.15 + 0.85 * labelT);
        signTextRef.current.style.transform = `translateY(${(1 - labelT) * 6}px)`;
      }

      // 0.62 -> 0.97: signature mark traces slowly & sequentially along its pen paths
      for (let i = 0; i < SIGNATURE_STROKES.length; i++) {
        const stroke = SIGNATURE_STROKES[i];
        const pathEl = strokeRefs.current[i];
        if (!stroke || !pathEl) continue;
        const t = Math.min(
          1,
          Math.max(0, (clamped - stroke.start) / (stroke.end - stroke.start))
        );
        // Smooth ease-out feel for each individual pen stroke
        const eased = 1 - Math.pow(1 - t, 2);
        pathEl.style.strokeDashoffset = String(1 - eased);
        pathEl.style.opacity = t > 0 ? "1" : "0";
      }
    },
    [totalChars]
  );

  const updateFromScroll = useCallback(() => {
    const pin = pinRef.current;
    if (!pin) return;
    const rect = pin.getBoundingClientRect();
    const vh = window.innerHeight;
    const maxScroll = Math.max(1, rect.height - vh);
    const scrolled = Math.min(Math.max(-rect.top, 0), maxScroll);
    paintProgress(scrolled / maxScroll);
  }, [paintProgress]);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      paintProgress(1);
      return;
    }

    let rafId = 0;

    const measureAndSync = () => {
      const vh = window.innerHeight;
      // Generous scroll distance so the letters and slower pen signature breathe cleanly
      const scrollDistance = Math.round(Math.min(Math.max(vh * 2.6, 1750), 2600));
      setPinHeight(vh + scrollDistance);
      updateFromScroll();
    };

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
  }, [paintProgress, updateFromScroll]);

  return (
    <section className="intro" aria-label="About">
      <div
        ref={pinRef}
        className="intro__pin"
        style={pinHeight ? { height: `${pinHeight}px` } : undefined}
      >
        <div className="intro__sticky">
          <p className="intro__statement" aria-label={SITE_CONFIG.statement}>
            <span aria-hidden="true">
              {wordsWithOffsets.map(({ word, chars, startIndex }, wordIdx) => (
                <span key={`${word}-${wordIdx}`} className="intro__word">
                  {chars.map((char, charIdx) => {
                    const globalIdx = startIndex + charIdx;
                    return (
                      <span
                        key={globalIdx}
                        ref={(el) => {
                          charRefs.current[globalIdx] = el;
                        }}
                        className="intro__char"
                      >
                        {char}
                      </span>
                    );
                  })}
                  {wordIdx < wordsWithOffsets.length - 1 ? " " : null}
                </span>
              ))}
            </span>
          </p>

          <div className="intro__sign">
            <span ref={signTextRef} className="intro__sign-text">
              -HK
            </span>
            <svg
              className="intro__sign-mark"
              width="37"
              height="36"
              viewBox="0 0 36.4108 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <defs>
                <mask
                  id={`intro-sign-mask-${maskId}`}
                  maskUnits="userSpaceOnUse"
                  x="-2"
                  y="-2"
                  width="42"
                  height="40"
                >
                  {SIGNATURE_STROKES.map((stroke, idx) => (
                    <path
                      key={stroke.id}
                      ref={(el) => {
                        strokeRefs.current[idx] = el;
                      }}
                      d={stroke.d}
                      fill="none"
                      stroke="white"
                      strokeWidth={stroke.width}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={1}
                      style={{ opacity: 0 }}
                    />
                  ))}
                </mask>
              </defs>

              {/* Faint guide underneath so the signature space feels grounded before tracing */}
              <image
                href={asset("/assets/icons/signature-mark.svg")}
                width="36.4108"
                height="36"
                opacity="0.12"
              />

              {/* Crisp original signature revealed progressively along the pen path */}
              <image
                href={asset("/assets/icons/signature-mark.svg")}
                width="36.4108"
                height="36"
                mask={`url(#intro-sign-mask-${maskId})`}
              />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
