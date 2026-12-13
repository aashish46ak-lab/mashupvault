"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AudioLines, BookOpen, Cake, Car, Check, ChevronLeft, ChevronRight, CloudRain,
  Compass, Disc3, Dumbbell, Flame, GraduationCap, Headphones, Heart, HeartHandshake, Lock,
  Moon, Music2, Pause, Play, Radio, Repeat, RotateCcw, Shuffle, SkipBack, SkipForward, Sparkles,
  Sun, TrendingUp, User, Volume2, VolumeX, Wind, Zap, PartyPopper, ListMusic, Library,
} from "lucide-react";
import {
  ALL_SONGS, CATALOG_SIZE, LANGUAGES, MOODS, OCCASION_PRESETS, artworkFor, energyLabel,
  filterSongs, fisherYates, formatTime,
  type FilterOpts, type Language, type MoodId, type Song,
} from "@/lib/songs";
import { dj } from "@/lib/playerEngine";
import NowPlaying from "@/components/NowPlaying";
import QueuePanel from "@/components/QueuePanel";
import Waveform from "@/components/Waveform";

const MOOD_ICONS: Record<MoodId, typeof Heart> = {
  dj: Headphones, alone: User, romantic: Heart, party: PartyPopper, chill: Wind,
  sad: CloudRain, workout: Dumbbell, wedding: HeartHandshake, birthday: Cake,
  travel: Car, festival: Sun, study: GraduationCap,
};
const PRESET_ICONS: Record<string, typeof Heart> = {
  shaadi: HeartHandshake, birthday: Cake, roadtrip: Car, festival: Sun, gym: Dumbbell,
  latenight: Moon, romantic: Heart, study: BookOpen, club: Headphones, heartbreak: CloudRain,
};

const DEFAULT_OPTS: FilterOpts = {
  languages: ["Hindi", "Nepali", "English"], moods: ["dj", "romantic", "party"],
  energy: 82, viralOnly: false,
};
const FADE_SECS = 3;

type Tab = "discover" | "mashups" | "library";

