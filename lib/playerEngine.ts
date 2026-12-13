// ─── MashupVault DJ Engine v2 ───────────────────────────────────────────────
// Real-DJ style mixing of the official 30-second preview stems:
//  · each deck runs through its own 3-band EQ (bass / mid / treble)
//  · master bus has a compressor so hooks sit at a consistent loudness
//  · crossfades are BEAT-MATCHED: the incoming deck's tempo is synced to the
//    outgoing deck's BPM, its first beat is phase-aligned to the outgoing
//    deck's beat grid, and the bass is "swapped" (outgoing bass rolls off
//    while incoming bass comes in) — the classic club-DJ blend, not just a
//    volume fade. Tempo eases back to the track's own BPM after the blend.

import type { Song } from "./songs";

export interface DJCallbacks {
  onEnded?: () => void;
  onError?: (message: string) => void;
}

interface Deck {
  el: HTMLAudioElement;
  low: BiquadFilterNode | null;
  mid: BiquadFilterNode | null;
  high: BiquadFilterNode | null;
  gain: GainNode | null; // null in plain (no-WebAudio) fallback
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export class PreviewDJ {
  private decks: Deck[] = [];
  private ctx: AudioContext | null = null;
  private activeIdx = 0;
  private volume = 0.8;
  private eq = { bass: 0, mid: 0, treble: 0 };
  private fadeTimer: number | null = null;
  private playTimer: number | null = null;
  private rateTimer: number | null = null;
  private cb: DJCallbacks = {};
  current: Song | null = null;
  crossfading = false;

  /** Build the two decks + mixer graph. Call from a user gesture (click) once. */
  init(callbacks: DJCallbacks) {
    this.cb = callbacks;
    if (this.decks.length) return;

    let master: GainNode | null = null;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      master = this.ctx.createGain();
      master.gain.value = 0.95;
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 5;
      comp.attack.value = 0.004; comp.release.value = 0.18;
      master.connect(comp); comp.connect(this.ctx.destination);
    } catch { this.ctx = null; }

    for (let i = 0; i < 2; i++) {
      const el = new Audio();
      if (this.ctx) el.crossOrigin = "anonymous"; // previews serve ACAO: *
      el.preload = "auto";
      el.addEventListener("ended", () => {
        if (i === this.activeIdx && !this.crossfading) this.cb.onEnded?.();
      });
      el.addEventListener("error", () => {
        if (i === this.activeIdx && !this.crossfading && el.src) {
          this.cb.onError?.("This preview could not be loaded — skipping.");
        }
      });
      let low: BiquadFilterNode | null = null, mid: BiquadFilterNode | null = null,
          high: BiquadFilterNode | null = null, gain: GainNode | null = null;
      if (this.ctx && master) {
        const src = this.ctx.createMediaElementSource(el);
        low = this.ctx.createBiquadFilter(); low.type = "lowshelf"; low.frequency.value = 180;
        mid = this.ctx.createBiquadFilter(); mid.type = "peaking"; mid.frequency.value = 1000; mid.Q.value = 0.9;
        high = this.ctx.createBiquadFilter(); high.type = "highshelf"; high.frequency.value = 6500;
        gain = this.ctx.createGain(); gain.gain.value = this.volume;
        src.connect(low); low.connect(mid); mid.connect(high); high.connect(gain); gain.connect(master);
      }
      this.decks.push({ el, low, mid, high, gain });
    }
  }

  get ready() { return this.decks.length > 0; }
  get activeDeck() { return this.activeIdx; }

  private setDeckGain(i: number, v: number) {
    const d = this.decks[i]; if (!d) return;
    if (d.gain && this.ctx) d.gain.gain.setTargetAtTime(clamp(v, 0, 1), this.ctx.currentTime, 0.03);
    else d.el.volume = clamp(v, 0, 1);
  }

  private applyEQ(i: number, bassOffset = 0) {
    const d = this.decks[i]; if (!d || !this.ctx) return;
    if (d.low) d.low.gain.setTargetAtTime(this.eq.bass + bassOffset, this.ctx.currentTime, 0.05);
    if (d.mid) d.mid.gain.setTargetAtTime(this.eq.mid, this.ctx.currentTime, 0.05);
    if (d.high) d.high.gain.setTargetAtTime(this.eq.treble, this.ctx.currentTime, 0.05);
  }

  /** Sound shaping: 3-band EQ in decibels (−12…+12). */
  setEQ(bass: number, mid: number, treble: number) {
    this.eq = { bass, mid, treble };
    this.decks.forEach((_, i) => this.applyEQ(i));
  }

  private loadDeck(i: number, song: Song) {
    const d = this.decks[i];
    if (d.el.src !== song.previewUrl) { d.el.src = song.previewUrl; d.el.load(); }
  }

  private wakeCtx() {
    if (this.ctx?.state === "suspended") void this.ctx.resume();
  }

  play(song: Song) {
    if (!this.ready) return;
    this.wakeCtx();
    this.cancelBlend();
    const i = this.activeIdx;
    this.current = song;
    const d = this.decks[i];
    d.el.playbackRate = 1;
    this.loadDeck(i, song);
    d.el.currentTime = 0;
    this.setDeckGain(i, this.volume);
    this.applyEQ(i);
    void d.el.play().catch(() => this.cb.onError?.("Tap Play to start the preview."));
  }

