"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

interface AudioContextValue {
  /** Whether videos should currently be muted. */
  isMuted: boolean;
  /** True when the browser blocked unmuted autoplay pending a user gesture. */
  needsGesture: boolean;
  /** Explicitly toggle mute on/off from a sound button. */
  toggleMute: () => void;
  /** Called by a video when the browser rejects unmuted autoplay. */
  notifyAutoplayBlocked: () => void;
}

const AudioContext = createContext<AudioContextValue>({
  isMuted: false,
  needsGesture: false,
  toggleMute: () => {},
  notifyAutoplayBlocked: () => {},
});

export function AudioProvider({ children }: { children: ReactNode }) {
  // Start unmuted by default so videos play with full audio whenever allowed
  const [isMuted, setIsMuted] = useState(false);
  const [needsGesture, setNeedsGesture] = useState(false);
  const userChoseMuteRef = useRef(false);
  const unlockedRef = useRef(false);

  const toggleMute = useCallback(() => {
    unlockedRef.current = true;
    if (needsGesture) {
      // First click on the "Sound" prompt unlocks audible playback instead of muting
      setNeedsGesture(false);
      setIsMuted(false);
      userChoseMuteRef.current = false;
      return;
    }
    setIsMuted((prev) => {
      const next = !prev;
      userChoseMuteRef.current = next;
      return next;
    });
  }, [needsGesture]);

  const notifyAutoplayBlocked = useCallback(() => {
    if (!unlockedRef.current) {
      setNeedsGesture(true);
    }
  }, []);

  useEffect(() => {
    // Every event type that can grant "user activation" — touch devices only grant it on
    // pointerup/touchend, mice on pointerdown/mousedown, keyboards on keydown.
    const events = ["pointerdown", "pointerup", "mousedown", "touchend", "keydown", "click"] as const;

    const removeAll = () => {
      for (const type of events) window.removeEventListener(type, unlockAudio, true);
    };

    function unlockAudio(e: Event) {
      // Let explicit clicks on sound toggle buttons handle their own state
      const target = e.target as Element | null;
      if (target?.closest?.("[data-sound-toggle]")) return;

      // Ignore events that don't actually let the page play audio (e.g. Esc, touch pointerdown).
      // Unmuting a playing video without activation makes the browser pause it.
      const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } })
        .userActivation;
      if (activation && !activation.hasBeenActive) return;

      unlockedRef.current = true;
      setNeedsGesture(false);
      if (!userChoseMuteRef.current) {
        setIsMuted(false);
      }
      removeAll();
    }

    for (const type of events) window.addEventListener(type, unlockAudio, true);
    return removeAll;
  }, []);

  return (
    <AudioContext.Provider
      value={{ isMuted, needsGesture, toggleMute, notifyAutoplayBlocked }}
    >
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio() {
  return useContext(AudioContext);
}
