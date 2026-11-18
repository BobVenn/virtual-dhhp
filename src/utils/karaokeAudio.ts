import {
  KARAOKE_SPEAKER_POS,
  STADIUM_CENTER_X,
  STADIUM_CENTER_Z,
} from '../data/stadium';
import { setAmbientDucking } from './audio';

export interface KaraokeAudioSnapshot {
  isPlayingAudio: boolean;
  isBuffering: boolean;
  autoplayBlocked: boolean;
  spatialAudibility: number; // 0..1 based on distance to South Grandstand speaker
  currentTimeSec: number;
  durationSec: number;
}

type Listener = (snap: KaraokeAudioSnapshot) => void;

interface YtPlayerInstance {
  loadVideoById: (opts: { videoId: string; startSeconds?: number }) => void;
  cueVideoById: (opts: { videoId: string; startSeconds?: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  getPlayerState: () => number;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

interface YtPlayerConstructor {
  new (
    element: HTMLElement | string,
    options: {
      width?: string | number;
      height?: string | number;
      videoId?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (ev: { target: YtPlayerInstance }) => void;
        onStateChange?: (ev: { data: number; target: YtPlayerInstance }) => void;
        onError?: (ev: { data: number; target: YtPlayerInstance }) => void;
      };
    }
  ): YtPlayerInstance;
}

declare global {
  interface Window {
    YT?: {
      Player?: YtPlayerConstructor;
      PlayerState?: {
        UNSTARTED: number;
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YtPlayerConstructor | null> | null = null;

function loadYouTubeIframeApi(): Promise<YtPlayerConstructor | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.YT?.Player) {
    return Promise.resolve(window.YT.Player);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    let settled = false;
    const finish = (ctor: YtPlayerConstructor | null) => {
      if (settled) return;
      settled = true;
      resolve(ctor);
    };

    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      finish(window.YT?.Player ?? null);
    };

    const existing = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => finish(null);
      document.head.appendChild(tag);
    }

    window.setTimeout(() => {
      finish(window.YT?.Player ?? null);
    }, 8000);
  });

  return ytApiPromise;
}

export interface SyncFullTrackParams {
  trackKey: string;
  youtubeIds: string[];
  previewUrl: string | null;
  durationMs: number;
  startedAt: number;
  shouldPlay: boolean;
}

class StadiumKaraokeAudioEngine {
  private stageHost: HTMLDivElement | null = null;
  private ytPlayer: YtPlayerInstance | null = null;
  private ytReady = false;
  private ytInitializing = false;
  private ytState = -1; // -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
  private ytCurrentSec = 0;
  private ytDurationSec = 200;

  private activeTrackKey = '';
  private youtubeCandidates: string[] = [];
  private candidateIndex = 0;
  private activeVideoId = '';
  private targetDurationSec = 200;
  private startedAtMs = 0;
  private mode: 'yt' | 'audio' | 'none' = 'none';

  private audio: HTMLAudioElement | null = null;
  private activePreviewUrl: string | null = null;

  private shouldPlay = false;
  private userVolume = 0.78;
  private localMuted = false;
  private globalSoundEnabled = true;
  private spatialGain = 0;
  private wasAudiblyEnabled = false;
  private autoplayBlocked = false;
  private listeners = new Set<Listener>();
  private onEndedCallback: (() => void) | null = null;
  private lastEmitMs = 0;
  private pollTimerId: number | null = null;
  private autoplayWatchdogId: number | null = null;
  private endedHandledForKey = '';

  public attachStageElement(host: HTMLDivElement | null): void {
    this.stageHost = host;
    if (host && !this.ytPlayer && !this.ytInitializing) {
      void this.ensureYtPlayer();
    }
  }

  private getOrCreateMountNode(): HTMLElement | null {
    if (typeof document === 'undefined') return null;
    const container =
      this.stageHost ??
      (document.getElementById('dhhp-karaoke-yt-stage') as HTMLDivElement | null);
    if (!container) return null;

    const existingIframe = container.querySelector('iframe');
    if (existingIframe) return existingIframe;

    let inner = container.querySelector(
      '[data-yt-mount="true"]'
    ) as HTMLDivElement | null;
    if (!inner) {
      inner = document.createElement('div');
      inner.setAttribute('data-yt-mount', 'true');
      inner.style.width = '100%';
      inner.style.height = '100%';
      container.appendChild(inner);
    }
    return inner;
  }

