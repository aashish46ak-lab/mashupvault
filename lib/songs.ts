// ─── MashupVault REAL catalog ───────────────────────────────────────────────
// Every entry is a real, already-charting song streamed via its official
// YouTube embed (verified embeddable with YouTube's oEmbed endpoint when
// this catalog was built). Titles/artists are the real song names;
// `views` is only filled in where the figure was read from YouTube itself.
// Playback runs through lib/youtubeEngine.ts (YouTube IFrame API) — the app
// never rips or re-hosts audio, so nothing here breaks a platform's rules.
//
// To add a song: paste its YouTube video id (the `v=` in the watch URL)
// plus language / moods / energy. That's it — cover art & playback are automatic.

export type Language =
  | "Hindi" | "Nepali" | "English" | "Punjabi"
  | "Bhojpuri" | "Tamil" | "Korean" | "Spanish";

export type MoodId =
  | "dj" | "alone" | "romantic" | "party" | "chill" | "sad" | "workout"
  | "wedding" | "birthday" | "travel" | "festival" | "study";

export interface Song {
  id: string;
  youtubeId: string;
  title: string; // real song title
  artists: string; // real artist(s)
  channel: string; // YouTube channel that uploaded the official video
  language: Language;
  moods: MoodId[];
  mood: MoodId; // primary mood (drives filter highlights)
  bpm: number; // approximate tempo of the real track
  energy: number; // 1–100 editorial energy score
  duration: number; // seconds (the player replaces this with the live video length)
  viralScore: number; // 0–100 trend score
  views: string; // real YouTube views where sourced, else ""
  plays: string;
  seed: number;
  hue: number;
  suffix: string;
  source: "YouTube";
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
];

// ─── The real catalog ───────────────────────────────────────────────────────
// [youtubeId, title, artists, channel, language, primaryMood, moods, bpm, energy, durationSec, viralScore, viewsLabel]
type Row = [string, string, string, string, Language, MoodId, MoodId[], number, number, number, number, string];

