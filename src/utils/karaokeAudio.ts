import { KARAOKE_SPEAKER_POS } from '../data/stadium';
import { setAmbientDucking } from './audio';

export interface KaraokeAudioSnapshot {
  isPlayingAudio: boolean;
  autoplayBlocked: boolean;
  spatialAudibility: number; // 0..1 based on distance to South Grandstand speaker
  currentTimeSec: number;
  durationSec: number;
}

type Listener = (snap: KaraokeAudioSnapshot) => void;

class StadiumKaraokeAudioEngine {
  private audio: HTMLAudioElement | null = null;
  private activeUrl: string | null = null;
  private shouldPlay = false;
  private userVolume = 0.72;
  private localMuted = false;
  private spatialGain = 0;
  private autoplayBlocked = false;
  private listeners = new Set<Listener>();
  private onEndedCallback: (() => void) | null = null;
  private lastEmitMs = 0;

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audio) {
      const el = new Audio();
      el.preload = 'auto';
      el.loop = false;
      el.addEventListener('ended', () => {
        this.emitSnapshot(true);
        this.onEndedCallback?.();
      });
      el.addEventListener('play', () => {
        this.autoplayBlocked = false;
        this.emitSnapshot(true);
      });
      el.addEventListener('pause', () => {
        this.emitSnapshot(true);
      });
      el.addEventListener('timeupdate', () => {
        const now = performance.now();
        if (now - this.lastEmitMs >= 350) {
          this.emitSnapshot(true);
        }
      });
      this.audio = el;
    }
    return this.audio;
  }

  public setOnEnded(cb: (() => void) | null): void {
    this.onEndedCallback = cb;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): KaraokeAudioSnapshot {
    const el = this.audio;
    return {
      isPlayingAudio: Boolean(el && !el.paused && !el.ended && this.activeUrl),
      autoplayBlocked: this.autoplayBlocked,
      spatialAudibility: this.spatialGain,
      currentTimeSec: el && Number.isFinite(el.currentTime) ? el.currentTime : 0,
      durationSec: el && Number.isFinite(el.duration) ? el.duration : 30,
    };
  }

  private emitSnapshot(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastEmitMs < 220) return;
    this.lastEmitMs = now;
    const snap = this.getSnapshot();
    for (const fn of this.listeners) {
      fn(snap);
    }
  }

  public setUserVolume(vol: number): void {
    this.userVolume = Math.max(0, Math.min(1, vol));
    this.applyEffectiveVolume();
  }

  public getUserVolume(): number {
    return this.userVolume;
  }

  public setLocalMuted(muted: boolean): void {
    this.localMuted = muted;
    this.applyEffectiveVolume();
    this.emitSnapshot(true);
  }

  public isLocalMuted(): boolean {
    return this.localMuted;
  }

  public async unlockWithGesture(): Promise<boolean> {
    const el = this.ensureAudio();
    if (!el || !this.activeUrl || !this.shouldPlay) return false;
    try {
      this.applyEffectiveVolume();
      await el.play();
      this.autoplayBlocked = false;
      this.emitSnapshot(true);
      return true;
    } catch {
      return false;
    }
  }

  public syncPlayback({
    previewUrl,
    shouldPlay,
  }: {
    previewUrl: string | null;
    shouldPlay: boolean;
  }): void {
    const el = this.ensureAudio();
    if (!el) return;

    this.shouldPlay = shouldPlay && Boolean(previewUrl);

    if (!previewUrl || !shouldPlay) {
      if (!el.paused) {
        el.pause();
      }
      if (!previewUrl) {
        this.activeUrl = null;
        el.removeAttribute('src');
        el.load();
      }
      this.autoplayBlocked = false;
      setAmbientDucking(1);
      this.emitSnapshot(true);
      return;
    }

    const urlChanged = this.activeUrl !== previewUrl;
    if (urlChanged) {
      this.activeUrl = previewUrl;
      el.src = previewUrl;
      el.currentTime = 0;
    }

    this.applyEffectiveVolume();

    if (this.spatialGain > 0.01 && !this.localMuted) {
      if (el.paused || urlChanged) {
        el.play()
          .then(() => {
            this.autoplayBlocked = false;
            this.emitSnapshot(true);
          })
          .catch(() => {
            this.autoplayBlocked = true;
            this.emitSnapshot(true);
          });
      }
    } else if (!el.paused) {
      el.pause();
    }
  }

  public updateSpatialPosition(
    px: number,
    py: number,
    pz: number,
    globalSoundEnabled: boolean
  ): void {
    const dx = px - KARAOKE_SPEAKER_POS[0];
    const dy = (py - KARAOKE_SPEAKER_POS[1]) * 0.7;
    const dz = pz - KARAOKE_SPEAKER_POS[2];
    const dist = Math.hypot(dx, dy, dz);

    let gain = 0;
    if (dist <= 18) {
      gain = 1;
    } else if (dist <= 58) {
      const t = (dist - 18) / 40;
      gain = 1 - t * 0.8; // 1.0 -> 0.2 across pitch & North stand
    } else if (dist <= 82) {
      const t = (dist - 58) / 24;
      gain = 0.2 * (1 - t); // Smooth fade to 0 outside stadium
    } else {
      gain = 0;
    }

    this.spatialGain = globalSoundEnabled ? gain : 0;
    this.applyEffectiveVolume();

    const el = this.audio;
    if (!el || !this.activeUrl) {
      setAmbientDucking(1);
      return;
    }

    const audiblyPlaying =
      this.shouldPlay &&
      globalSoundEnabled &&
      !this.localMuted &&
      this.spatialGain > 0.01;

    if (audiblyPlaying) {
      if (el.paused && !this.autoplayBlocked) {
        el.play()
          .then(() => {
            this.autoplayBlocked = false;
            this.emitSnapshot(true);
          })
          .catch(() => {
            this.autoplayBlocked = true;
            this.emitSnapshot(true);
          });
      }
      setAmbientDucking(Math.max(0.08, 1 - this.spatialGain * 0.92));
    } else {
      if (!el.paused) {
        el.pause();
      }
      setAmbientDucking(1);
    }

    this.emitSnapshot(false);
  }

  private applyEffectiveVolume(): void {
    if (!this.audio) return;
    const eff = this.localMuted
      ? 0
      : Math.max(0, Math.min(1, this.userVolume * this.spatialGain));
    this.audio.volume = eff;
  }

  public stopAndClear(): void {
    this.shouldPlay = false;
    this.autoplayBlocked = false;
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
    }
    this.activeUrl = null;
    setAmbientDucking(1);
    this.emitSnapshot(true);
  }
}

export const karaokeAudioEngine = new StadiumKaraokeAudioEngine();
