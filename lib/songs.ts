// ─── MashupVault REAL catalog (2597 songs) ───────────────────────────────────
// Every song is a real, charting track. Playback uses the song's official
// ~30-second preview stream (Apple iTunes previewUrl, which starts at the
// song's main hook/chorus) — real audio of the main part, no ads, no video.
// Full-song length/artwork/artist come from the same iTunes record.
// `youtubeId` is kept where the official video was verified, otherwise the
// "Full song on YouTube" button uses a YouTube search for the exact track.
//
// To add a song: find its iTunes preview URL (search the track on
// music.apple.com — previews look like …mzstatic.com/…m4a) plus its language,
// moods and energy, and append one row below.

export type Language =
  | "Hindi" | "Nepali" | "English" | "Punjabi"
  | "Bhojpuri" | "Tamil" | "Korean" | "Spanish";

export type MoodId =
  | "dj" | "alone" | "romantic" | "party" | "chill" | "sad" | "workout"
  | "wedding" | "birthday" | "travel" | "festival" | "study" | "rap";

export interface Song {
  id: string;
  youtubeId: string; // "" when no verified official video id
  title: string; // real song title (from iTunes)
  artists: string; // real artist(s) (from iTunes)
  channel: string; // releasing artist/channel label
  language: Language;
  moods: MoodId[];
  mood: MoodId;
  bpm: number;
  energy: number; // 1–100
  duration: number; // full song length, seconds
  previewSec: number; // playable preview length (~30s main hook)
  previewUrl: string; // official 30s preview audio stream
  artwork: string; // real album artwork (600px, resize via artworkFor)
  appleUrl: string; // open track on Apple Music
  viralScore: number; // 0–100
  views: string; // real YouTube views where sourced, else ""
  seed: number;
  hue: number;
}

export const LANGUAGES: { name: Language; code: string; native: string }[] = [
  { name: "Hindi", code: "HA", native: "हिन्दी" },
  { name: "Nepali", code: "NE", native: "नेपाली" },
  { name: "English", code: "EN", native: "English" },
  { name: "Punjabi", code: "PA", native: "ਪੰਜਾਬੀ" },
  { name: "Bhojpuri", code: "BH", native: "भोजपुरी" },
  { name: "Tamil", code: "TA", native: "தமிழ்" },
  { name: "Korean", code: "KO", native: "한국어" },
  { name: "Spanish", code: "ES", native: "Español" },
];

export const MOODS: { id: MoodId; label: string; sub: string }[] = [
  { id: "dj", label: "DJ / Club", sub: "Bass drops & EDM" },
  { id: "alone", label: "Alone / Late Night", sub: "2 AM feels" },
  { id: "romantic", label: "Romantic", sub: "Love songs" },
  { id: "party", label: "Party / Hype", sub: "Full-volume energy" },
  { id: "chill", label: "Chill / Lo-Fi", sub: "Slow & soft" },
  { id: "sad", label: "Sad / Heartbreak", sub: "Cry-it-out" },
  { id: "workout", label: "Workout / Gym", sub: "Beast mode" },
  { id: "wedding", label: "Wedding / Shaadi", sub: "Marriage DJ set" },
  { id: "birthday", label: "Birthday Bash", sub: "Cake & confetti" },
  { id: "travel", label: "Travel / Road Trip", sub: "Highway sing-along" },
  { id: "festival", label: "Festival", sub: "Holi · Diwali · Dashain" },
  { id: "study", label: "Study / Focus", sub: "Calm concentration" },
  { id: "rap", label: "Rap / Hip-Hop", sub: "Rappers & trap" },
];

