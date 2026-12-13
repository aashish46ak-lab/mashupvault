"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen, Cake, Car, Check, ChevronLeft, ChevronRight, CloudRain,
  Compass, Disc3, Dumbbell, Flame, GraduationCap, Headphones, Heart, HeartHandshake, Lock,
  Mic, Moon, Music2, Pause, Play, Radio, Repeat, RotateCcw, Shuffle, SkipBack, SkipForward, Sparkles,
  Sun, User, Volume2, VolumeX, Wind, Zap, PartyPopper, ListMusic, Library, SlidersHorizontal,
} from "lucide-react";
import {
  ALL_SONGS, LANGUAGES, MOODS, OCCASION_PRESETS, artworkFor, energyLabel,
  filterSongs, fisherYates, formatTime, loadCatalog,
  type FilterOpts, type Language, type MoodId, type Song,
} from "@/lib/songs";
import { dj } from "@/lib/playerEngine";
import NowPlaying from "@/components/NowPlaying";
import QueuePanel from "@/components/QueuePanel";
import Waveform from "@/components/Waveform";

const MOOD_ICONS: Record<MoodId, typeof Heart> = {
  dj: Headphones, alone: User, romantic: Heart, party: PartyPopper, chill: Wind,
  sad: CloudRain, workout: Dumbbell, wedding: HeartHandshake, birthday: Cake,
  travel: Car, festival: Sun, study: GraduationCap, rap: Mic,
};
const PRESET_ICONS: Record<string, typeof Heart> = {
  shaadi: HeartHandshake, birthday: Cake, roadtrip: Car, festival: Sun, gym: Dumbbell,
  latenight: Moon, romantic: Heart, study: BookOpen, club: Headphones, heartbreak: CloudRain, rapcypher: Mic,
};

const DEFAULT_OPTS: FilterOpts = {
  languages: ["Hindi", "Nepali", "English"], moods: ["dj", "romantic", "party"],
  energy: 82, viralOnly: false,
};
const QUEUE_CAP = 300;

/** Shown before the catalog finishes loading (first paint). */
const PLACEHOLDER_SONG: Song = {
  id: "loading", youtubeId: "", title: "Loading songs…", artists: "", channel: "",
  language: "English", mood: "party", moods: ["party"], bpm: 120, energy: 50,
  duration: 180, previewSec: 30, previewUrl: "", artwork: "", appleUrl: "",
  viralScore: 0, views: "", seed: 7, hue: 210,
};
/** Blend length = 8 counts (2 bars), clamped to a musical 2–4.5s window. */
const blendSecsFor = (bpm: number) => Math.min(4.5, Math.max(2, (8 * 60) / (bpm || 118)));

type Tab = "discover" | "mashups" | "library";

interface EqValues { bass: number; mid: number; treble: number }
const EQ_PRESETS: Record<string, EqValues> = {
  Balanced: { bass: 0, mid: 0, treble: 0 },
  "Bass Boost": { bass: 6, mid: 0, treble: 3 },
  Vocal: { bass: -2, mid: 5, treble: 2 },
  Party: { bass: 5, mid: 1, treble: 5 },
  Night: { bass: -3, mid: 0, treble: -4 },
};

const fill = (pct: number) => ({
  background: `linear-gradient(90deg, #e4e4e7 ${pct}%, #27272a ${pct}%)`,
});

