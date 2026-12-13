"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Flame, GripVertical, Heart, Play, Search, Shuffle, X } from "lucide-react";
import { formatTime, type Song } from "@/lib/songs";

interface Props {
  queue: Song[];
  currentIndex: number;
  playing: boolean;
  liked: Set<string>;
  onPlayIndex: (index: number) => void;
  onReorder: (next: Song[]) => void;
  onToggleLike: (song: Song) => void;
  onReshuffle: () => void;
  onClose?: () => void;
}

export default function QueuePanel({ queue, currentIndex, playing, liked, onPlayIndex, onReorder, onToggleLike, onReshuffle, onClose }: Props) {
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  // Render only the first page of rows up front: far fewer images/DOM nodes
  // on load, "show all" expands on demand.
  useEffect(() => { setShowAll(false); }, [query, queue]);
  const listRef = useRef<HTMLDivElement>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = queue.map((song, index) => ({ song, index }));
    if (!q) return rows;
    return rows.filter(({ song }) =>
      `${song.title} ${song.artists} ${song.language} ${song.moods.join(" ")}`.toLowerCase().includes(q));
  }, [queue, query]);

  const move = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0) return;
    const next = [...queue];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onReorder(next);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.07 }}
      className="flex max-h-[520px] flex-col rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] px-4 pt-4 pb-3">
        <h2 className="text-[11px] font-bold tracking-[0.18em] text-slate-200">
          VIRAL MASHUP QUEUE <span className="font-medium normal-case tracking-normal text-slate-500">({queue.length.toLocaleString()} Tracks)</span>
        </h2>
        <div className="flex items-center gap-1">
          <button onClick={onReshuffle} title="Reshuffle queue" className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-zinc-200 transition hover:bg-white/[0.07]">
            <Shuffle className="h-3.5 w-3.5" />
          </button>
          {onClose && (
            <button onClick={onClose} title="Close queue" className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 transition hover:text-white">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="px-4 pt-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search queue — title, artist, mood…"
            className="w-full rounded-xl border border-white/10 bg-black/30 py-2 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-zinc-400 focus:outline-none"
          />
        </div>
        <p className="mt-1.5 text-[10px] text-slate-500">Drag ⠿ to reorder · click a row to play instantly</p>
      </div>

      <div ref={listRef} className="mv-scroll min-h-0 flex-1 overflow-y-auto px-2.5 py-2">
        {visible.length === 0 && (
          <p className="px-3 py-8 text-center text-xs text-slate-500">No tracks match “{query}”. Try another search.</p>
        )}
        {visible.slice(0, showAll ? visible.length : 40).map(({ song, index }) => {
          const isCurrent = index === currentIndex;
          const isLiked = liked.has(song.id);
          return (
            <div
              key={song.id}
              draggable={!query}
              onDragStart={() => setDragIdx(index)}
              onDragEnd={() => setDragIdx(null)}
              onDragOver={(e) => { e.preventDefault(); if (dragIdx !== null && dragIdx !== index) move(dragIdx, index); setDragIdx(index); }}
              onClick={() => onPlayIndex(index)}
              className={`group flex cursor-pointer items-center gap-2.5 rounded-2xl px-2 py-2 transition ${
                isCurrent ? "border border-white/25 bg-white/[0.05]" : "border border-transparent hover:bg-white/[0.045]"
              }`}
            >
              <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-slate-600 group-hover:text-slate-400 active:cursor-grabbing" />
              <div
                className="relative flex h-11 w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10"
                style={{ background: `linear-gradient(135deg, hsl(${song.hue} 32% 30%), hsl(${(song.hue + 60) % 360} 30% 42%))` }}
                aria-hidden
              >
                <span className="text-[11px] font-bold tracking-wide text-white/85">
                  {song.title.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}
                </span>
                <span className={`absolute inset-0 flex items-center justify-center bg-black/35 transition ${isCurrent && playing ? "" : "opacity-0 group-hover:opacity-100"}`}>
                  {isCurrent && playing ? (
                    <span className="flex items-end gap-[2px]">
                      {[0, 1, 2].map((i) => (
                        <span key={i} className="w-[3px] animate-pulse rounded bg-white" style={{ height: 10 + i * 4, animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </span>
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-white/90 text-white/90" />
                  )}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <p className={`truncate text-xs font-semibold ${isCurrent ? "text-zinc-50" : "text-slate-100"}`}>
                  {index + 1}. {song.title}
                </p>
                <div className="mt-1 h-[9px] w-24 rounded-full opacity-80" aria-hidden style={{
                  background: isCurrent
                    ? "repeating-linear-gradient(90deg,#22d3ee 0 2px,transparent 2px 5px)"
                    : "repeating-linear-gradient(90deg,rgba(148,163,184,0.55) 0 2px,transparent 2px 5px)",
                  maskImage: "linear-gradient(90deg,transparent,black 8%,black 92%,transparent)",
                  WebkitMaskImage: "linear-gradient(90deg,transparent,black 8%,black 92%,transparent)",
                }} />
                <p className="mt-0.5 truncate text-[10px] text-slate-500">{song.artists} · {song.language} · {song.bpm} BPM · full {formatTime(song.duration)}</p>
              </div>

              <span className="shrink-0 text-[11px] font-semibold tabular-nums text-zinc-50" title="Hook preview length">0:{String(song.previewSec).padStart(2, "0")}</span>

              {song.viralScore >= 93 && (
                <span className="hidden shrink-0 items-center gap-0.5 rounded-full bg-white/[0.07] px-1.5 py-0.5 text-[9px] font-bold text-zinc-200 sm:inline-flex">
                  <Flame className="h-2.5 w-2.5 text-amber-400" /> Viral
                </span>
              )}

              <button
                onClick={(e) => { e.stopPropagation(); onToggleLike(song); }}
                aria-label="Like"
                className={`shrink-0 rounded-full p-1 transition ${isLiked ? "text-pink-400" : "text-slate-600 hover:text-pink-300"}`}
              >
                <Heart className={`h-3.5 w-3.5 ${isLiked ? "fill-pink-400" : ""}`} />
              </button>
            </div>
          );
        })}
        {visible.length > 40 && (
          <button
            onClick={() => setShowAll((v) => !v)}
            className="mx-2 mb-2 mt-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-[11px] font-semibold text-zinc-200 transition hover:bg-white/[0.09]"
          >
            {showAll ? "Show less" : `Show all ${visible.length.toLocaleString()} tracks`}
          </button>
        )}
      </div>
    </motion.section>
  );
}
