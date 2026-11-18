import { useCallback, useEffect, useRef, useState } from 'react';

export type LiveVoiceName = 'Zephyr' | 'Kore' | 'Puck' | 'Charon' | 'Fenrir';

export type LiveVoiceStatus =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'speaking'
  | 'error';

export interface LiveTranscriptEntry {
  id: string;
  role: 'user' | 'model';
  text: string;
}

export interface LiveVoiceStartContext {
  voiceName: LiveVoiceName;
  npcName: string;
  npcRole: string;
  npcMajorYear: string;
  npcLocationLabel: string;
  playerContext: {
    x: number;
    z: number;
    nearbyLandmarkName: string | null;
    interiorBuildingName: string | null;
    interiorFloor: number | null;
  };
}

function downsampleTo16kHz(samples: Float32Array, sourceRate: number): Float32Array {
  if (sourceRate === 16000) return samples;
  const ratio = sourceRate / 16000;
  const outLength = Math.max(1, Math.floor(samples.length / ratio));
  const out = new Float32Array(outLength);
  for (let i = 0; i < outLength; i++) {
    const srcIdx = i * ratio;
    const idx0 = Math.floor(srcIdx);
    const idx1 = Math.min(samples.length - 1, idx0 + 1);
    const frac = srcIdx - idx0;
    out[i] = samples[idx0] * (1 - frac) + samples[idx1] * frac;
  }
  return out;
}

function float32ToBase64Pcm16(samples: Float32Array): string {
  const buffer = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    view.setInt16(i * 2, int16, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const sampleCount = Math.floor(bytes.length / 2);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const floats = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    floats[i] = view.getInt16(i * 2, true) / 32768;
  }
  return floats;
}

function computeRms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }
  return Math.min(1, Math.sqrt(sum / samples.length) * 4.5);
}

