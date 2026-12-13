// ─── MashupVault Preview DJ Engine ──────────────────────────────────────────
// Two <audio> decks playing real songs' official ~30-second previews
// (Apple/iTunes preview streams, which start at each song's main hook).
// Crossfades ramp the outgoing deck down while the incoming deck ramps up —
// a true DJ blend of real audio, with no video preview and no ad breaks.

import type { Song } from "./songs";

export interface DJCallbacks {
  onEnded?: () => void;
  onError?: (message: string) => void;
}

export class PreviewDJ {
  private decks: HTMLAudioElement[] = [];
  private activeIdx = 0;
  private volume = 0.8;
  private fadeTimer: number | null = null;
  private cb: DJCallbacks = {};
  current: Song | null = null;
  crossfading = false;

  /** Create the two audio decks. Call from a user gesture (click) once. */
  init(callbacks: DJCallbacks) {
    this.cb = callbacks;
    if (this.decks.length) return;
    for (let i = 0; i < 2; i++) {
      const a = new Audio();
      a.preload = "auto";
      a.addEventListener("ended", () => {
        if (i === this.activeIdx && !this.crossfading) this.cb.onEnded?.();
      });
      a.addEventListener("error", () => {
        if (i === this.activeIdx && !this.crossfading) {
          this.cb.onError?.("This preview could not be loaded — skipping.");
        }
      });
      this.decks.push(a);
    }
  }

  get ready() { return this.decks.length > 0; }
  /** 0 = Deck A live, 1 = Deck B live (for the DJ booth UI). */
  get activeDeck() { return this.activeIdx; }

  private deckAt(i: number) { return this.decks[i]; }

  /** Load a song's preview (starts at its main hook) and play it now. */
  play(song: Song) {
    if (!this.ready) return;
    this.cancelFade();
    const d = this.deckAt(this.activeIdx);
    this.current = song;
    if (d.src !== song.previewUrl) { d.src = song.previewUrl; d.load(); }
    d.volume = this.volume;
    d.currentTime = 0;
    void d.play().catch(() => this.cb.onError?.("Tap Play to start the preview."));
  }

  /**
   * DJ crossfade: start the next preview on the spare deck at volume 0,
   * ramp both decks over `seconds`, then stop the old one.
   * `onMidpoint` fires when the new deck becomes active.
   */
  crossfadeTo(song: Song, seconds = 3, onMidpoint?: () => void) {
    if (!this.ready) { onMidpoint?.(); return; }
    this.cancelFade();
    const from = this.activeIdx;
    const to = 1 - from;
    const incoming = this.deckAt(to);
    const outgoing = this.deckAt(from);
    this.crossfading = true;
    this.current = song;
    if (incoming.src !== song.previewUrl) { incoming.src = song.previewUrl; incoming.load(); }
    incoming.currentTime = 0;
    incoming.volume = 0;
    void incoming.play().catch(() => this.cb.onError?.("Tap Play to start the preview."));

    const started = performance.now();
    const durMs = Math.max(250, seconds * 1000);
    this.fadeTimer = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - started) / durMs);
      outgoing.volume = this.volume * (1 - t);
      incoming.volume = this.volume * t;
      if (t >= 1) {
        this.cancelFade();
        outgoing.pause();
        outgoing.volume = this.volume;
        this.activeIdx = to;
        this.crossfading = false;
        onMidpoint?.();
      }
    }, 90);
  }

  private cancelFade() {
    if (this.fadeTimer !== null) { window.clearInterval(this.fadeTimer); this.fadeTimer = null; }
    this.crossfading = false;
  }

  pause() { this.deckAt(this.activeIdx)?.pause(); }

  resume(song?: Song) {
    if (!this.ready) return;
    if (song && song.previewUrl !== this.current?.previewUrl) { this.play(song); return; }
    const d = this.deckAt(this.activeIdx);
    d.volume = this.volume;
    void d.play().catch(() => this.cb.onError?.("Tap Play to start the preview."));
  }

  stop() {
    this.cancelFade();
    this.decks.forEach((d) => { d.pause(); d.currentTime = 0; });
  }

  seekTo(sec: number) {
    const d = this.deckAt(this.activeIdx);
    if (d) { try { d.currentTime = sec; } catch { /* not loaded yet */ } }
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (!this.crossfading) {
      const d = this.deckAt(this.activeIdx);
      if (d) d.volume = this.volume;
    }
  }

  /** Live position of the active deck (real preview clock). */
  getTimes(): { current: number; duration: number } | null {
    const d = this.deckAt(this.activeIdx);
    if (!d || !this.current) return null;
    const duration = Number.isFinite(d.duration) && d.duration > 0 ? d.duration : this.current.previewSec || 30;
    return { current: d.currentTime || 0, duration };
  }
}

export const dj = new PreviewDJ();