  private async ensureYtPlayer(): Promise<YtPlayerInstance | null> {
    if (this.ytPlayer && this.ytReady) return this.ytPlayer;
    if (this.ytInitializing) return null;

    const mountNode = this.getOrCreateMountNode();
    if (!mountNode) return null;

    this.ytInitializing = true;
    const PlayerCtor = await loadYouTubeIframeApi();
    if (!PlayerCtor) {
      this.ytInitializing = false;
      this.tryFallbackAudio();
      return null;
    }

    const targetNode = this.getOrCreateMountNode();
    if (!targetNode) {
      this.ytInitializing = false;
      return null;
    }

    return new Promise((resolve) => {
      try {
        const instance = new PlayerCtor(targetNode, {
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            controls: 1,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (ev) => {
              this.ytPlayer = ev.target;
              this.ytReady = true;
              this.ytInitializing = false;
              this.startProgressPoll();
              this.applyEffectiveVolume();
              if (this.mode === 'yt' && this.youtubeCandidates.length > 0) {
                this.loadCurrentCandidate(true);
              }
              resolve(ev.target);
            },
            onStateChange: (ev) => {
              this.handleYtStateChange(ev.data);
            },
            onError: () => {
              this.handleYtError();
            },
          },
        });
        this.ytPlayer = instance;
      } catch {
        this.ytInitializing = false;
        this.tryFallbackAudio();
        resolve(null);
      }
    });
  }

  private startProgressPoll(): void {
    if (typeof window === 'undefined' || this.pollTimerId !== null) return;
    this.pollTimerId = window.setInterval(() => {
      if (this.mode !== 'yt' || !this.ytPlayer || !this.ytReady) return;
      try {
        const cur = this.ytPlayer.getCurrentTime?.() ?? 0;
        const dur = this.ytPlayer.getDuration?.() ?? 0;
        if (Number.isFinite(cur) && cur >= 0) {
          this.ytCurrentSec = cur;
        }
        if (Number.isFinite(dur) && dur > 35) {
          this.ytDurationSec = dur;
        } else {
          this.ytDurationSec = this.targetDurationSec;
        }
        if (this.ytState === 1 || this.ytState === 3) {
          this.emitSnapshot(false);
        }
      } catch {
        // Safe ignore transient postMessage error
      }
    }, 350);
  }

  private computeSyncStartSeconds(): number {
    if (this.startedAtMs <= 0) return 0;
    const elapsed = (Date.now() - this.startedAtMs) / 1000;
    if (elapsed > 2.5 && elapsed < this.targetDurationSec - 8) {
      return Math.floor(elapsed);
    }
    return 0;
  }

  private isAudiblyEnabled(): boolean {
    return (
      this.shouldPlay &&
      this.globalSoundEnabled &&
      !this.localMuted &&
      this.spatialGain > 0.01
    );
  }

  private loadCurrentCandidate(forceReload = false): void {
    if (!this.ytPlayer || !this.ytReady) {
      void this.ensureYtPlayer();
      return;
    }

    const vid = this.youtubeCandidates[this.candidateIndex];
    if (!vid) {
      this.tryFallbackAudio();
      return;
    }

    if (!forceReload && this.activeVideoId === vid) {
      this.applyEffectiveVolume();
      if (this.isAudiblyEnabled()) {
        if (this.ytState !== 1 && this.ytState !== 3) {
          try {
            this.ytPlayer.playVideo();
            this.scheduleAutoplayWatchdog();
          } catch {
            // Ignore
          }
        }
      } else if (this.ytState === 1 || this.ytState === 3) {
        try {
          this.ytPlayer.pauseVideo();
        } catch {
          // Ignore
        }
      }
      return;
    }

    this.activeVideoId = vid;
    this.ytCurrentSec = this.computeSyncStartSeconds();
    this.ytDurationSec = this.targetDurationSec;

    try {
      this.applyEffectiveVolume();
      if (this.shouldPlay) {
        this.ytPlayer.loadVideoById({
          videoId: vid,
          startSeconds: this.ytCurrentSec,
        });
        if (!this.isAudiblyEnabled()) {
          // Pause immediately if listener is currently outside stadium or muted
          window.setTimeout(() => {
            if (!this.isAudiblyEnabled() && this.ytReady && this.ytPlayer) {
              try {
                this.ytPlayer.pauseVideo();
              } catch {
                // Ignore
              }
            }
          }, 180);
        } else {
          this.scheduleAutoplayWatchdog();
        }
      } else {
        this.ytPlayer.cueVideoById({
          videoId: vid,
          startSeconds: 0,
        });
      }
      this.emitSnapshot(true);
    } catch {
      this.handleYtError();
    }
  }