export interface OccasionPreset {
  id: string; label: string; sub: string;
  languages: Language[]; moods: MoodId[]; energy: number; viralOnly: boolean;
}
export const OCCASION_PRESETS: OccasionPreset[] = [
  { id: "shaadi", label: "Wedding / Shaadi", sub: "Marriage DJ night", languages: ["Hindi", "Punjabi", "Nepali"], moods: ["wedding", "party", "romantic"], energy: 80, viralOnly: false },
  { id: "birthday", label: "Birthday Bash", sub: "Party anthems", languages: ["Hindi", "English", "Nepali"], moods: ["birthday", "party"], energy: 88, viralOnly: true },
  { id: "roadtrip", label: "Road Trip", sub: "Highway sing-along", languages: ["Hindi", "English", "Nepali"], moods: ["travel", "chill"], energy: 62, viralOnly: false },
  { id: "festival", label: "Festival Mode", sub: "Holi · Diwali · Dashain", languages: ["Hindi", "Nepali", "Punjabi", "Bhojpuri", "Tamil"], moods: ["festival", "dj", "party"], energy: 92, viralOnly: false },
  { id: "gym", label: "Gym Beast", sub: "Workout hype", languages: ["English", "Hindi", "Punjabi"], moods: ["workout", "dj"], energy: 95, viralOnly: false },
  { id: "latenight", label: "Late Night Drive", sub: "Alone at 2 AM", languages: ["Hindi", "Nepali", "English"], moods: ["alone", "chill", "sad"], energy: 28, viralOnly: false },
  { id: "romantic", label: "Romantic Dinner", sub: "Slow love blends", languages: ["Hindi", "Nepali", "English"], moods: ["romantic"], energy: 38, viralOnly: true },
  { id: "study", label: "Study Focus", sub: "Deep-focus calm", languages: ["English", "Hindi", "Nepali"], moods: ["study", "chill"], energy: 24, viralOnly: false },
  { id: "club", label: "Club Night", sub: "DJ / EDM drops", languages: ["English", "Hindi", "Korean"], moods: ["dj", "party"], energy: 90, viralOnly: true },
  { id: "heartbreak", label: "Heartbreak", sub: "Sad-song therapy", languages: ["Hindi", "Nepali", "English"], moods: ["sad", "alone"], energy: 26, viralOnly: false },
  { id: "rapcypher", label: "Rap Cypher", sub: "All the rappers", languages: ["English", "Hindi", "Punjabi", "Korean", "Spanish"], moods: ["rap"], energy: 90, viralOnly: false },
];

// Catalog data lives in /catalog.json and loads after first paint, so the
// initial JS bundle stays small and the page becomes interactive fast.
export let ALL_SONGS: Song[] = [];
let catalogPromise: Promise<Song[]> | null = null;
/** Per-mood hook-length ranges (seconds) — varied per song, never a fixed 30. */
const HOOK_RANGES: Record<string, [number, number]> = {
  dj: [20, 26], party: [21, 27], workout: [19, 25], festival: [24, 30],
  birthday: [22, 28], wedding: [25, 30], romantic: [26, 30], sad: [22, 28],
  alone: [23, 29], chill: [27, 30], study: [28, 30], travel: [25, 30], rap: [19, 26],
};

export function loadCatalog(): Promise<Song[]> {
  if (ALL_SONGS.length) return Promise.resolve(ALL_SONGS);
  if (!catalogPromise) {
    const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
    catalogPromise = fetch(`${base}/catalog.json`)
      .then((r) => {
        if (!r.ok) throw new Error("catalog load failed");
        return r.json() as Promise<unknown[][]>;
      })
      .then((rows) => {
        // Compact rows: [title, artists, language, mood, moodsCsv, bpm, energy,
        // duration, viralScore, previewUrlSuffix, artworkSuffix, youtubeId, views]
        ALL_SONGS = rows.map((r, i) => {
          const title = String(r[0]);
          const artists = String(r[1]);
          const mood = String(r[3]);
          const seed = 7919 * (i + 1) + 13;
          const range = HOOK_RANGES[mood] || [22, 30];
          const previewRaw = String(r[9]);
          const artworkRaw = String(r[10] || "");
          return {
            id: `real-${i + 1}`,
            title,
            artists,
            channel: artists,
            language: r[2] as Song["language"],
            mood: mood as Song["mood"],
            moods: String(r[4]).split(",").filter(Boolean) as Song["moods"],
            bpm: Number(r[5]),
            energy: Number(r[6]),
            duration: Number(r[7]),
            viralScore: Number(r[8]),
            previewUrl: previewRaw.startsWith("http") ? previewRaw : `https://audio-ssl.itunes.apple.com/${previewRaw}`,
            artwork: !artworkRaw ? "" : artworkRaw.startsWith("http") ? artworkRaw : `https://is1-ssl.mzstatic.com/image/thumb/${artworkRaw}`,
            appleUrl: `https://music.apple.com/search?term=${encodeURIComponent(`${title} ${artists}`)}`,
            youtubeId: String(r[11] || ""),
            views: String(r[12] || ""),
            previewSec: range[0] + (seed % (range[1] - range[0] + 1)),
            seed,
            hue: seed % 360,
          } satisfies Song;
        });
        return ALL_SONGS;
      });
  }
  return catalogPromise;
}
export const catalogSize = () => ALL_SONGS.length;

