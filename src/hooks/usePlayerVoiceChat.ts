import { MutableRefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  multiplayerClient,
  VoiceOutboxEntry,
  VoicePeerSignalState,
} from '../services/multiplayerService';
import { MultiplayerStatus, RemotePlayerState } from '../types/campus';
import { setAmbientVoiceDuck } from '../utils/audio';
import { REMOTE_LIVE_POSES } from '../utils/bikeRideRuntime';

export type VoiceChatStatus = 'off' | 'joining' | 'connected' | 'error';

export interface VoicePeerInfo {
  sessionId: string;
  name: string;
  classGroup: string;
  muted: boolean;
  speaking: boolean;
  distanceMeters: number | null;
  inRange: boolean;
}

interface PeerPlaybackGraph {
  stream: MediaStream;
  source: MediaStreamAudioSourceNode;
  highpass: BiquadFilterNode;
  preGain: GainNode;
  compressor: DynamicsCompressorNode;
}

interface UsePlayerVoiceChatOptions {
  enabled: boolean;
  multiplayerStatus: MultiplayerStatus;
  sessionId: string;
  playerName: string;
  classGroup: string;
  playerPosRef: MutableRefObject<THREE.Vector3>;
  remotePlayers: RemotePlayerState[];
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export const VOICE_PROXIMITY_FULL_M = 10;
export const VOICE_PROXIMITY_MAX_M = 24;
const VAD_RMS_THRESHOLD = 0.02;
const VAD_HOLD_MS = 380;

function computeProximityVolume(distance: number | null): number {
  if (distance === null || !Number.isFinite(distance)) return 0;
  if (distance <= VOICE_PROXIMITY_FULL_M) return 1;
  if (distance >= VOICE_PROXIMITY_MAX_M) return 0;
  const ratio =
    1 -
    (distance - VOICE_PROXIMITY_FULL_M) /
      (VOICE_PROXIMITY_MAX_M - VOICE_PROXIMITY_FULL_M);
  return Math.max(0, Math.min(1, Math.pow(ratio, 1.15)));
}

function mapMicErrorMessage(err: unknown): string {
  const errObj = err as { name?: string; message?: string } | undefined;
  const name = errObj?.name ?? '';
  const msg = errObj?.message ?? '';
  if (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    /denied|permission/i.test(msg)
  ) {
    return 'Trình duyệt chưa cấp quyền Microphone. Bạn có thể cấp quyền hoặc chọn "Chỉ nghe".';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'Không tìm thấy thiết bị Microphone. Bạn vẫn có thể chọn "Chỉ nghe" người khác.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Microphone đang được ứng dụng khác sử dụng.';
  }
  return 'Không thể bật Microphone lúc này. Bạn có thể thử lại hoặc dùng chế độ "Chỉ nghe".';
}

function isStaticVercelLikeHost(): boolean {
  if (typeof window === 'undefined') return false;
  return /\.vercel\.app$/i.test(window.location.hostname);
}

function findPrimaryAudioTransceiver(
  pc: RTCPeerConnection
): RTCRtpTransceiver | undefined {
  const list = pc.getTransceivers();
  return (
    list.find(
      (t) =>
        t.mid !== null &&
        (t.receiver.track?.kind === 'audio' || t.sender.track?.kind === 'audio')
    ) ??
    list.find((t) => t.mid !== null) ??
    list[0]
  );
}

export function usePlayerVoiceChat({
  enabled,
  multiplayerStatus,
  sessionId,
  playerName,
  classGroup,
  playerPosRef,
  remotePlayers,
}: UsePlayerVoiceChatOptions) {
  const [status, setStatus] = useState<VoiceChatStatus>('off');
  const [micEnabled, setMicEnabled] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [voiceGainBoost, setVoiceGainBoostState] = useState<number>(2.4);
  const [pushToTalkMode, setPushToTalkModeState] = useState(false);
  const [pttHolding, setPttHolding] = useState(false);
  const [localSpeaking, setLocalSpeaking] = useState(false);
  const [rawPeers, setRawPeers] = useState<VoicePeerSignalState[]>([]);
  const [peerDistances, setPeerDistances] = useState<Record<string, number | null>>(
    {}
  );
  const [mutedPeerIds, setMutedPeerIds] = useState<Set<string>>(() => new Set());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [audioUnlockNeeded, setAudioUnlockNeeded] = useState(false);

  const transportModeRef = useRef<'none' | 'firebase' | 'ws'>('none');
  const wsRef = useRef<WebSocket | null>(null);
  const unsubFirebaseRef = useRef<(() => void) | null>(null);

  const localStreamRef = useRef<MediaStream | null>(null);
  const vadCloneTrackRef = useRef<MediaStreamTrack | null>(null);
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const audioElsRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const playbackCtxRef = useRef<AudioContext | null>(null);
  const peerPlaybackGraphRef = useRef<Map<string, PeerPlaybackGraph>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const peerTaskQueueRef = useRef<Map<string, Promise<void>>>(new Map());

  // Firebase RTDB outbox & dedupe state per peer
  const outboxSdpRef = useRef<Map<string, { sdp: string; sdpAt: number }>>(new Map());
  const outboxIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const outboxTimersRef = useRef<Map<string, number>>(new Map());
  const processedSdpAtRef = useRef<Map<string, number>>(new Map());
  const processedIceStateRef = useRef<Map<string, { sdpAt: number; count: number }>>(
    new Map()
  );

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const vadTimerRef = useRef<number | null>(null);
  const lastVoiceActiveAtRef = useRef(0);
  const lastSentStateRef = useRef<{ muted: boolean; speaking: boolean }>({
    muted: false,
    speaking: false,
  });

  const remotePlayersRef = useRef(remotePlayers);
  remotePlayersRef.current = remotePlayers;
  const sessionIdRef = useRef(sessionId);
  sessionIdRef.current = sessionId;
  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;
  const classGroupRef = useRef(classGroup);
  classGroupRef.current = classGroup;
  const multiplayerStatusRef = useRef(multiplayerStatus);
  multiplayerStatusRef.current = multiplayerStatus;
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;
  const isDeafenedRef = useRef(isDeafened);
  isDeafenedRef.current = isDeafened;
  const voiceGainBoostRef = useRef(voiceGainBoost);
  voiceGainBoostRef.current = voiceGainBoost;
  const pushToTalkModeRef = useRef(pushToTalkMode);
  pushToTalkModeRef.current = pushToTalkMode;
  const pttHoldingRef = useRef(pttHolding);
  pttHoldingRef.current = pttHolding;
  const mutedPeerIdsRef = useRef(mutedPeerIds);
  mutedPeerIdsRef.current = mutedPeerIds;
  const micEnabledRef = useRef(micEnabled);
  micEnabledRef.current = micEnabled;
  const statusRef = useRef(status);
  statusRef.current = status;

  const ensurePlaybackAudioCtx = useCallback((): AudioContext | null => {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextCtor) return null;
    if (!playbackCtxRef.current || playbackCtxRef.current.state === 'closed') {
      try {
        playbackCtxRef.current = new AudioContextCtor();
      } catch {
        return null;
      }
    }
    if (playbackCtxRef.current.state === 'suspended') {
      void playbackCtxRef.current.resume().catch(() => {});
    }
    return playbackCtxRef.current;
  }, []);

