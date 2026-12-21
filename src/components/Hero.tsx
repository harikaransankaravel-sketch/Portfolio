"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { HERO_ROLES, HERO_SOCIALS, SITE_CONFIG } from "@/data/portfolio";

/*
 * Intro reveal (plays on every page load):
 *   0. "Turn up the volume" rises in, holds, then lifts away
 *   1. a dot pops into a small white badge
 *   2. an outlined box slides out beside it and "HK" wipes in
 *   3. the badge leaves and the box re-centres
 *   4. the box fills with the hero and expands to the full hero (thin white frame)
 *   5. "HK" flies from the box into its navbar spot, then the rest of the nav fades in
 */
const BOX_H = 38;
const BOX_PAD = 16;
const BADGE = 38;
const GAP = 6;
const WORD_PX = 20;

const EASE_IN_OUT = "cubic-bezier(0.65, 0, 0.35, 1)";
const EASE_EXPAND = "cubic-bezier(0.76, 0, 0.24, 1)";
const EASE_POP = "cubic-bezier(0.34, 1.45, 0.64, 1)";

/** The opening "Turn up the volume" card: words rise in, hold, then lift away. */
const VOLUME_TEXT = ["Turn", "up", "the", "volume"];
const VOLUME = { in: 150, out: 1950, outMs: 520 };
/** The reveal starts once the volume card has gone. */
const PRE = VOLUME.out + VOLUME.outMs - 120;

/** Start times (ms) of each step. */
const T = {
  badge: PRE + 150,
  box: PRE + 620,
  recentre: PRE + 1550,
  fill: PRE + 1950,
  expand: PRE + 2280,
  settle: PRE + 3300,
};

