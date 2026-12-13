"use client";

import { useMemo } from "react";
import { Disc3, ExternalLink, Flame, Heart, Music2 } from "lucide-react";
import { artworkFor, formatTime, tiktokSearchUrl, youtubeWatchUrl, type MoodId, type Song } from "@/lib/songs";

interface Props {
  song: Song;
  playing: boolean;
  liked: boolean;
  onToggleLike: () => void;
}

const ENERGETIC: MoodId[] = ["dj", "party", "festival", "workout", "birthday"];
const SLOW: MoodId[] = ["sad", "alone"];

/** Animated DJ character that bounces/sways in time with the track's BPM. */
function DjCharacter({ song, playing }: { song: Song; playing: boolean }) {
  const beat = Math.min(0.95, Math.max(0.34, 60 / (song.bpm || 118)));
  const energetic = ENERGETIC.includes(song.mood);
  const slow = SLOW.includes(song.mood);
  const isRap = song.mood === "rap";
  const isWorkout = song.mood === "workout";
  // Act by mood: jump for party/DJ, heavy head-nod for rap, sway for
  // romantic/chill, slow droop for sad — all timed to the song's BPM.
  const bodyDur = energetic ? beat : slow ? beat * 4 : beat * 2;
  const armDur = isWorkout ? beat * 0.5 : bodyDur;
  const headDur = isRap ? beat : bodyDur;
  const state = playing ? "running" : "paused";
  const bodyAnim = energetic ? "dj-jump" : "dj-sway";

  return (
    <svg
      key={`${song.id}-${song.mood}`}
      viewBox="0 0 120 190"
      className="h-full w-full"
      role="img"
      aria-label="DJ character dancing to the beat"
    >
      <ellipse
        cx={60} cy={182} rx={27} ry={5} fill="#000"
        className="dj-anim-shadow"
        style={{ animation: `dj-shadow ${bodyDur}s ease-in-out infinite`, animationPlayState: state }}
      />
      <g
        className="dj-anim-body"
        style={{ animation: `${bodyAnim} ${bodyDur}s ease-in-out infinite`, animationPlayState: state }}
      >
        {/* legs + shoes */}
        <rect x={47} y={136} width={11} height={36} rx={5} fill="#26262c" />
        <rect x={62} y={136} width={11} height={36} rx={5} fill="#26262c" />
        <rect x={41} y={168} width={21} height={9} rx={4} fill="#e4e4e7" />
        <rect x={58} y={168} width={21} height={9} rx={4} fill="#e4e4e7" />
        {/* arms (behind body, pivoting at the shoulders) */}
        <g
          className="dj-anim-arml"
          style={{ animation: `dj-arm-l ${armDur}s ease-in-out infinite`, animationPlayState: state }}
        >
          <rect x={15} y={78} width={13} height={44} rx={6.5} fill="#34343e" />
          <circle cx={21} cy={126} r={6.5} fill="#eec39b" />
          {song.language === "Korean" && (
            <g transform="translate(21 126) rotate(-24)">
              <rect x={-3.5} y={-26} width={7} height={27} rx={3.5} fill="#e4e4e7" />
              <circle cx={0} cy={-27} r={5} fill="#f4f4f5" opacity={0.9} />
            </g>
          )}
        </g>
        <g
          className="dj-anim-armr"
          style={{ animation: `dj-arm-r ${armDur}s ease-in-out ${-armDur / 2}s infinite`, animationPlayState: state }}
        >
          <rect x={92} y={78} width={13} height={44} rx={6.5} fill="#34343e" />
          <circle cx={99} cy={126} r={6.5} fill="#eec39b" />
          {isRap && (
            <g transform="translate(99 126) rotate(38)">
              <rect x={-3} y={0} width={6} height={17} rx={3} fill="#27272a" />
              <circle cx={0} cy={-5} r={7} fill="#52525b" />
              <circle cx={-2} cy={-7} r={1.2} fill="#a1a1aa" />
              <circle cx={2.5} cy={-4} r={1.2} fill="#a1a1aa" />
            </g>
          )}
        </g>
        {/* hoodie body */}
        <rect x={36} y={76} width={48} height={66} rx={14} fill="#34343e" />
        <line x1={60} y1={82} x2={60} y2={140} stroke="#1f1f26" strokeWidth={3} />
        <rect x={46} y={116} width={28} height={14} rx={4} fill="#2b2b33" />
        <text x={60} y={104} textAnchor="middle" fontSize={11} fontWeight={800} fill="#d4d4d8" fontFamily="Inter, sans-serif">DJ</text>
        <path d="M48 78 Q60 90 72 78" stroke="#d4d4d8" strokeWidth={2} fill="none" />
        <circle cx={60} cy={87} r={2.5} fill="#d4d4d8" />
        {song.mood === "wedding" && (
          <g>
            {[[44,84],[50,90],[57,93],[64,93],[71,90],[77,84]].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r={2.6} fill={i % 2 ? "#e4e4e7" : "#fda4af"} />
            ))}
          </g>
        )}
        {/* head */}
        <g
          className="dj-anim-head"
          style={{ animation: `dj-headbob ${headDur}s ease-in-out infinite`, animationPlayState: state }}
        >
          <rect x={54} y={62} width={12} height={14} rx={3} fill="#e8b98a" />
          <circle cx={60} cy={46} r={25} fill="#f0c297" />
          <path d="M35 44 Q36 15 60 15 Q84 15 85 44 Q77 29 60 29 Q43 29 35 44 Z" fill="#17171c" />
          {song.language === "Nepali" && (
            <g>
              <polygon points="43,25 77,25 71,9 49,9" fill="#7f1d2d" />
              <circle cx={52} cy={17} r={1.4} fill="#e7e5e4" />
              <circle cx={60} cy={14.5} r={1.4} fill="#e7e5e4" />
              <circle cx={68} cy={17} r={1.4} fill="#e7e5e4" />
            </g>
          )}
          <path d="M33 48 Q60 7 87 48" stroke="#71717a" strokeWidth={6} fill="none" strokeLinecap="round" />
          <rect x={28} y={41} width={11} height={23} rx={5} fill="#26262c" />
          <rect x={81} y={41} width={11} height={23} rx={5} fill="#26262c" />
          <circle cx={33.5} cy={52} r={2.4} fill="#e4e4e7" />
          <circle cx={86.5} cy={52} r={2.4} fill="#e4e4e7" />
          <rect x={40} y={42} width={40} height={11} rx={5.5} fill="#101014" />
          <line x1={47} y1={50} x2={54} y2={44} stroke="#52525b" strokeWidth={2} strokeLinecap="round" />
          <path d="M50 63 Q60 70 70 63" stroke="#8a5a33" strokeWidth={2.5} fill="none" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}

