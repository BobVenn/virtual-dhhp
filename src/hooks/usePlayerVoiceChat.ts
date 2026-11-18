import { MutableRefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RemotePlayerState } from '../types/campus';
import { REMOTE_LIVE_POSES } from '../utils/bikeRideRuntime';

export type VoiceChatStatus = 'off' | 'joining' | 'connected' | 'error';
export type VoiceRangeMode = 'proximity' | 'campus';

export interface VoicePeerInfo {
  sessionId: string;
  name: string;
  classGroup: string;
  muted: boolean;
  speaking: boolean;
  distanceMeters: number | null;
}

interface RawServerPeer {
  sessionId: string;
  name: string;
  classGroup: string;
  muted: boolean;
  speaking: boolean;
}

interface UsePlayerVoiceChatOptions {
  enabled: boolean;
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

const PROXIMITY_FULL_VOLUME_M = 8;
const PROXIMITY_MAX_RANGE_M = 42;
const VAD_RMS_THRESHOLD = 0.022;
const VAD_HOLD_MS = 380;

function computeProximityVolume(distance: number | null, rangeMode: VoiceRangeMode): number {
  if (rangeMode === 'campus') return 1;
  if (distance === null || !Number.isFinite(distance)) return 0.65;
  if (distance <= PROXIMITY_FULL_VOLUME_M) return 1;
  if (distance >= PROXIMITY_MAX_RANGE_M) return 0;
  const ratio =
    1 - (distance - PROXIMITY_FULL_VOLUME_M) / (PROXIMITY_MAX_RANGE_M - PROXIMITY_FULL_VOLUME_M);
  return Math.max(0, Math.min(1, Math.pow(ratio, 1.5)));
}

function mapMicErrorMessage(err: unknown): string {
  const errObj = err as { name?: string; message?: string } | undefined;
  const name = errObj?.name ?? '';
  const msg = errObj?.message ?? '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || /denied|permission/i.test(msg)) {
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

export function usePlayerVoiceChat({
  enabled,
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
  const [rangeMode, setRangeModeState] = useState<VoiceRangeMode>('proximity');
  const [localSpeaking, setLocalSpeaking] = useState(false);
  const [rawPeers, setRawPeers] = useState<RawServerPeer[]>([]);
  const [peerDistances, setPeerDistances] = useState<Record<string, number | null>>({});
  const [mutedPeerIds, setMutedPeerIds] = useState<Set<string>>(() => new Set());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const transceiversRef = useRef<Map<string, RTCRtpTransceiver>>(new Map());
  const audioElsRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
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
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;
  const isDeafenedRef = useRef(isDeafened);
  isDeafenedRef.current = isDeafened;
  const rangeModeRef = useRef(rangeMode);
  rangeModeRef.current = rangeMode;
  const mutedPeerIdsRef = useRef(mutedPeerIds);
  mutedPeerIdsRef.current = mutedPeerIds;
  const micEnabledRef = useRef(micEnabled);
  micEnabledRef.current = micEnabled;
  const statusRef = useRef(status);
  statusRef.current = status;

  const sendWs = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      // Ignore send errors on closing socket
    }
  }, []);

