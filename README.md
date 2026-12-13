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
- **Catalog (`lib/songs.ts`)** — 190 real viral songs with real titles,
  artists, album artwork and official preview streams:
  English 88 · Hindi 44 · Punjabi 23 · Korean 14 · Tamil 8 · Spanish 6 ·
  Nepali 5 · Bhojpuri 2. Headliners include Kesariya, Tum Hi Ho,
  Kutu Ma Kutu, Phool Ko Thunga, Tauba Tauba, Pasoori, APT., Blinding
  Lights, Uptown Funk, Arabic Kuthu, Lollipop Lagelu…
  **Add a song:** append one row with its iTunes `previewUrl` (find the
  track on music.apple.com), artwork URL, language, moods and energy.
- **Wizard** — Languages multi-select (Hindi / Nepali / English + 5 more)
  → Mood/Occasion multi-select (DJ-Club, Late Night, Romantic, Party,
  Chill, Sad, Workout, **Wedding/Shaadi, Birthday, Road Trip, Festival,
  Study**) → Energy slider + Viral-Only toggle → *Shuffle & Launch Mix*.
  One-tap occasion presets (Wedding, Birthday, Festival, Gym Beast,
  Late Night Drive, Club Night, Heartbreak…) launch a full DJ set instantly.
- **Preview DJ engine (`lib/playerEngine.ts`)** — two `<audio>` decks.
  Auto-DJ crossfades (3 s) the real preview audio into the next song's
  hook; **Hook Length** slider sets the clip to 10–30 s; **CUE** restarts
  the hook; the booth shows Deck A/B lights, a "next hook in" countdown,
  BPM/energy readouts and a trending ticker.
- **Player** — real album artwork on a spinning vinyl, VU meter, seeded
  waveform scrubber (drag to seek inside the hook), up-next queue with
  search, drag-to-reorder and click-to-play, likes → Library tab.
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
