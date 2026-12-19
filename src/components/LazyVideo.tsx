"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useAudio } from "@/components/AudioProvider";
import { VolumeOffIcon, VolumeOnIcon } from "@/components/Icons";
import { asset } from "@/lib/asset";

interface LazyVideoProps {
  src: string;
  posterSrc: string;
  alt: string;
  sizes: string;
  hasVideo: boolean;
  /** Play automatically when intersecting the viewport (unless `isActive` is explicitly provided). */
  autoPlayOnView?: boolean;
  /** Explicit playback control (used by carousels and scroll-driven sections). */
  isActive?: boolean;
  /** Whether to additionally gate playback with IntersectionObserver (default true). */
  checkViewport?: boolean;
  /** Preload hint when mounted but not yet playing. */
  preload?: "none" | "metadata" | "auto";
  /** Permanently mute this video and hide its sound toggle button. */
  alwaysMuted?: boolean;
  className?: string;
}

export function LazyVideo({
  src,
  posterSrc,
  alt,
  sizes,
  hasVideo,
  autoPlayOnView = false,
  isActive,
  checkViewport = true,
  preload = "none",
  alwaysMuted = false,
  className,
}: LazyVideoProps) {
  const { isMuted, needsGesture, toggleMute, notifyAutoplayBlocked } = useAudio();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [inView, setInView] = useState(false);
  const [hasEnteredOnce, setHasEnteredOnce] = useState(false);
  const [isNear, setIsNear] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduceMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!checkViewport || (!autoPlayOnView && isActive === undefined)) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      setHasEnteredOnce(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInView(entry.isIntersecting);
          if (entry.isIntersecting) {
            setHasEnteredOnce(true);
          }
        }
      },
      { threshold: 0.5, rootMargin: "0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [autoPlayOnView, isActive, checkViewport]);

  // Warm-up: once the video is within about a screen of the viewport, mount it and let the
  // browser fetch its header and first frames, so playback starts without a wait
  useEffect(() => {
    if (!hasVideo || isNear) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setIsNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "100% 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasVideo, isNear]);

  const controlled = isActive !== undefined;
  const visible = checkViewport ? inView : true;
  const shouldPlay =
    hasVideo && !reduceMotion && visible && (controlled ? isActive : autoPlayOnView);
  const shouldMountVideo =
    hasVideo &&
    (shouldPlay ||
      isNear ||
      (checkViewport
        ? hasEnteredOnce && (controlled ? preload !== "none" : true)
        : preload !== "none"));

  const effectivelyMuted = alwaysMuted || isMuted || needsGesture;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (!shouldPlay) {
      video.pause();
      return;
    }

    if (video.preload === "none") {
      video.preload = "auto";
    }

    let cancelled = false;

    const playWithAudioPreference = async () => {
      video.volume = 1;

      if (effectivelyMuted) {
        video.muted = true;
        video.defaultMuted = true;
        try {
          await video.play();
        } catch {
          // ignore autoplay rejections while paused/hidden
        }
        return;
      }

      // Try audible playback first
      video.muted = false;
      try {
        await video.play();
      } catch {
        if (cancelled) return;
        // Browser blocked unmuted autoplay before first gesture: keep video playing muted
        notifyAutoplayBlocked();
        video.muted = true;
        try {
          await video.play();
        } catch {
          // ignore
        }
      }
    };

    void playWithAudioPreference();

    return () => {
      cancelled = true;
    };
  }, [shouldPlay, shouldMountVideo, effectivelyMuted, notifyAutoplayBlocked]);

  const showSoundButton =
    !alwaysMuted && hasVideo && shouldMountVideo && (shouldPlay || isPlaying);

  return (
    <div ref={containerRef} className={`lazy-video ${className ?? ""}`}>
      <Image
        className="lazy-video__poster"
        src={posterSrc}
        alt={alt}
        fill
        sizes={sizes}
        quality={82}
        loading="lazy"
      />
      {shouldMountVideo && (
        <video
          ref={videoRef}
          className={`lazy-video__media${isPlaying ? " is-playing" : ""}`}
          muted={effectivelyMuted}
          loop
          playsInline
          disableRemotePlayback
          preload={shouldPlay ? "auto" : preload === "none" && isNear ? "metadata" : preload}
          poster={asset(posterSrc)}
          onPlaying={() => setIsPlaying(true)}
          onError={() => setIsPlaying(false)}
          aria-label={alt}
        >
          <source src={asset(src)} type="video/mp4" />
        </video>
      )}
      {showSoundButton && (
        <button
          type="button"
          data-sound-toggle
          className={`lazy-video__sound${needsGesture && !isMuted ? " is-prompt" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            toggleMute();
          }}
          aria-label={effectivelyMuted ? "Unmute video" : "Mute video"}
          aria-pressed={!effectivelyMuted}
        >
          {effectivelyMuted ? <VolumeOffIcon /> : <VolumeOnIcon />}
          {needsGesture && !isMuted && (
            <span className="lazy-video__sound-label">Sound</span>
          )}
        </button>
      )}
    </div>
  );
}