  const emitLocalVoiceState = useCallback(
    (muted: boolean, speaking: boolean) => {
      const effectiveSpeaking = muted ? false : speaking;
      if (
        lastSentStateRef.current.muted === muted &&
        lastSentStateRef.current.speaking === effectiveSpeaking
      ) {
        return;
      }
      lastSentStateRef.current = { muted, speaking: effectiveSpeaking };
      sendWs({ type: 'state', muted, speaking: effectiveSpeaking });
    },
    [sendWs]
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
    audioElsRef.current.forEach((audioEl, peerId) => {
      const dist = getPeerDistance(peerId);
      distSnapshot[peerId] = dist !== null ? Math.round(dist) : null;
      const isLocallyMuted =
        isDeafenedRef.current || mutedPeerIdsRef.current.has(peerId);
      audioEl.muted = isLocallyMuted;
      audioEl.volume = isLocallyMuted
        ? 0
        : computeProximityVolume(dist, rangeModeRef.current);
    });
    return distSnapshot;
  }, [getPeerDistance]);

  const cleanupPeerConnection = useCallback((peerId: string) => {
    const pc = pcsRef.current.get(peerId);
    if (pc) {
      try {
        pc.onicecandidate = null;
        pc.ontrack = null;
        pc.onconnectionstatechange = null;
        pc.close();
      } catch {
        // Ignore close error
      }
      pcsRef.current.delete(peerId);
    }
    transceiversRef.current.delete(peerId);
    pendingIceRef.current.delete(peerId);

    const audioEl = audioElsRef.current.get(peerId);
    if (audioEl) {
      try {
        audioEl.pause();
        audioEl.srcObject = null;
      } catch {
        // Ignore cleanup error
      }
      audioElsRef.current.delete(peerId);
    }
  }, []);

  const stopVadMonitor = useCallback(() => {
    if (vadTimerRef.current !== null) {
      window.clearInterval(vadTimerRef.current);
      vadTimerRef.current = null;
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
      if (!AudioContextCtor) return;

      try {
        const ctx = new AudioContextCtor();
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.35;
        source.connect(analyser);

        audioCtxRef.current = ctx;
        analyserRef.current = analyser;
        const buffer = new Float32Array(analyser.fftSize);

        vadTimerRef.current = window.setInterval(() => {
          if (!analyserRef.current) return;
          if (!micEnabledRef.current || isMutedRef.current) {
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
              emitLocalVoiceState(isMutedRef.current, speaking);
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
    transceiversRef.current.clear();
    audioElsRef.current.clear();
    pendingIceRef.current.clear();
  }, [cleanupPeerConnection, stopVadMonitor]);

  const leaveVoice = useCallback(() => {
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
    setLocalSpeaking(false);
    setErrorMessage(null);
    lastSentStateRef.current = { muted: false, speaking: false };
    setStatus('off');
  }, [stopAllMediaAndConnections]);

  const ensurePeerConnection = useCallback(
    async (peerId: string, initiateOffer: boolean) => {
      if (!peerId || peerId === sessionIdRef.current) return null;
      let pc = pcsRef.current.get(peerId);

      if (!pc) {
        pc = new RTCPeerConnection(RTC_CONFIG);
        pcsRef.current.set(peerId, pc);

        const localTrack = localStreamRef.current?.getAudioTracks()[0] ?? null;
        if (localTrack && localStreamRef.current) {
          const transceiver = pc.addTransceiver(localTrack, {
            direction: 'sendrecv',
            streams: [localStreamRef.current],
          });
          transceiversRef.current.set(peerId, transceiver);
        } else {
          const transceiver = pc.addTransceiver('audio', {
            direction: 'recvonly',
          });
          transceiversRef.current.set(peerId, transceiver);
        }

        pc.onicecandidate = (event) => {
          if (event.candidate) {
            sendWs({
              type: 'signal',
              targetId: peerId,
              signal: { candidate: event.candidate.toJSON() },
            });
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
          const dist = getPeerDistance(peerId);
          const mutedNow =
            isDeafenedRef.current || mutedPeerIdsRef.current.has(peerId);
          audioEl.muted = mutedNow;
          audioEl.volume = mutedNow
            ? 0
            : computeProximityVolume(dist, rangeModeRef.current);
          void audioEl.play().catch(() => {
            // Playback may need gesture if browser blocked autoplay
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
      }

      if (initiateOffer) {
        try {
          const offer = await pc.createOffer({ offerToReceiveAudio: true });
          await pc.setLocalDescription(offer);
          if (pc.localDescription) {
            sendWs({
              type: 'signal',
              targetId: peerId,
              signal: { sdp: pc.localDescription.toJSON() },
            });
          }
        } catch {
          // Ignore transient negotiation race
        }
      }

      return pc;
    },
    [getPeerDistance, sendWs]
  );

  const handleIncomingSignal = useCallback(
    async (
      fromId: string,
      signal: { sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit }
    ) => {
      const pc = await ensurePeerConnection(fromId, false);
      if (!pc) return;

      try {
        if (signal.sdp) {
          const desc = new RTCSessionDescription(signal.sdp);
          // Handle polite glare if both sent offers simultaneously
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
            const transceiver = transceiversRef.current.get(fromId);
            if (transceiver) {
              if (localTrack) {
                if (transceiver.sender.track !== localTrack) {
                  await transceiver.sender.replaceTrack(localTrack);
                }
                transceiver.direction = 'sendrecv';
              } else {
                transceiver.direction = 'recvonly';
              }
            }
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            if (pc.localDescription) {
              sendWs({
                type: 'signal',
                targetId: fromId,
                signal: { sdp: pc.localDescription.toJSON() },
              });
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
      } catch {
        // Ignore transient SDP/ICE failure
      }
    },
    [ensurePeerConnection, sendWs]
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

      // If already connected without mic and user clicks "Bật Mic", upgrade smoothly
      if (statusRef.current === 'connected' && wsRef.current?.readyState === WebSocket.OPEN) {
        if (withMic && !localStreamRef.current) {
          const stream = await acquireMicStream();
          if (!stream) return;
          localStreamRef.current = stream;
          const track = stream.getAudioTracks()[0] ?? null;
          if (track) track.enabled = true;
          setMicEnabled(true);
          setIsMuted(false);
          startVadMonitor(stream);
          emitLocalVoiceState(false, false);

          for (const [peerId, pc] of pcsRef.current.entries()) {
            const transceiver = transceiversRef.current.get(peerId);
            if (transceiver && track) {
              try {
                await transceiver.sender.replaceTrack(track);
                transceiver.direction = 'sendrecv';
                const offer = await pc.createOffer({ offerToReceiveAudio: true });
                await pc.setLocalDescription(offer);
                if (pc.localDescription) {
                  sendWs({
                    type: 'signal',
                    targetId: peerId,
                    signal: { sdp: pc.localDescription.toJSON() },
                  });
                }
              } catch {
                // Ignore transient upgrade negotiation failure
              }
            }
          }
        }
        return;
      }

      if (statusRef.current === 'joining') return;
      leaveVoice();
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
        setMicEnabled(true);
        setIsMuted(false);
        startVadMonitor(stream);
      } else {
        setMicEnabled(false);
        setIsMuted(true);
      }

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
          muted: !withMic,
          speaking: false,
        };
        ws.send(
          JSON.stringify({
            type: 'join',
            sessionId: sessionIdRef.current,
            name: playerNameRef.current,
            classGroup: classGroupRef.current,
            muted: !withMic,
          })
        );
      };

      ws.onmessage = (event) => {
        if (wsRef.current !== ws) return;
        let msg: {
          type?: string;
          peers?: RawServerPeer[];
          peer?: RawServerPeer;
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
          for (const p of msg.peers) {
            const shouldOffer = sessionIdRef.current < p.sessionId;
            void ensurePeerConnection(p.sessionId, shouldOffer);
          }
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
                    muted:
                      typeof msg.muted === 'boolean' ? msg.muted : p.muted,
                    speaking:
                      typeof msg.speaking === 'boolean'
                        ? msg.speaking
                        : p.speaking,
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
      cleanupPeerConnection,
      emitLocalVoiceState,
      enabled,
      ensurePeerConnection,
      handleIncomingSignal,
      leaveVoice,
      sendWs,
      startVadMonitor,
      stopAllMediaAndConnections,
    ]
  );

  const toggleMic = useCallback(() => {
    if (!micEnabledRef.current || !localStreamRef.current) {
      void joinVoice({ withMic: true });
      return;
    }
    const nextMuted = !isMutedRef.current;
    localStreamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });
    setIsMuted(nextMuted);
    if (nextMuted) {
      setLocalSpeaking(false);
      emitLocalVoiceState(true, false);
    } else {
      emitLocalVoiceState(false, false);
    }
  }, [emitLocalVoiceState, joinVoice]);

  const toggleDeafen = useCallback(() => {
    setIsDeafened((prev) => {
      const next = !prev;
      isDeafenedRef.current = next;
      syncAllPeerAudioVolumes();
      return next;
    });
  }, [syncAllPeerAudioVolumes]);

  const setRangeMode = useCallback(
    (mode: VoiceRangeMode) => {
      rangeModeRef.current = mode;
      setRangeModeState(mode);
      syncAllPeerAudioVolumes();
    },
    [syncAllPeerAudioVolumes]
  );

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

  // Proximity volume & distance polling while connected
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
      .map((p) => ({
        ...p,
        distanceMeters: peerDistances[p.sessionId] ?? null,
      }))
      .sort((a, b) => {
        if (a.speaking !== b.speaking) return a.speaking ? -1 : 1;
        const da = a.distanceMeters ?? 9999;
        const db = b.distanceMeters ?? 9999;
        return da - db;
      });
  }, [peerDistances, rawPeers]);

  const speakingPeerIds = useMemo(() => {
    const set = new Set<string>();
    for (const p of rawPeers) {
      if (p.speaking && !p.muted && !mutedPeerIds.has(p.sessionId)) {
        set.add(p.sessionId);
      }
    }
    return set;
  }, [mutedPeerIds, rawPeers]);

  return {
    status,
    micEnabled,
    isMuted,
    isDeafened,
    rangeMode,
    localSpeaking,
    peers,
    speakingPeerIds,
    mutedPeerIds,
    errorMessage,
    joinVoice,
    leaveVoice,
    toggleMic,
    toggleDeafen,
    setRangeMode,
    toggleMutePeer,
  };
}