const ROWS: Row[] = [
  // ── Hindi (12) ──
  ["BddP6PYo2gs", "Kesariya", "Arijit Singh · Pritam", "Sony Music India", "Hindi", "romantic", ["romantic", "wedding", "chill", "study"], 118, 52, 268, 97, ""],
  ["Umqb9KENgmk", "Tum Hi Ho", "Arijit Singh · Mithoon", "T-Series", "Hindi", "sad", ["sad", "romantic", "alone", "chill"], 95, 32, 295, 99, ""],
  ["gvyUuxdRdR4", "Raataan Lambiyan", "Jubin Nautiyal · Asees Kaur", "Sony Music India", "Hindi", "romantic", ["romantic", "wedding", "travel"], 110, 58, 279, 96, "979M+ views"],
  ["YxWlaYCA8MU", "Jhoome Jo Pathaan", "Arijit Singh · Vishal & Sheykhar", "YRF", "Hindi", "wedding", ["wedding", "festival", "party"], 116, 78, 209, 95, ""],
  ["jFGKJBPFdUA", "Apna Time Aayega", "Ranveer Singh · DIVINE · Dub Sharma", "Zee Music Company", "Hindi", "workout", ["workout", "dj"], 146, 88, 130, 93, "297M views"],
  ["VAdGW7QDJiU", "Chaleya", "Arijit Singh · Shilpa Rao · Anirudh", "T-Series", "Hindi", "romantic", ["romantic", "wedding", "travel"], 104, 60, 188, 96, "678M views"],
  ["LK7-_dgAVQE", "Tauba Tauba", "Karan Aujla", "Saregama Music", "Hindi", "party", ["party", "birthday", "wedding", "festival"], 122, 90, 222, 98, "610M views"],
  ["SAcpESN_Fk4", "Dil Diyan Gallan", "Atif Aslam · Vishal & Shekhar", "YRF", "Hindi", "romantic", ["romantic", "sad", "wedding", "study"], 90, 40, 185, 95, "856M views"],
  ["AEIVhBS6baE", "Gerua", "Arijit Singh · Antara Mitra · Pritam", "Sony Music India", "Hindi", "romantic", ["romantic", "wedding", "travel"], 98, 50, 287, 93, "699M views"],
  ["roz9sXFkTuE", "Aaj Ki Raat", "Sachin–Jigar · Madhubanti Bagchi · Divya Kumar", "Saregama Music", "Hindi", "dj", ["dj", "party", "festival", "birthday"], 124, 94, 182, 97, "1.09B views"],
  ["RLzC55ai0eo", "Heeriye", "Jasleen Royal ft. Arijit Singh", "Jasleen Royal", "Hindi", "romantic", ["romantic", "chill", "wedding", "study"], 92, 46, 199, 94, "521M views"],
  ["huxhqphtDrM", "Besharam Rang", "Shilpa Rao · Vishal & Sheykhar", "YRF", "Hindi", "party", ["party", "dj", "festival"], 118, 86, 214, 94, ""],

  // ── Nepali (5) ──
  ["VwIWfvW3SD8", "Kutu Ma Kutu Supari Danaa", "Rajan Raj Shiwakoti · Melina Rai", "HighlightsNepal", "Nepali", "festival", ["festival", "party", "wedding", "birthday"], 112, 84, 354, 98, "245M views"],
  ["Bw1IqmDRXQo", "Phool Ko Thunga", "Tara Devi · Natikaji", "Music Nepal", "Nepali", "chill", ["chill", "romantic", "alone", "study"], 84, 36, 252, 90, ""],
  ["k6KNXqJnPkE", "Laija Maya (Poko Parera) — Lappan Chhappan", "Nischal Basnet", "Highlights Music", "Nepali", "party", ["party", "travel", "festival"], 120, 80, 249, 92, ""],
  ["0kD4MqSHrJE", "Udhreko Choli", "Indira Joshi · Nischal Basnet (Loot)", "HiTechEntertainment", "Nepali", "festival", ["festival", "party", "dj"], 126, 88, 240, 93, ""],
  ["m3jrHIBlD2k", "Siriri Batasai Chalyo Lai Lai", "Thupten Bhutiya", "Thupden Bhutiya - Topic", "Nepali", "chill", ["chill", "travel", "romantic", "alone"], 88, 42, 313, 89, ""],

  // ── English (18) ──
  ["4NRXx6U8ABQ", "Blinding Lights", "The Weeknd", "TheWeekndVEVO", "English", "dj", ["dj", "workout", "party"], 171, 95, 200, 99, "1B+ views"],
  ["34Na4j8AVgA", "Starboy", "The Weeknd ft. Daft Punk", "TheWeekndVEVO", "English", "dj", ["dj", "workout", "party"], 116, 90, 230, 97, ""],
  ["JGwWNGJdvx8", "Shape of You", "Ed Sheeran", "Ed Sheeran", "English", "wedding", ["wedding", "party", "romantic", "birthday"], 96, 72, 233, 97, ""],
  ["H5v3kku4y6Q", "As It Was", "Harry Styles", "HarryStylesVEVO", "English", "alone", ["alone", "chill", "travel", "study"], 174, 55, 157, 94, ""],
  ["b1kbLwvqugk", "Anti-Hero", "Taylor Swift", "Taylor Swift", "English", "sad", ["sad", "alone"], 112, 48, 200, 93, ""],
  ["G7KNmW9a75Y", "Flowers", "Miley Cyrus", "MileyCyrusVEVO", "English", "alone", ["alone", "party", "workout"], 118, 66, 202, 96, "1.3B views"],
  ["2Vv-BfVoq4g", "Perfect", "Ed Sheeran", "Ed Sheeran", "English", "wedding", ["wedding", "romantic", "study"], 95, 44, 263, 95, ""],
  ["hT_nvWreIhg", "Counting Stars", "OneRepublic", "OneRepublicVEVO", "English", "workout", ["workout", "travel", "party"], 122, 74, 257, 92, ""],
  ["IcrbM1l_BoI", "Wake Me Up", "Avicii", "AviciiOfficialVEVO", "English", "workout", ["workout", "travel", "dj"], 126, 80, 272, 94, ""],
  ["XXYlFuWEuKI", "Save Your Tears", "The Weeknd", "TheWeekndVEVO", "English", "sad", ["sad", "alone", "chill"], 118, 58, 215, 93, ""],
  ["r7qovpFAGrQ", "Old Town Road", "Lil Nas X ft. Billy Ray Cyrus", "LilNasXVEVO", "English", "party", ["party", "travel", "birthday"], 136, 82, 113, 92, ""],
  ["aJOTlE1K90k", "Girls Like You", "Maroon 5 ft. Cardi B", "Maroon5VEVO", "English", "party", ["party", "birthday", "wedding"], 125, 78, 251, 93, ""],
  ["hLQl3WQQoQ0", "Someone Like You", "Adele", "Adele", "English", "sad", ["sad", "alone", "chill"], 68, 34, 285, 94, ""],
  ["YQHsXMglC9A", "Hello", "Adele", "Adele", "English", "sad", ["sad", "alone"], 112, 46, 295, 95, ""],
  ["nfWlot6h_JM", "Shake It Off", "Taylor Swift", "Taylor Swift", "English", "birthday", ["birthday", "party", "workout"], 160, 84, 219, 93, ""],
  ["e-ORhEE9VVg", "Blank Space", "Taylor Swift", "Taylor Swift", "English", "party", ["party", "dj"], 96, 70, 231, 92, ""],
  ["OPf0YbXqDm0", "Uptown Funk", "Mark Ronson ft. Bruno Mars", "MarkRonsonVEVO", "English", "party", ["party", "birthday", "wedding", "dj"], 115, 92, 270, 98, "5.9B views"],
  ["TUVcZfQe-Kw", "Levitating", "Dua Lipa ft. DaBaby", "Dua Lipa", "English", "dj", ["dj", "party", "workout"], 103, 86, 203, 96, "1.1B views"],

  // ── Punjabi (3) ──
  ["VNs_cCtdbPc", "Brown Munde", "AP Dhillon · Gurinder Gill · Shinda Kahlon", "APDHILLON", "Punjabi", "dj", ["dj", "workout", "party"], 140, 92, 196, 95, ""],
  ["5Eqb_-j3FDA", "Pasoori", "Ali Sethi · Shae Gill (Coke Studio 14)", "Coke Studio Pakistan", "Punjabi", "festival", ["festival", "party", "wedding", "travel"], 118, 76, 276, 98, "1B+ views"],
  ["vX2cDW8LUWk", "Excuses", "AP Dhillon · Gurinder Gill · Intense", "Intense", "Punjabi", "alone", ["alone", "chill"], 128, 62, 176, 93, "584M views"],

  // ── Tamil (2) ──
  ["9nRvqemGydw", "Arabic Kuthu — Halamithi Habibo", "Anirudh Ravichander · Jonita Gandhi", "Anirudh Ravichander", "Tamil", "festival", ["festival", "dj", "party"], 132, 95, 282, 96, "842M views"],
  ["x6Q7c9RyMzk", "Rowdy Baby", "Dhanush · Dhee · Yuvan Shankar Raja", "Wunderbar Films", "Tamil", "festival", ["festival", "party", "dj"], 118, 90, 284, 94, "1.7B views"],

  // ── Korean (3) ──
  ["9bZkp7q19f0", "Gangnam Style", "PSY", "officialpsy", "Korean", "party", ["party", "birthday", "festival"], 132, 90, 219, 96, ""],
  ["gdZLi9oWNZg", "Dynamite", "BTS", "HYBE LABELS", "Korean", "party", ["party", "birthday", "workout", "dj"], 114, 88, 199, 97, ""],
  ["ekr2nIex040", "APT.", "ROSÉ & Bruno Mars", "ROSÉ", "Korean", "party", ["party", "birthday", "dj"], 149, 91, 173, 98, "2.7B views"],

  // ── Spanish (3) ──
  ["kJQP7kiw5Fk", "Despacito", "Luis Fonsi ft. Daddy Yankee", "LuisFonsiVEVO", "Spanish", "wedding", ["wedding", "party", "travel"], 89, 68, 282, 97, ""],
  ["NUsoVlDFqZg", "Bailando", "Enrique Iglesias ft. Descemer Bueno, Gente De Zona", "EnriqueIglesiasVEVO", "Spanish", "dj", ["dj", "party", "wedding"], 132, 84, 260, 93, ""],
  ["CCF1_jI8Prk", "Gasolina", "Daddy Yankee", "Daddy Yankee", "Spanish", "dj", ["dj", "workout", "party"], 122, 90, 254, 94, "172M views"],

  // ── Bhojpuri (1) ──
  ["PcZcdns0gaE", "Lollipop Lagelu", "Pawan Singh", "Ishtar Bhojpuri", "Bhojpuri", "festival", ["festival", "party", "wedding", "birthday"], 124, 88, 260, 95, ""],
];

