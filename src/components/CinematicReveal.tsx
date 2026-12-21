"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAudio } from "@/components/AudioProvider";

interface StripItem {
  id: string;
  src: string;
  alt: string;
  label: string;
}

/** Minimal video thumbnails only (no graphic posters) — arranged in dual cinema filmstrips */
const TOP_STRIP: StripItem[] = [
  {
    id: "tipu",
    src: "/assets/video-posters/tipu-sultan-grid-trend.webp",
    alt: "Tipu Sultan film frame",
    label: "01",
  },
  {
    id: "gen7-promo",
    src: "/assets/video-posters/gen7-launch-promo.webp",
    alt: "GEN7 launch promo frame",
    label: "02",
  },
  {
    id: "tommy",
    src: "/assets/video-posters/tommy-taylor-re-edit.webp",
    alt: "Tommy Taylor film frame",
    label: "03",
  },
  {
    id: "moy",
    src: "/assets/video-posters/moy-intro.webp",
    alt: "MOY intro reel frame",
    label: "04",
  },
  {
    id: "tipu-b",
    src: "/assets/video-posters/tipu-sultan-grid-trend.webp",
    alt: "Tipu Sultan film frame",
    label: "05",
  },
];

const BOTTOM_STRIP: StripItem[] = [
  {
    id: "tectra-onam",
    src: "/assets/video-posters/tectra-x-onam.webp",
    alt: "Tectra x Onam reel frame",
    label: "06",
  },
  {
    id: "wobble",
    src: "/assets/video-posters/wobble-final.webp",
    alt: "Wobble final reel frame",
    label: "07",
  },
  {
    id: "launch-vertical",
    src: "/assets/video-posters/launch-promo-vertical.webp",
    alt: "Launch promo vertical frame",
    label: "08",
  },
  {
    id: "tectra-ad",
    src: "/assets/video-posters/tectra-ad-reel.webp",
    alt: "Tectra ad reel frame",
    label: "09",
  },
  {
    id: "snap",
    src: "/assets/video-posters/snap-contact.webp",
    alt: "Snap contact reel frame",
    label: "10",
  },
];

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuart(t: number): number {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

function formatTimecode(progress: number): string {
  const totalFrames = Math.round(clamp01(progress) * 24 * 24);
  const secs = Math.floor(totalFrames / 24);
  const frames = totalFrames % 24;
  return `00:00:${String(secs).padStart(2, "0")}:${String(frames).padStart(2, "0")}`;
}

interface CinemaScoreNodes {
  ctx: AudioContext;
  master: GainNode;
  filter: BiquadFilterNode;
  shimmerGain: GainNode;
}

/** Continuous minimal A24-style ambient cinema music (Web Audio API) */
function useCinemaScore() {
  const nodesRef = useRef<CinemaScoreNodes | null>(null);

  const ensureScore = useCallback((): CinemaScoreNodes | null => {
    if (typeof window === "undefined") return null;
    if (nodesRef.current) {
      if (nodesRef.current.ctx.state === "suspended") {
        nodesRef.current.ctx.resume().catch(() => {});
      }
      return nodesRef.current;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 240;
    filter.Q.value = 0.7;

    filter.connect(master);
    master.connect(ctx.destination);

    // Warm sub drone (C2)
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = "sine";
    sub.frequency.value = 65.41;
    subGain.gain.value = 0.48;
    sub.connect(subGain).connect(master);
    sub.start();

    // Detuned C-sus2 string pad (C3, G3, D4)
    const padVoices: Array<{ freq: number; detune: number; type: OscillatorType; gain: number }> = [
      { freq: 130.81, detune: -5, type: "sawtooth", gain: 0.14 },
      { freq: 130.81, detune: 5, type: "triangle", gain: 0.18 },
      { freq: 196.0, detune: -4, type: "sawtooth", gain: 0.1 },
      { freq: 196.0, detune: 6, type: "triangle", gain: 0.16 },
      { freq: 293.66, detune: -3, type: "triangle", gain: 0.12 },
      { freq: 293.66, detune: 4, type: "sine", gain: 0.14 },
    ];

    for (const voice of padVoices) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = voice.type;
      osc.frequency.value = voice.freq;
      osc.detune.value = voice.detune;
      g.gain.value = voice.gain;
      osc.connect(g).connect(filter);
      osc.start();
    }

    // Airy shimmer (G4) with slow breathing LFO
    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();

    shimmer.type = "sine";
    shimmer.frequency.value = 392.0;
    shimmerGain.gain.value = 0;

    lfo.type = "sine";
    lfo.frequency.value = 0.22;
    lfoGain.gain.value = 0.025;

    lfo.connect(lfoGain).connect(shimmerGain.gain);
    shimmer.connect(shimmerGain).connect(filter);
    shimmer.start();
    lfo.start();

    nodesRef.current = { ctx, master, filter, shimmerGain };
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return nodesRef.current;
  }, []);

  const updateScore = useCallback(
    (progress: number, enabled: boolean) => {
      const p = clamp01(progress);
      const shouldSound = enabled && p > 0.02 && p < 0.96;

      if (!shouldSound) {
        const nodes = nodesRef.current;
        if (nodes) {
          const now = nodes.ctx.currentTime;
          nodes.master.gain.setTargetAtTime(0, now, 0.22);
          nodes.shimmerGain.gain.setTargetAtTime(0, now, 0.2);
        }
        return;
      }

      const nodes = ensureScore();
      if (!nodes || nodes.ctx.state !== "running") return;

      const now = nodes.ctx.currentTime;
      const fadeIn = easeOutCubic(clamp01((p - 0.02) / 0.16));
      const fadeOut = 1 - easeOutCubic(clamp01((p - 0.8) / 0.16));
      const climax = Math.sin(clamp01((p - 0.12) / 0.7) * Math.PI);

      nodes.master.gain.setTargetAtTime(
        fadeIn * fadeOut * (0.085 + climax * 0.055),
        now,
        0.18
      );
      nodes.filter.frequency.setTargetAtTime(220 + climax * 520, now, 0.24);
      nodes.shimmerGain.gain.setTargetAtTime(
        fadeIn * fadeOut * (0.025 + climax * 0.08),
        now,
        0.25
      );
    },
    [ensureScore]
  );

  useEffect(() => {
    return () => {
      const nodes = nodesRef.current;
      if (nodes) {
        nodes.ctx.close().catch(() => {});
        nodesRef.current = null;
      }
    };
  }, []);

  return updateScore;
}

export function CinematicReveal() {
  const { isMuted, needsGesture } = useAudio();
  const updateScore = useCinemaScore();

  const pinRef = useRef<HTMLDivElement | null>(null);
  const gateRef = useRef<HTMLDivElement | null>(null);
  const topStripRef = useRef<HTMLDivElement | null>(null);
  const bottomStripRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const hudRef = useRef<HTMLDivElement | null>(null);
  const timecodeRef = useRef<HTMLSpanElement | null>(null);
  const progressLineRef = useRef<HTMLDivElement | null>(null);
  const exitFrameRef = useRef<HTMLDivElement | null>(null);

  const [pinHeight, setPinHeight] = useState<number | null>(null);

  const soundAllowedRef = useRef(false);
  useEffect(() => {
    soundAllowedRef.current = !isMuted && !needsGesture;
    if (!soundAllowedRef.current) {
      updateScore(0, false);
    }
  }, [isMuted, needsGesture, updateScore]);

  const targetRef = useRef(0);
  const currentRef = useRef(0);

  const paint = useCallback(
    (rawProgress: number, allowAudio: boolean) => {
      const p = clamp01(rawProgress);

      if (allowAudio) {
        updateScore(p, soundAllowedRef.current);
      }

      // 1. Awwwards Expanding 2.39:1 Cinema Gate (0 -> 0.30)
      // Expands sharply from a small centered camera viewfinder straight out to full screen — zero fade!
      const gateT = easeInOutQuart(clamp01(p / 0.3));
      if (gateRef.current) {
        const insetY = (1 - gateT) * 34; // starts at 34% top/bottom (~32% tall) -> 0%
        const insetX = (1 - gateT) * 36; // starts at 36% left/right (~28% wide) -> 0%
        const radius = (1 - gateT) * 10;
        gateRef.current.style.clipPath = `inset(${insetY.toFixed(2)}% ${insetX.toFixed(2)}% ${insetY.toFixed(2)}% ${insetX.toFixed(2)}% round ${radius.toFixed(1)}px)`;
      }

      // 2. Dual counter-scrolling straight-facing 35mm filmstrips drift smoothly across the dark gate
      const stripT = clamp01((p - 0.04) / 0.88);
      if (topStripRef.current) {
        const shift = -6 - stripT * 36; // glides right -> left
        topStripRef.current.style.transform = `translate3d(${shift.toFixed(2)}%, 0, 0)`;
      }
      if (bottomStripRef.current) {
        const shift = -38 + stripT * 34; // glides left -> right
        bottomStripRef.current.style.transform = `translate3d(${shift.toFixed(2)}%, 0, 0)`;
      }

      // 3. Difference-blend headline flips crisply from black-on-white -> white-on-black as the gate expands
      if (titleRef.current) {
        const settle = easeOutCubic(clamp01(p / 0.38));
        const outZoom = easeInOutQuart(clamp01((p - 0.72) / 0.24));
        const scale = 0.94 + settle * 0.06 + outZoom * 0.16;
        const tracking = 0.14 - settle * 0.1;
        const outOpacity = 1 - clamp01((p - 0.78) / 0.1);
        titleRef.current.style.transform = `scale(${scale.toFixed(3)})`;
        titleRef.current.style.letterSpacing = `${Math.max(0.015, tracking).toFixed(3)}em`;
        titleRef.current.style.opacity = outOpacity.toFixed(3);
      }

      // 4. Minimal viewfinder HUD & live scrolling timecode
      if (hudRef.current) {
        const hudIn = easeOutCubic(clamp01((p - 0.04) / 0.14));
        const hudOut = 1 - clamp01((p - 0.78) / 0.1);
        hudRef.current.style.opacity = (hudIn * hudOut).toFixed(3);
      }
      if (timecodeRef.current) {
        timecodeRef.current.textContent = formatTimecode(p);
      }
      if (progressLineRef.current) {
        progressLineRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }

      // 5. Crisp expanding white gallery exit frame opens straight into Frames in Motion (0.78 -> 0.99)
      if (exitFrameRef.current) {
        const exitT = easeInOutQuart(clamp01((p - 0.78) / 0.21));
        const inv = 1 - exitT;
        const insetY = inv * 50;
        const insetX = inv * 44;
        const radius = inv * 14;
        exitFrameRef.current.style.clipPath = `inset(${insetY.toFixed(2)}% ${insetX.toFixed(2)}% ${insetY.toFixed(2)}% ${insetX.toFixed(2)}% round ${radius.toFixed(1)}px)`;
        exitFrameRef.current.style.opacity = exitT > 0.004 ? "1" : "0";
      }
    },
    [updateScore]
  );

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      paint(0.5, false);
      if (exitFrameRef.current) exitFrameRef.current.style.opacity = "0";
      return;
    }

    let rafId = 0;

    const readTarget = () => {
      const pin = pinRef.current;
      if (!pin) return 0;
      const rect = pin.getBoundingClientRect();
      const vh = window.innerHeight;
      const maxScroll = Math.max(1, rect.height - vh);
      const scrolled = Math.min(Math.max(-rect.top, 0), maxScroll);
      return scrolled / maxScroll;
    };

    const tick = () => {
      rafId = 0;
      const diff = targetRef.current - currentRef.current;
      if (Math.abs(diff) > 0.0005) {
        currentRef.current += diff * 0.085;
        paint(currentRef.current, true);
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = targetRef.current;
        paint(currentRef.current, true);
      }
    };

    const schedule = () => {
      targetRef.current = readTarget();
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const measureAndSync = () => {
      const vh = window.innerHeight;
      const scrollDistance = Math.round(Math.min(Math.max(vh * 3.0, 2100), 3000));
      setPinHeight(vh + scrollDistance);
      const initial = readTarget();
      targetRef.current = initial;
      currentRef.current = initial;
      paint(initial, false);
    };

    measureAndSync();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measureAndSync, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measureAndSync);
    };
  }, [paint]);

  return (
    <section className="reveal" aria-label="Entering Frames in Motion">
      <div
        ref={pinRef}
        className="reveal__pin"
        style={pinHeight ? { height: `${pinHeight}px` } : undefined}
      >
        <div className="reveal__sticky">
          {/* Expanding 2.39:1 black cinema gate holding the counter-scrolling filmstrips */}
          <div ref={gateRef} className="reveal__gate" aria-hidden="true">
            <div className="reveal__grain" />

            <div className="reveal__strips">
              <div ref={topStripRef} className="reveal__strip reveal__strip--top">
                {TOP_STRIP.map((item) => (
                  <div key={item.id} className="reveal__frame">
                    <Image
                      src={item.src}
                      alt={item.alt}
                      fill
                      sizes="(max-width: 640px) 220px, (max-width: 1024px) 380px, 25vw"
                      quality={82}
                      loading="lazy"
                    />
                    <span className="reveal__frame-num">{item.label}</span>
                  </div>
                ))}
              </div>

              <div ref={bottomStripRef} className="reveal__strip reveal__strip--bottom">
                {BOTTOM_STRIP.map((item) => (
                  <div key={item.id} className="reveal__frame">
                    <Image
                      src={item.src}
                      alt={item.alt}
                      fill
                      sizes="(max-width: 640px) 220px, (max-width: 1024px) 380px, 25vw"
                      quality={82}
                      loading="lazy"
                    />
                    <span className="reveal__frame-num">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="reveal__vignette" />
          </div>

          {/* Difference-blend typography inverts crisply from black -> white across the expanding gate */}
          <div ref={titleRef} className="reveal__headline">
            <span className="reveal__kicker">(Now Showing)</span>
            <h2 className="reveal__display">
              Get into the cinematic
              <br />
              world of <span className="reveal__display-hk">HK</span>
            </h2>
          </div>

          {/* Minimal viewfinder corner metadata & live timecode */}
          <div ref={hudRef} className="reveal__hud" aria-hidden="true">
            <div className="reveal__hud-top">
              <span>REEL / 01</span>
              <span>2.39 : 1</span>
            </div>
            <div className="reveal__hud-bottom">
              <span ref={timecodeRef} className="reveal__timecode">
                00:00:00:00
              </span>
              <div className="reveal__track">
                <div ref={progressLineRef} className="reveal__track-fill" />
              </div>
              <span>24 FPS</span>
            </div>
          </div>

          {/* Expanding crisp white screening frame opens into Frames in Motion */}
          <div ref={exitFrameRef} className="reveal__exit" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