export function Hero() {
  const heroRef = useRef<HTMLElement | null>(null);
  const logoRef = useRef<HTMLHeadingElement | null>(null);
  const portraitRef = useRef<HTMLImageElement | null>(null);
  const rolesRef = useRef<HTMLUListElement | null>(null);
  const socialRef = useRef<HTMLElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const badgeRef = useRef<HTMLSpanElement | null>(null);
  const boxRef = useRef<HTMLSpanElement | null>(null);
  const wordRef = useRef<HTMLSpanElement | null>(null);
  const volumeRef = useRef<HTMLParagraphElement | null>(null);
  const animsRef = useRef<Animation[]>([]);

  const [intro, setIntro] = useState(true);

  useEffect(() => {
    const hero = heroRef.current;
    const logo = logoRef.current;
    const backdrop = backdropRef.current;
    const badge = badgeRef.current;
    const box = boxRef.current;
    const word = wordRef.current;
    if (!hero || !logo || !backdrop || !badge || !box || !word) return;

    // A refresh always starts from the top of the home page (scroll restoration is turned
    // off in the root layout; this also covers browsers that restored before it applied)
    window.scrollTo(0, 0);

    const skip =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof hero.animate !== "function";
    if (skip) {
      setIntro(false);
      return;
    }

    // Hold the page still while the intro plays
    const block = (e: Event) => e.preventDefault();
    const blockKeys = (e: KeyboardEvent) => {
      if ([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
        e.preventDefault();
      }
    };
    window.addEventListener("wheel", block, { passive: false });
    window.addEventListener("touchmove", block, { passive: false });
    window.addEventListener("keydown", blockKeys);
    const unblock = () => {
      window.removeEventListener("wheel", block);
      window.removeEventListener("touchmove", block);
      window.removeEventListener("keydown", blockKeys);
    };

    const anims: Animation[] = [];
    animsRef.current = anims;
    const play = (el: Element, frames: Keyframe[], opts: KeyframeAnimationOptions) => {
      // Forward fill: start states come from CSS (.hero-intro / .hero.is-intro), so a later
      // animation on the same property never overrides an earlier one while it waits
      const anim = el.animate(frames, { fill: "forwards", ...opts });
      anims.push(anim);
      return anim;
    };

    // ---- Geometry (viewport px) ----
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const cx = vw / 2;
    const cy = vh / 2;
    const heroRect = hero.getBoundingClientRect();

    const wordW = word.offsetWidth;
    const wordH = word.offsetHeight;
    const boxW = Math.ceil(wordW + BOX_PAD * 2);
    const rowW = BADGE + GAP + boxW;
    const badgeL = cx - rowW / 2;
    const boxL0 = badgeL + BADGE + GAP; // beside the badge
    const boxL1 = cx - boxW / 2; // centred
    const boxT = cy - BOX_H / 2;

    Object.assign(badge.style, { left: `${badgeL}px`, top: `${cy - BADGE / 2}px` });
    Object.assign(box.style, { left: `${boxL0}px`, top: `${boxT}px` });
    Object.assign(word.style, { left: `${boxL0 + BOX_PAD}px`, top: `${cy - wordH / 2}px` });

    // ---- 0. "Turn up the volume" ----
    const volume = volumeRef.current;
    if (volume) {
      volume.querySelectorAll(".hero-intro__volume-word > span").forEach((w, i) => {
        play(w, [{ translate: "0 110%" }, { translate: "0 0" }], {
          delay: VOLUME.in + i * 85,
          duration: 820,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        });
      });
      const bars = volume.querySelector(".hero-intro__bars");
      if (bars) {
        play(bars, [{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }], {
          delay: VOLUME.in + 200,
          duration: 600,
          easing: EASE_POP,
        });
      }
      play(volume, [{ opacity: 1, translate: "0 0", filter: "blur(0px)" }, { opacity: 0, translate: "0 -18px", filter: "blur(6px)" }], {
        delay: VOLUME.out,
        duration: VOLUME.outMs,
        easing: "cubic-bezier(0.55, 0, 0.75, 0.3)",
      });
    }

    // ---- 1. Dot → badge ----
    play(
      badge,
      [
        { scale: 0, borderRadius: "50%" },
        { scale: 0.16, borderRadius: "50%", offset: 0.3 },
        { scale: 1, borderRadius: "9px" },
      ],
      { delay: T.badge, duration: 520, easing: EASE_POP },
    );
    const icon = badge.firstElementChild;
    if (icon) play(icon, [{ opacity: 0 }, { opacity: 1 }], { delay: T.badge + 300, duration: 250 });

    // ---- 2. Outlined box slides out, "HK" wipes in ----
    play(box, [{ width: "0px", opacity: 0 }, { opacity: 1, offset: 0.08 }, { width: `${boxW}px`, opacity: 1 }], {
      delay: T.box,
      duration: 620,
      easing: EASE_IN_OUT,
    });
    play(word, [{ clipPath: "inset(-20% 100% -20% 0)" }, { clipPath: "inset(-20% 0% -20% 0)" }], {
      delay: T.box + 90,
      duration: 560,
      easing: EASE_IN_OUT,
    });
    Array.from(word.children).forEach((letter, i) => {
      play(letter, [{ translate: "0 45%" }, { translate: "0 0" }], {
        delay: T.box + 120 + i * 90,
        duration: 520,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      });
    });

    // ---- 3. Badge leaves, box re-centres ----
    play(badge, [{ opacity: 1 }, { scale: 0, opacity: 0 }], {
      delay: T.recentre,
      duration: 380,
      easing: EASE_IN_OUT,
    });
    play(box, [{ left: `${boxL0}px` }, { left: `${boxL1}px` }], {
      delay: T.recentre,
      duration: 420,
      easing: EASE_IN_OUT,
    });
    play(word, [{ left: `${boxL0 + BOX_PAD}px` }, { left: `${boxL1 + BOX_PAD}px` }], {
      delay: T.recentre,
      duration: 420,
      easing: EASE_IN_OUT,
    });

    // ---- 4. Box fills with the hero, then expands to it ----
    const inset = (t: number, r: number, b: number, l: number, radius: number) =>
      `inset(${t}px ${r}px ${b}px ${l}px round ${radius}px)`;
    const closed = inset(
      Math.max(0, boxT - heroRect.top),
      Math.max(0, heroRect.right - (boxL1 + boxW)),
      Math.max(0, heroRect.bottom - (boxT + BOX_H)),
      Math.max(0, boxL1 - heroRect.left),
      6,
    );
    play(hero, [{ opacity: 0 }, { opacity: 1 }], { delay: T.fill, duration: 380, easing: "ease" });
    play(hero, [{ clipPath: closed }, { clipPath: inset(0, 0, 0, 0, 0) }], {
      delay: T.expand,
      duration: 1050,
      easing: EASE_EXPAND,
      fill: "both", // only clip on the hero: hold the box-sized window from the start
    });
    play(
      box,
      [
        { left: `${boxL1}px`, top: `${boxT}px`, width: `${boxW}px`, height: `${BOX_H}px`, borderRadius: "6px", opacity: 1 },
        { opacity: 1, offset: 0.72 },
        {
          left: `${heroRect.left}px`,
          top: `${heroRect.top}px`,
          width: `${heroRect.width}px`,
          height: `${heroRect.height}px`,
          borderRadius: "0px",
          opacity: 0,
        },
      ],
      { delay: T.expand, duration: 1050, easing: EASE_EXPAND },
    );
    if (portraitRef.current) {
      play(portraitRef.current, [{ scale: 1.14 }, { scale: 1 }], {
        delay: T.fill,
        duration: T.expand - T.fill + 1250,
        easing: "cubic-bezier(0.33, 0, 0.2, 1)",
        fill: "both",
      });
    }

    // ---- 5. "HK" flies into the navbar ----
    const logoRect = logo.getBoundingClientRect();
    const logoSize = parseFloat(getComputedStyle(logo).fontSize) || 40;
    const dx = logoRect.left + logoRect.width / 2 - cx;
    const dy = logoRect.top + logoRect.height / 2 - cy;
    play(word, [{ translate: "0 0", scale: 1 }, { translate: `${dx}px ${dy}px`, scale: logoSize / WORD_PX }], {
      delay: T.expand + 140,
      duration: 1000,
      easing: EASE_EXPAND,
    });
    play(word, [{ opacity: 1 }, { opacity: 0 }], { delay: T.settle, duration: 160 });
    play(logo, [{ opacity: 0 }, { opacity: 1 }], { delay: T.settle - 20, duration: 160 });

    play(backdrop, [{ opacity: 1 }, { opacity: 0 }], { delay: T.settle - 150, duration: 450, easing: "ease" });
    [rolesRef.current, socialRef.current].forEach((el, i) => {
      if (!el) return;
      play(el, [{ opacity: 0, translate: "0 -10px" }, { opacity: 1, translate: "0 0" }], {
        delay: T.settle + i * 90,
        duration: 650,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      });
    });

    let cancelled = false;
    Promise.all(anims.map((a) => a.finished))
      .then(() => {
        if (cancelled) return;
        unblock();
        setIntro(false);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      unblock();
      anims.forEach((a) => a.cancel());
    };
  }, []);

  // Once the intro is gone the hero's own styles take over: drop the held end states
  useEffect(() => {
    if (intro) return;
    animsRef.current.forEach((a) => a.cancel());
    animsRef.current = [];
  }, [intro]);

  return (
    <>
      <header ref={heroRef} className={intro ? "hero is-intro" : "hero"}>
        <ul ref={rolesRef} className="hero__roles" aria-label="Roles">
          {HERO_ROLES.map((role) => (
            <li key={role}>{role}</li>
          ))}
        </ul>

        <h1 ref={logoRef} className="hero__logo">
          HK
        </h1>

        <nav ref={socialRef} className="hero__social" aria-label="Social">
          {HERO_SOCIALS.map((link) => (
            <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer">
              {link.label}
            </a>
          ))}
        </nav>

        <Image
          ref={portraitRef}
          className="hero__portrait"
          src="/assets/images/hero-portrait-black.webp"
          width={830}
          height={700}
          alt="Portrait of HK in a black suit"
          priority
          fetchPriority="high"
          quality={85}
          sizes="(max-width: 640px) 150vw, (max-width: 1024px) 680px, 54vw"
        />

        <p className="hero__tagline">{SITE_CONFIG.heroTagline}</p>
      </header>

      {intro && (
        <div className="hero-intro" aria-hidden="true">
          <div ref={backdropRef} className="hero-intro__backdrop" />
          <div className="hero-intro__stage">
            <p ref={volumeRef} className="hero-intro__volume">
              <span className="hero-intro__bars">
                {[0, 1, 2, 3, 4].map((bar) => (
                  <i key={bar} />
                ))}
              </span>
              <span className="hero-intro__volume-text">
                {VOLUME_TEXT.map((w) => (
                  <span key={w} className="hero-intro__volume-word">
                    <span>{w}</span>
                  </span>
                ))}
              </span>
            </p>
            <span ref={badgeRef} className="hero-intro__badge">
              <svg viewBox="0 0 12 12" width="12" height="12" focusable="false">
                <path d="M3 1.6v8.8L10.4 6z" />
              </svg>
            </span>
            <span ref={boxRef} className="hero-intro__box" />
            <span ref={wordRef} className="hero-intro__word">
              <span>H</span>
              <span>K</span>
            </span>
          </div>
        </div>
      )}

      {/* Without JavaScript the intro can't play: show the hero straight away */}
      <noscript
        dangerouslySetInnerHTML={{
          __html:
            "<style>.hero-intro{display:none}.hero.is-intro{clip-path:none;opacity:1}.hero.is-intro .hero__logo,.hero.is-intro .hero__roles,.hero.is-intro .hero__social{opacity:1}</style>",
        }}
      />
    </>
  );
}