  /**
   * Beat-matched blend into `song`:
   * 1. incoming tempo is synced to the outgoing BPM (rate clamped ±6%)
   * 2. incoming start is delayed so its first beat lands on the outgoing
   *    deck's next beat (phase alignment)
   * 3. over `seconds`: volumes crossfade while bass swaps decks
   * 4. tempo then eases back to the incoming track's natural BPM
   */
  crossfadeTo(song: Song, seconds = 3, onMidpoint?: () => void) {
    if (!this.ready) { onMidpoint?.(); return; }
    this.wakeCtx();
    this.cancelBlend();
    const from = this.activeIdx;
    const to = 1 - from;
    const outDeck = this.decks[from];
    const inDeck = this.decks[to];
    const outBpm = this.current?.bpm || song.bpm;
    const inBpm = song.bpm || outBpm;
    const rate = clamp(outBpm / inBpm, 0.94, 1.06);

    // phase alignment: ms until the outgoing deck's next beat
    const beatDur = 60 / outBpm;
    const beats = (outDeck.el.currentTime || 0) * (outBpm / 60);
    const frac = beats - Math.floor(beats);
    let delay = (1 - frac) * beatDur;
    if (!(delay > 0.02) || delay > beatDur) delay = 0;

    this.crossfading = true;
    this.current = song;
    inDeck.el.playbackRate = rate;
    this.loadDeck(to, song);
    inDeck.el.currentTime = 0;
    this.setDeckGain(to, 0);
    this.applyEQ(to, -14); // incoming bass killed until the swap

    const startAt = performance.now() + delay * 1000;
    this.playTimer = window.setTimeout(() => {
      void inDeck.el.play().catch(() => this.cb.onError?.("Tap Play to start the preview."));
    }, delay * 1000);

    const durMs = Math.max(300, seconds * 1000);
    this.fadeTimer = window.setInterval(() => {
      const t = clamp((performance.now() - startAt) / durMs, 0, 1);
      this.setDeckGain(from, this.volume * (1 - t));
      this.setDeckGain(to, this.volume * t);
      // bass swap: outgoing lows roll off, incoming lows take over
      if (outDeck.low) outDeck.low.gain.value = this.eq.bass - 14 * t;
      if (inDeck.low) inDeck.low.gain.value = this.eq.bass - 14 * (1 - t);
      if (t >= 1) {
        this.cancelBlend(true);
        outDeck.el.pause();
        outDeck.el.playbackRate = 1;
        this.applyEQ(from); this.applyEQ(to);
        this.setDeckGain(from, this.volume);
        this.activeIdx = to;
        this.crossfading = false;
        onMidpoint?.();
        this.easeRateBack(to);
      }
    }, 70);
  }

  /** Glide the incoming deck from the synced tempo back to its natural BPM. */
  private easeRateBack(i: number) {
    const el = this.decks[i]?.el;
    if (!el || el.playbackRate === 1) return;
    const fromRate = el.playbackRate;
    const started = performance.now();
    this.rateTimer = window.setInterval(() => {
      const t = clamp((performance.now() - started) / 1400, 0, 1);
      el.playbackRate = fromRate + (1 - fromRate) * t;
      if (t >= 1) { el.playbackRate = 1; this.cancelRate(); }
    }, 90);
  }

  private cancelRate() {
    if (this.rateTimer !== null) { window.clearInterval(this.rateTimer); this.rateTimer = null; }
  }

  private cancelBlend(keepRate = false) {
    if (this.fadeTimer !== null) { window.clearInterval(this.fadeTimer); this.fadeTimer = null; }
    if (this.playTimer !== null) { window.clearTimeout(this.playTimer); this.playTimer = null; }
    if (!keepRate) this.cancelRate();
    this.crossfading = false;
  }

  pause() { this.decks[this.activeIdx]?.el.pause(); }

  resume(song?: Song) {
    if (!this.ready) return;
    this.wakeCtx();
    if (song && song.previewUrl !== this.current?.previewUrl) { this.play(song); return; }
    const d = this.decks[this.activeIdx];
    this.setDeckGain(this.activeIdx, this.volume);
    void d.el.play().catch(() => this.cb.onError?.("Tap Play to start the preview."));
  }

  stop() {
    this.cancelBlend();
    this.decks.forEach((d) => { d.el.pause(); d.el.playbackRate = 1; try { d.el.currentTime = 0; } catch { /* noop */ } });
  }

  seekTo(sec: number) {
    const d = this.decks[this.activeIdx];
    if (d) { try { d.el.currentTime = sec; } catch { /* not loaded yet */ } }
  }

  setVolume(v: number) {
    this.volume = clamp(v, 0, 1);
    if (!this.crossfading) this.setDeckGain(this.activeIdx, this.volume);
  }

  getTimes(): { current: number; duration: number } | null {
    const d = this.decks[this.activeIdx];
    if (!d || !this.current) return null;
    const duration = Number.isFinite(d.el.duration) && d.el.duration > 0 ? d.el.duration : this.current.previewSec || 30;
    return { current: d.el.currentTime || 0, duration };
  }
}

export const dj = new PreviewDJ();
