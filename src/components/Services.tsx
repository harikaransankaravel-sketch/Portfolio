"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { SERVICES } from "@/data/portfolio";

const COUNT = SERVICES.length;
/** Cards behind the front one that peek out of the stack; deeper ones are hidden. */
const VISIBLE_DEPTH = 4;
/** Card pulled off the front: slides down past the tab bar while coming toward the viewer. */
const DROP_MS = 640;
const DROP_STAGGER_MS = 70;
const DROP_EASE = "cubic-bezier(0.45, 0, 0.2, 1)";
const DROP_END = "translateY(118%) scale(1.07)";
/** A dropped card that is still visible afterwards fades back in at its new place in the stack. */
const REJOIN_MS = 480;
/** Going back: the chosen card returns from below onto the front. */
const LAND_MS = 760;
const SETTLE_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
/**
 * Scroll distance (in viewport heights) the section holds still, centred on screen, before
 * scrolling on — a gentle "stick" that makes it easy to land on the whole section.
 */
const HOLD_VH = 0.35;
const SWIPE_PX = 40;

/**
 * Where the four floating work cards sit around the stack (desktop), as % of the section.
 * w = base width at 1440px, d = parallax / tilt depth, rx/ry/rz = resting tilt in degrees.
 */
const SLOTS = [
  { x: 13, y: 21, w: 150, d: 0.9, rx: 0, ry: 0, rz: -1.5 },
  { x: 11, y: 58, w: 168, d: 0.6, rx: 0, ry: 0, rz: 1 },
  { x: 76, y: 22, w: 176, d: 1, rx: 0, ry: 0, rz: 1.5 },
  { x: 73, y: 64, w: 146, d: 0.75, rx: 10, ry: -24, rz: -3 },
] as const;

/** Each service nudges the slots a little, so the cards visibly re-settle on every change. */
const JITTER: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [1.6, -2.2],
  [-1.2, 2],
  [2, 1.4],
  [-1.8, -1.2],
  [0.8, 2.4],
];
const JITTER_SIGN = [
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
] as const;

type Moving = { drop: number[]; land: number | null };
const STILL: Moving = { drop: [], land: null };

const depthOf = (index: number, active: number) => (index - active + COUNT) % COUNT;
const clamp = (v: number, min = -1, max = 1) => Math.min(max, Math.max(min, v));