export default function Home() {
  const [step, setStep] = useState(1);
  const [languages, setLanguages] = useState<Language[]>(DEFAULT_OPTS.languages);
  const [moods, setMoods] = useState<MoodId[]>(DEFAULT_OPTS.moods);
  const [energy, setEnergy] = useState(82);
  const [viralOnly, setViralOnly] = useState(false);
  const [clipSecs, setClipSecs] = useState(30);
  const [volume, setVolume] = useState(80);
  const [crossfade, setCrossfade] = useState(true);
  const [beatFill, setBeatFill] = useState(true);
  const [repeat, setRepeat] = useState(false);
  const [shuffleOn, setShuffleOn] = useState(true);
  const [eqPreset, setEqPreset] = useState("Balanced");
  const [eq, setEq] = useState<EqValues>(EQ_PRESETS.Balanced);

  const [catalogReady, setCatalogReady] = useState(false);
  const [catalogCount, setCatalogCount] = useState(0);
  const [queue, setQueue] = useState<Song[]>([]);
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
  const prevBarRef = useRef(-1);
  const lastSongIdRef = useRef<string | null>(null);

  const currentSong: Song = queue[currentIndex] ?? ALL_SONGS[0] ?? PLACEHOLDER_SONG;
  // Effective hook: capped by the slider AND by this song's own hook length
  // (each track has its own 19–30s main-part length in the catalog).
  const effClip = Math.min(liveDuration && liveDuration > 0 ? liveDuration : currentSong.previewSec || 30, clipSecs, currentSong.previewSec || 30);
  const progress = Math.min(1, currentTime / Math.max(1, effClip));
  const nextIn = Math.max(0, effClip - currentTime);
  const filteredCount = useMemo(
    () => filterSongs({ languages, moods, energy, viralOnly }).length,
    // catalogCount changes once the library has loaded
    [languages, moods, energy, viralOnly, catalogCount],
  );

  // Load the 2,597-song catalog after first paint (keeps the initial
  // bundle — and therefore time-to-interactive — small).
  useEffect(() => {
    let cancelled = false;
    loadCatalog()
      .then((songs) => {
        if (cancelled) return;
        setCatalogCount(songs.length);
        setQueue([...filterSongs(DEFAULT_OPTS, songs)].sort((a, b) => b.viralScore - a.viralScore).slice(0, QUEUE_CAP));
        setCatalogReady(true);
      })
      .catch(() => {
        if (!cancelled) flash("Could not load the song library. Check your connection and reload the page.");
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flash = useCallback((msg: string) => {
    setNotice(msg);
    if (flashRef.current) window.clearTimeout(flashRef.current);
    flashRef.current = window.setTimeout(() => setNotice(null), 3400);
  }, []);

  const toggleInList = <T,>(list: T[], item: T) =>
    list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

  const nextRef = useRef<(auto?: boolean) => void>(() => {});
  const playStateRef = useRef({ playing, clipSecs, crossfade, bpm: currentSong.bpm });
  playStateRef.current = { playing, clipSecs, crossfade, bpm: currentSong.bpm };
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

  const ensureEngine = useCallback(() => { dj.init(djCallbacks); }, [djCallbacks]);
  const syncDeck = useCallback(() => setActiveDeckUi(dj.activeDeck), []);

  const pushEQ = useCallback((next: EqValues, preset?: string) => {
    setEq(next);
    if (preset) setEqPreset(preset); else setEqPreset("Custom");
    dj.setEQ(next.bass, next.mid, next.treble);
  }, []);

  // ── Playback core (beat-matched preview DJ) ───────────────────────────────
  const startAt = useCallback((index: number, list: Song[], useCrossfade: boolean) => {
    const song = list[index];
    if (!song) return;
    ensureEngine();
    setLaunched(true); setPlaying(true);
    if (useCrossfade && crossfade) {
      setIsBlending(true);
      dj.crossfadeTo(song, blendSecsFor(currentSong.bpm), () => {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crossfade, ensureEngine, syncDeck, currentSong.bpm]);

  const launchMix = useCallback((overrides?: Partial<FilterOpts>) => {
    if (!catalogReady) return;
    const opts: FilterOpts = {
      languages: overrides?.languages ?? languages,
      moods: overrides?.moods ?? moods,
      energy: overrides?.energy ?? energy,
      viralOnly: overrides?.viralOnly ?? viralOnly,
    };
    const pool = filterSongs(opts);
    const ordered = shuffleOn ? fisherYates(pool) : [...pool].sort((a, b) => b.viralScore - a.viralScore);
    const next = ordered.slice(0, QUEUE_CAP);
    if (!next.length) { flash("No songs match — widen your filters and try again."); return; }
    ensureEngine();
    dj.setVolume(volume / 100);
    dj.setBeatFill(beatFill);
    setQueue(next); setCurrentIndex(0); setCurrentTime(0); setLiveDuration(null);
    setLaunched(true); setPlaying(true);
    dj.play(next[0]); syncDeck();
    flash(`DJ live — ${next.length}-track mix from ${filteredCount} matches. Beat-matched blends, no ads.`);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      document.getElementById("player")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [languages, moods, energy, viralOnly, volume, shuffleOn, beatFill, catalogReady, filteredCount, flash, ensureEngine, syncDeck]);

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
    const next = fisherYates(base).slice(0, QUEUE_CAP);
    if (!next.length) { flash("Nothing to reshuffle yet — pick a language first."); return; }
    setQueue(next); setCurrentIndex(0); setCurrentTime(0); setLiveDuration(null);
    if (launched && playing) {
      transitioningRef.current = true; setIsBlending(true);
      dj.crossfadeTo(next[0], crossfade ? blendSecsFor(currentSong.bpm) : 0.5, () => {
        setCurrentIndex(0); setIsBlending(false); syncDeck(); transitioningRef.current = false;
      });
    }
    flash(`Queue reshuffled — ${next.length} real songs in a fresh order.`);
  }, [languages, moods, energy, viralOnly, launched, playing, tab, liked, flash, crossfade, syncDeck, currentSong.bpm]);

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
    setQueue(list.slice(0, QUEUE_CAP)); setCurrentIndex(0); setCurrentTime(0); setLiveDuration(null);
    if (launched && playing) {
      transitioningRef.current = true; setIsBlending(true);
      dj.crossfadeTo(list[0], crossfade ? blendSecsFor(currentSong.bpm) : 0.5, () => {
        setIsBlending(false); syncDeck(); transitioningRef.current = false;
      });
    }
  };

  // Poll the live deck clock. Blends are quantised to bar lines: the mix
  // starts on a downbeat (every 4 beats) so transitions land musically.
  useEffect(() => {
    if (!playing) return;
    const iv = window.setInterval(() => {
      const times = dj.getTimes();
      if (!times) return;
      setCurrentTime(times.current);
      setLiveDuration(times.duration);
      const s = playStateRef.current;
      if (!(s.crossfade && !dj.crossfading && !transitioningRef.current)) return;
      const bpm = s.bpm || 118;
      const clipEnd = Math.min(times.duration || 30, s.clipSecs);
      const remaining = clipEnd - times.current;
      const blend = blendSecsFor(bpm);
      const beats = times.current * (bpm / 60);
      const bar = Math.floor(beats / 4);
      let trigger = false;
      if (bar > prevBarRef.current) {
        prevBarRef.current = bar;
        // just crossed a downbeat — blend now if the hook ends within this bar + blend window
        if (remaining <= blend + (4 * 60) / bpm + 0.2) trigger = true;
      }
      if (!trigger && remaining <= blend) trigger = true; // safety net
      if (trigger) nextRef.current(true);
    }, 150);
    return () => window.clearInterval(iv);
  }, [playing]);

  useEffect(() => {
    if (currentSong.id !== lastSongIdRef.current) {
      lastSongIdRef.current = currentSong.id;
      prevBarRef.current = -1;
    }
  }, [currentSong.id]);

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

  const cardCls = "rounded-2xl border border-white/[0.08] bg-[#131518]";
  const chipOn = "border-zinc-300 bg-white/[0.07] text-zinc-50";
  const chipOff = "border-white/[0.09] bg-white/[0.02] text-zinc-400 hover:border-white/20 hover:text-zinc-200";

  return (
    <div className="min-h-screen bg-[#0b0d10] text-zinc-50">
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#0b0d10]/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.06]">
              <Disc3 className={`h-[18px] w-[18px] text-zinc-100 ${playing ? "animate-[spin_5s_linear_infinite]" : ""}`} />
            </div>
            <div className="leading-none">
              <p className="text-[15px] font-bold tracking-wide">MashupVault</p>
              <p className="mt-1 text-[9px] font-medium uppercase tracking-[0.24em] text-zinc-500">DJ hook radio · no ads</p>
            </div>
          </div>

          <nav className="hidden items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] p-1 md:flex">
            {([
              [<Compass key="i" className="h-3.5 w-3.5" />, "Discover", "discover"],
              [<Music2 key="i" className="h-3.5 w-3.5" />, "Mashups", "mashups"],
              [<Library key="i" className="h-3.5 w-3.5" />, `Library${liked.size ? ` (${liked.size})` : ""}`, "library"],
            ] as [React.ReactNode, string, Tab][]).map(([, label, id]) => (
              <button key={id} onClick={() => switchTab(id)}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${tab === id ? "bg-white/[0.1] text-white" : "text-zinc-400 hover:text-zinc-100"}`}>
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5">
            <Lock className="h-3.5 w-3.5 text-zinc-400" />
            <div className="leading-tight">
              <p className="text-[11px] font-semibold text-zinc-200">No login needed</p>
              <p className="text-[9px] text-zinc-500">Guest mode</p>
            </div>
          </div>
        </div>
        <div className="flex gap-1 px-4 pb-2 md:hidden">
          {(["discover", "mashups", "library"] as Tab[]).map((t) => (
            <button key={t} onClick={() => switchTab(t)} className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold capitalize ${tab === t ? "bg-white/[0.1] text-white" : "text-zinc-400 bg-white/[0.03]"}`}>{t}</button>
          ))}
        </div>
      </header>

      <AnimatePresence>
        {notice && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="fixed left-1/2 top-[74px] z-50 w-[92vw] max-w-xl -translate-x-1/2 text-center">
            <p className="rounded-full border border-white/15 bg-[#17191d]/95 px-4 py-2 text-xs font-medium text-zinc-100 shadow-xl backdrop-blur">{notice}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="mx-auto grid max-w-[1440px] gap-5 px-4 py-5 sm:px-6 lg:grid-cols-2 lg:py-7">

        {/* ═══ LEFT · MIX BUILDER ════════════════════════════════════════ */}
        <section className="space-y-4">
          {!catalogReady && (
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-xs font-medium text-zinc-400">
              Loading the song library…
            </div>
          )}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
              <Zap className="h-3.5 w-3.5 text-zinc-400" /> Occasion DJ sets
            </p>
            <div className="mv-scroll flex gap-2 overflow-x-auto pb-1">
              {OCCASION_PRESETS.map((p) => {
                const Icon = PRESET_ICONS[p.id] ?? Sparkles;
                const active = launched && moods.join() === p.moods.join();
                return (
                  <button key={p.id} onClick={() => applyPreset(p)}
                    className={`w-[138px] shrink-0 rounded-xl border p-3 text-left transition ${active ? chipOn : `${cardCls} hover:border-white/20`}`}>
                    <Icon className="h-5 w-5 text-zinc-300" />
                    <p className="mt-2 text-xs font-semibold leading-tight text-zinc-100">{p.label}</p>
                    <p className="mt-0.5 text-[10px] leading-tight text-zinc-500">{p.sub}</p>
                    <p className="mt-2.5 flex items-center gap-1 text-[10px] font-semibold text-zinc-300"><Play className="h-3 w-3 fill-zinc-300" /> Launch mix</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`${cardCls} p-5 sm:p-6`}>
            <div className="mb-6">
              <div className="flex items-center justify-between">
                {stepMeta.map((s, i) => (
                  <button key={s.n} onClick={() => s.n < step && setStep(s.n)} disabled={s.n > step}
                    className={`flex items-center gap-2 text-left ${s.n > step ? "cursor-default opacity-40" : ""}`}>
                    <span className={`flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-bold transition ${
                      step > s.n ? "border-white bg-white text-black" : step === s.n ? "border-zinc-300 bg-white/[0.08] text-zinc-100" : "border-white/15 bg-white/[0.03] text-zinc-500"}`}>
                      {step > s.n ? <Check className="h-3 w-3" /> : s.n}
                    </span>
                    <span className={`hidden text-xs font-semibold sm:block ${step === s.n ? "text-zinc-50" : "text-zinc-500"}`}>{s.label}</span>
                    {i < 2 && <span className={`mx-2 h-px w-6 sm:w-10 ${step > s.n ? "bg-zinc-300" : "bg-white/10"}`} />}
                  </button>
                ))}
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[0.07]">
                <motion.div className="h-full rounded-full bg-zinc-200"
                  animate={{ width: `${step * 33.33}%` }} transition={{ type: "spring", stiffness: 90, damping: 20 }} />
              </div>
            </div>

            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div key="s1" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28 }}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-zinc-100">01 · Languages</h2>
                      <p className="mt-1 text-xs text-zinc-500">Select one or more. Hindi, Nepali and English are the headliners.</p>
                    </div>
                    <button onClick={() => setLanguages(LANGUAGES.map((l) => l.name))}
                      className="shrink-0 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-zinc-200 transition hover:bg-white/[0.09]">
                      Select all
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    {LANGUAGES.map((l) => {
                      const on = languages.includes(l.name);
                      const primary = ["Hindi", "Nepali", "English"].includes(l.name);
                      return (
                        <button key={l.name} onClick={() => setLanguages((p) => toggleInList(p, l.name))}
                          className={`flex items-center gap-2.5 rounded-xl border px-3 py-3 text-left transition ${on ? chipOn : chipOff}`}>
                          <span className={`flex h-8 w-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold ${on ? "bg-white text-black" : "bg-white/[0.07] text-zinc-300"}`}>{l.code}</span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5 text-[13px] font-semibold text-zinc-100">{l.name}
                              {primary && <span className="rounded bg-white/[0.1] px-1 text-[8px] font-bold tracking-wide text-zinc-300">POPULAR</span>}
                            </span>
                            <span className="block truncate text-[10px] text-zinc-500">{l.native} · {ALL_SONGS.filter((s) => s.language === l.name).length} songs</span>
                          </span>
                          {on && <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white"><Check className="h-3 w-3 text-black" /></span>}
                        </button>
                      );
                    })}
                  </div>

                  <p className="mt-4 text-xs text-zinc-500">
                    <span className="font-semibold text-zinc-200">{filteredCount} songs</span> match your selection so far.
                  </p>
                  <button disabled={!languages.length} onClick={() => setStep(2)}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40">
                    Continue <ChevronRight className="h-4 w-4" />
                  </button>
                  {!languages.length && <p className="mt-2 text-center text-[11px] text-zinc-400">Select at least one language to continue.</p>}
                </motion.div>
              )}

              {step === 2 && (
                <motion.div key="s2" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28 }}>
                  <h2 className="text-sm font-bold text-zinc-100">02 · Mood & occasion</h2>
                  <p className="mt-1 text-xs text-zinc-500">Select one or more. The DJ rebuilds the queue and transitions around them.</p>
                  <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {MOODS.map((m) => {
                      const Icon = MOOD_ICONS[m.id];
                      const on = moods.includes(m.id);
                      return (
                        <button key={m.id} onClick={() => setMoods((p) => toggleInList(p, m.id))}
                          className={`rounded-xl border p-3 text-left transition ${on ? chipOn : chipOff}`}>
                          <Icon className={`h-5 w-5 ${on ? "text-zinc-100" : "text-zinc-400"}`} />
                          <p className="mt-2 text-xs font-semibold leading-tight text-zinc-100">{m.label}</p>
                          <p className="mt-0.5 text-[10px] leading-tight text-zinc-500">{m.sub}</p>
                          {on && <span className="mt-2 inline-flex items-center gap-1 text-[9px] font-bold tracking-wide text-zinc-300"><Check className="h-3 w-3" /> IN MIX</span>}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-5 flex gap-2.5">
                    <button onClick={() => setStep(1)} className="flex items-center gap-1 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.09]">
                      <ChevronLeft className="h-4 w-4" /> Back
                    </button>
                    <button onClick={() => setStep(3)} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white py-3 text-sm font-semibold text-black transition hover:bg-zinc-200">
                      Continue <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                  {!moods.length && <p className="mt-2 text-center text-[11px] text-zinc-500">No mood selected — the DJ will use the full library.</p>}
                </motion.div>
              )}

              {step === 3 && (
                <motion.div key="s3" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28 }}>
                  <h2 className="text-sm font-bold text-zinc-100">03 · Energy</h2>
                  <p className="mt-1 text-xs text-zinc-500">Calm hooks at the low end, high-energy transitions at the top.</p>

                  <div className="mt-5 flex items-end justify-between">
                    <span className="text-xs font-medium text-zinc-400">Low<span className="block text-[10px] text-zinc-600">Chill / slow</span></span>
                    <span className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-zinc-100">{energy}% · {energyLabel(energy).split("·")[1]?.trim() ?? ""}</span>
                    <span className="text-right text-xs font-medium text-zinc-400">High<span className="block text-[10px] text-zinc-600">Bass-boosted</span></span>
                  </div>
                  <input type="range" min={0} max={100} value={energy} style={fill(energy)} onChange={(e) => setEnergy(+e.target.value)}
                    className="mv-range mt-3 w-full" aria-label="Energy level" />
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {([["Low", 22], ["Medium", 55], ["High", 88]] as [string, number][]).map(([label, v]) => (
                      <button key={label} onClick={() => setEnergy(v)}
                        className={`rounded-lg border py-2 text-xs font-semibold transition ${Math.abs(energy - v) < 8 ? "border-zinc-300 bg-white/[0.08] text-zinc-50" : "border-white/[0.09] bg-white/[0.02] text-zinc-400 hover:border-white/20"}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-center text-[11px] text-zinc-500">{energyLabel(energy)}</p>

                  <button onClick={() => setViralOnly((v) => !v)} className="mt-5 flex w-full items-center justify-between rounded-xl border border-white/[0.09] bg-white/[0.02] px-4 py-3 text-left transition hover:border-white/20">
                    <span>
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-100"><Flame className="h-3.5 w-3.5 text-zinc-400" /> Viral hits only</span>
                      <span className="mt-0.5 block text-[10px] text-zinc-500">{viralOnly ? "Only the biggest trending songs" : `All ${catalogCount.toLocaleString()} real songs unlocked`}</span>
                    </span>
                    <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${viralOnly ? "bg-white" : "bg-white/15"}`}>
                      <span className={`absolute top-0.5 h-5 w-5 rounded-full transition-all ${viralOnly ? "left-[22px] bg-zinc-900" : "left-0.5 bg-zinc-300"}`} />
                    </span>
                  </button>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {languages.map((l) => <span key={l} className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[10px] font-semibold text-zinc-300">{l}</span>)}
                    {moods.map((m) => <span key={m} className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[10px] font-semibold text-zinc-300">{MOODS.find((x) => x.id === m)?.label}</span>)}
                    <span className="rounded-full border border-white/12 px-2.5 py-1 text-[10px] font-semibold text-zinc-200">{filteredCount} songs match</span>
                  </div>

                  <div className="mt-5 flex gap-2.5">
                    <button onClick={() => setStep(2)} className="flex items-center gap-1 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.09]">
                      <ChevronLeft className="h-4 w-4" /> Back
                    </button>
                    <button onClick={() => launchMix()} disabled={!catalogReady}
                      className="flex flex-1 flex-col items-center rounded-xl bg-white py-3 text-black transition hover:bg-zinc-200 disabled:cursor-wait disabled:opacity-60">
                      <span className="flex items-center gap-2 text-sm font-bold tracking-wide"><Shuffle className="h-4 w-4" /> Shuffle & launch mix</span>
                      <span className="mt-0.5 text-[10px] font-medium text-zinc-600">{catalogReady ? "30s main-hook clips · beat-matched blends · no ads" : "Loading song library…"}</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            {[
              [`${catalogCount.toLocaleString()} songs`, "8 languages"],
              ["30s hooks", "Main part only"],
              ["0 ads", "No video breaks"],
            ].map(([big, small]) => (
              <div key={big} className={`${cardCls} p-3`}>
                <p className="text-sm font-bold text-zinc-100">{big}</p>
                <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-zinc-500">{small}</p>
              </div>
            ))}
          </div>
          <p className="px-1 text-[11px] leading-relaxed text-zinc-600">
            Every track plays its official ~30-second main-hook preview with beat-matched DJ transitions.
            Full-song links to YouTube, TikTok sounds and Apple Music are under Now Playing.
            Shortcuts: <b className="text-zinc-400">Space</b> play/pause · <b className="text-zinc-400">← →</b> prev/next hook.
          </p>
        </section>

        {/* ═══ RIGHT · PLAYER ════════════════════════════════════════════ */}
        <section id="player" className="scroll-mt-24 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-semibold tracking-widest text-zinc-200">
              <Radio className="h-3.5 w-3.5 text-zinc-400" /> {catalogReady ? `LIVE · ${catalogCount.toLocaleString()} REAL SONGS` : "LOADING SONGS…"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-medium text-zinc-400">
              {filteredCount} match your selection
            </span>
            <button onClick={() => setQueueOpen((v) => !v)}
              className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-semibold text-zinc-200 transition hover:bg-white/[0.09]">
              <ListMusic className="h-3.5 w-3.5 text-zinc-400" /> {queueOpen ? "Hide queue" : "Up-next queue"}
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

          {/* Deck / mixer */}
          <div className={`${cardCls} p-4 transition-colors sm:p-5 ${isBlending ? "border-zinc-400/40" : ""}`}>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              {[0, 1].map((d) => (
                <span key={d}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold tracking-widest transition ${
                    activeDeckUi === d
                      ? `border-zinc-200 bg-white/[0.08] text-zinc-50 ${isBlending ? "mv-deckblink" : ""}`
                      : "border-white/[0.08] bg-white/[0.02] text-zinc-500"}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${activeDeckUi === d ? "bg-white" : "bg-zinc-600"}`} />
                  DECK {d === 0 ? "A" : "B"}
                </span>
              ))}
              <span className="ml-auto flex items-baseline gap-2 font-mono">
                {isBlending ? (
                  <span className="mv-deckblink text-[11px] font-bold tracking-widest text-zinc-100">BLENDING…</span>
                ) : (
                  <>
                    <span className="text-[9px] font-semibold tracking-widest text-zinc-500">NEXT HOOK IN</span>
                    <span className="text-lg font-bold tabular-nums text-zinc-50">{formatTime(nextIn)}</span>
                  </>
                )}
              </span>
            </div>

            <Waveform key={currentSong.id} seed={currentSong.seed} progress={progress} playing={playing} onSeek={handleSeek} />
            <div className="mt-1 flex items-center justify-between text-xs tabular-nums text-zinc-400">
              <span>{formatTime(currentTime)} <span className="text-zinc-600">/ {formatTime(effClip)} hook</span></span>
              <span className="hidden text-zinc-600 sm:block">drag to seek · full song {formatTime(currentSong.duration)}</span>
              <span>-{formatTime(nextIn)} <span className="text-zinc-600">to blend</span></span>
            </div>

            <div className="mt-4 flex items-center justify-center gap-3 sm:gap-4">
              <button onClick={() => setShuffleOn((v) => !v)} title="Shuffle mode"
                className={`rounded-full p-2 transition ${shuffleOn ? "text-zinc-100" : "text-zinc-500 hover:text-zinc-200"}`}>
                <Shuffle className="h-[18px] w-[18px]" />
              </button>
              <button onClick={() => { setCurrentTime(0); dj.seekTo(0); }} title="CUE — restart hook"
                className="rounded-md border border-white/15 bg-white/[0.04] px-2.5 py-1.5 font-mono text-[10px] font-bold tracking-widest text-zinc-200 transition hover:bg-white/[0.09]">
                CUE
              </button>
              <button onClick={prevTrack} title="Previous hook (←)" className="rounded-full p-2 text-zinc-200 transition hover:bg-white/[0.08]">
                <SkipBack className="h-6 w-6 fill-current" />
              </button>
              <button onClick={togglePlay} title={playing ? "Pause (Space)" : "Play (Space)"}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-black transition hover:bg-zinc-200">
                {playing ? <Pause className="h-5 w-5 fill-black" /> : <Play className="ml-0.5 h-5 w-5 fill-black" />}
              </button>
              <button onClick={() => nextTrack(false)} title="Next hook (→)" className="rounded-full p-2 text-zinc-200 transition hover:bg-white/[0.08]">
                <SkipForward className="h-6 w-6 fill-current" />
              </button>
              <button onClick={() => { setCurrentTime(0); dj.seekTo(0); }} title="Replay hook" className="rounded-full p-2 text-zinc-500 transition hover:text-zinc-200">
                <RotateCcw className="h-[18px] w-[18px]" />
              </button>
              <button onClick={() => setRepeat((v) => !v)} title="Repeat queue"
                className={`rounded-full p-2 transition ${repeat ? "text-zinc-100" : "text-zinc-500 hover:text-zinc-200"}`}>
                <Repeat className="h-[18px] w-[18px]" />
              </button>
            </div>

            <div className="mt-5 grid gap-4 border-t border-white/[0.07] pt-4 sm:grid-cols-3">
              <div>
                <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
                  <span className="flex items-center gap-1"><Volume2 className="h-3.5 w-3.5 text-zinc-500" /> Volume</span><span className="tabular-nums">{volume}%</span>
                </div>
                <input type="range" min={0} max={100} value={volume} style={fill(volume)} aria-label="Volume"
                  onChange={(e) => { const v = +e.target.value; setVolume(v); dj.setVolume(v / 100); }}
                  className="mv-range mv-range-sm mt-2 w-full" />
                <button onClick={() => { const v = volume === 0 ? 80 : 0; setVolume(v); dj.setVolume(v / 100); }} className="mt-1 text-[10px] font-medium text-zinc-500 transition hover:text-zinc-200">
                  {volume === 0 ? <span className="flex items-center gap-1"><Volume2 className="h-3 w-3" /> Unmute</span> : <span className="flex items-center gap-1"><VolumeX className="h-3 w-3" /> Mute</span>}
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
                  <span>Max hook</span><span className="tabular-nums">{clipSecs}s</span>
                </div>
                <input type="range" min={10} max={30} step={5} value={clipSecs} style={fill(((clipSecs - 10) / 20) * 100)} aria-label="Hook length in seconds"
                  onChange={(e) => setClipSecs(+e.target.value)}
                  className="mv-range mv-range-sm mt-2 w-full" />
                <p className="mt-1 text-[10px] text-zinc-600">Per-song hooks run 19–30s, up to this cap</p>
              </div>

              <div className="flex flex-col items-stretch gap-2">
                <button onClick={() => setCrossfade((v) => !v)}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-[11px] font-semibold transition ${crossfade ? "border-white/25 bg-white/[0.07] text-zinc-50" : "border-white/[0.09] bg-white/[0.02] text-zinc-500"}`}>
                  Beat-match DJ
                  <span className={`relative h-5 w-9 rounded-full ${crossfade ? "bg-white" : "bg-white/15"}`}>
                    <span className={`absolute top-0.5 h-4 w-4 rounded-full transition-all ${crossfade ? "left-[18px] bg-zinc-900" : "left-0.5 bg-zinc-300"}`} />
                  </span>
                </button>
                <button onClick={() => { const v = !beatFill; setBeatFill(v); dj.setBeatFill(v); }}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-[11px] font-semibold transition ${beatFill ? "border-white/25 bg-white/[0.07] text-zinc-50" : "border-white/[0.09] bg-white/[0.02] text-zinc-500"}`}>
                  Transition beat fill
                  <span className={`relative h-5 w-9 rounded-full ${beatFill ? "bg-white" : "bg-white/15"}`}>
                    <span className={`absolute top-0.5 h-4 w-4 rounded-full transition-all ${beatFill ? "left-[18px] bg-zinc-900" : "left-0.5 bg-zinc-300"}`} />
                  </span>
                </button>
                <button onClick={reshuffleQueue}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-2 text-[11px] font-semibold tracking-wide text-zinc-100 transition hover:bg-white/[0.09]">
                  <Shuffle className="h-3.5 w-3.5" /> Reshuffle queue
                </button>
              </div>
            </div>

            {/* Sound shaping */}
            <div className="mt-4 border-t border-white/[0.07] pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-zinc-300">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-500" /> SOUND
                </span>
                <span className="rounded bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-zinc-400">{eqPreset}</span>
                <div className="ml-auto flex flex-wrap gap-1.5">
                  {Object.keys(EQ_PRESETS).map((name) => (
                    <button key={name} onClick={() => pushEQ(EQ_PRESETS[name], name)}
                      className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold transition ${eqPreset === name ? "border-white bg-white text-black" : "border-white/12 bg-white/[0.03] text-zinc-400 hover:text-zinc-100"}`}>
                      {name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-4">
                {([
                  ["Bass", "bass"],
                  ["Mid", "mid"],
                  ["Treble", "treble"],
                ] as [string, keyof EqValues][]).map(([label, key]) => (
                  <div key={key}>
                    <div className="flex items-center justify-between text-[10px] font-medium text-zinc-500">
                      <span>{label}</span>
                      <span className="tabular-nums text-zinc-400">{eq[key] > 0 ? `+${eq[key]}` : eq[key]} dB</span>
                    </div>
                    <input type="range" min={-6} max={6} step={1} value={eq[key]}
                      style={fill(((eq[key] + 6) / 12) * 100)}
                      aria-label={`${label} EQ`}
                      onChange={(e) => pushEQ({ ...eq, [key]: +e.target.value })}
                      className="mv-range mv-range-sm mt-1.5 w-full" />
                  </div>
                ))}
              </div>
            </div>

            <p className="mt-3 text-center font-mono text-[10px] tracking-wide text-zinc-600">
              {crossfade ? `BEAT-MATCH ON · TEMPO SYNC + BASS SWAP${beatFill ? " + DRUM FILL" : ""} · HOOKS 19–30s/Song` : "BEAT-MATCH OFF · HARD CUTS"}
              {" "}· TRACK {currentIndex + 1}/{queue.length} · {currentSong.bpm} BPM
            </p>
          </div>
        </section>
      </main>

      {launched && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#101214]/95 px-4 py-2.5 backdrop-blur lg:hidden">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={artworkFor(currentSong, 100)} alt="" className="h-10 w-10 shrink-0 rounded-md object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">{currentSong.title}</p>
              <p className="text-[10px] tabular-nums text-zinc-500">{formatTime(currentTime)} / {formatTime(effClip)} hook · next in {formatTime(nextIn)}</p>
            </div>
            <button onClick={prevTrack} className="p-1.5 text-zinc-300"><SkipBack className="h-5 w-5 fill-current" /></button>
            <button onClick={togglePlay} className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black">
              {playing ? <Pause className="h-4 w-4 fill-black" /> : <Play className="ml-0.5 h-4 w-4 fill-black" />}
            </button>
            <button onClick={() => nextTrack(false)} className="p-1.5 text-zinc-300"><SkipForward className="h-5 w-5 fill-current" /></button>
          </div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-zinc-200 transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
      )}
      <div className="h-16 lg:hidden" />
    </div>
  );
}
