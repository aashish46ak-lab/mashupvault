// ─── MashupVault YouTube DJ Engine ──────────────────────────────────────────
// Two real YouTube IFrame-API decks (A/B). The inactive deck keeps playing
// muted underneath during a crossfade, exactly like a DJ blending records:
// outgoing volume ramps down while the incoming deck ramps up, then the old
// record is stopped. All audio is the real official video's audio.

export interface YTCallbacks {
  onEnded?: () => void;
  onError?: (videoId: string, code: number) => void;
  onReady?: () => void;
  /** fired when a crossfade completes and the new deck becomes active */
  onDeckSwitch?: (videoId: string) => void;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface Deck {
  player: any | null;
  ready: boolean;
  videoId: string | null;
}

const ENDED = 0;

export class YouTubeDJ {
  private decks: Deck[] = [
    { player: null, ready: false, videoId: null },
    { player: null, ready: false, videoId: null },
  ];
  private active = 0;
  private volume = 80;
  private fadeTimer: number | null = null;
  private pending: string | null = null; // videoId to play once ready
  private cb: YTCallbacks = {};
  ready = false;
  crossfading = false;

  /** Load the IFrame API and create both deck players inside the given element ids. */
  init(elementIds: [string, string], callbacks: YTCallbacks) {
    this.cb = callbacks;
    const create = () => {
      elementIds.forEach((elId, idx) => {
        if (this.decks[idx].player) return; // StrictMode-safe: create once
        const el = document.getElementById(elId);
        if (!el) return;
        this.decks[idx].player = new window.YT.Player(el, {
          width: "100%",
          height: "100%",
          playerVars: {
            autoplay: 0,
            controls: 0,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            iv_load_policy: 3,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              this.decks[idx].ready = true;
              if (this.decks.every((d) => d.ready)) {
                this.ready = true;
                this.cb.onReady?.();
                if (this.pending) {
                  const vid = this.pending; this.pending = null;
                  this.playById(vid);
                }
              }
            },
            onStateChange: (e: any) => {
              if (e.data === ENDED && idx === this.active && !this.crossfading) {
                this.cb.onEnded?.();
              }
            },
            onError: (e: any) => {
              const vid = this.decks[idx].videoId;
              if (vid) this.cb.onError?.(vid, e.data);
            },
          },
        });
      });
    };

    if (window.YT?.Player) { create(); return; }
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); create(); };
    if (!document.getElementById("yt-iframe-api")) {
      const tag = document.createElement("script");
      tag.id = "yt-iframe-api";
      tag.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(tag);
    }
  }

  get activeVideoId() { return this.decks[this.active].videoId; }
  get isReady() { return this.ready; }

  private safe(idx: number, fn: (p: any) => void) {
    const p = this.decks[idx].player;
    if (!p || !this.decks[idx].ready) return;
    try { fn(p); } catch { /* player not warmed up yet */ }
  }

  /** Load + play a video on the active deck right now. */
  playById(videoId: string) {
    if (!this.ready) { this.pending = videoId; return; }
    this.cancelFade();
    const idx = this.active;
    this.decks[idx].videoId = videoId;
    this.safe(idx, (p) => { p.setVolume(this.volume); p.loadVideoById(videoId, 0, "large"); p.playVideo(); });
  }

  /**
   * DJ crossfade: start the new record on the spare deck at volume 0,
   * ramp both decks over `seconds`, then stop the old record.
   * `onMidpoint` fires when the new deck becomes the active one.
   */
  crossfadeTo(videoId: string, seconds = 3, onMidpoint?: (videoId: string) => void) {
    if (!this.ready) { this.pending = videoId; onMidpoint?.(videoId); return; }
    this.cancelFade();
    const from = this.active;
    const to = 1 - from;
    this.crossfading = true;
    this.decks[to].videoId = videoId;
    this.safe(to, (p) => { p.setVolume(0); p.loadVideoById(videoId, 0, "large"); p.playVideo(); });

    const started = performance.now();
    const durMs = Math.max(300, seconds * 1000);
    this.fadeTimer = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - started) / durMs);
      this.safe(from, (p) => p.setVolume(Math.round(this.volume * (1 - t))));
      this.safe(to, (p) => p.setVolume(Math.round(this.volume * t)));
      if (t >= 1) {
        this.cancelFade();
        this.safe(from, (p) => { p.stopVideo(); p.setVolume(this.volume); });
        this.active = to;
        this.crossfading = false;
        onMidpoint?.(videoId);
        this.cb.onDeckSwitch?.(videoId);
      }
    }, 100);
  }

  private cancelFade() {
    if (this.fadeTimer !== null) { window.clearInterval(this.fadeTimer); this.fadeTimer = null; }
    this.crossfading = false;
  }

  pause() { this.safe(this.active, (p) => p.pauseVideo()); }
  resume(videoId?: string) {
    if (videoId && videoId !== this.decks[this.active].videoId) { this.playById(videoId); return; }
    if (!this.ready) { if (videoId) this.pending = videoId; return; }
    this.safe(this.active, (p) => { p.setVolume(this.volume); p.playVideo(); });
  }
  stop() {
    this.cancelFade();
    this.decks.forEach((_, i) => this.safe(i, (p) => p.stopVideo()));
  }
  seekTo(sec: number) { this.safe(this.active, (p) => p.seekTo(sec, true)); }
  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(100, Math.round(v)));
    if (!this.crossfading) this.safe(this.active, (p) => p.setVolume(this.volume));
  }
  setMuted(muted: boolean) { this.safe(this.active, (p) => (muted ? p.mute() : p.unMute())); }

  /** Live position of the active deck, straight from YouTube. */
  getTimes(): { current: number; duration: number } | null {
    const d = this.decks[this.active];
    if (!d.player || !d.ready) return null;
    try {
      const current = d.player.getCurrentTime?.() ?? 0;
      const duration = d.player.getDuration?.() ?? 0;
      return { current, duration };
    } catch { return null; }
  }

  /** Which deck (0=A, 1=B) is live — used to stack the video stage correctly. */
  get activeDeck() { return this.active; }
}

export const ytDJ = new YouTubeDJ();