  const disconnectPeerPlaybackGraph = useCallback((peerId: string) => {
    const graph = peerPlaybackGraphRef.current.get(peerId);
    if (!graph) return;
    try {
      graph.source.disconnect();
      graph.highpass.disconnect();
      graph.preGain.disconnect();
      graph.compressor.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    peerPlaybackGraphRef.current.delete(peerId);
  }, []);

  const attachPeerPlaybackGraph = useCallback(
    (peerId: string, stream: MediaStream) => {
      const ctx = ensurePlaybackAudioCtx();
      if (!ctx) return;
      const existing = peerPlaybackGraphRef.current.get(peerId);
      if (existing && existing.stream === stream) return;
      if (existing) {
        disconnectPeerPlaybackGraph(peerId);
      }
      try {
        const source = ctx.createMediaStreamSource(stream);
        const highpass = ctx.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.value = 105;

        const preGain = ctx.createGain();
        preGain.gain.value = 0;

        // Soft limiter/leveler so quiet phone mics boost cleanly without harsh clipping
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -14;
        compressor.knee.value = 12;
        compressor.ratio.value = 8;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.14;

        source.connect(highpass);
        highpass.connect(preGain);
        preGain.connect(compressor);
        compressor.connect(ctx.destination);

        peerPlaybackGraphRef.current.set(peerId, {
          stream,
          source,
          highpass,
          preGain,
          compressor,
        });
      } catch {
        // Fallback to raw <audio> element volume if WebAudio source fails
      }
    },
    [disconnectPeerPlaybackGraph, ensurePlaybackAudioCtx]
  );

  const enqueuePeerTask = useCallback(
    (peerId: string, task: () => Promise<void>) => {
      const prev = peerTaskQueueRef.current.get(peerId) ?? Promise.resolve();
      const next = prev
        .catch(() => {})
        .then(task)
        .catch(() => {});
      peerTaskQueueRef.current.set(peerId, next);
      return next;
    },
    []
  );

  const flushFirebaseOutbox = useCallback((peerId: string) => {
    const existingTimer = outboxTimersRef.current.get(peerId);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
      outboxTimersRef.current.delete(peerId);
    }
    if (transportModeRef.current !== 'firebase') return;
    const sdpRecord = outboxSdpRef.current.get(peerId);
    const iceList = outboxIceRef.current.get(peerId) ?? [];
    if (!sdpRecord && iceList.length === 0) return;

    const entry: VoiceOutboxEntry = {
      ...(sdpRecord ? { sdp: sdpRecord.sdp, sdpAt: sdpRecord.sdpAt } : {}),
      ...(iceList.length > 0
        ? { ice: JSON.stringify(iceList.slice(-24)), iceAt: Date.now() }
        : {}),
    };
    void multiplayerClient.sendVoiceSignal(peerId, entry);
  }, []);

  const queueFirebaseOutboxFlush = useCallback(
    (peerId: string, immediate = false) => {
      if (immediate) {
        flushFirebaseOutbox(peerId);
        return;
      }
      if (outboxTimersRef.current.has(peerId)) return;
      const timer = window.setTimeout(() => {
        outboxTimersRef.current.delete(peerId);
        flushFirebaseOutbox(peerId);
      }, 90);
      outboxTimersRef.current.set(peerId, timer);
    },
    [flushFirebaseOutbox]
  );

