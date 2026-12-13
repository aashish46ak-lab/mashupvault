"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Disc3, ExternalLink, Flame, Gauge, Heart, Music2 } from "lucide-react";
import { artworkFor, formatTime, tiktokSearchUrl, youtubeWatchUrl, type Song } from "@/lib/songs";

interface Props {
  song: Song;
  playing: boolean;
  liked: boolean;
  onToggleLike: () => void;
}

export default function NowPlaying({ song, playing, liked, onToggleLike }: Props) {
  // Decorative VU bars driven by the track's seed (purely visual).
  const eqBars = useMemo(() => {
    let s = song.seed || 7;
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    return Array.from({ length: 36 }, (_, i) => ({
      h: 30 + rnd() * 70,
      d: (i % 7) * 0.13,
      dur: 0.7 + rnd() * 0.7,
    }));
  }, [song.seed]);

  const cover = artworkFor(song, 600);

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}
      className="rounded-3xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.22em] text-slate-300">
          <Gauge className="h-3.5 w-3.5 text-cyan-300" /> DJ BOOTH — NOW ON DECK
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={onToggleLike}
            aria-label="Like track"
            className={`rounded-full border p-1.5 transition ${liked ? "border-pink-400/50 bg-pink-500/20 text-pink-300" : "border-white/10 bg-white/5 text-slate-400 hover:text-pink-300"}`}
          >
            <Heart className={`h-4 w-4 ${liked ? "fill-pink-400 text-pink-400" : ""}`} />
          </button>
          <Music2 className="h-4 w-4 text-cyan-300" />
        </div>
      </div>

      <div className="relative mx-auto h-[190px] max-w-[330px] sm:h-[210px]">
        {/* Vinyl platter peeking out, spinning while the deck is live */}
        <div
          className="absolute right-0 top-1/2 h-[168px] w-[168px] -translate-y-1/2 rounded-full border border-white/15 bg-[#0a0a0f] shadow-[inset_0_0_0_10px_#111118,inset_0_0_0_11px_rgba(255,255,255,0.08),inset_0_0_0_34px_#0d0d13,inset_0_0_0_35px_rgba(255,255,255,0.07),inset_0_0_0_58px_#101017,inset_0_0_0_59px_rgba(255,255,255,0.06)] animate-[spin_5s_linear_infinite]"
          style={{ animationPlayState: playing ? "running" : "paused" }}
        >
          <div
            className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ background: `linear-gradient(135deg, hsl(${song.hue} 85% 55%), #8B5CF6)` }}
          />
          <div className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0B0D14]" />
        </div>

        {/* Real cover art (album artwork of the actual song) */}
        <motion.div
          key={song.id}
          initial={{ rotate: 0 }} animate={{ rotate: -4 }}
          className="absolute left-0 top-1/2 h-[168px] w-[168px] -translate-y-1/2 overflow-hidden rounded-2xl border border-white/20 bg-[#141824] shadow-2xl sm:h-[178px] sm:w-[178px]"
        >
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt={`${song.title} — ${song.artists}`} className="h-full w-full object-cover" loading="eager" />
          ) : (
            <div className="flex h-full w-full items-center justify-center" style={{ background: `linear-gradient(150deg, hsl(${song.hue} 80% 35%), hsl(${(song.hue + 90) % 360} 80% 55%))` }} />
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-3 pt-8">
            <p className="line-clamp-2 text-[12px] font-black leading-tight text-white drop-shadow">{song.title}</p>
            <p className="mt-0.5 truncate text-[10px] font-semibold text-white/80">{song.artists} · {song.language}</p>
          </div>
          <Disc3 className="absolute right-2 top-2 h-5 w-5 text-white/70 drop-shadow" />
        </motion.div>
      </div>

      {/* VU meter */}
      <div className="mt-3 flex h-10 items-end gap-[3px]" aria-hidden>
        {eqBars.map((b, i) => (
          <span
            key={i}
            className="flex-1 origin-bottom rounded-t-full bg-gradient-to-t from-cyan-400 via-sky-400 to-violet-500"
            style={{
              height: `${b.h}%`,
              animation: `mv-eq ${b.dur}s ease-in-out ${b.d}s infinite alternate`,
              animationPlayState: playing ? "running" : "paused",
              opacity: playing ? 0.95 : 0.45,
              transform: playing ? undefined : "scaleY(0.55)",
            }}
          />
        ))}
      </div>

      <div className="mt-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-white">{song.title}</p>
          <p className="truncate text-xs text-slate-400">{song.artists}</p>
          <p className="mt-0.5 truncate text-[11px] text-slate-500">
            Full song {formatTime(song.duration)} · playing the 30s main hook
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-mono text-xl font-black leading-none text-cyan-300">{song.bpm}<span className="ml-1 text-[10px] font-bold tracking-widest text-slate-400">BPM</span></p>
          <p className="mt-1 font-mono text-[11px] font-bold text-violet-300">EN {song.energy}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
          ● 30s HOOK PREVIEW · NO ADS
        </span>
        {song.views && (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/25 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
            <Flame className="h-3 w-3" /> {song.views}
          </span>
        )}
        <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-300">{song.language}</span>
        <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">Trend {song.viralScore}</span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <a href={youtubeWatchUrl(song)} target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-red-400/40 bg-red-500/15 px-3 py-1.5 text-[11px] font-bold text-red-200 transition hover:bg-red-500/25">
          Full song on YouTube <ExternalLink className="h-3 w-3" />
        </a>
        <a href={tiktokSearchUrl(song)} target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] font-bold text-slate-100 transition hover:bg-white/12">
          <Music2 className="h-3 w-3 text-pink-300" /> TikTok sound <ExternalLink className="h-3 w-3" />
        </a>
        {song.appleUrl && (
          <a href={song.appleUrl} target="_blank" rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] font-bold text-slate-100 transition hover:bg-white/12">
            Apple Music <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
      <p className="mt-2 text-[11px] text-slate-500">{song.moods.join(" · ")}</p>
    </motion.section>
  );
}