  private scheduleAutoplayWatchdog(): void {
    if (typeof window === 'undefined') return;
    if (this.autoplayWatchdogId !== null) {
      window.clearTimeout(this.autoplayWatchdogId);
    }
    this.autoplayWatchdogId = window.setTimeout(() => {
      this.autoplayWatchdogId = null;
      if (!this.isAudiblyEnabled() || this.mode !== 'yt') return;
      if (this.ytState === -1 || this.ytState === 2 || this.ytState === 5) {
        this.autoplayBlocked = true;
        this.emitSnapshot(true);
      }
    }, 2400);
  }

  private handleYtStateChange(state: number): void {
    this.ytState = state;
    if (state === 1) {
      // PLAYING
      this.autoplayBlocked = false;
      if (this.autoplayWatchdogId !== null) {
        window.clearTimeout(this.autoplayWatchdogId);
        this.autoplayWatchdogId = null;
      }
      this.applyEffectiveVolume();
      try {
        const dur = this.ytPlayer?.getDuration?.() ?? 0;
        if (Number.isFinite(dur) && dur > 35) {
          this.ytDurationSec = dur;
        }
      } catch {
        // Ignore
      }
      if (!this.isAudiblyEnabled()) {
        try {
          this.ytPlayer?.pauseVideo();
        } catch {
          // Ignore
        }
      }
    } else if (state === 0) {
      // ENDED - Full track finished! Advance to next song
      const endedKey = `${this.activeTrackKey}:${this.activeVideoId}`;
      if (
        this.shouldPlay &&
        this.endedHandledForKey !== endedKey &&
        this.ytCurrentSec >= 20
      ) {
        this.endedHandledForKey = endedKey;
        this.emitSnapshot(true);
        this.onEndedCallback?.();
        return;
      }
    }
    this.emitSnapshot(true);
  }

  private handleYtError(): void {
    if (this.candidateIndex + 1 < this.youtubeCandidates.length) {
      this.candidateIndex += 1;
      this.activeVideoId = '';
      this.loadCurrentCandidate(true);
      return;
    }
    // All YouTube candidates failed -> fallback to previewUrl if available
    this.tryFallbackAudio();
  }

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