export default function NowPlaying({ song, playing, liked, onToggleLike }: Props) {
  const eqBars = useMemo(() => {
    let s = song.seed || 7;
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    return Array.from({ length: 36 }, (_, i) => ({
      h: 30 + rnd() * 70,
      d: (i % 7) * 0.13,
      dur: 0.7 + rnd() * 0.7,
    }));
  }, [song.seed]);

  const cover = artworkFor(song, 300);
  const beatDur = Math.min(0.95, Math.max(0.34, 60 / (song.bpm || 118)));

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#131518] p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.18em] text-zinc-400">
          <Disc3 className={`h-3.5 w-3.5 text-zinc-300 ${playing ? "animate-[spin_4s_linear_infinite]" : ""}`} />
          NOW ON DECK
        </h2>
        <button
          onClick={onToggleLike}
          aria-label="Like track"
          className={`rounded-full border p-1.5 transition ${liked ? "border-rose-400/40 bg-rose-500/10 text-rose-300" : "border-white/10 bg-white/[0.04] text-zinc-500 hover:text-rose-300"}`}
        >
          <Heart className={`h-4 w-4 ${liked ? "fill-rose-400 text-rose-400" : ""}`} />
        </button>
      </div>

      {/* Deck visual: cover + vinyl + dancing DJ — fully inside this box */}
      <div className="relative mt-3 h-[196px]">
        {/* vinyl platter */}
        <div
          className="absolute right-[74px] top-1/2 h-[158px] w-[158px] -translate-y-1/2 rounded-full border border-white/[0.07] bg-[#0e0f11] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06),inset_0_0_0_16px_#131417,inset_0_0_0_30px_rgba(255,255,255,0.05),inset_0_0_0_52px_#101114] animate-[spin_5s_linear_infinite]"
          style={{ animationPlayState: playing ? "running" : "paused", animationDuration: `${beatDur * 8}s` }}
        >
          <div className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-zinc-200" />
          <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-zinc-800" />
        </div>

        {/* dancing DJ character, standing on the deck */}
        <div className="absolute bottom-0 right-0 h-[192px] w-[112px]">
          <DjCharacter song={song} playing={playing} />
        </div>

        {/* real cover art */}
        <div className="absolute left-0 top-1/2 h-[172px] w-[172px] -translate-y-1/2 overflow-hidden rounded-xl border border-white/10 bg-zinc-900 shadow-xl">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={song.id} src={cover} alt={`${song.title} — ${song.artists}`} className="h-full w-full object-cover" loading="eager" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-zinc-800">
              <Music2 className="h-8 w-8 text-zinc-600" />
            </div>
          )}
        </div>
      </div>

      {/* track info — clear of the deck visual above */}
      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold leading-snug text-zinc-50">{song.title}</p>
          <p className="mt-0.5 truncate text-[13px] text-zinc-400">{song.artists}</p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            Full {formatTime(song.duration)} · playing {song.previewSec}s hook
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-mono text-lg font-bold leading-none tabular-nums text-zinc-50">
            {song.bpm}<span className="ml-1 text-[9px] font-semibold tracking-widest text-zinc-500">BPM</span>
          </p>
          <p className="mt-1 font-mono text-[11px] tabular-nums text-zinc-400">EN {song.energy}</p>
        </div>
      </div>

      {/* VU meter */}
      <div className="mt-3 flex h-8 items-end gap-[3px]" aria-hidden>
        {eqBars.map((b, i) => (
          <span
            key={i}
            className="flex-1 origin-bottom rounded-t bg-zinc-300"
            style={{
              height: `${b.h}%`,
              animation: `mv-eq ${b.dur}s ease-in-out ${b.d}s infinite alternate`,
              animationPlayState: playing ? "running" : "paused",
              opacity: playing ? 0.85 : 0.35,
              transform: playing ? undefined : "scaleY(0.5)",
            }}
          />
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-white/[0.06] px-2 py-1 text-[10px] font-semibold text-zinc-200">
          <span className={`h-1.5 w-1.5 rounded-full ${playing ? "bg-emerald-400" : "bg-zinc-500"}`} />
          {song.previewSec}s HOOK · NO ADS
        </span>
        {song.views && (
          <span className="inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-2 py-1 text-[10px] font-semibold text-zinc-300">
            <Flame className="h-3 w-3 text-amber-400" /> {song.views}
          </span>
        )}
        <span className="rounded-md bg-white/[0.06] px-2 py-1 text-[10px] font-medium text-zinc-300">{song.language}</span>
        <span className="rounded-md bg-white/[0.06] px-2 py-1 text-[10px] font-medium text-zinc-400">Trend {song.viralScore}</span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <a href={youtubeWatchUrl(song)} target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[11px] font-semibold text-zinc-100 transition hover:bg-white/[0.1]">
          Full song on YouTube <ExternalLink className="h-3 w-3 text-zinc-400" />
        </a>
        <a href={tiktokSearchUrl(song)} target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[11px] font-semibold text-zinc-100 transition hover:bg-white/[0.1]">
          <Music2 className="h-3 w-3 text-zinc-400" /> TikTok sound <ExternalLink className="h-3 w-3 text-zinc-400" />
        </a>
        {song.appleUrl && (
          <a href={song.appleUrl} target="_blank" rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[11px] font-semibold text-zinc-100 transition hover:bg-white/[0.1]">
            Apple Music <ExternalLink className="h-3 w-3 text-zinc-400" />
          </a>
        )}
      </div>
      <p className="mt-2 text-[11px] capitalize text-zinc-500">{song.moods.join(" · ")}</p>
    </section>
  );
}
