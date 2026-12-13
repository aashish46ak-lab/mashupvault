"use client";

import { useEffect } from "react";
import { Radio } from "lucide-react";
import { ytDJ } from "@/lib/youtubeEngine";
import type { YTCallbacks } from "@/lib/youtubeEngine";
import type { Song } from "@/lib/songs";

/**
 * The live stage: two stacked YouTube players (decks A/B). The active deck
 * shows the real official music video; the spare deck plays invisibly
 * underneath during crossfades. Both stay rendered (opacity 0) so audio
 * never gets paused by `display:none`.
 */
export default function YouTubeStage({ song, activeDeck = 0, callbacks }: { song: Song; activeDeck?: number; callbacks: YTCallbacks }) {
  useEffect(() => {
    ytDJ.init(["mv-deck-a", "mv-deck-b"], callbacks);
    // callbacks are read via the singleton's stored ref; re-register on change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
      <div id="mv-deck-a" className={`absolute inset-0 transition-opacity duration-500 [&>iframe]:h-full [&>iframe]:w-full ${activeDeck === 0 ? "" : "pointer-events-none opacity-0"}`} />
      <div id="mv-deck-b" className={`absolute inset-0 transition-opacity duration-500 [&>iframe]:h-full [&>iframe]:w-full ${activeDeck === 1 ? "" : "pointer-events-none opacity-0"}`} />
      <div className="pointer-events-none absolute bottom-2 left-2 flex max-w-[85%] items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 backdrop-blur-sm">
        <Radio className="h-3 w-3 shrink-0 animate-pulse text-red-400" />
        <span className="truncate text-[10px] font-bold text-white">
          {song.title} — {song.artists}
        </span>
      </div>
      <div className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/65 px-2 py-1 text-[9px] font-black tracking-widest text-cyan-200 backdrop-blur-sm">
        REAL SONG · YOUTUBE
      </div>
    </div>
  );
}