export function Services() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const tabsRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeRef = useRef(0);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const animsRef = useRef<Animation[]>([]);
  const genRef = useRef(0);
  const swipeRef = useRef<{ x: number; y: number; id: number } | null>(null);

  const [active, setActive] = useState(0);
  // Cards driven by the Web Animations API this turn (their CSS transitions are switched off)
  const [moving, setMoving] = useState<Moving>(STILL);

  const go = useCallback((target: number) => {
    const prev = activeRef.current;
    const next = ((target % COUNT) + COUNT) % COUNT;
    if (next === prev) return;
    activeRef.current = next;

    const gen = ++genRef.current;
    animsRef.current.forEach((a) => a.cancel());
    animsRef.current = [];

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const forward = depthOf(next, prev);

    if (reduceMotion || typeof Element.prototype.animate !== "function") {
      setMoving(STILL);
      setActive(next);
      return;
    }

    const track = (anim: Animation) => {
      animsRef.current.push(anim);
      return anim;
    };
    const done = (anim: Animation, fn: () => void) => {
      anim.finished.then(() => gen === genRef.current && fn()).catch(() => {});
    };

    if (forward <= COUNT - forward) {
      // Forward: each card in front of the target is pulled off the stack, front-most first.
      // The target and everything behind it step forward through their CSS transitions.
      const drop = Array.from({ length: forward }, (_, k) => (prev + k) % COUNT);
      let remaining = drop.length;
      drop.forEach((index, k) => {
        const el = cardRefs.current[index];
        if (!el) return;
        const from = getComputedStyle(el).transform;
        const z = COUNT * 3 - k;
        const anim = track(
          el.animate(
            [
              // z-index rides on the animation so the card sits on top only while it falls
              { transform: from === "none" ? "none" : from, opacity: 1, zIndex: z },
              { opacity: 1, offset: 0.72, zIndex: z },
              { transform: DROP_END, opacity: 0, zIndex: z },
            ],
            { duration: DROP_MS, delay: k * DROP_STAGGER_MS, easing: DROP_EASE, fill: "backwards" },
          ),
        );
        done(anim, () => {
          // Still visible at its new depth? Fade it back in, dropping gently into place.
          if (depthOf(index, next) <= VISIBLE_DEPTH) {
            track(
              el.animate(
                [
                  { opacity: 0, translate: "0 -28px" },
                  { opacity: 1, translate: "0 0" },
                ],
                { duration: REJOIN_MS, easing: SETTLE_EASE },
              ),
            );
          }
          remaining -= 1;
          if (remaining === 0) setMoving(STILL);
        });
      });
      setMoving({ drop, land: null });
    } else {
      // Back: the target returns from below onto the front; the rest of the stack steps back.
      const el = cardRefs.current[next];
      if (el) {
        const anim = track(
          el.animate(
            [
              { transform: DROP_END, opacity: 0, zIndex: COUNT * 3 },
              { opacity: 1, offset: 0.3, zIndex: COUNT * 3 },
              { transform: "none", opacity: 1, zIndex: COUNT * 3 },
            ],
            { duration: LAND_MS, easing: SETTLE_EASE },
          ),
        );
        done(anim, () => setMoving(STILL));
      }
      setMoving({ drop: [], land: next });
    }
    setActive(next);
  }, []);

  useEffect(() => () => animsRef.current.forEach((a) => a.cancel()), []);

  // Scroll hold: the section is made taller than its content and the content sticks,
  // centred, for HOLD_VH of scrolling. When everything doesn't fit (phones, with the work
  // samples stacked underneath), it holds on the title, card stack and tabs instead.
  useEffect(() => {
    const section = sectionRef.current;
    const inner = innerRef.current;
    if (!section || !inner) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const measure = () => {
      const vh = window.innerHeight;
      const contentH = inner.offsetHeight;
      const tabs = tabsRef.current;
      const padBottom = parseFloat(getComputedStyle(inner).paddingBottom) || 0;
      const focusH =
        contentH <= vh || !tabs ? contentH : tabs.offsetTop + tabs.offsetHeight + padBottom;
      const hold = focusH <= vh ? Math.round(vh * HOLD_VH) : 0;
      section.classList.toggle("is-held", hold > 0);
      if (hold > 0) {
        section.style.height = `${contentH + hold}px`;
        section.style.setProperty("--pin-top", `${Math.floor((vh - focusH) / 2)}px`);
      } else {
        section.style.removeProperty("height");
        section.style.removeProperty("--pin-top");
      }
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(inner);
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      section.classList.remove("is-held");
      section.style.removeProperty("height");
      section.style.removeProperty("--pin-top");
    };
  }, []);

  // Keep the active tab in view when the bar scrolls sideways (small screens)
  useEffect(() => {
    const bar = tabsRef.current;
    const tab = tabRefs.current[active];
    if (!bar || !tab || bar.scrollWidth <= bar.clientWidth) return;
    bar.scrollTo({
      left: tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [active]);

  // Floating cards: 3D tilt that follows the pointer, plus scroll parallax
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let targetX = 0;
    let targetY = 0;
    let targetS = 0;
    let curX = 0;
    let curY = 0;
    let curS = 0;
    let inView = false;
    let rafId = 0;

    const readScroll = () => {
      // Measured on the held frame, so the cards rest while the section is held on screen
      const rect = (innerRef.current ?? section).getBoundingClientRect();
      const vh = window.innerHeight;
      targetS = clamp((rect.top + rect.height / 2 - vh / 2) / vh, -1.2, 1.2);
    };

    const tick = () => {
      rafId = 0;
      readScroll();
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;
      curS += (targetS - curS) * 0.18;
      section.style.setProperty("--mx", curX.toFixed(4));
      section.style.setProperty("--my", curY.toFixed(4));
      section.style.setProperty("--sy", curS.toFixed(4));
      const settling =
        Math.abs(targetX - curX) > 0.001 ||
        Math.abs(targetY - curY) > 0.001 ||
        Math.abs(targetS - curS) > 0.001;
      if (inView && settling) rafId = requestAnimationFrame(tick);
    };

    const kick = () => {
      if (!rafId && inView) rafId = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = section.getBoundingClientRect();
      targetX = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1);
      targetY = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1);
      kick();
    };
    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      kick();
    };

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      kick();
    });
    observer.observe(section);
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick, { passive: true });
    if (finePointer) {
      section.addEventListener("pointermove", onMove);
      section.addEventListener("pointerleave", onLeave);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const onTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = {
      ArrowRight: active + 1,
      ArrowLeft: active - 1,
      Home: 0,
      End: COUNT - 1,
    };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const next = ((keys[e.key] % COUNT) + COUNT) % COUNT;
    go(next);
    tabRefs.current[next]?.focus();
  };

  // Swipe the card stack on touch screens
  const onStackPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse") return;
    swipeRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  const onStackPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const start = swipeRef.current;
    swipeRef.current = null;
    if (!start || start.id !== e.pointerId) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.2) {
      go(activeRef.current + (dx < 0 ? 1 : -1));
    }
  };

  const current = SERVICES[active];
  const [jx, jy] = JITTER[active % JITTER.length];

  return (
    <section ref={sectionRef} className="services" aria-labelledby="services-title">
      <div ref={innerRef} className="services__inner">
        <h2 id="services-title" className="section-title services__title">
          Services
        </h2>

        <div
          className="svc-stack"
          onPointerDown={onStackPointerDown}
          onPointerUp={onStackPointerUp}
          onPointerCancel={() => {
            swipeRef.current = null;
          }}
        >
          {SERVICES.map((item, index) => {
            const depth = depthOf(index, active);
            const driven = moving.drop.includes(index) || moving.land === index;
            const className = driven ? "svc-card is-driven" : "svc-card";

            return (
              <article
                key={item.id}
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                id={`svc-panel-${item.id}`}
                role="tabpanel"
                aria-labelledby={`svc-tab-${item.id}`}
                aria-hidden={depth !== 0}
                inert={depth !== 0}
                className={className}
                data-depth={Math.min(depth, VISIBLE_DEPTH + 1)}
                style={{ zIndex: COUNT - depth }}
                onClick={depth !== 0 ? () => go(index) : undefined}
              >
                <div className="svc-card__media">
                  <Image
                    src={item.imageSrc}
                    alt={item.imageAlt}
                    fill
                    sizes="(max-width: 720px) 90vw, (max-width: 1024px) 400px, 26vw"
                    quality={85}
                  />
                  <span className="svc-card__notch" aria-hidden="true">
                    <svg viewBox="0 0 22 160" preserveAspectRatio="none" focusable="false">
                      <path d="M0 0C0 17 20 19 20 40V120C20 141 0 143 0 160Z" />
                    </svg>
                    <span className="svc-card__notch-text">
                      HK · {String(index + 1).padStart(2, "0")}
                    </span>
                  </span>
                </div>
                <div className="svc-card__body">
                  <h3 className="svc-card__title">{item.title}</h3>
                  <p className="svc-card__desc">{item.description}</p>
                </div>
              </article>
            );
          })}
        </div>

        <div
          ref={tabsRef}
          className="svc-tabs"
          role="tablist"
          aria-label="Services"
          onKeyDown={onTabKeyDown}
        >
          {SERVICES.map((item, index) => (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={`svc-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={index === active}
              aria-controls={`svc-panel-${item.id}`}
              tabIndex={index === active ? 0 : -1}
              className="svc-tab"
              onClick={() => go(index)}
            >
              {item.tab}
            </button>
          ))}
        </div>

        <ul className="svc-sats" aria-label={`${current.title} — selected work`}>
          {SLOTS.map((slot, k) => {
            const sat = current.satellites[k];
            const [sx, sy] = JITTER_SIGN[k];
            const style = {
              "--x": slot.x + jx * sx,
              "--y": slot.y + jy * sy,
              "--w": slot.w,
              "--d": slot.d,
              "--rx": slot.rx,
              "--ry": slot.ry,
              "--rz": slot.rz,
              "--ar": sat.ratio,
            } as CSSProperties;

            return (
              <li key={k} className="svc-sat" style={style}>
                <div className="svc-sat__frame">
                  <div className="svc-sat__media">
                    {SERVICES.map((item, index) => {
                      const s = item.satellites[k];
                      const on = index === active;
                      return (
                        <div
                          key={item.id}
                          className={`svc-sat__img${on ? " is-on" : ""}${s.fit === "contain" ? " is-contain" : ""}`}
                          aria-hidden={!on}
                        >
                          <Image src={s.src} alt={on ? s.alt : ""} fill sizes="(max-width: 1024px) 200px, 13vw" quality={80} />
                        </div>
                      );
                    })}
                  </div>
                  <span key={`${current.id}-${k}`} className="svc-sat__label">
                    {sat.label}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
