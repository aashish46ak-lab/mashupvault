"use client";

import { useMemo, useRef, useState } from "react";
import { waveformBars } from "@/lib/songs";

interface Props {
  seed: number;
  progress: number; // 0–1
  playing: boolean;
  onSeek: (ratio: number) => void;
}

/** Click + drag scrubber rendered as a seeded waveform. */
export default function Waveform({ seed, progress, playing, onSeek }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const bars = useMemo(() => waveformBars(seed, 84), [seed]);

  const ratioFromEvent = (clientX: number) => {
    const el = ref.current;
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width));
  };

  return (
    <div
      ref={ref}
      className="relative h-20 cursor-pointer touch-none select-none"
      onPointerDown={(e) => {
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        setDragging(true);
        onSeek(ratioFromEvent(e.clientX));
      }}
      onPointerMove={(e) => dragging && onSeek(ratioFromEvent(e.clientX))}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
      role="slider"
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
    >
      <div className="flex h-full items-center gap-[2.5px]">
        {bars.map((h, i) => {
          const played = i / bars.length <= progress;
          const nearPlayhead = Math.abs(i / bars.length - progress) < 0.03;
          return (
            <div
              key={i}
              className="flex-1 rounded-full transition-colors duration-150"
              style={{
                height: `${Math.max(8, h * 100)}%`,
                background: played
                  ? `linear-gradient(to top, #06B6D4, #8B5CF6 ${nearPlayhead ? 55 : 100}%)`
                  : "rgba(148,163,184,0.28)",
                boxShadow: played && playing ? "0 0 7px rgba(139,92,246,0.45)" : undefined,
                opacity: played ? 1 : 0.75,
              }}
            />
          );
        })}
      </div>
      {/* playhead */}
      <div
        className="absolute top-0 h-full w-[2px] bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)]"
        style={{ left: `${progress * 100}%` }}
      >
        <div className="absolute -left-[5px] top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-white shadow-glow ring-2 ring-cyan-400" />
      </div>
    </div>
  );
}