export default function Home() {
  const [step, setStep] = useState(1);
  const [languages, setLanguages] = useState<Language[]>(DEFAULT_OPTS.languages);
  const [moods, setMoods] = useState<MoodId[]>(DEFAULT_OPTS.moods);
  const [energy, setEnergy] = useState(82);
  const [viralOnly, setViralOnly] = useState(false);
  const [clipSecs, setClipSecs] = useState(30);
  const [volume, setVolume] = useState(80);
  const [crossfade, setCrossfade] = useState(true);
  const [repeat, setRepeat] = useState(false);
  const [shuffleOn, setShuffleOn] = useState(true);

  const [queue, setQueue] = useState<Song[]>(() =>
    [...filterSongs(DEFAULT_OPTS)].sort((a, b) => b.viralScore - a.viralScore));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [launched, setLaunched] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [liveDuration, setLiveDuration] = useState<number | null>(null);
  const [isBlending, setIsBlending] = useState(false);
  const [activeDeckUi, setActiveDeckUi] = useState(0);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [tab, setTab] = useState<Tab>("discover");
  const [queueOpen, setQueueOpen] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const transitioningRef = useRef(false);
  const flashRef = useRef<number | null>(null);
  const errSkipRef = useRef(0);

  const currentSong: Song = queue[currentIndex] ?? ALL_SONGS[0];
  const effClip = Math.min(liveDuration && liveDuration > 0 ? liveDuration : currentSong.previewSec || 30, clipSecs);
  const progress = Math.min(1, currentTime / Math.max(1, effClip));
  const nextIn = Math.max(0, effClip - currentTime);
  const filteredCount = useMemo(
    () => filterSongs({ languages, moods, energy, viralOnly }).length,
    [languages, moods, energy, viralOnly],
  );
  const ticker = useMemo(
    () => [...ALL_SONGS].sort((a, b) => b.viralScore - a.viralScore).slice(0, 14),
    [],
  );

  const flash = useCallback((msg: string) => {
    setNotice(msg);
    if (flashRef.current) window.clearTimeout(flashRef.current);
    flashRef.current = window.setTimeout(() => setNotice(null), 3400);
  }, []);

  const toggleInList = <T,>(list: T[], item: T) =>
    list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

  // ── Refs for timers / keyboard / engine callbacks ─────────────────────────
  const nextRef = useRef<(auto?: boolean) => void>(() => {});
  const playStateRef = useRef({ playing, clipSecs, crossfade });
  playStateRef.current = { playing, clipSecs, crossfade };
  const flashFnRef = useRef(flash); flashFnRef.current = flash;

  const djCallbacks = useMemo(() => ({
    onEnded: () => nextRef.current(true),
    onError: (msg: string) => {
      const now = Date.now();
      if (now - errSkipRef.current < 2000) return;
      errSkipRef.current = now;
      flashFnRef.current(msg);
      if (playStateRef.current.playing) window.setTimeout(() => nextRef.current(false), 700);
    },
  }), []);

  const ensureEngine = useCallback(() => {
    dj.init(djCallbacks);
  }, [djCallbacks]);

  const syncDeck = useCallback(() => setActiveDeckUi(dj.activeDeck), []);

  // ── Playback core (two-deck preview DJ) ────────────────────────────────────
  const startAt = useCallback((index: number, list: Song[], useCrossfade: boolean) => {
    const song = list[index];
    if (!song) return;
    ensureEngine();
    setLaunched(true); setPlaying(true);
    if (useCrossfade && crossfade) {
      setIsBlending(true);
      dj.crossfadeTo(song, FADE_SECS, () => {
        setCurrentIndex(index); setCurrentTime(0); setLiveDuration(null);
        setIsBlending(false); syncDeck();
        transitioningRef.current = false;
      });
    } else {
      dj.play(song);
      syncDeck();
      setCurrentIndex(index); setCurrentTime(0); setLiveDuration(null);
      transitioningRef.current = false;
    }
  }, [crossfade, ensureEngine, syncDeck]);

  const launchMix = useCallback((overrides?: Partial<FilterOpts>) => {
    const opts: FilterOpts = {
      languages: overrides?.languages ?? languages,
      moods: overrides?.moods ?? moods,
      energy: overrides?.energy ?? energy,
      viralOnly: overrides?.viralOnly ?? viralOnly,
    };
    const pool = filterSongs(opts);
    const next = shuffleOn ? fisherYates(pool) : [...pool].sort((a, b) => b.viralScore - a.viralScore);
    if (!next.length) { flash("No songs match — widen your filters and try again."); return; }
    ensureEngine();
    dj.setVolume(volume / 100);
    setQueue(next); setCurrentIndex(0); setCurrentTime(0); setLiveDuration(null);
    setLaunched(true); setPlaying(true);
    dj.play(next[0]); syncDeck();
    flash(`DJ live — ${next.length} real songs, ${clipSecs}s main-hook clips, crossfading like a club set.`);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      document.getElementById("player")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [languages, moods, energy, viralOnly, volume, shuffleOn, clipSecs, flash, ensureEngine, syncDeck]);

  const togglePlay = useCallback(() => {
    if (!launched) { launchMix(); return; }
    if (playing) { dj.pause(); setPlaying(false); }
    else { ensureEngine(); dj.setVolume(volume / 100); dj.resume(currentSong); syncDeck(); setPlaying(true); }
  }, [launched, playing, launchMix, volume, currentSong, ensureEngine, syncDeck]);

  const nextTrack = useCallback((auto = false) => {
    if (transitioningRef.current) return;
    let idx = currentIndex + 1;
    if (idx >= queue.length) {
      if (auto && !repeat) {
        dj.stop(); setPlaying(false); setCurrentTime(0);
        flash("Mix finished — hit Reshuffle Queue for a fresh drop."); return;
      }
      idx = 0;
    }
    transitioningRef.current = true;
    startAt(idx, queue, launched && playing);
    window.setTimeout(() => { transitioningRef.current = false; }, 400);
  }, [currentIndex, queue, repeat, launched, playing, startAt, flash]);
  nextRef.current = nextTrack;

  const prevTrack = useCallback(() => {
    if (currentTime > 3) { setCurrentTime(0); dj.seekTo(0); return; }
    const idx = currentIndex > 0 ? currentIndex - 1 : queue.length - 1;
    if (launched) startAt(idx, queue, false);
    else { setCurrentIndex(idx); setCurrentTime(0); setLiveDuration(null); }
  }, [currentTime, currentIndex, queue, launched, startAt]);

  const reshuffleQueue = useCallback(() => {
    const base = tab === "library" && liked.size ? ALL_SONGS.filter((s) => liked.has(s.id)) : filterSongs({ languages, moods, energy, viralOnly });
    const next = fisherYates(base);
    if (!next.length) { flash("Nothing to reshuffle yet — pick a language first."); return; }
    setQueue(next); setCurrentIndex(0); setCurrentTime(0); setLiveDuration(null);
    if (launched && playing) {
      transitioningRef.current = true; setIsBlending(true);
      dj.crossfadeTo(next[0], crossfade ? FADE_SECS : 0.5, () => {
        setCurrentIndex(0); setIsBlending(false); syncDeck(); transitioningRef.current = false;
      });
    }
    flash(`Queue reshuffled — ${next.length} real songs in a fresh order.`);
  }, [languages, moods, energy, viralOnly, launched, playing, tab, liked, flash, crossfade, syncDeck]);

  const playFromQueue = (index: number) => {
    const song = queue[index]; if (!song) return;
    ensureEngine();
    setCurrentIndex(index); setCurrentTime(0); setLiveDuration(null);
    setLaunched(true); setPlaying(true);
    dj.setVolume(volume / 100);
    dj.play(song); syncDeck();
  };

  const handleSeek = (ratio: number) => {
    const t = ratio * effClip;
    setCurrentTime(t);
    if (launched) dj.seekTo(t);
  };

  const toggleLike = (song: Song) => {
    setLiked((prev) => {
      const next = new Set(prev);
      if (next.has(song.id)) next.delete(song.id); else next.add(song.id);
      return next;
    });
  };

  const switchTab = (t: Tab) => {
    setTab(t);
    let list: Song[] = [];
    if (t === "discover") list = [...filterSongs({ languages, moods, energy, viralOnly })].sort((a, b) => b.viralScore - a.viralScore);
    if (t === "mashups") list = filterSongs({ languages, moods, energy, viralOnly }).filter((s) => s.energy >= 70).sort((a, b) => b.bpm - a.bpm);
    if (t === "library") list = ALL_SONGS.filter((s) => liked.has(s.id)).sort((a, b) => b.viralScore - a.viralScore);
    if (!list.length) {
      flash(t === "library" ? "Your Library is empty — tap the heart on any song to save it here." : "No DJ-ready songs match those filters yet.");
      return;
    }
    setQueue(list); setCurrentIndex(0); setCurrentTime(0); setLiveDuration(null);
    if (launched && playing) {
      transitioningRef.current = true; setIsBlending(true);
      dj.crossfadeTo(list[0], crossfade ? FADE_SECS : 0.5, () => {
        setIsBlending(false); syncDeck(); transitioningRef.current = false;
      });
    }
  };

  // Poll the live deck clock; auto-blend into the next hook before this one ends.
  useEffect(() => {
    if (!playing) return;
    const iv = window.setInterval(() => {
      const times = dj.getTimes();
      if (!times) return;
      setCurrentTime(times.current);
      setLiveDuration(times.duration);
      const s = playStateRef.current;
      if (s.crossfade && !dj.crossfading && !transitioningRef.current) {
        const clipEnd = Math.min(times.duration || 30, s.clipSecs);
        const remaining = clipEnd - times.current;
        if (remaining <= FADE_SECS + 0.15 && remaining > 0) nextRef.current(true);
      }
    }, 200);
    return () => window.clearInterval(iv);
  }, [playing]);

  // ── Keyboard shortcuts ────────────────────────────────────────────────────
  const toggleRef = useRef(togglePlay); toggleRef.current = togglePlay;
  const prevRef = useRef(prevTrack); prevRef.current = prevTrack;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") { e.preventDefault(); toggleRef.current(); }
      else if (e.key === "ArrowRight") nextRef.current(false);
      else if (e.key === "ArrowLeft") prevRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const applyPreset = (p: (typeof OCCASION_PRESETS)[number]) => {
    setLanguages(p.languages); setMoods(p.moods); setEnergy(p.energy); setViralOnly(p.viralOnly);
    setStep(3);
    launchMix({ languages: p.languages, moods: p.moods, energy: p.energy, viralOnly: p.viralOnly });
  };

  const stepMeta = [
    { n: 1, label: "Languages" }, { n: 2, label: "Mood / Occasion" }, { n: 3, label: "Energy & Launch" },
  ];

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#0B0D14] text-white">
      <div className="bg-blueprint pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-cyan-500/15 blur-[120px]" />
      <div className="pointer-events-none absolute right-0 top-40 h-96 w-96 rounded-full bg-violet-600/15 blur-[120px]" />

      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#0B0D14]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-violet-500 shadow-glow">
              <Disc3 className="h-5 w-5 text-white" />
            </div>
            <div className="leading-none">
              <p className="text-[17px] font-black tracking-wide">MASHUP<span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">VAULT</span></p>
              <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.28em] text-slate-500">DJ Hook Radio · No Ads</p>
            </div>
          </div>

          <nav className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1 md:flex">
            {([
              [<Compass key="i" className="h-3.5 w-3.5" />, "Discover", "discover"],
              [<Music2 key="i" className="h-3.5 w-3.5" />, "Mashups", "mashups"],
              [<Library key="i" className="h-3.5 w-3.5" />, `Library${liked.size ? ` (${liked.size})` : ""}`, "library"],
            ] as [React.ReactNode, string, Tab][]).map(([, label, id]) => (
              <button key={id} onClick={() => switchTab(id)}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${tab === id ? "bg-white/12 text-white shadow" : "text-slate-400 hover:text-white"}`}>
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-1.5">
            <Lock className="h-4 w-4 text-emerald-300" />
            <div className="leading-tight">
              <p className="text-[11px] font-bold text-slate-100">No Login Needed</p>
              <p className="text-[9px] text-slate-500">Guest Mode</p>
            </div>
          </div>
        </div>
        <div className="flex gap-1 px-4 pb-2 md:hidden">
          {(["discover", "mashups", "library"] as Tab[]).map((t) => (
            <button key={t} onClick={() => switchTab(t)} className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold capitalize ${tab === t ? "bg-white/12 text-white" : "text-slate-400 bg-white/[0.04]"}`}>{t}</button>
          ))}
        </div>
      </header>

      {/* trending ticker */}
      <div className="relative overflow-hidden border-b border-white/[0.06] bg-black/40 py-1.5">
        <div className="flex w-max animate-[mv-marquee_38s_linear_infinite] gap-0 whitespace-nowrap">
          {[0, 1].map((copy) => (
            <span key={copy} aria-hidden={copy === 1} className="flex items-center">
              {ticker.map((s) => (
                <span key={`${copy}-${s.id}`} className="mx-4 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-slate-300">
                  <Flame className="h-3 w-3 text-amber-400" /> {s.title} <span className="font-medium text-slate-500">· {s.artists.split(/[,&·]/)[0].trim()}</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {notice && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="fixed left-1/2 top-[74px] z-50 w-[92vw] max-w-xl -translate-x-1/2 text-center">
            <p className="glow-anim rounded-full border border-cyan-400/40 bg-[#101623]/95 px-4 py-2 text-xs font-semibold text-cyan-100 shadow-glow backdrop-blur">{notice}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="relative mx-auto grid max-w-[1440px] gap-5 px-4 py-5 sm:px-6 lg:grid-cols-2 lg:py-7">

        {/* ═══ LEFT · WIZARD ═══════════════════════════════════════════════ */}
        <section className="space-y-4">
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold tracking-[0.2em] text-slate-400">
              <Zap className="h-3.5 w-3.5 text-amber-300" /> ONE-TAP OCCASION DJ SETS — MARRIAGE, PARTY & MORE
            </p>
            <div className="mv-scroll flex gap-2 overflow-x-auto pb-1">
              {OCCASION_PRESETS.map((p) => {
                const Icon = PRESET_ICONS[p.id] ?? Sparkles;
                const active = launched && moods.join() === p.moods.join();
                return (
                  <button key={p.id} onClick={() => applyPreset(p)}
                    className={`group w-[132px] shrink-0 rounded-2xl border p-3 text-left backdrop-blur-md transition hover:-translate-y-0.5 hover:border-cyan-400/50 ${
                      active ? "border-cyan-400/60 bg-cyan-400/10 shadow-glow" : "border-white/10 bg-white/[0.04]"}`}>
                    <Icon className="h-5 w-5 text-cyan-300" />
                    <p className="mt-2 text-xs font-bold leading-tight text-white">{p.label}</p>
                    <p className="mt-0.5 text-[10px] leading-tight text-slate-400">{p.sub}</p>
                    <p className="mt-2 flex items-center gap-1 text-[10px] font-bold text-cyan-300"><Play className="h-3 w-3 fill-cyan-300" /> Launch mix</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-md sm:p-6">
            <div className="mb-6">
              <div className="flex items-center justify-between">
                {stepMeta.map((s, i) => (
                  <button key={s.n} onClick={() => s.n < step && setStep(s.n)} disabled={s.n > step}
                    className={`flex items-center gap-2 text-left ${s.n > step ? "cursor-default opacity-40" : ""}`}>
                    <span className={`flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-black transition ${
                      step > s.n ? "border-cyan-400 bg-cyan-400 text-black" : step === s.n ? "border-cyan-300 bg-cyan-400/15 text-cyan-200 shadow-glow" : "border-white/20 bg-white/5 text-slate-400"}`}>
                      {step > s.n ? <Check className="h-3.5 w-3.5" /> : s.n}
                    </span>
                    <span className={`hidden text-xs font-bold sm:block ${step === s.n ? "text-white" : "text-slate-400"}`}>{s.label}</span>
                    {i < 2 && <span className={`mx-2 h-px w-6 sm:w-10 ${step > s.n ? "bg-cyan-400" : "bg-white/15"}`} />}
                  </button>
                ))}
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                <motion.div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500"
                  animate={{ width: `${step * 33.33}%` }} transition={{ type: "spring", stiffness: 90, damping: 20 }} />
              </div>
            </div>

            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div key="s1" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28 }}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-black tracking-wide text-slate-100">01 / CHOOSE LANGUAGES</h2>
                      <p className="mt-1 text-xs text-slate-400">Multi-select — pick one, two, all three headliners, or dig deeper.</p>
                    </div>
                    <button onClick={() => setLanguages(LANGUAGES.map((l) => l.name))}
                      className="shrink-0 rounded-full border border-cyan-400/40 bg-cyan-400/10 px-3 py-1.5 text-[11px] font-bold text-cyan-200 transition hover:bg-cyan-400/20">
                      Select All
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    {LANGUAGES.map((l) => {
                      const on = languages.includes(l.name);
                      const primary = ["Hindi", "Nepali", "English"].includes(l.name);
                      return (
                        <button key={l.name} onClick={() => setLanguages((p) => toggleInList(p, l.name))}
                          className={`flex items-center gap-2.5 rounded-2xl border px-3 py-3 text-left transition ${
                            on ? "border-cyan-400/70 bg-cyan-400/[0.1] shadow-glow" : "border-white/10 bg-white/[0.035] hover:border-white/25"}`}>
                          <span className={`flex h-8 w-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-black ${on ? "bg-gradient-to-br from-cyan-400 to-violet-500 text-white" : "bg-white/[0.07] text-slate-300"}`}>{l.code}</span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5 text-[13px] font-bold text-white">{l.name}
                              {primary && <span className="rounded bg-amber-400/20 px-1 text-[8px] font-black text-amber-300">HOT</span>}
                            </span>
                            <span className="block truncate text-[10px] text-slate-400">{l.native} · {ALL_SONGS.filter((s) => s.language === l.name).length} songs</span>
                          </span>
                          {on && <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-400"><Check className="h-3 w-3 text-black" /></span>}
                        </button>
                      );
                    })}
                  </div>

                  <p className="mt-4 text-xs text-slate-400">
                    <span className="font-bold text-cyan-300">{filteredCount} real songs</span> match your vibe so far.
                  </p>
                  <button disabled={!languages.length} onClick={() => setStep(2)}
                    className="glow-anim mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-violet-500 py-3.5 text-sm font-black tracking-wide text-white transition enabled:hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none">
                    Next <ChevronRight className="h-4 w-4" />
                  </button>
                  {!languages.length && <p className="mt-2 text-center text-[11px] text-amber-300">Select at least one language to continue.</p>}
                </motion.div>
              )}

              {step === 2 && (
                <motion.div key="s2" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28 }}>
                  <h2 className="text-sm font-black tracking-wide text-slate-100">02 / SET THE MOOD — OR THE OCCASION</h2>
                  <p className="mt-1 text-xs text-slate-400">Multi-select. Wedding, birthday, late-night drive — the DJ reshapes the queue around it.</p>
                  <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {MOODS.map((m) => {
                      const Icon = MOOD_ICONS[m.id];
                      const on = moods.includes(m.id);
                      return (
                        <button key={m.id} onClick={() => setMoods((p) => toggleInList(p, m.id))}
                          className={`rounded-2xl border p-3 text-left transition ${
                            on ? "border-violet-400/70 bg-violet-500/[0.12] shadow-glowViolet" : "border-white/10 bg-white/[0.035] hover:border-white/25"}`}>
                          <Icon className={`h-5 w-5 ${on ? "text-violet-300" : "text-slate-300"}`} />
                          <p className="mt-2 text-xs font-bold leading-tight text-white">{m.label}</p>
                          <p className="mt-0.5 text-[10px] leading-tight text-slate-400">{m.sub}</p>
                          {on && <span className="mt-2 inline-flex items-center gap-1 text-[9px] font-black text-cyan-300"><Check className="h-3 w-3" /> IN MIX</span>}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-5 flex gap-2.5">
                    <button onClick={() => setStep(1)} className="flex items-center gap-1 rounded-2xl border border-white/15 bg-white/[0.05] px-4 py-3 text-xs font-bold text-slate-200 transition hover:bg-white/10">
                      <ChevronLeft className="h-4 w-4" /> Back
                    </button>
                    <button onClick={() => setStep(3)} className="glow-anim flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-violet-500 py-3 text-sm font-black text-white transition hover:brightness-110">
                      Next <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                  {!moods.length && <p className="mt-2 text-center text-[11px] text-slate-500">No mood picked = every mood is fair game for the DJ.</p>}
                </motion.div>
              )}

              {step === 3 && (
                <motion.div key="s3" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28 }}>
                  <h2 className="text-sm font-black tracking-wide text-slate-100">03 / ENERGY & TEMPO LEVEL</h2>
                  <p className="mt-1 text-xs text-slate-400">Slide from candle-light slow to bass-boosted fast.</p>

                  <div className="mt-5 flex items-end justify-between">
                    <span className="text-xs font-semibold text-slate-400">Low<span className="block text-[10px] text-slate-500">Chill / Slow</span></span>
                    <span className="rounded-full border border-white/15 bg-black/40 px-3 py-1 text-xs font-bold text-cyan-200">{energy}% · {energyLabel(energy).split("·")[1]?.trim() ?? ""}</span>
                    <span className="text-right text-xs font-semibold text-slate-400">High<span className="block text-[10px] text-slate-500">Bass-Boosted</span></span>
                  </div>
                  <input type="range" min={0} max={100} value={energy} onChange={(e) => setEnergy(+e.target.value)}
                    className="mv-range mt-3 w-full" aria-label="Energy level" />
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {([["Low", 22], ["Medium", 55], ["High", 88]] as [string, number][]).map(([label, v]) => (
                      <button key={label} onClick={() => setEnergy(v)}
                        className={`rounded-xl border py-2 text-xs font-bold transition ${Math.abs(energy - v) < 8 ? "border-cyan-400/70 bg-cyan-400/15 text-cyan-100" : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25"}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-center text-[11px] text-slate-400">{energyLabel(energy)}</p>

                  <button onClick={() => setViralOnly((v) => !v)} className="mt-5 flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left transition hover:border-white/25">
                    <span>
                      <span className="flex items-center gap-1.5 text-xs font-bold text-white"><Flame className="h-3.5 w-3.5 text-amber-300" /> Viral Hits Only</span>
                      <span className="mt-0.5 block text-[10px] text-slate-400">{viralOnly ? "Only the biggest trending songs right now" : `All ${CATALOG_SIZE} real viral songs unlocked`}</span>
                    </span>
                    <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${viralOnly ? "bg-gradient-to-r from-cyan-400 to-violet-500" : "bg-white/15"}`}>
                      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${viralOnly ? "left-[22px]" : "left-0.5"}`} />
                    </span>
                  </button>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {languages.map((l) => <span key={l} className="rounded-full bg-cyan-400/12 px-2.5 py-1 text-[10px] font-bold text-cyan-200">{l}</span>)}
                    {moods.map((m) => <span key={m} className="rounded-full bg-violet-500/15 px-2.5 py-1 text-[10px] font-bold text-violet-200">{MOODS.find((x) => x.id === m)?.label}</span>)}
                    <span className="rounded-full bg-white/[0.07] px-2.5 py-1 text-[10px] font-bold text-slate-200">{filteredCount} real songs match</span>
                  </div>

                  <div className="mt-5 flex gap-2.5">
                    <button onClick={() => setStep(2)} className="flex items-center gap-1 rounded-2xl border border-white/15 bg-white/[0.05] px-4 py-3 text-xs font-bold text-slate-200 transition hover:bg-white/10">
                      <ChevronLeft className="h-4 w-4" /> Back
                    </button>
                    <button onClick={() => launchMix()}
                      className="glow-anim flex flex-1 flex-col items-center rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-500 py-3 text-white transition hover:brightness-110">
                      <span className="flex items-center gap-2 text-sm font-black tracking-widest"><Shuffle className="h-4 w-4" /> SHUFFLE & LAUNCH MIX</span>
                      <span className="mt-0.5 text-[10px] font-medium text-white/80">30s main-hook clips · DJ crossfade · no ads</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-center backdrop-blur-md">
              <p className="text-sm font-black text-cyan-300">{CATALOG_SIZE} real songs</p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">8 languages</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-center backdrop-blur-md">
              <p className="text-sm font-black text-violet-300">30s hooks</p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Main part only</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-center backdrop-blur-md">
              <p className="text-sm font-black text-emerald-300">0 ads</p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">No video · no breaks</p>
            </div>
          </div>
          <p className="px-1 text-[11px] leading-relaxed text-slate-500">
            Every song plays its official ~30-second main-hook preview (Apple&nbsp;iTunes) — real audio of the
            chorus, DJ-crossfaded with no ads and no video player. Full-song links to YouTube, TikTok sounds
            and Apple Music sit under Now Playing. Shortcuts: <b className="text-slate-300">Space</b> play/pause · <b className="text-slate-300">← →</b> prev/next.
          </p>
        </section>

        {/* ═══ RIGHT · DJ BOOTH ════════════════════════════════════════════ */}
        <section id="player" className="scroll-mt-24 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/40 bg-violet-500/15 px-3 py-1.5 text-[10px] font-black tracking-widest text-violet-200">
              <Radio className="h-3.5 w-3.5 animate-pulse" /> LIVE DJ BOOTH · {CATALOG_SIZE} REAL SONGS
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-semibold text-slate-300">
              <TrendingUp className="h-3.5 w-3.5 text-cyan-300" /> {filteredCount} match your vibe
            </span>
            <button onClick={() => setQueueOpen((v) => !v)}
              className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-bold text-slate-200 transition hover:bg-white/10">
              <ListMusic className="h-3.5 w-3.5 text-cyan-300" /> {queueOpen ? "Hide Queue" : "Up-Next Queue"}
            </button>
          </div>

          <div className={`grid gap-4 ${queueOpen ? "xl:grid-cols-2" : ""}`}>
            <NowPlaying song={currentSong} playing={playing} liked={liked.has(currentSong.id)} onToggleLike={() => toggleLike(currentSong)} />
            {queueOpen && (
              <QueuePanel queue={queue} currentIndex={currentIndex} playing={playing} liked={liked}
                onPlayIndex={playFromQueue} onReorder={(next) => {
                  const curId = queue[currentIndex]?.id;
                  setQueue(next);
                  const ni = next.findIndex((s) => s.id === curId);
                  if (ni >= 0) setCurrentIndex(ni);
                }} onToggleLike={toggleLike} onReshuffle={reshuffleQueue} onClose={() => setQueueOpen(false)} />
            )}
          </div>

          {/* Deck / mixer card */}
          <div className={`rounded-3xl border bg-white/[0.04] p-4 backdrop-blur-md transition-shadow sm:p-5 ${isBlending ? "border-cyan-400/50 shadow-glow" : "border-white/10"}`}>
            {/* deck lights + countdown */}
            <div className="mb-1 flex flex-wrap items-center gap-2">
              {[0, 1].map((d) => (
                <span key={d}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-black tracking-widest transition ${
                    activeDeckUi === d
                      ? `border-cyan-400/60 bg-cyan-400/15 text-cyan-200 ${isBlending ? "mv-deckblink" : ""}`
                      : "border-white/10 bg-white/[0.03] text-slate-500"}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${activeDeckUi === d ? "bg-cyan-300 shadow-[0_0_6px_#22d3ee]" : "bg-slate-600"}`} />
                  DECK {d === 0 ? "A" : "B"}
                </span>
              ))}
              <span className="ml-auto flex items-baseline gap-1.5 font-mono">
                {isBlending ? (
                  <span className="mv-deckblink text-[11px] font-black tracking-widest text-cyan-300">♪ BLENDING…</span>
                ) : (
                  <>
                    <span className="text-[9px] font-bold tracking-widest text-slate-500">NEXT HOOK IN</span>
                    <span className="text-lg font-black tabular-nums text-white">{formatTime(nextIn)}</span>
                  </>
                )}
              </span>
            </div>

            <Waveform key={currentSong.id} seed={currentSong.seed} progress={progress} playing={playing} onSeek={handleSeek} />
            <div className="mt-1 flex items-center justify-between text-xs tabular-nums text-slate-300">
              <span>{formatTime(currentTime)} <span className="text-slate-500">/ {formatTime(effClip)} hook</span></span>
              <span className="text-slate-500">drag waveform to seek · full song {formatTime(currentSong.duration)}</span>
              <span>-{formatTime(nextIn)} <span className="text-slate-500">to blend</span></span>
            </div>

            {/* transport */}
            <div className="mt-4 flex items-center justify-center gap-3 sm:gap-5">
              <button onClick={() => setShuffleOn((v) => !v)} title="Shuffle mode"
                className={`rounded-full p-2 transition ${shuffleOn ? "text-cyan-300" : "text-slate-500 hover:text-white"}`}>
                <Shuffle className="h-[18px] w-[18px]" />
              </button>
              <button onClick={() => { setCurrentTime(0); dj.seekTo(0); }} title="CUE — restart hook"
                className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2.5 py-1.5 font-mono text-[10px] font-black tracking-widest text-amber-300 transition hover:bg-amber-400/20">
                CUE
              </button>
              <button onClick={prevTrack} title="Previous (←)" className="rounded-full p-2 text-slate-200 transition hover:bg-white/10">
                <SkipBack className="h-6 w-6 fill-current" />
              </button>
              <button onClick={togglePlay} title={playing ? "Pause (Space)" : "Play (Space)"}
                className="glow-anim flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-violet-500 text-white transition hover:scale-105">
                {playing ? <Pause className="h-6 w-6 fill-white" /> : <Play className="ml-0.5 h-6 w-6 fill-white" />}
              </button>
              <button onClick={() => nextTrack(false)} title="Next hook (→)" className="rounded-full p-2 text-slate-200 transition hover:bg-white/10">
                <SkipForward className="h-6 w-6 fill-current" />
              </button>
              <button onClick={() => { setCurrentTime(0); dj.seekTo(0); }} title="Replay hook" className="rounded-full p-2 text-slate-500 transition hover:text-white">
                <RotateCcw className="h-[18px] w-[18px]" />
              </button>
              <button onClick={() => setRepeat((v) => !v)} title="Repeat queue"
                className={`rounded-full p-2 transition ${repeat ? "text-cyan-300" : "text-slate-500 hover:text-white"}`}>
                <Repeat className="h-[18px] w-[18px]" />
              </button>
            </div>

            {/* mixer controls */}
            <div className="mt-5 grid gap-4 border-t border-white/[0.07] pt-4 sm:grid-cols-3">
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
                  <span className="flex items-center gap-1"><Volume2 className="h-3.5 w-3.5 text-cyan-300" /> Master Volume</span><span>{volume}%</span>
                </div>
                <input type="range" min={0} max={100} value={volume} aria-label="Volume"
                  onChange={(e) => { const v = +e.target.value; setVolume(v); dj.setVolume(v / 100); }}
                  className="mv-range mv-range-sm mt-2 w-full" />
                <button onClick={() => { const v = volume === 0 ? 80 : 0; setVolume(v); dj.setVolume(v / 100); }} className="mt-1 text-[10px] font-bold text-slate-400 hover:text-white">
                  {volume === 0 ? <span className="flex items-center gap-1"><Volume2 className="h-3 w-3" /> Unmute</span> : <span className="flex items-center gap-1"><VolumeX className="h-3 w-3" /> Mute</span>}
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
                  <span>Hook Length</span><span>{clipSecs}s</span>
                </div>
                <input type="range" min={10} max={30} step={5} value={clipSecs} aria-label="Hook clip length in seconds"
                  onChange={(e) => setClipSecs(+e.target.value)}
                  className="mv-range mv-range-sm mt-2 w-full" />
                <p className="mt-1 text-[10px] text-slate-500">Main part only — DJ switches hooks</p>
              </div>

              <div className="flex flex-col items-stretch gap-2">
                <button onClick={() => setCrossfade((v) => !v)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-[11px] font-bold transition ${crossfade ? "border-cyan-400/50 bg-cyan-400/10 text-cyan-100" : "border-white/10 bg-white/[0.04] text-slate-400"}`}>
                  Auto-Crossfade DJ
                  <span className={`relative h-5 w-9 rounded-full ${crossfade ? "bg-gradient-to-r from-cyan-400 to-violet-500" : "bg-white/15"}`}>
                    <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${crossfade ? "left-[18px]" : "left-0.5"}`} />
                  </span>
                </button>
                <button onClick={reshuffleQueue}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400/90 to-violet-500/90 px-3 py-2 text-[11px] font-black tracking-widest text-white transition hover:brightness-110">
                  <Shuffle className="h-3.5 w-3.5" /> RESHUFFLE QUEUE
                </button>
              </div>
            </div>
            <p className="mt-3 text-center font-mono text-[10px] tracking-wide text-slate-500">
              {crossfade ? `AUTO DJ ON · ${FADE_SECS}s BLENDS · ${clipSecs}s HOOKS` : "AUTO DJ OFF · HARD CUTS"}
              {" "}· TRACK {currentIndex + 1}/{queue.length} · {currentSong.bpm} BPM
            </p>
          </div>
        </section>
      </main>

      {launched && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0d1019]/95 px-4 py-2.5 backdrop-blur-xl lg:hidden">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={artworkFor(currentSong, 100)} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold">{currentSong.title}</p>
              <p className="text-[10px] tabular-nums text-slate-400">{formatTime(currentTime)} / {formatTime(effClip)} hook · next in {formatTime(nextIn)}</p>
            </div>
            <button onClick={prevTrack} className="p-1.5 text-slate-300"><SkipBack className="h-5 w-5 fill-current" /></button>
            <button onClick={togglePlay} className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-violet-500">
              {playing ? <Pause className="h-4 w-4 fill-white" /> : <Play className="ml-0.5 h-4 w-4 fill-white" />}
            </button>
            <button onClick={() => nextTrack(false)} className="p-1.5 text-slate-300"><SkipForward className="h-5 w-5 fill-current" /></button>
          </div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
      )}
      <div className="h-16 lg:hidden" />
    </div>
  );
}