export function useLiveVoiceSession() {
  const [status, setStatus] = useState<LiveVoiceStatus>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<LiveTranscriptEntry[]>([]);
  const [inputLevel, setInputLevel] = useState(0);
  const [outputLevel, setOutputLevel] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const sessionReadyRef = useRef(false);
  const mutedRef = useRef(false);
  const nextStartTimeRef = useRef(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const activeUserTurnIdRef = useRef<string | null>(null);
  const activeModelTurnIdRef = useRef<string | null>(null);
  const stoppingRef = useRef(false);

  const stopOutputPlayback = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped sources
      }
      src.disconnect();
    }
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
    setOutputLevel(0);
  }, []);

  const cleanupResources = useCallback(() => {
    sessionReadyRef.current = false;

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current = null;
    }

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // Ignore
      }
      sourceNodeRef.current = null;
    }

    if (micStreamRef.current) {
      for (const track of micStreamRef.current.getTracks()) {
        track.stop();
      }
      micStreamRef.current = null;
    }

    stopOutputPlayback();

    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      void outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }

    if (wsRef.current) {
      const ws = wsRef.current;
      wsRef.current = null;
      ws.onopen = null;
      ws.onmessage = null;
      ws.onerror = null;
      ws.onclose = null;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        try {
          ws.close();
        } catch {
          // Ignore
        }
      }
    }

    activeUserTurnIdRef.current = null;
    activeModelTurnIdRef.current = null;
    setInputLevel(0);
    setOutputLevel(0);
  }, [stopOutputPlayback]);

  const stopSession = useCallback(() => {
    stoppingRef.current = true;
    cleanupResources();
    setStatus('idle');
  }, [cleanupResources]);

  const appendTranscriptChunk = useCallback((role: 'user' | 'model', chunk: string) => {
    const clean = chunk;
    if (!clean.trim()) return;

    if (role === 'user') {
      activeModelTurnIdRef.current = null;
      let turnId = activeUserTurnIdRef.current;
      if (!turnId) {
        turnId = `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        activeUserTurnIdRef.current = turnId;
      }
      const targetId = turnId;
      setTranscripts((prev) => {
        const idx = prev.findIndex((item) => item.id === targetId);
        if (idx === -1) {
          const entry: LiveTranscriptEntry = {
            id: targetId,
            role: 'user',
            text: clean.trimStart(),
          };
          return [...prev, entry].slice(-24);
        }
        const existing = prev[idx];
        const nextText =
          clean.length > existing.text.length && clean.startsWith(existing.text)
            ? clean
            : existing.text + clean;
        const copy = [...prev];
        copy[idx] = { ...existing, text: nextText };
        return copy;
      });
    } else {
      activeUserTurnIdRef.current = null;
      let turnId = activeModelTurnIdRef.current;
      if (!turnId) {
        turnId = `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        activeModelTurnIdRef.current = turnId;
      }
      const targetId = turnId;
      setTranscripts((prev) => {
        const idx = prev.findIndex((item) => item.id === targetId);
        if (idx === -1) {
          const entry: LiveTranscriptEntry = {
            id: targetId,
            role: 'model',
            text: clean.trimStart(),
          };
          return [...prev, entry].slice(-24);
        }
        const existing = prev[idx];
        const nextText =
          clean.length > existing.text.length && clean.startsWith(existing.text)
            ? clean
            : existing.text + clean;
        const copy = [...prev];
        copy[idx] = { ...existing, text: nextText };
        return copy;
      });
    }
  }, []);

  const scheduleOutputAudio = useCallback((base64Pcm: string) => {
    const outputCtx = outputCtxRef.current;
    if (!outputCtx) return;

    if (outputCtx.state === 'suspended') {
      void outputCtx.resume();
    }

    const floats = base64Pcm16ToFloat32(base64Pcm);
    if (floats.length === 0) return;

    const buffer = outputCtx.createBuffer(1, floats.length, 24000);
    buffer.copyToChannel(new Float32Array(floats), 0);

    const source = outputCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(outputCtx.destination);

    const now = outputCtx.currentTime;
    const startAt = Math.max(now + 0.015, nextStartTimeRef.current);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    setStatus('speaking');
    setOutputLevel(computeRms(floats));

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      source.disconnect();
      if (activeSourcesRef.current.size === 0 && sessionReadyRef.current) {
        setOutputLevel(0);
        setStatus('listening');
      }
    };

    source.start(startAt);
  }, []);

  const startSession = useCallback(
    async (ctx: LiveVoiceStartContext) => {
      stoppingRef.current = false;
      cleanupResources();
      setErrorMessage(null);
      setStatus('connecting');
      mutedRef.current = false;
      setIsMuted(false);

      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('error');
        setErrorMessage('Trình duyệt hiện tại không hỗ trợ thu âm micro.');
        return;
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
      } catch {
        setStatus('error');
        setErrorMessage(
          'Không thể truy cập micro. Vui lòng cấp quyền Micro cho trình duyệt rồi thử lại.'
        );
        return;
      }

      if (stoppingRef.current) {
        for (const t of stream.getTracks()) t.stop();
        return;
      }

      micStreamRef.current = stream;

      try {
        const AudioCtxCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const inputCtx = new AudioCtxCtor({ sampleRate: 16000 });
        const outputCtx = new AudioCtxCtor({ sampleRate: 24000 });
        if (inputCtx.state === 'suspended') await inputCtx.resume();
        if (outputCtx.state === 'suspended') await outputCtx.resume();

        inputCtxRef.current = inputCtx;
        outputCtxRef.current = outputCtx;
        nextStartTimeRef.current = outputCtx.currentTime;

        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        const silentGain = inputCtx.createGain();
        silentGain.gain.value = 0;

        source.connect(processor);
        processor.connect(silentGain);
        silentGain.connect(inputCtx.destination);

        sourceNodeRef.current = source;
        processorRef.current = processor;

        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${protocol}//${window.location.host}/api/live-voice`);
        wsRef.current = ws;

        processor.onaudioprocess = (event) => {
          const activeWs = wsRef.current;
          if (
            !activeWs ||
            activeWs.readyState !== WebSocket.OPEN ||
            !sessionReadyRef.current ||
            mutedRef.current
          ) {
            if (mutedRef.current) setInputLevel(0);
            return;
          }
          const rawChannel = event.inputBuffer.getChannelData(0);
          setInputLevel(computeRms(rawChannel));
          const pcm16k = downsampleTo16kHz(rawChannel, inputCtx.sampleRate);
          const base64 = float32ToBase64Pcm16(pcm16k);
          activeWs.send(JSON.stringify({ type: 'audio', data: base64 }));
        };

        ws.onopen = () => {
          if (stoppingRef.current) {
            ws.close();
            return;
          }
          ws.send(
            JSON.stringify({
              type: 'start',
              ...ctx,
            })
          );
        };

        ws.onmessage = (event) => {
          let msg: {
            type?: string;
            data?: string;
            text?: string;
            message?: string;
          };
          try {
            msg = JSON.parse(String(event.data));
          } catch {
            return;
          }

          if (msg.type === 'ready') {
            sessionReadyRef.current = true;
            setStatus('listening');
          } else if (msg.type === 'audio' && msg.data) {
            scheduleOutputAudio(msg.data);
          } else if (msg.type === 'inputTranscript' && msg.text) {
            appendTranscriptChunk('user', msg.text);
          } else if (msg.type === 'outputTranscript' && msg.text) {
            appendTranscriptChunk('model', msg.text);
          } else if (msg.type === 'interrupted') {
            stopOutputPlayback();
            activeModelTurnIdRef.current = null;
            if (sessionReadyRef.current) {
              setStatus('listening');
            }
          } else if (msg.type === 'turnComplete') {
            activeModelTurnIdRef.current = null;
            activeUserTurnIdRef.current = null;
          } else if (msg.type === 'error') {
            setErrorMessage(msg.message || 'Lỗi kết nối Gemini Live.');
            setStatus('error');
            cleanupResources();
          } else if (msg.type === 'closed') {
            if (!stoppingRef.current && sessionReadyRef.current) {
              cleanupResources();
              setStatus('idle');
            }
          }
        };

        ws.onerror = () => {
          if (!stoppingRef.current) {
            setErrorMessage('Mất kết nối tới máy chủ hội thoại giọng nói.');
            setStatus('error');
            cleanupResources();
          }
        };

        ws.onclose = () => {
          if (!stoppingRef.current && sessionReadyRef.current) {
            cleanupResources();
            setStatus('idle');
          }
        };
      } catch {
        cleanupResources();
        setStatus('error');
        setErrorMessage('Không thể khởi tạo phiên âm thanh trực tiếp.');
      }
    },
    [appendTranscriptChunk, cleanupResources, scheduleOutputAudio, stopOutputPlayback]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      mutedRef.current = next;
      if (next) setInputLevel(0);
      return next;
    });
  }, []);

  const sendTextTurn = useCallback((text: string) => {
    const clean = text.trim();
    const ws = wsRef.current;
    if (!clean || !ws || ws.readyState !== WebSocket.OPEN || !sessionReadyRef.current) {
      return false;
    }
    activeUserTurnIdRef.current = null;
    activeModelTurnIdRef.current = null;
    setTranscripts((prev) =>
      [...prev, { id: `u-txt-${Date.now()}`, role: 'user' as const, text: clean }].slice(-24)
    );
    ws.send(JSON.stringify({ type: 'text', text: clean }));
    return true;
  }, []);

  const clearTranscripts = useCallback(() => {
    activeUserTurnIdRef.current = null;
    activeModelTurnIdRef.current = null;
    setTranscripts([]);
  }, []);

  useEffect(() => {
    return () => {
      stoppingRef.current = true;
      cleanupResources();
    };
  }, [cleanupResources]);

  return {
    status,
    isMuted,
    errorMessage,
    transcripts,
    inputLevel,
    outputLevel,
    startSession,
    stopSession,
    toggleMute,
    sendTextTurn,
    clearTranscripts,
  };
}
