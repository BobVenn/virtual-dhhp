import { Mic } from 'lucide-react';

interface VoiceSpeakingIndicatorProps {
  peerId?: string;
  speakingPeerIds?: Set<string>;
  isSpeaking?: boolean;
  muted?: boolean;
  inRange?: boolean;
  variant?: 'dot' | 'bars' | 'pill';
  label?: string;
  className?: string;
}

export function VoiceSpeakingIndicator({
  peerId,
  speakingPeerIds,
  isSpeaking = false,
  muted = false,
  inRange = true,
  variant = 'bars',
  label = 'Đang nói',
  className = '',
}: VoiceSpeakingIndicatorProps) {
  const active =
    !muted &&
    inRange &&
    Boolean(isSpeaking || (peerId && speakingPeerIds?.has(peerId)));

  if (variant === 'dot') {
    return (
      <span className={`relative inline-flex items-center justify-center w-2.5 h-2.5 shrink-0 ${className}`}>
        {active && (
          <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-80" />
        )}
        <span
          className={`relative w-2 h-2 rounded-full transition-all ${
            active
              ? 'bg-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.95)] scale-110'
              : muted
              ? 'bg-slate-500'
              : inRange
              ? 'bg-sky-400/80'
              : 'bg-slate-600'
          }`}
        />
      </span>
    );
  }

  if (!active) return null;

  if (variant === 'pill') {
    return (
      <span
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-500/25 border border-emerald-300/60 text-emerald-100 text-[10px] font-bold shadow-[0_0_12px_rgba(52,211,153,0.45)] animate-pulse whitespace-nowrap shrink-0 ${className}`}
      >
        <Mic className="w-2.5 h-2.5 text-emerald-300 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <span
      aria-label={label}
      className={`inline-flex items-end gap-[2px] h-3 px-0.5 shrink-0 drop-shadow-[0_0_6px_rgba(52,211,153,0.9)] ${className}`}
    >
      <span className="w-[2.5px] h-1.5 rounded-full bg-emerald-300 animate-pulse [animation-duration:520ms]" />
      <span className="w-[2.5px] h-3 rounded-full bg-emerald-400 animate-pulse [animation-delay:140ms] [animation-duration:460ms]" />
      <span className="w-[2.5px] h-2 rounded-full bg-emerald-300 animate-pulse [animation-delay:280ms] [animation-duration:540ms]" />
    </span>
  );
}

interface VoiceSpeakingNameTagProps {
  name: string;
  tag?: string;
  peerId?: string;
  speakingPeerIds?: Set<string>;
  isSpeaking?: boolean;
  muted?: boolean;
  inRange?: boolean;
  isSelf?: boolean;
  className?: string;
}

export function VoiceSpeakingNameTag({
  name,
  tag,
  peerId,
  speakingPeerIds,
  isSpeaking = false,
  muted = false,
  inRange = true,
  isSelf = false,
  className = '',
}: VoiceSpeakingNameTagProps) {
  const active =
    !muted &&
    inRange &&
    Boolean(isSpeaking || (peerId && speakingPeerIds?.has(peerId)));

  return (
    <span
      className={`inline-flex items-center gap-1.5 min-w-0 rounded-lg transition-all duration-200 ${
        active
          ? 'px-1.5 py-0.5 bg-emerald-500/20 border border-emerald-400/70 shadow-[0_0_14px_rgba(52,211,153,0.45)] text-emerald-100'
          : 'text-white'
      } ${className}`}
    >
      <VoiceSpeakingIndicator
        peerId={peerId}
        speakingPeerIds={speakingPeerIds}
        isSpeaking={isSpeaking}
        muted={muted}
        inRange={inRange}
        variant="dot"
      />
      {tag && (
        <span
          className={`text-[10px] font-bold shrink-0 ${
            active ? 'text-emerald-300' : 'text-slate-400'
          }`}
        >
          [{tag}]
        </span>
      )}
      <span className="font-semibold truncate">
        {name}
        {isSelf ? ' (Bạn)' : ''}
      </span>
      <VoiceSpeakingIndicator
        peerId={peerId}
        speakingPeerIds={speakingPeerIds}
        isSpeaking={isSpeaking}
        muted={muted}
        inRange={inRange}
        variant="bars"
      />
    </span>
  );
}

interface ActiveSpeakerEntry {
  sessionId: string;
  name: string;
  classGroup?: string;
  distanceMeters?: number | null;
}

interface VoiceActiveSpeakersStripProps {
  peers: ActiveSpeakerEntry[];
  speakingPeerIds: Set<string>;
  localPlayerName?: string;
  localSpeaking?: boolean;
  className?: string;
}

export function VoiceActiveSpeakersStrip({
  peers,
  speakingPeerIds,
  localPlayerName,
  localSpeaking = false,
  className = '',
}: VoiceActiveSpeakersStripProps) {
  const activePeers = peers.filter((p) => speakingPeerIds.has(p.sessionId));
  if (!localSpeaking && activePeers.length === 0) return null;

  return (
    <div
      className={`pointer-events-none flex flex-wrap items-center justify-end gap-1.5 max-w-[260px] sm:max-w-[360px] ${className}`}
    >
      {localSpeaking && localPlayerName && (
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-950/92 border border-emerald-400/75 text-emerald-100 text-[11px] font-semibold shadow-[0_0_16px_rgba(16,185,129,0.5)]">
          <VoiceSpeakingIndicator isSpeaking variant="dot" />
          <span className="truncate max-w-[120px]">{localPlayerName}</span>
          <VoiceSpeakingIndicator isSpeaking variant="bars" />
        </div>
      )}
      {activePeers.slice(0, 4).map((peer) => (
        <div
          key={peer.sessionId}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-950/92 border border-emerald-400/75 text-emerald-100 text-[11px] font-semibold shadow-[0_0_16px_rgba(16,185,129,0.5)]"
        >
          <VoiceSpeakingIndicator peerId={peer.sessionId} speakingPeerIds={speakingPeerIds} variant="dot" />
          <span className="truncate max-w-[120px]">{peer.name}</span>
          {peer.distanceMeters !== undefined && peer.distanceMeters !== null && (
            <span className="text-[10px] text-emerald-300/90 tabular-nums shrink-0">
              {peer.distanceMeters}m
            </span>
          )}
          <VoiceSpeakingIndicator peerId={peer.sessionId} speakingPeerIds={speakingPeerIds} variant="bars" />
        </div>
      ))}
    </div>
  );
}