export const youtubeWatchUrl = (s: Song) =>
  s.youtubeId
    ? `https://www.youtube.com/watch?v=${s.youtubeId}`
    : `https://www.youtube.com/results?search_query=${encodeURIComponent(`${s.title} ${s.artists} official`)}`;
export const youtubeThumb = (s: Song, q: "default" | "mqdefault" | "hqdefault" = "hqdefault") =>
  s.youtubeId ? `https://i.ytimg.com/vi/${s.youtubeId}/${q}.jpg` : artworkFor(s, 600);
export function artworkFor(s: Song, size: 100 | 300 | 600 = 600): string {
  if (!s.artwork) return s.youtubeId ? `https://i.ytimg.com/vi/${s.youtubeId}/hqdefault.jpg` : "";
  return s.artwork.replace("600x600bb.jpg", `${size}x${size}bb.jpg`);
}
export const tiktokSearchUrl = (s: Song) =>
  `https://www.tiktok.com/search?q=${encodeURIComponent(`${s.title} ${s.artists.split(/[,&·]/)[0].trim()} sound`)}`;

// ─── Filtering + Fisher–Yates shuffle ───────────────────────────────────────
export interface FilterOpts {
  languages: Language[];
  moods: MoodId[];
  energy: number; // 0–100 target centre
  viralOnly: boolean;
}

export function filterSongs(opts: FilterOpts, songs: Song[] = ALL_SONGS): Song[] {
  let list = songs.filter((s) => {
    if (opts.languages.length && !opts.languages.includes(s.language)) return false;
    if (opts.moods.length && !s.moods.some((m) => opts.moods.includes(m))) return false;
    if (opts.viralOnly && s.viralScore < 90) return false;
    return true;
  });
  // Energy window around the target; relax step by step so a mix is never empty.
  const win = list.filter((s) => Math.abs(s.energy - opts.energy) <= 38);
  if (win.length >= 2) return win;
  const win2 = list.filter((s) => Math.abs(s.energy - opts.energy) <= 55);
  if (win2.length >= 2) return win2;
  if (list.length >= 1) return list;
  list = songs.filter((s) => !opts.languages.length || opts.languages.includes(s.language));
  return list.length ? list : songs;
}

export function fisherYates<T>(input: T[]): T[] {
  const arr = [...input];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Deterministic per-track waveform bars (seeded by song seed). */
export function waveformBars(seed: number, count = 72): number[] {
  let a = seed >>> 0 || 1;
  const rng = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
  const bars: number[] = [];
  let v = 0.5;
  for (let i = 0; i < count; i++) {
    v += (rng() - 0.5) * 0.55;
    v = Math.min(1, Math.max(0.12, v));
    const arch = 0.55 + 0.45 * Math.sin((i / count) * Math.PI);
    bars.push(Math.min(1, v * arch + 0.1));
  }
  return bars;
}

export function energyLabel(e: number): string {
  if (e < 34) return "Low · Chill / Slow";
  if (e < 67) return "Medium · Groove";
  return "High · Bass-Boosted / Fast";
}