  const sendSignalPayload = useCallback(
    (
      peerId: string,
      kind: 'sdp' | 'candidate',
      payload: RTCSessionDescriptionInit | RTCIceCandidateInit
    ) => {
      if (transportModeRef.current === 'firebase') {
        if (kind === 'sdp') {
          outboxSdpRef.current.set(peerId, {
            sdp: JSON.stringify(payload),
            sdpAt: Date.now(),
          });
          outboxIceRef.current.set(peerId, []);
          queueFirebaseOutboxFlush(peerId, true);
        } else {
          const prev = outboxIceRef.current.get(peerId) ?? [];
          if (prev.length < 24) {
            prev.push(payload as RTCIceCandidateInit);
            outboxIceRef.current.set(peerId, prev);
            queueFirebaseOutboxFlush(peerId, false);
          }
        }
        return;
      }

      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(
            JSON.stringify({
              type: 'signal',
              targetId: peerId,
              signal: kind === 'sdp' ? { sdp: payload } : { candidate: payload },
            })
          );
        } catch {
          // Ignore send errors on closing socket
        }
      }
    },
    [queueFirebaseOutboxFlush]
  );

  const emitLocalVoiceState = useCallback((muted: boolean, speaking: boolean) => {
    const effectiveSpeaking = muted ? false : speaking;
    if (
      lastSentStateRef.current.muted === muted &&
      lastSentStateRef.current.speaking === effectiveSpeaking
    ) {
      return;
    }
    lastSentStateRef.current = { muted, speaking: effectiveSpeaking };

    if (transportModeRef.current === 'firebase') {
      void multiplayerClient.setVoicePresence({
        active: true,
        muted,
        speaking: effectiveSpeaking,
      });
      return;
    }

    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(
          JSON.stringify({
            type: 'state',
            muted,
            speaking: effectiveSpeaking,
          })
        );
      } catch {
        // Ignore
      }
    }
  }, []);

  const applyEffectiveMicTrackState = useCallback(
    (mutedFlag: boolean, pttMode: boolean, holdingPtt: boolean) => {
      const effectiveMuted = !micEnabledRef.current || mutedFlag || (pttMode && !holdingPtt);
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = !effectiveMuted;
        });
      }
      if (effectiveMuted) {
        setLocalSpeaking(false);
        emitLocalVoiceState(true, false);
      } else {
        emitLocalVoiceState(false, false);
      }
    },
    [emitLocalVoiceState]
  );

  const getPeerDistance = useCallback(
    (peerId: string): number | null => {
      const myPos = playerPosRef.current;
      const livePose = REMOTE_LIVE_POSES.get(peerId);
      if (livePose) {
        return Math.hypot(livePose.x - myPos.x, livePose.z - myPos.z);
      }
      const fallback = remotePlayersRef.current.find((p) => p.id === peerId);
      if (fallback) {
        return Math.hypot(fallback.x - myPos.x, fallback.z - myPos.z);
      }
      return null;
    },
    [playerPosRef]
  );

  const syncAllPeerAudioVolumes = useCallback((): Record<string, number | null> => {
    const distSnapshot: Record<string, number | null> = {};
    const ctx = playbackCtxRef.current;
    const useWebAudioBoost = Boolean(ctx && ctx.state === 'running');

    audioElsRef.current.forEach((audioEl, peerId) => {
      const dist = getPeerDistance(peerId);
      distSnapshot[peerId] = dist !== null ? Math.round(dist) : null;
      const vol = computeProximityVolume(dist);
      const isLocallyMuted =
        isDeafenedRef.current || mutedPeerIdsRef.current.has(peerId) || vol <= 0;

      const graph = peerPlaybackGraphRef.current.get(peerId);
      if (useWebAudioBoost && graph && ctx) {
        // Keep Chrome's <audio> element active (muted) to pump WebRTC decoder,
        // while Web Audio GainNode + DynamicsCompressor outputs boosted clear speech
        audioEl.muted = true;
        const targetGain = isLocallyMuted ? 0 : vol * voiceGainBoostRef.current;
        graph.preGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.03);
      } else {
        audioEl.muted = isLocallyMuted;
        audioEl.volume = isLocallyMuted ? 0 : Math.min(1, vol);
      }
    });
    return distSnapshot;
  }, [getPeerDistance]);

  const unlockAudioPlayback = useCallback(() => {
    const ctx = ensurePlaybackAudioCtx();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        syncAllPeerAudioVolumes();
      });
    }
    let stillBlocked = false;
    audioElsRef.current.forEach((audioEl) => {
      if (audioEl.paused && audioEl.srcObject) {
        void audioEl.play().catch(() => {
          stillBlocked = true;
          setAudioUnlockNeeded(true);
        });
      }
    });
    if (!stillBlocked) {
      setAudioUnlockNeeded(false);
    }
    syncAllPeerAudioVolumes();
  }, [ensurePlaybackAudioCtx, syncAllPeerAudioVolumes]);

  const cleanupPeerConnection = useCallback(
    (peerId: string) => {
      const timer = outboxTimersRef.current.get(peerId);
      if (timer !== undefined) {
        window.clearTimeout(timer);
        outboxTimersRef.current.delete(peerId);
      }
      outboxSdpRef.current.delete(peerId);
      outboxIceRef.current.delete(peerId);
      processedSdpAtRef.current.delete(peerId);
      processedIceStateRef.current.delete(peerId);
      peerTaskQueueRef.current.delete(peerId);
      if (transportModeRef.current === 'firebase') {
        multiplayerClient.clearVoiceTarget(peerId);
      }

      disconnectPeerPlaybackGraph(peerId);

      const pc = pcsRef.current.get(peerId);
      if (pc) {
        try {
          pc.onicecandidate = null;
          pc.ontrack = null;
          pc.onconnectionstatechange = null;
          pc.close();
        } catch {
          // Ignore
        }
        pcsRef.current.delete(peerId);
      }
      pendingIceRef.current.delete(peerId);

      const audioEl = audioElsRef.current.get(peerId);
      if (audioEl) {
        try {
          audioEl.pause();
          audioEl.srcObject = null;
        } catch {
          // Ignore
        }
        audioElsRef.current.delete(peerId);
      }
    },
    [disconnectPeerPlaybackGraph]
  );

  const stopVadMonitor = useCallback(() => {
    if (vadTimerRef.current !== null) {
      window.clearInterval(vadTimerRef.current);
      vadTimerRef.current = null;
    }
    if (vadCloneTrackRef.current) {
      try {
        vadCloneTrackRef.current.stop();
      } catch {
        // Ignore
      }
      vadCloneTrackRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        void audioCtxRef.current.close();
      } catch {
        // Ignore
      }
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setLocalSpeaking(false);
  }, []);

  const startVadMonitor = useCallback(
    (stream: MediaStream) => {
      stopVadMonitor();
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      const sourceTrack = stream.getAudioTracks()[0];
      if (!AudioContextCtor || !sourceTrack) return;

      try {
        // Clone the track so AudioContext never touches WebRTC's native 48kHz Opus capture track on Android
        const clonedTrack = sourceTrack.clone();
        vadCloneTrackRef.current = clonedTrack;
        const vadStream = new MediaStream([clonedTrack]);

        const ctx = new AudioContextCtor();
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const source = ctx.createMediaStreamSource(vadStream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.35;
        source.connect(analyser);

        audioCtxRef.current = ctx;
        analyserRef.current = analyser;
        const buffer = new Float32Array(analyser.fftSize);

        vadTimerRef.current = window.setInterval(() => {
          if (!analyserRef.current) return;
          const effectivelyMuted =
            !micEnabledRef.current ||
            isMutedRef.current ||
            (pushToTalkModeRef.current && !pttHoldingRef.current);
          if (effectivelyMuted) {
            setLocalSpeaking((prev) => {
              if (prev) emitLocalVoiceState(true, false);
              return false;
            });
            return;
          }
          analyserRef.current.getFloatTimeDomainData(buffer);
          let sumSq = 0;
          for (let i = 0; i < buffer.length; i++) {
            const v = buffer[i];
            sumSq += v * v;
          }
          const rms = Math.sqrt(sumSq / buffer.length);
          const now = Date.now();
          if (rms >= VAD_RMS_THRESHOLD) {
            lastVoiceActiveAtRef.current = now;
          }
          const speaking = now - lastVoiceActiveAtRef.current <= VAD_HOLD_MS;
          setLocalSpeaking((prev) => {
            if (prev !== speaking) {
              emitLocalVoiceState(false, speaking);
            }
            return speaking;
          });
        }, 120);
      } catch {
        // Ignore AudioContext restriction if unavailable
      }
    },
    [emitLocalVoiceState, stopVadMonitor]
  );

  const stopAllMediaAndConnections = useCallback(() => {
    stopVadMonitor();

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore
        }
      });
      localStreamRef.current = null;
    }

    Array.from(pcsRef.current.keys()).forEach((peerId) => {
      cleanupPeerConnection(peerId);
    });
    pcsRef.current.clear();
    audioElsRef.current.clear();
    peerPlaybackGraphRef.current.clear();
    if (playbackCtxRef.current) {
      try {
        void playbackCtxRef.current.close();
      } catch {
        // Ignore
      }
      playbackCtxRef.current = null;
    }
    pendingIceRef.current.clear();
    peerTaskQueueRef.current.clear();
    outboxTimersRef.current.forEach((t) => window.clearTimeout(t));
    outboxTimersRef.current.clear();
    outboxSdpRef.current.clear();
    outboxIceRef.current.clear();
    processedSdpAtRef.current.clear();
    processedIceStateRef.current.clear();
  }, [cleanupPeerConnection, stopVadMonitor]);

  const leaveVoice = useCallback(() => {
    setAmbientVoiceDuck(false);
    if (transportModeRef.current === 'firebase') {
      void multiplayerClient.setVoicePresence({
        active: false,
        muted: false,
        speaking: false,
      });
    }
    transportModeRef.current = 'none';

    unsubFirebaseRef.current?.();
    unsubFirebaseRef.current = null;

    const ws = wsRef.current;
    wsRef.current = null;
    if (ws) {
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'leave' }));
        }
        ws.close();
      } catch {
        // Ignore
      }
    }

    stopAllMediaAndConnections();
    setRawPeers([]);
    setPeerDistances({});
    setMicEnabled(false);
    setIsMuted(false);
    setPttHolding(false);
    setLocalSpeaking(false);
    setAudioUnlockNeeded(false);
    setErrorMessage(null);
    lastSentStateRef.current = { muted: false, speaking: false };
    setStatus('off');
  }, [stopAllMediaAndConnections]);

  const getOrCreatePeerConnection = useCallback(
    (peerId: string): RTCPeerConnection | null => {
      if (!peerId || peerId === sessionIdRef.current) return null;
      let pc = pcsRef.current.get(peerId);
      if (pc) return pc;

      pc = new RTCPeerConnection(RTC_CONFIG);
      pcsRef.current.set(peerId, pc);

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignalPayload(peerId, 'candidate', event.candidate.toJSON());
        }
      };

      pc.ontrack = (event) => {
        const stream =
          event.streams && event.streams[0]
            ? event.streams[0]
            : new MediaStream([event.track]);
        let audioEl = audioElsRef.current.get(peerId);
        if (!audioEl) {
          audioEl = new Audio();
          audioEl.autoplay = true;
          audioEl.setAttribute('playsinline', 'true');
          audioElsRef.current.set(peerId, audioEl);
        }
        if (audioEl.srcObject !== stream) {
          audioEl.srcObject = stream;
        }
        attachPeerPlaybackGraph(peerId, stream);
        syncAllPeerAudioVolumes();
        void audioEl.play().catch(() => {
          setAudioUnlockNeeded(true);
        });
      };

      pc.onconnectionstatechange = () => {
        if (!pc) return;
        if (pc.connectionState === 'failed') {
          try {
            pc.restartIce();
          } catch {
            // Ignore
          }
        }
      };

      return pc;
    },
    [attachPeerPlaybackGraph, sendSignalPayload, syncAllPeerAudioVolumes]
  );

  const ensurePeerConnection = useCallback(
    (peerId: string, initiateOffer: boolean) => {
      return enqueuePeerTask(peerId, async () => {
        const pc = getOrCreatePeerConnection(peerId);
        if (!pc) return;

        if (initiateOffer && pc.getTransceivers().length === 0) {
          const localTrack = localStreamRef.current?.getAudioTracks()[0] ?? null;
          if (localTrack && localStreamRef.current) {
            pc.addTransceiver(localTrack, {
              direction: 'sendrecv',
              streams: [localStreamRef.current],
            });
          } else {
            pc.addTransceiver('audio', {
              direction: 'recvonly',
            });
          }

          const offer = await pc.createOffer({ offerToReceiveAudio: true });
          await pc.setLocalDescription(offer);
          if (pc.localDescription) {
            sendSignalPayload(peerId, 'sdp', pc.localDescription.toJSON());
          }
        }
      });
    },
    [enqueuePeerTask, getOrCreatePeerConnection, sendSignalPayload]
  );

  const handleIncomingSignal = useCallback(
    (
      fromId: string,
      signal: { sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit }
    ) => {
      return enqueuePeerTask(fromId, async () => {
        const pc = getOrCreatePeerConnection(fromId);
        if (!pc) return;

        if (signal.sdp) {
          const desc = new RTCSessionDescription(signal.sdp);
          if (desc.type === 'offer' && pc.signalingState !== 'stable') {
            const isPolite = sessionIdRef.current > fromId;
            if (!isPolite) {
              return;
            }
            await pc.setLocalDescription({ type: 'rollback' });
          }

          await pc.setRemoteDescription(desc);

          const queued = pendingIceRef.current.get(fromId);
          if (queued && queued.length > 0) {
            pendingIceRef.current.delete(fromId);
            for (const cand of queued) {
              try {
                await pc.addIceCandidate(new RTCIceCandidate(cand));
              } catch {
                // Ignore stale ICE
              }
            }
          }

          if (desc.type === 'offer') {
            const localTrack = localStreamRef.current?.getAudioTracks()[0] ?? null;
            const transceiver = findPrimaryAudioTransceiver(pc);
            if (transceiver) {
              if (localTrack) {
                if (transceiver.sender.track !== localTrack) {
                  await transceiver.sender.replaceTrack(localTrack);
                }
                transceiver.direction = 'sendrecv';
              } else {
                transceiver.direction = 'recvonly';
              }
            } else if (localTrack && localStreamRef.current) {
              pc.addTrack(localTrack, localStreamRef.current);
            }

            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            if (pc.localDescription) {
              sendSignalPayload(fromId, 'sdp', pc.localDescription.toJSON());
            }
          }
          return;
        }

        if (signal.candidate) {
          if (pc.remoteDescription && pc.remoteDescription.type) {
            await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
          } else {
            const existing = pendingIceRef.current.get(fromId) ?? [];
            existing.push(signal.candidate);
            pendingIceRef.current.set(fromId, existing);
          }
        }
      });
    },
    [enqueuePeerTask, getOrCreatePeerConnection, sendSignalPayload]
  );

  const handleFirebaseSignalEntry = useCallback(
    async (fromId: string, entry: VoiceOutboxEntry) => {
      const sdpAt = Number(entry.sdpAt ?? 0);
      if (typeof entry.sdp === 'string' && sdpAt > 0) {
        const prevSdpAt = processedSdpAtRef.current.get(fromId) ?? 0;
        if (sdpAt > prevSdpAt) {
          processedSdpAtRef.current.set(fromId, sdpAt);
          try {
            const parsedSdp = JSON.parse(entry.sdp) as RTCSessionDescriptionInit;
            await handleIncomingSignal(fromId, { sdp: parsedSdp });
          } catch {
            // Ignore malformed SDP JSON
          }
        }
      }

      if (typeof entry.ice === 'string') {
        try {
          const list = JSON.parse(entry.ice) as RTCIceCandidateInit[];
          if (!Array.isArray(list) || list.length === 0) return;
          const prevIceState = processedIceStateRef.current.get(fromId);
          let startIdx = 0;
          if (
            prevIceState &&
            prevIceState.sdpAt === sdpAt &&
            list.length >= prevIceState.count
          ) {
            startIdx = prevIceState.count;
          }
          processedIceStateRef.current.set(fromId, {
            sdpAt,
            count: list.length,
          });
          for (let i = startIdx; i < list.length; i++) {
            await handleIncomingSignal(fromId, { candidate: list[i] });
          }
        } catch {
          // Ignore malformed ICE JSON
        }
      }
    },
    [handleIncomingSignal]
  );

  const syncPeerConnectionsList = useCallback(
    (peersList: VoicePeerSignalState[]) => {
      const activeIds = new Set(peersList.map((p) => p.sessionId));
      Array.from(pcsRef.current.keys()).forEach((existingId) => {
        if (!activeIds.has(existingId)) {
          cleanupPeerConnection(existingId);
        }
      });
      for (const peer of peersList) {
        if (!pcsRef.current.has(peer.sessionId)) {
          const shouldOffer = sessionIdRef.current < peer.sessionId;
          void ensurePeerConnection(peer.sessionId, shouldOffer);
        }
      }
    },
    [cleanupPeerConnection, ensurePeerConnection]
  );

  const acquireMicStream = useCallback(async (): Promise<MediaStream | null> => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMessage(
        'Trình duyệt không hỗ trợ Microphone trên kết nối này. Bạn vẫn có thể chọn "Chỉ nghe".'
      );
      return null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
        video: false,
      });
      return stream;
    } catch (err) {
      setErrorMessage(mapMicErrorMessage(err));
      return null;
    }
  }, []);

  const joinVoice = useCallback(
    async ({ withMic }: { withMic: boolean }) => {
      if (!enabled) return;
      setErrorMessage(null);
      ensurePlaybackAudioCtx();

      if (statusRef.current === 'connected' && transportModeRef.current !== 'none') {
        if (withMic && !localStreamRef.current) {
          const stream = await acquireMicStream();
          if (!stream) return;
          localStreamRef.current = stream;
          micEnabledRef.current = true;
          setMicEnabled(true);
          setIsMuted(false);
          isMutedRef.current = false;
          applyEffectiveMicTrackState(
            false,
            pushToTalkModeRef.current,
            pttHoldingRef.current
          );
          startVadMonitor(stream);

          const track = stream.getAudioTracks()[0] ?? null;
          for (const [peerId, pc] of pcsRef.current.entries()) {
            void enqueuePeerTask(peerId, async () => {
              if (!track) return;
              const transceiver = findPrimaryAudioTransceiver(pc);
              if (transceiver) {
                await transceiver.sender.replaceTrack(track);
                transceiver.direction = 'sendrecv';
              } else {
                pc.addTransceiver(track, {
                  direction: 'sendrecv',
                  streams: [stream],
                });
              }
              const offer = await pc.createOffer({ offerToReceiveAudio: true });
              await pc.setLocalDescription(offer);
              if (pc.localDescription) {
                sendSignalPayload(peerId, 'sdp', pc.localDescription.toJSON());
              }
            });
          }
        }
        return;
      }

      if (statusRef.current === 'joining') return;
      leaveVoice();
      ensurePlaybackAudioCtx();
      setStatus('joining');
      setErrorMessage(null);

      let stream: MediaStream | null = null;
      if (withMic) {
        stream = await acquireMicStream();
        if (!stream) {
          setStatus('error');
          return;
        }
        localStreamRef.current = stream;
        micEnabledRef.current = true;
        setMicEnabled(true);
        setIsMuted(false);
        isMutedRef.current = false;
        const startMutedByPtt = pushToTalkModeRef.current && !pttHoldingRef.current;
        stream.getAudioTracks().forEach((t) => {
          t.enabled = !startMutedByPtt;
        });
        startVadMonitor(stream);
      } else {
        micEnabledRef.current = false;
        setMicEnabled(false);
        setIsMuted(true);
        isMutedRef.current = true;
      }

      const initialEffectiveMuted =
        !withMic || (pushToTalkModeRef.current && !pttHoldingRef.current);

      if (multiplayerStatusRef.current === 'online') {
        transportModeRef.current = 'firebase';
        lastSentStateRef.current = {
          muted: initialEffectiveMuted,
          speaking: false,
        };
        const res = await multiplayerClient.setVoicePresence({
          active: true,
          muted: initialEffectiveMuted,
          speaking: false,
        });
        if (!res.ok) {
          transportModeRef.current = 'none';
          stopAllMediaAndConnections();
          setMicEnabled(false);
          setErrorMessage(res.error ?? 'Không thể kết nối phòng thoại trực tiếp.');
          setStatus('error');
          return;
        }

        unsubFirebaseRef.current = multiplayerClient.subscribeVoiceSignals({
          onPeers: (peersList) => {
            if (transportModeRef.current !== 'firebase') return;
            setRawPeers(peersList);
            syncPeerConnectionsList(peersList);
          },
          onSignal: (fromId, entry) => {
            if (transportModeRef.current !== 'firebase') return;
            void handleFirebaseSignalEntry(fromId, entry);
          },
        });
        setStatus('connected');
        return;
      }

      if (isStaticVercelLikeHost()) {
        stopAllMediaAndConnections();
        setMicEnabled(false);
        setErrorMessage(
          multiplayerStatusRef.current === 'connecting'
            ? 'Đang kết nối máy chủ Firebase, bạn đợi vài giây rồi bấm Bật Mic lại nhé.'
            : 'Cần kết nối Online (Firebase) để nói chuyện với sinh viên khác.'
        );
        setStatus('error');
        return;
      }

      transportModeRef.current = 'ws';
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/voice-room`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (wsRef.current !== ws) {
          ws.close();
          return;
        }
        setStatus('connected');
        lastSentStateRef.current = {
          muted: initialEffectiveMuted,
          speaking: false,
        };
        ws.send(
          JSON.stringify({
            type: 'join',
            sessionId: sessionIdRef.current,
            name: playerNameRef.current,
            classGroup: classGroupRef.current,
            muted: initialEffectiveMuted,
          })
        );
      };

      ws.onmessage = (event) => {
        if (wsRef.current !== ws) return;
        let msg: {
          type?: string;
          peers?: VoicePeerSignalState[];
          peer?: VoicePeerSignalState;
          sessionId?: string;
          muted?: boolean;
          speaking?: boolean;
          fromId?: string;
          signal?: {
            sdp?: RTCSessionDescriptionInit;
            candidate?: RTCIceCandidateInit;
          };
        };
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }

        if (msg.type === 'peers' && Array.isArray(msg.peers)) {
          setRawPeers(msg.peers);
          syncPeerConnectionsList(msg.peers);
          return;
        }

        if (msg.type === 'peer-joined' && msg.peer) {
          const joined = msg.peer;
          setRawPeers((prev) => [
            ...prev.filter((p) => p.sessionId !== joined.sessionId),
            joined,
          ]);
          const shouldOffer = sessionIdRef.current < joined.sessionId;
          void ensurePeerConnection(joined.sessionId, shouldOffer);
          return;
        }

        if (msg.type === 'peer-left' && msg.sessionId) {
          const leftId = msg.sessionId;
          setRawPeers((prev) => prev.filter((p) => p.sessionId !== leftId));
          cleanupPeerConnection(leftId);
          return;
        }

        if (msg.type === 'peer-state' && msg.sessionId) {
          const sid = msg.sessionId;
          setRawPeers((prev) =>
            prev.map((p) =>
              p.sessionId === sid
                ? {
                    ...p,
                    muted: typeof msg.muted === 'boolean' ? msg.muted : p.muted,
                    speaking:
                      typeof msg.speaking === 'boolean' ? msg.speaking : p.speaking,
                  }
                : p
            )
          );
          return;
        }

        if (msg.type === 'signal' && msg.fromId && msg.signal) {
          void handleIncomingSignal(msg.fromId, msg.signal);
        }
      };

      ws.onerror = () => {
        if (wsRef.current !== ws) return;
        setErrorMessage('Không thể kết nối phòng thoại trực tiếp.');
        setStatus('error');
      };

      ws.onclose = () => {
        if (wsRef.current !== ws) return;
        wsRef.current = null;
        transportModeRef.current = 'none';
        stopAllMediaAndConnections();
        setRawPeers([]);
        setMicEnabled(false);
        setLocalSpeaking(false);
        if (statusRef.current !== 'error') {
          setStatus('off');
        }
      };
    },
    [
      acquireMicStream,
      applyEffectiveMicTrackState,
      cleanupPeerConnection,
      enabled,
      enqueuePeerTask,
      ensurePeerConnection,
      ensurePlaybackAudioCtx,
      handleFirebaseSignalEntry,
      handleIncomingSignal,
      leaveVoice,
      sendSignalPayload,
      startVadMonitor,
      stopAllMediaAndConnections,
      syncPeerConnectionsList,
    ]
  );

  const toggleMic = useCallback(() => {
    if (!micEnabledRef.current || !localStreamRef.current) {
      void joinVoice({ withMic: true });
      return;
    }
    const nextMuted = !isMutedRef.current;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    applyEffectiveMicTrackState(
      nextMuted,
      pushToTalkModeRef.current,
      pttHoldingRef.current
    );
  }, [applyEffectiveMicTrackState, joinVoice]);

  const setPushToTalkMode = useCallback(
    (nextPtt: boolean) => {
      pushToTalkModeRef.current = nextPtt;
      setPushToTalkModeState(nextPtt);
      if (nextPtt) {
        pttHoldingRef.current = false;
        setPttHolding(false);
      }
      if (statusRef.current === 'connected' && micEnabledRef.current) {
        applyEffectiveMicTrackState(
          isMutedRef.current,
          nextPtt,
          pttHoldingRef.current
        );
      }
    },
    [applyEffectiveMicTrackState]
  );

  const setPushToTalkPressed = useCallback(
    (pressed: boolean) => {
      if (!pushToTalkModeRef.current) return;
      if (pttHoldingRef.current === pressed) return;
      pttHoldingRef.current = pressed;
      setPttHolding(pressed);
      if (statusRef.current === 'connected' && micEnabledRef.current) {
        applyEffectiveMicTrackState(isMutedRef.current, true, pressed);
      }
    },
    [applyEffectiveMicTrackState]
  );

  const setVoiceGainBoost = useCallback(
    (boost: number) => {
      const clamped = Math.max(1, Math.min(4, boost));
      voiceGainBoostRef.current = clamped;
      setVoiceGainBoostState(clamped);
      syncAllPeerAudioVolumes();
    },
    [syncAllPeerAudioVolumes]
  );

  const toggleDeafen = useCallback(() => {
    setIsDeafened((prev) => {
      const next = !prev;
      isDeafenedRef.current = next;
      syncAllPeerAudioVolumes();
      return next;
    });
  }, [syncAllPeerAudioVolumes]);

  const toggleMutePeer = useCallback(
    (peerId: string) => {
      setMutedPeerIds((prev) => {
        const next = new Set(prev);
        if (next.has(peerId)) {
          next.delete(peerId);
        } else {
          next.add(peerId);
        }
        mutedPeerIdsRef.current = next;
        syncAllPeerAudioVolumes();
        return next;
      });
    },
    [syncAllPeerAudioVolumes]
  );

  // Duck ambient campus noise slightly when voice chat is connected so speech is clearer
  useEffect(() => {
    setAmbientVoiceDuck(status === 'connected');
    return () => {
      setAmbientVoiceDuck(false);
    };
  }, [status]);

  // Desktop Push-to-Talk hotkey (Hold V) when Push-to-Talk mode is active
  useEffect(() => {
    if (!enabled || status !== 'connected' || !micEnabled || !pushToTalkMode) {
      return;
    }
    const isTypingInInput = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyV' && !e.repeat && !isTypingInInput(e.target)) {
        setPushToTalkPressed(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyV') {
        setPushToTalkPressed(false);
      }
    };
    const onBlur = () => setPushToTalkPressed(false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      setPushToTalkPressed(false);
    };
  }, [enabled, micEnabled, pushToTalkMode, setPushToTalkPressed, status]);

  // Proximity volume & distance polling while connected (strict ≤ 24m)
  useEffect(() => {
    if (status !== 'connected') return;
    let tickCount = 0;
    const interval = window.setInterval(() => {
      const snapshot = syncAllPeerAudioVolumes();
      tickCount += 1;
      if (tickCount % 3 === 0) {
        setPeerDistances(snapshot);
      }
    }, 150);
    setPeerDistances(syncAllPeerAudioVolumes());
    return () => window.clearInterval(interval);
  }, [status, syncAllPeerAudioVolumes]);

  // Auto-unlock remote <audio> & WebAudio playback on next tap if mobile browser blocked autoplay
  useEffect(() => {
    if (status !== 'connected') return;
    const retry = () => {
      if (audioUnlockNeeded || playbackCtxRef.current?.state === 'suspended') {
        unlockAudioPlayback();
      }
    };
    window.addEventListener('pointerdown', retry, { passive: true });
    window.addEventListener('touchstart', retry, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', retry);
      window.removeEventListener('touchstart', retry);
    };
  }, [audioUnlockNeeded, status, unlockAudioPlayback]);

  // Leave voice cleanly if player exits world session
  useEffect(() => {
    if (!enabled && statusRef.current !== 'off') {
      leaveVoice();
    }
  }, [enabled, leaveVoice]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      leaveVoice();
    };
  }, [leaveVoice]);

  const peers: VoicePeerInfo[] = useMemo(() => {
    return rawPeers
      .map((p) => {
        const dist = peerDistances[p.sessionId] ?? null;
        return {
          ...p,
          distanceMeters: dist,
          inRange: dist !== null && dist <= VOICE_PROXIMITY_MAX_M,
        };
      })
      .sort((a, b) => {
        if (a.inRange !== b.inRange) return a.inRange ? -1 : 1;
        if (a.speaking !== b.speaking) return a.speaking ? -1 : 1;
        const da = a.distanceMeters ?? 9999;
        const db = b.distanceMeters ?? 9999;
        return da - db;
      });
  }, [peerDistances, rawPeers]);

  // Show 3D speaking badge above nearby speaking peers (within ~26m)
  const speakingPeerIds = useMemo(() => {
    const set = new Set<string>();
    for (const p of peers) {
      if (
        p.speaking &&
        !p.muted &&
        !mutedPeerIds.has(p.sessionId) &&
        (p.distanceMeters === null || p.distanceMeters <= VOICE_PROXIMITY_MAX_M + 2)
      ) {
        set.add(p.sessionId);
      }
    }
    return set;
  }, [mutedPeerIds, peers]);

  const effectiveMicMuted = isMuted || (pushToTalkMode && !pttHolding);

  return {
    status,
    micEnabled,
    isMuted: effectiveMicMuted,
    manualMuted: isMuted,
    isDeafened,
    voiceGainBoost,
    pushToTalkMode,
    pttHolding,
    localSpeaking,
    peers,
    speakingPeerIds,
    mutedPeerIds,
    errorMessage,
    audioUnlockNeeded,
    unlockAudioPlayback,
    joinVoice,
    leaveVoice,
    toggleMic,
    toggleDeafen,
    toggleMutePeer,
    setVoiceGainBoost,
    setPushToTalkMode,
    setPushToTalkPressed,
  };
}
