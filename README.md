# MashupVault — DJ Hook Radio (Real Songs, No Ads)

Dark-mode Next.js (App Router) + Tailwind + Lucide + Framer Motion.
Plays **real songs' main hooks**: each track streams its official
~30-second preview (Apple iTunes preview, which starts at the chorus),
DJ-crossfaded by a two-deck engine. No video player, no YouTube preview
box, no ad breaks. Full-song links (YouTube / TikTok sound / Apple Music)
sit under Now Playing for every track.

**Live site:** https://aashish46ak-lab.github.io/mashupvault/

## Run locally
```bash
npm install
npm run dev        # http://localhost:3000
```

## How it works
- **Catalog (`lib/songs.ts`)** — 2,597 real songs with real titles,
  artists, album artwork and official preview streams:
  English 903 · Hindi 479 · Korean 302 · Punjabi 269 · Nepali 249 ·
  Spanish 239 · Tamil 82 · Bhojpuri 74 — plus a dedicated Rap/Hip-Hop
  category (948 rap-tagged tracks, 782 rap-primary: Eminem, Drake,
  Kendrick, Nicki, Badshah, Divine, Seedhe Maut, Bohemia, Agust D…). Headliners include Kesariya,
  Tum Hi Ho, Kutu Ma Kutu, Phool Ko Thunga, Tauba Tauba, Pasoori, APT.,
  Blinding Lights, Uptown Funk, Arabic Kuthu, Lollipop Lagelu…
  **Add a song:** append one row with its iTunes `previewUrl` (find the
  track on music.apple.com), artwork URL, language, moods and energy.
- **Wizard** — Languages multi-select (Hindi / Nepali / English + 5 more)
  → Mood/Occasion multi-select (DJ-Club, Late Night, Romantic, Party,
  Chill, Sad, Workout, **Wedding/Shaadi, Birthday, Road Trip, Festival,
  Study, Rap/Hip-Hop**) → Energy slider + Viral-Only toggle → *Shuffle & Launch Mix*.
  One-tap occasion presets (Wedding, Birthday, Festival, Gym Beast,
  Late Night Drive, Club Night, Heartbreak…) launch a full DJ set instantly.
- **DJ engine (`lib/playerEngine.ts`)** — two Web-Audio decks with
  per-deck 3-band EQ, a master compressor, and **beat-matched blends**
  (tempo sync, beat-phase alignment, bass swap; blends start on bar
  lines). **Max hook** slider caps the clip at 10–30 s while each song
  carries its own 19–30 s hook length; a live drum fill bridges
  hard tempo jumps; **CUE**
  restarts the hook; the booth shows Deck A/B lights, a "next hook in"
  countdown, BPM/energy readouts and an animated DJ character that
  dances in time with each song's beat.
- **Sound panel** — EQ presets (Balanced / Bass Boost / Vocal / Party /
  Night) plus Bass/Mid/Treble sliders (−6…+6 dB).
- **Player** — clean professional layout: real album artwork + spinning
  vinyl + beat-synced dancing DJ character, VU meter, seeded waveform
  scrubber (drag to seek inside the hook), up-next queue (300-track mixes)
  with search, drag-to-reorder and click-to-play, likes → Library tab.
  Shortcuts: `Space` play/pause, `←`/`→` prev/next hook.

> Note on EchoMusicApp/Desktop: that's a native Go desktop player that
> extracts YouTube streams locally with yt-dlp — it can't run inside a
> browser website (and public stream extraction would violate YouTube's
> terms). MashupVault delivers the same outcome legitimately: real songs,
> main-part clips, smooth DJ transitions, zero ads.

## Deploy (GitHub Pages)
Static export (`output: "export"`):
```bash
NEXT_PUBLIC_BASE_PATH=/mashupvault npm run build   # writes out/
# push out/ contents to the gh-pages branch (Pages: Deploy from branch → gh-pages)
```