  private tryFallbackAudio(): void {
    if (!this.activePreviewUrl) {
      this.emitSnapshot(true);
      return;
    }
    this.mode = 'audio';
    const el = this.ensureAudio();
    if (!el) return;
    if (el.src !== this.activePreviewUrl) {
      el.src = this.activePreviewUrl;
      el.currentTime = 0;
    }
    this.applyEffectiveVolume();
    if (this.isAudiblyEnabled()) {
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
    if (this.mode === 'yt') {
      return {
        isPlayingAudio: this.ytState === 1,
        isBuffering: this.ytState === 3 || this.ytInitializing,
        autoplayBlocked: this.autoplayBlocked,
        spatialAudibility: this.spatialGain,
        currentTimeSec: this.ytCurrentSec,
        durationSec: Math.max(60, this.ytDurationSec || this.targetDurationSec),
      };
    }

    const el = this.audio;
    const audioDur =
      el && Number.isFinite(el.duration) && el.duration > 1
        ? el.duration
        : this.targetDurationSec;
    return {
      isPlayingAudio: Boolean(
        this.mode === 'audio' && el && !el.paused && !el.ended && this.activePreviewUrl
      ),
      isBuffering: false,
      autoplayBlocked: this.autoplayBlocked,
      spatialAudibility: this.spatialGain,
      currentTimeSec:
        this.mode === 'audio' && el && Number.isFinite(el.currentTime)
          ? el.currentTime
          : 0,
      durationSec: audioDur,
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
    this.emitSnapshot(true);
  }

  public getUserVolume(): number {
    return this.userVolume;
  }

  public setLocalMuted(muted: boolean): void {
    this.localMuted = muted;
    this.applyEffectiveVolume();
    if (this.mode === 'yt' && this.ytPlayer && this.ytReady) {
      try {
        if (muted) {
          this.ytPlayer.mute();
        } else if (this.isAudiblyEnabled()) {
          this.ytPlayer.unMute();
          if (this.ytState !== 1 && this.ytState !== 3) {
            this.ytPlayer.playVideo();
          }
        }
      } catch {
        // Ignore
      }
    }
    this.emitSnapshot(true);
  }

  public isLocalMuted(): boolean {
    return this.localMuted;
  }

  public seekTo(seconds: number): void {
    const clamped = Math.max(0, Math.min(this.ytDurationSec - 1, seconds));
    if (this.mode === 'yt' && this.ytPlayer && this.ytReady) {
      try {
        this.ytPlayer.seekTo(clamped, true);
        this.ytCurrentSec = clamped;
        this.emitSnapshot(true);
      } catch {
        // Ignore
      }
    } else if (this.mode === 'audio' && this.audio) {
      try {
        this.audio.currentTime = clamped;
        this.emitSnapshot(true);
      } catch {
        // Ignore
      }
    }
  }

  public primeGesture(): void {
    void this.ensureYtPlayer();
    if (this.ytPlayer && this.ytReady) {
      try {
        this.applyEffectiveVolume();
        if (!this.localMuted && this.spatialGain > 0.01) {
          this.ytPlayer.unMute();
        }
        if (this.activeVideoId && this.isAudiblyEnabled()) {
          this.ytPlayer.playVideo();
        }
      } catch {
        // Ignore
      }
    }
  }

  public unlockIfNeededOnGesture(): void {
    if (!this.isAudiblyEnabled()) return;
    if (this.mode === 'yt') {
      if (!this.ytPlayer && !this.ytInitializing) {
        void this.ensureYtPlayer();
        return;
      }
      if (
        this.ytPlayer &&
        this.ytReady &&
        (this.autoplayBlocked ||
          this.ytState === -1 ||
          this.ytState === 2 ||
          this.ytState === 5)
      ) {
        void this.unlockWithGesture();
      }
    } else if (this.mode === 'audio' && this.audio && this.audio.paused) {
      void this.unlockWithGesture();
    }
  }

  public async unlockWithGesture(): Promise<boolean> {
    this.autoplayBlocked = false;
    this.primeGesture();

    if (this.mode === 'yt') {
      const player = await this.ensureYtPlayer();
      if (!player) return false;
      try {
        this.applyEffectiveVolume();
        player.unMute();
        if (this.activeVideoId) {
          player.playVideo();
        } else if (this.youtubeCandidates.length > 0) {
          this.loadCurrentCandidate(true);
        }
        this.emitSnapshot(true);
        return true;
      } catch {
        return false;
      }
    }

    const el = this.ensureAudio();
    if (!el || !this.activePreviewUrl || !this.shouldPlay) return false;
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
    trackKey,
    youtubeIds,
    previewUrl,
    durationMs,
    startedAt,
    shouldPlay,
  }: SyncFullTrackParams): void {
    const validYtIds = (youtubeIds ?? []).filter((id) =>
      /^[A-Za-z0-9_-]{11}$/.test(id)
    );
    const prevStartedAtMs = this.startedAtMs;
    this.activePreviewUrl = previewUrl;
    this.targetDurationSec = Math.max(
      60,
      Math.round((durationMs || 200_000) / 1000)
    );
    this.startedAtMs = startedAt || 0;
    this.shouldPlay =
      shouldPlay && (validYtIds.length > 0 || Boolean(previewUrl));

    if (!this.shouldPlay) {
      if (this.autoplayWatchdogId !== null) {
        window.clearTimeout(this.autoplayWatchdogId);
        this.autoplayWatchdogId = null;
      }
      if (this.ytPlayer && this.ytReady) {
        try {
          this.ytPlayer.pauseVideo();
        } catch {
          // Ignore
        }
      }
      if (this.audio && !this.audio.paused) {
        this.audio.pause();
      }
      this.autoplayBlocked = false;
      setAmbientDucking(1);
      this.emitSnapshot(true);
      return;
    }

    if (validYtIds.length > 0) {
      if (this.audio && !this.audio.paused) {
        this.audio.pause();
      }
      const candidatesJoined = validYtIds.join(',');
      const prevJoined = this.youtubeCandidates.join(',');
      const changed =
        this.mode !== 'yt' ||
        this.activeTrackKey !== trackKey ||
        candidatesJoined !== prevJoined;

      this.mode = 'yt';
      if (changed) {
        this.activeTrackKey = trackKey;
        this.youtubeCandidates = validYtIds;
        this.candidateIndex = 0;
        this.activeVideoId = '';
        this.endedHandledForKey = '';
        this.loadCurrentCandidate(true);
      } else {
        // Sync seek position if DJ seeked or resumed at a new timestamp
        if (
          this.ytPlayer &&
          this.ytReady &&
          Math.abs(this.startedAtMs - prevStartedAtMs) > 2500
        ) {
          const expectedSec = this.computeSyncStartSeconds();
          if (Math.abs(this.ytCurrentSec - expectedSec) > 3.5) {
            try {
              this.ytPlayer.seekTo(expectedSec, true);
              this.ytCurrentSec = expectedSec;
            } catch {
              // Ignore
            }
          }
        }
        this.loadCurrentCandidate(false);
      }
      return;
    }

    // Fallback to previewUrl only while full-track YouTube IDs are still resolving
    this.activeTrackKey = trackKey;
    this.youtubeCandidates = [];
    this.activeVideoId = '';
    this.tryFallbackAudio();
  }

  public updateSpatialPosition(
    px: number,
    py: number,
    pz: number,
    globalSoundEnabled: boolean
  ): void {
    // Strictly confine speaker audio inside the Stadium footprint (pitch + piste + 2 grandstands)
    const absLx = Math.abs(px - STADIUM_CENTER_X);
    const absLz = Math.abs(pz - STADIUM_CENTER_Z);
    const inStadiumBounds = absLx <= 24.8 && absLz <= 21.0;

    let gain = 0;
    if (inStadiumBounds) {
      const dx = px - KARAOKE_SPEAKER_POS[0];
      const dy = (py - KARAOKE_SPEAKER_POS[1]) * 0.6;
      const dz = pz - KARAOKE_SPEAKER_POS[2];
      const dist = Math.hypot(dx, dy, dz);

      if (dist <= 16) {
        gain = 1;
      } else if (dist <= 44) {
        const t = (dist - 16) / 28;
        gain = 1 - t * 0.62; // 1.0 -> 0.38 across pitch & North stand
      } else {
        gain = 0.38;
      }

      // Smooth 1.8m fade right at the stadium perimeter gates so outside stadium = 0
      const edgeX = absLx > 23.0 ? Math.max(0, (24.8 - absLx) / 1.8) : 1;
      const edgeZ = absLz > 19.2 ? Math.max(0, (21.0 - absLz) / 1.8) : 1;
      gain *= Math.min(edgeX, edgeZ);
    }

    this.globalSoundEnabled = globalSoundEnabled;
    this.spatialGain = globalSoundEnabled ? gain : 0;
    this.applyEffectiveVolume();

    const audiblyPlaying = this.isAudiblyEnabled();
    const justEnteredAudibleZone = audiblyPlaying && !this.wasAudiblyEnabled;
    this.wasAudiblyEnabled = audiblyPlaying;

    if (this.mode === 'yt') {
      if (this.ytPlayer && this.ytReady && this.activeVideoId) {
        if (audiblyPlaying) {
          if (justEnteredAudibleZone) {
            // Jump to current live stadium song timestamp upon walking into the stadium!
            const liveSec = this.computeSyncStartSeconds();
            if (Math.abs(this.ytCurrentSec - liveSec) > 3.5) {
              try {
                this.ytPlayer.seekTo(liveSec, true);
                this.ytCurrentSec = liveSec;
              } catch {
                // Ignore
              }
            }
          }
          if (
            (this.ytState === 2 || this.ytState === 5 || this.ytState === -1) &&
            !this.autoplayBlocked
          ) {
            try {
              this.ytPlayer.playVideo();
              this.scheduleAutoplayWatchdog();
            } catch {
              // Ignore
            }
          }
          setAmbientDucking(Math.max(0.08, 1 - this.spatialGain * 0.92));
        } else {
          if (this.ytState === 1 || this.ytState === 3) {
            try {
              this.ytPlayer.pauseVideo();
            } catch {
              // Ignore
            }
          }
          setAmbientDucking(1);
        }
      } else if (audiblyPlaying && !this.ytInitializing) {
        void this.ensureYtPlayer();
      } else {
        setAmbientDucking(1);
      }
      this.emitSnapshot(false);
      return;
    }

    const el = this.audio;
    if (!el || !this.activePreviewUrl) {
      setAmbientDucking(1);
      return;
    }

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
    const eff =
      this.localMuted || !this.globalSoundEnabled
        ? 0
        : Math.max(0, Math.min(1, this.userVolume * this.spatialGain));

    if (this.audio) {
      this.audio.volume = eff;
    }

    if (this.ytPlayer && this.ytReady) {
      try {
        const pct = Math.round(eff * 100);
        this.ytPlayer.setVolume(pct);
        if (pct <= 0) {
          this.ytPlayer.mute();
        } else if (!this.localMuted) {
          this.ytPlayer.unMute();
        }
      } catch {
        // Ignore
      }
    }
  }

  public stopAndClear(): void {
    this.shouldPlay = false;
    this.autoplayBlocked = false;
    if (this.autoplayWatchdogId !== null) {
      window.clearTimeout(this.autoplayWatchdogId);
      this.autoplayWatchdogId = null;
    }
    if (this.ytPlayer && this.ytReady) {
      try {
        this.ytPlayer.pauseVideo();
      } catch {
        // Ignore
      }
    }
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
    }
    this.activePreviewUrl = null;
    setAmbientDucking(1);
    this.emitSnapshot(true);
  }
}

export const karaokeAudioEngine = new StadiumKaraokeAudioEngine();
