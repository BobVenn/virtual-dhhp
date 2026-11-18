import {
  getKaraokeSpeakerDistance,
  isPositionInStadiumKaraokeRegion,
  STADIUM_CENTER_X,
  STADIUM_CENTER_Z,
  STADIUM_KARAOKE_REGION_HALF_X,
  STADIUM_KARAOKE_REGION_HALF_Z,
} from '../data/stadium';
import { setAmbientDucking } from './audio';

export interface KaraokeAudioSnapshot {
  isPlayingAudio: boolean;
  isBuffering: boolean;
  autoplayBlocked: boolean;
  spatialAudibility: number; // 0..1 based on distance to South Grandstand speaker
  currentTimeSec: number;
  durationSec: number;
  isRegionallySynced: boolean;
  syncOffsetMs: number;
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
  pausedPositionSec?: number;
  shouldPlay: boolean;
}

const DRIFT_SEEK_TOLERANCE_SEC = 1.55;
const POST_PLAY_DRIFT_TOLERANCE_SEC = 1.15;
const SEEK_COOLDOWN_MS = 2400;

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
  private pausedPositionSec = 0;
  private lastAutoSeekAtMs = 0;
  private serverClockFn: (() => number) | null = null;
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

  public setServerClock(clockFn: (() => number) | null): void {
    this.serverClockFn = clockFn;
  }

  private getNowMs(): number {
    return this.serverClockFn ? this.serverClockFn() : Date.now();
  }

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
        const dur = this.ytPlayer.getDuration?.() ?? 0;
        if (Number.isFinite(dur) && dur > 35) {
          this.ytDurationSec = dur;
        } else {
          this.ytDurationSec = this.targetDurationSec;
        }

        if (!this.shouldPlay) {
          this.ytCurrentSec = Math.max(
            0,
            Math.min(this.ytDurationSec, this.pausedPositionSec)
          );
          return;
        }

        const cur = this.ytPlayer.getCurrentTime?.() ?? 0;
        if (Number.isFinite(cur) && cur >= 0) {
          this.ytCurrentSec = cur;
        }

        // Regional continuous drift lock: keep all stadium listeners aligned to exact same track second
        if (
          this.ytState === 1 &&
          this.isAudiblyEnabled() &&
          this.startedAtMs > 0 &&
          performance.now() - this.lastAutoSeekAtMs >= SEEK_COOLDOWN_MS
        ) {
          const expectedSec = this.computeExpectedLiveSeconds();
          const driftSec = Math.abs(this.ytCurrentSec - expectedSec);
          if (
            driftSec > DRIFT_SEEK_TOLERANCE_SEC &&
            expectedSec < this.ytDurationSec - 1.2
          ) {
            this.lastAutoSeekAtMs = performance.now();
            this.ytPlayer.seekTo(expectedSec, true);
            this.ytCurrentSec = expectedSec;
          }
        }

        // Safety completion check if YouTube stops on the final frame without firing ENDED
        if (
          this.ytState === 1 &&
          this.ytDurationSec > 35 &&
          this.ytCurrentSec >= this.ytDurationSec - 0.55
        ) {
          const endedKey = `${this.activeTrackKey}:${this.activeVideoId}`;
          if (this.endedHandledForKey !== endedKey) {
            this.endedHandledForKey = endedKey;
            this.emitSnapshot(true);
            this.onEndedCallback?.();
            return;
          }
        }

        if (this.ytState === 1 || this.ytState === 3) {
          this.emitSnapshot(false);
        }
      } catch {
        // Safe ignore transient postMessage error
      }
    }, 350);
  }

  private computeExpectedLiveSeconds(): number {
    const maxDur = Math.max(30, this.ytDurationSec || this.targetDurationSec);
    if (!this.shouldPlay) {
      return Math.max(0, Math.min(maxDur - 0.2, this.pausedPositionSec));
    }
    if (this.startedAtMs <= 0) {
      return Math.max(0, Math.min(maxDur - 0.2, this.pausedPositionSec));
    }
    const elapsedSec = (this.getNowMs() - this.startedAtMs) / 1000;
    if (!Number.isFinite(elapsedSec) || elapsedSec <= 0) return 0;
    return Math.max(0, Math.min(maxDur - 0.25, elapsedSec));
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
            const expectedSec = this.computeExpectedLiveSeconds();
            if (Math.abs(this.ytCurrentSec - expectedSec) > 0.9) {
              this.lastAutoSeekAtMs = performance.now();
              this.ytPlayer.seekTo(expectedSec, true);
              this.ytCurrentSec = expectedSec;
            }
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
    this.ytDurationSec = this.targetDurationSec;
    this.ytCurrentSec = this.computeExpectedLiveSeconds();

    try {
      this.applyEffectiveVolume();
      this.lastAutoSeekAtMs = performance.now();
      if (this.shouldPlay) {
        this.ytPlayer.loadVideoById({
          videoId: vid,
          startSeconds: Number(this.ytCurrentSec.toFixed(2)),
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
          startSeconds: Number(this.ytCurrentSec.toFixed(2)),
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
      // PLAYING: immediately lock to authoritative regional timestamp if buffering introduced lag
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
        const cur = this.ytPlayer?.getCurrentTime?.() ?? this.ytCurrentSec;
        if (Number.isFinite(cur) && cur >= 0) {
          this.ytCurrentSec = cur;
        }
        if (
          this.isAudiblyEnabled() &&
          this.startedAtMs > 0 &&
          performance.now() - this.lastAutoSeekAtMs >= 900
        ) {
          const expectedSec = this.computeExpectedLiveSeconds();
          if (
            Math.abs(this.ytCurrentSec - expectedSec) > POST_PLAY_DRIFT_TOLERANCE_SEC &&
            expectedSec < this.ytDurationSec - 1.2
          ) {
            this.lastAutoSeekAtMs = performance.now();
            this.ytPlayer?.seekTo(expectedSec, true);
            this.ytCurrentSec = expectedSec;
          }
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
        (this.ytCurrentSec >= 5 || this.computeExpectedLiveSeconds() >= 10)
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
        if (
          this.isAudiblyEnabled() &&
          this.startedAtMs > 0 &&
          Number.isFinite(el.duration) &&
          el.duration > 3 &&
          performance.now() - this.lastAutoSeekAtMs >= SEEK_COOLDOWN_MS
        ) {
          const expected = Math.min(
            el.duration - 0.3,
            Math.max(0, ((this.getNowMs() - this.startedAtMs) / 1000) % el.duration)
          );
          if (Math.abs(el.currentTime - expected) > DRIFT_SEEK_TOLERANCE_SEC) {
            this.lastAutoSeekAtMs = performance.now();
            try {
              el.currentTime = expected;
            } catch {
              // Ignore
            }
          }
        }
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
      const startOffset = Math.max(0, Math.min(28, this.computeExpectedLiveSeconds()));
      try {
        el.currentTime = startOffset;
      } catch {
        // Ignore before metadata loads
      }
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
    const expectedSec = this.computeExpectedLiveSeconds();
    if (this.mode === 'yt') {
      const shownSec = this.shouldPlay ? this.ytCurrentSec : this.pausedPositionSec;
      const offsetMs = this.shouldPlay
        ? Math.round((shownSec - expectedSec) * 1000)
        : 0;
      return {
        isPlayingAudio: this.ytState === 1,
        isBuffering: this.ytState === 3 || this.ytInitializing,
        autoplayBlocked: this.autoplayBlocked,
        spatialAudibility: this.spatialGain,
        currentTimeSec: shownSec,
        durationSec: Math.max(60, this.ytDurationSec || this.targetDurationSec),
        isRegionallySynced:
          this.spatialGain > 0.01 &&
          (!this.shouldPlay ||
            (this.ytState === 1 && Math.abs(offsetMs) <= 1800)),
        syncOffsetMs: offsetMs,
      };
    }

    const el = this.audio;
    const audioDur =
      el && Number.isFinite(el.duration) && el.duration > 1
        ? el.duration
        : this.targetDurationSec;
    const curAudioSec =
      this.mode === 'audio' && el && Number.isFinite(el.currentTime)
        ? el.currentTime
        : this.pausedPositionSec;
    const playingAudio = Boolean(
      this.mode === 'audio' && el && !el.paused && !el.ended && this.activePreviewUrl
    );
    return {
      isPlayingAudio: playingAudio,
      isBuffering: false,
      autoplayBlocked: this.autoplayBlocked,
      spatialAudibility: this.spatialGain,
      currentTimeSec: this.shouldPlay ? curAudioSec : this.pausedPositionSec,
      durationSec: audioDur,
      isRegionallySynced: this.spatialGain > 0.01 && (!this.shouldPlay || playingAudio),
      syncOffsetMs: 0,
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
    const clamped = Math.max(0, Math.min(this.ytDurationSec - 0.5, seconds));
    this.lastAutoSeekAtMs = performance.now();
    this.pausedPositionSec = clamped;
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
          const expectedSec = this.computeExpectedLiveSeconds();
          if (Math.abs(this.ytCurrentSec - expectedSec) > 1.1) {
            this.lastAutoSeekAtMs = performance.now();
            this.ytPlayer.seekTo(expectedSec, true);
            this.ytCurrentSec = expectedSec;
          }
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
          const expectedSec = this.computeExpectedLiveSeconds();
          if (Math.abs(this.ytCurrentSec - expectedSec) > 1.0) {
            this.lastAutoSeekAtMs = performance.now();
            player.seekTo(expectedSec, true);
            this.ytCurrentSec = expectedSec;
          }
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
      const expectedSec = this.computeExpectedLiveSeconds();
      if (
        Number.isFinite(el.duration) &&
        el.duration > 3 &&
        Math.abs(el.currentTime - expectedSec) > 1.0
      ) {
        this.lastAutoSeekAtMs = performance.now();
        el.currentTime = Math.min(el.duration - 0.3, expectedSec);
      }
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
    pausedPositionSec = 0,
    shouldPlay,
  }: SyncFullTrackParams): void {
    const validYtIds = (youtubeIds ?? []).filter((id) =>
      /^[A-Za-z0-9_-]{11}$/.test(id)
    );
    const prevStartedAtMs = this.startedAtMs;
    const prevPausedSec = this.pausedPositionSec;
    const wasShouldPlay = this.shouldPlay;

    this.activePreviewUrl = previewUrl;
    this.targetDurationSec = Math.max(
      60,
      Math.round((durationMs || 200_000) / 1000)
    );
    this.startedAtMs = startedAt || 0;
    this.pausedPositionSec = Math.max(
      0,
      Math.min(this.targetDurationSec, pausedPositionSec || 0)
    );
    this.shouldPlay =
      shouldPlay && (validYtIds.length > 0 || Boolean(previewUrl));

    if (!this.shouldPlay) {
      if (this.autoplayWatchdogId !== null) {
        window.clearTimeout(this.autoplayWatchdogId);
        this.autoplayWatchdogId = null;
      }
      if (this.ytPlayer && this.ytReady) {
        try {
          if (Math.abs(this.pausedPositionSec - prevPausedSec) > 0.5) {
            this.ytPlayer.seekTo(this.pausedPositionSec, true);
          }
          this.ytPlayer.pauseVideo();
        } catch {
          // Ignore
        }
      }
      this.ytCurrentSec = this.pausedPositionSec;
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
        // Instant propagation when any player near the speaker seeks, resumes, or restarts
        if (
          this.ytPlayer &&
          this.ytReady &&
          (!wasShouldPlay || Math.abs(this.startedAtMs - prevStartedAtMs) > 550)
        ) {
          const expectedSec = this.computeExpectedLiveSeconds();
          if (Math.abs(this.ytCurrentSec - expectedSec) > 0.85) {
            try {
              this.lastAutoSeekAtMs = performance.now();
              this.ytPlayer.seekTo(expectedSec, true);
              this.ytCurrentSec = expectedSec;
            } catch {
              // Ignore
            }
          }
        }
        this.loadCurrentCandidate(false);
        this.emitSnapshot(true);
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
    // Strictly confine speaker audio inside the Stadium acoustic region (pitch + piste + 2 grandstands)
    const inStadiumBounds = isPositionInStadiumKaraokeRegion(px, pz);
    const absLx = Math.abs(px - STADIUM_CENTER_X);
    const absLz = Math.abs(pz - STADIUM_CENTER_Z);

    let gain = 0;
    if (inStadiumBounds) {
      const dist = getKaraokeSpeakerDistance(px, py, pz);

      if (dist <= 16) {
        gain = 1;
      } else if (dist <= 44) {
        const t = (dist - 16) / 28;
        gain = 1 - t * 0.62; // 1.0 -> 0.38 across pitch & North stand
      } else {
        gain = 0.38;
      }

      // Smooth 1.8m fade right at the stadium perimeter gates so outside stadium = 0
      const fadeZone = 1.8;
      const edgeX =
        absLx > STADIUM_KARAOKE_REGION_HALF_X - fadeZone
          ? Math.max(0, (STADIUM_KARAOKE_REGION_HALF_X - absLx) / fadeZone)
          : 1;
      const edgeZ =
        absLz > STADIUM_KARAOKE_REGION_HALF_Z - fadeZone
          ? Math.max(0, (STADIUM_KARAOKE_REGION_HALF_Z - absLz) / fadeZone)
          : 1;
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
            // Jump immediately to authoritative live stadium song timestamp upon entering the stadium!
            const liveSec = this.computeExpectedLiveSeconds();
            if (Math.abs(this.ytCurrentSec - liveSec) > 0.9) {
              try {
                this.lastAutoSeekAtMs = performance.now();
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