export const ALL_SONGS: Song[] = ROWS.map((r, i) => ({
  id: `real-${i + 1}`,
  youtubeId: r[0], title: r[1], artists: r[2], channel: r[3],
  language: r[4], mood: r[5], moods: r[6],
  bpm: r[7], energy: r[8], duration: r[9], viralScore: r[10], views: r[11],
  plays: r[11], source: "YouTube" as const,
  seed: 7919 * (i + 1) + 13, hue: (i * 47) % 360, suffix: "Official Video",
}));
export const CATALOG_SIZE = ALL_SONGS.length;

export const youtubeWatchUrl = (s: Song) => `https://www.youtube.com/watch?v=${s.youtubeId}`;
export const youtubeThumb = (s: Song, q: "default" | "mqdefault" | "hqdefault" = "hqdefault") =>
  `https://i.ytimg.com/vi/${s.youtubeId}/${q}.jpg`;
export const tiktokSearchUrl = (s: Song) =>
  `https://www.tiktok.com/search?q=${encodeURIComponent(`${s.title} ${s.artists.split("·")[0].trim()} sound`)}`;

// ─── Filtering + Fisher–Yates shuffle ───────────────────────────────────────
export interface FilterOpts {
  languages: Language[];
  moods: MoodId[];
  energy: number; // 0–100 target centre
  viralOnly: boolean;
}

export function filterSongs(opts: FilterOpts): Song[] {
  let list = ALL_SONGS.filter((s) => {
    if (opts.languages.length && !opts.languages.includes(s.language)) return false;
    if (opts.moods.length && !s.moods.some((m) => opts.moods.includes(m))) return false;
    if (opts.viralOnly && s.viralScore < 93) return false;
    return true;
  });
  // Energy window around the target; relax step by step so a mix is never empty.
  const win = list.filter((s) => Math.abs(s.energy - opts.energy) <= 38);
  if (win.length >= 2) return win;
  const win2 = list.filter((s) => Math.abs(s.energy - opts.energy) <= 55);
  if (win2.length >= 2) return win2;
  if (list.length >= 1) return list;
  // Language-only fallback, then everything.
  list = ALL_SONGS.filter((s) => !opts.languages.length || opts.languages.includes(s.language));
  return list.length ? list : ALL_SONGS;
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
