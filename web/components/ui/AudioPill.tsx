"use client";

import { useEffect, useRef, useState } from "react";

/** Play to progress pill (motion pick #43): the fill tracks the audio. Plays only on tap. */
export function AudioPill({ src, play, pause, label, lang }: { src: string; play: string; pause: string; label: string; lang: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const a = audio.current!;
    let raf = 0;
    const tick = () => {
      const p = a.duration ? a.currentTime / a.duration : 0;
      if (fill.current) fill.current.style.transform = `scaleX(${p})`;
      if (!a.paused) raf = requestAnimationFrame(tick);
    };
    const onPlay = () => {
      setPlaying(true);
      tick();
    };
    const onStop = () => {
      setPlaying(false);
      cancelAnimationFrame(raf);
    };
    const onEnd = () => {
      onStop();
      a.currentTime = 0;
      if (fill.current) fill.current.style.transform = "scaleX(0)";
    };
    a.addEventListener("play", onPlay);
    a.addEventListener("pause", onStop);
    a.addEventListener("ended", onEnd);
    return () => {
      cancelAnimationFrame(raf);
      a.removeEventListener("play", onPlay);
      a.removeEventListener("pause", onStop);
      a.removeEventListener("ended", onEnd);
    };
  }, []);

  const toggle = () => {
    const a = audio.current!;
    if (a.paused) {
      document.querySelectorAll("audio").forEach((x) => x !== a && x.pause());
      a.play().catch(() => {}); // a quick pause cancels the start
    } else a.pause();
  };

  return (
    <>
      <audio ref={audio} src={src} preload="none" data-card-audio="" />
      <button
        type="button"
        lang={lang}
        aria-label={label}
        aria-pressed={playing}
        onClick={toggle}
        className="relative mt-auto flex h-16 w-full items-center justify-center gap-2.5 overflow-hidden rounded-[16px] bg-clay text-[18px] font-semibold text-white focus-visible:shadow-[0_0_0_3px_var(--color-snow),0_0_0_6px_var(--color-spectrum)] focus-visible:outline-none"
      >
        <span ref={fill} aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-white/20" />
        <span aria-hidden="true" className="relative">
          {playing ? (
            <svg width="14" height="16" viewBox="0 0 14 16"><rect x="1" y="1" width="4" height="14" rx="1" fill="currentColor" /><rect x="9" y="1" width="4" height="14" rx="1" fill="currentColor" /></svg>
          ) : (
            <svg width="14" height="16" viewBox="0 0 14 16"><path d="M1 1.5l12 6.5-12 6.5z" fill="currentColor" /></svg>
          )}
        </span>
        <span className="relative">{playing ? pause : play}</span>
      </button>
    </>
  );
}
