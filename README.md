# MashupVault — Real Song Mashup Radio DJ

Dark-mode Next.js (App Router) + Tailwind + Lucide + Framer Motion.
Plays **real songs** — official YouTube videos streamed through the YouTube
IFrame API (two-deck DJ engine with true audio crossfades), plus one-tap
TikTok sound search for every track.

**Live site:** https://aashish46ak-lab.github.io/mashupvault/

## Run locally
```bash
npm install
npm run dev        # http://localhost:3000  (real playback works here too)
```

## How it works
- **Catalog (`lib/songs.ts`)** — 47 real viral songs found on YouTube
  (Hindi 12 · English 18 · Nepali 5 · Punjabi 3 · Korean 3 · Spanish 3 ·
  Tamil 2 · Bhojpuri 1), each with its official `youtubeId`, real title &
  artist, YouTube channel and (where sourced) real view count. Every video
  was verified embeddable via YouTube's oEmbed endpoint.
  **Add a song:** paste one row with the video id from any YouTube watch URL.
- **Wizard** — Languages multi-select → Mood/Occasion multi-select
  (DJ-Club, Late Night, Romantic, Party, Chill, Sad, Workout,
  **Wedding/Shaadi, Birthday, Road Trip, Festival, Study**) → Energy slider
  + Viral-Only toggle → *Shuffle & Launch Mix* starts real playback instantly.
  One-tap occasion presets launch a full DJ set in one click.
- **YouTube DJ engine (`lib/youtubeEngine.ts`)** — two IFrame-API decks.
  Auto-Crossfade ramps the real audio of the outgoing video down while the
  incoming one ramps up (0–6 s, default 3 s). Seek, volume, ended/error
  handling (unembeddable videos are skipped automatically).
- **Player** — real music-video stage, real YouTube thumbnails as cover art,
  spinning vinyl, seeded waveform scrubber (drag to seek the actual video),
  up-next queue with search, drag-to-reorder, click-to-play, likes →
  Library tab. Shortcuts: `Space` play/pause, `←`/`→` prev/next.
  Every track links out to **Watch on YouTube** and **Find this sound on
  TikTok** (TikTok offers no audio-player API, so playback runs on YouTube
  while the TikTok link jumps straight to the trending sound).

## Deploy (GitHub Pages)
This repo deploys as a static export (`output: "export"`):
```bash
NEXT_PUBLIC_BASE_PATH=/mashupvault npm run build   # writes out/
# push out/ to the gh-pages branch, then enable Pages → "Deploy from a branch"
```
