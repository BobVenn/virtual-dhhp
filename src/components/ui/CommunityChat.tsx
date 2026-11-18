import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Globe,
  MessageCircle,
  Send,
  UserRound,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { FACULTIES } from '../../data/studentProfile';
import { ChatChannel, ChatMessage, MultiplayerStatus } from '../../types/campus';
import { VoiceSpeakingIndicator } from './VoiceSpeakingIndicator';

interface CommunityChatProps {
  messages: ChatMessage[];
  status: MultiplayerStatus;
  showTouchControls: boolean;
  photoMode: boolean;
  hidden?: boolean;
  localSessionId: string;
  focusTrigger: number;
  activeNearbyBubble?: string | null;
  speakingPeerIds?: Set<string>;
  localSpeaking?: boolean;
  onSendMessage: (
    text: string,
    channel: ChatChannel
  ) => { ok: boolean; reason?: string };
}

export function CommunityChat({
  messages,
  status,
  showTouchControls,
  photoMode,
  hidden = false,
  localSessionId,
  focusTrigger,
  activeNearbyBubble = null,
  speakingPeerIds,
  localSpeaking = false,
  onSendMessage,
}: CommunityChatProps) {
  const [expanded, setExpanded] = useState<boolean>(false);
  const [channel, setChannel] = useState<ChatChannel>('nearby');
  const [draft, setDraft] = useState('');
  const [cooldownHint, setCooldownHint] = useState<string | null>(null);
  const [unreadGlobalCount, setUnreadGlobalCount] = useState(0);

  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const knownMsgIdsRef = useRef<Set<string>>(new Set());
  const historyHydratedRef = useRef(false);
  const joinedAtRef = useRef<number>(Date.now());
  const hintTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (focusTrigger <= 0 || photoMode) return;
    setExpanded(true);
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);
    return () => window.clearTimeout(id);
  }, [focusTrigger, photoMode]);

  useEffect(() => {
    if (messages.length === 0) {
      if (historyHydratedRef.current) {
        knownMsgIdsRef.current.clear();
        historyHydratedRef.current = false;
      }
      return;
    }

    const unseenRemote = messages.filter(
      (m) =>
        !knownMsgIdsRef.current.has(m.id) &&
        !m.isLocalOnly &&
        m.senderId !== localSessionId
    );
    for (let i = 0; i < messages.length; i++) {
      knownMsgIdsRef.current.add(messages[i].id);
    }

    if (!historyHydratedRef.current) {
      historyHydratedRef.current = true;
      // Ignore historical messages loaded on initial connect; only count messages sent genuinely after joining
      const liveAfterJoin = unseenRemote.filter(
        (m) => m.createdAt > joinedAtRef.current + 2500
      );
      if (liveAfterJoin.length > 0 && (!expanded || channel !== 'global')) {
        setUnreadGlobalCount((c) => Math.min(99, c + liveAfterJoin.length));
      }
    } else if (unseenRemote.length > 0 && (!expanded || channel !== 'global')) {
      setUnreadGlobalCount((c) => Math.min(99, c + unseenRemote.length));
    }

    if (expanded && channel === 'global' && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [channel, expanded, localSessionId, messages]);

  useEffect(() => {
    if (expanded && channel === 'global') {
      setUnreadGlobalCount(0);
      if (listRef.current) {
        listRef.current.scrollTop = listRef.current.scrollHeight;
      }
    }
  }, [channel, expanded]);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current !== null) {
        window.clearTimeout(hintTimerRef.current);
      }
    };
  }, []);

  if (photoMode || hidden) return null;

  const showTempHint = (text: string) => {
    setCooldownHint(text);
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
    }
    hintTimerRef.current = window.setTimeout(() => {
      setCooldownHint(null);
      hintTimerRef.current = null;
    }, 1500);
  };

  const focusInput = () => {
    const el = inputRef.current;
    if (!el) return;
    if (document.activeElement !== el) {
      el.focus({ preventScroll: true });
    }
  };

  const submitCurrentDraft = () => {
    const clean = draft.trim().slice(0, 100);
    if (!clean) {
      focusInput();
      return;
    }

    const res = onSendMessage(clean, channel);
    if (res.ok) {
      setDraft('');
      setCooldownHint(null);
    } else if (res.reason) {
      showTempHint(res.reason);
    }

    focusInput();
    window.requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitCurrentDraft();
  };

  const positionClass = showTouchControls
    ? 'bottom-44 left-3 sm:left-4 md:bottom-4 md:left-5'
    : 'bottom-3 left-2.5 sm:left-4 md:left-5';

  if (!expanded) {
    return (
      <div className={`fixed ${positionClass} z-25 pointer-events-auto`}>
        <button
          type="button"
          onClick={() => {
            setExpanded(true);
            window.setTimeout(() => {
              inputRef.current?.focus({ preventScroll: true });
            }, 30);
          }}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950/45 text-white border border-white/20 hover:bg-slate-950/65 shadow-lg text-xs font-semibold [text-shadow:0_1px_2px_rgba(0,0,0,0.8)] transition-all cursor-pointer"
        >
          <MessageCircle
            className={`w-4 h-4 shrink-0 ${
              channel === 'nearby' ? 'text-amber-300' : 'text-sky-400'
            }`}
          />
          <span>{channel === 'nearby' ? 'Chat gần' : 'Chat chung'}</span>
          <span className="hidden md:inline text-[10px] text-slate-300 font-normal">
            (Enter)
          </span>
          {unreadGlobalCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold tabular-nums">
              {unreadGlobalCount}
            </span>
          )}
          <ChevronUp className="w-3.5 h-3.5 text-slate-300" />
        </button>
      </div>
    );
  }

  return (
    <div
      className={`fixed ${positionClass} z-25 pointer-events-auto w-[264px] sm:w-[316px] rounded-2xl bg-slate-950/38 hover:bg-slate-950/48 text-white border border-white/20 shadow-lg overflow-hidden flex flex-col transition-colors`}
    >
      {/* Header */}
      <div className="px-2.5 py-1.5 bg-slate-900/28 border-b border-white/12 flex items-center justify-between gap-2 [text-shadow:0_1px_2px_rgba(0,0,0,0.85)]">
        <div className="flex items-center gap-1.5 min-w-0">
          <MessageCircle
            className={`w-3.5 h-3.5 shrink-0 ${
              channel === 'nearby' ? 'text-amber-300' : 'text-sky-400'
            }`}
          />
          <span className="text-xs font-semibold truncate">Giao tiếp</span>
          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium shrink-0 ${
              status === 'online'
                ? 'bg-emerald-500/20 text-emerald-300'
                : status === 'connecting'
                ? 'bg-amber-500/20 text-amber-300'
                : 'bg-slate-700/70 text-slate-300'
            }`}
          >
            {status === 'online' ? (
              <Wifi className="w-2.5 h-2.5" />
            ) : (
              <WifiOff className="w-2.5 h-2.5" />
            )}
            <span>
              {status === 'online'
                ? 'Live'
                : status === 'connecting'
                ? 'Kết nối'
                : 'Offline'}
            </span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            inputRef.current?.blur();
            setExpanded(false);
          }}
          aria-label="Thu gọn khung chat"
          title="Thu gọn"
          className="p-1 rounded-lg hover:bg-white/10 text-slate-300 transition-colors cursor-pointer"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>

      {/* Channel Switcher */}
      <div className="px-2 pt-1.5 pb-1.5 bg-slate-900/20 border-b border-white/12 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onTouchStart={(e) => e.preventDefault()}
          onTouchEnd={(e) => {
            e.preventDefault();
            setChannel('nearby');
            focusInput();
          }}
          onClick={() => {
            setChannel('nearby');
            focusInput();
          }}
          className={`flex items-center justify-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
            channel === 'nearby'
              ? 'bg-amber-400/85 text-slate-950 shadow'
              : 'bg-white/10 text-slate-100 hover:bg-white/18 [text-shadow:0_1px_2px_rgba(0,0,0,0.85)]'
          }`}
        >
          <UserRound className="w-3 h-3 shrink-0" />
          <span>Gần (Trên đầu)</span>
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onTouchStart={(e) => e.preventDefault()}
          onTouchEnd={(e) => {
            e.preventDefault();
            setChannel('global');
            setUnreadGlobalCount(0);
            focusInput();
          }}
          onClick={() => {
            setChannel('global');
            setUnreadGlobalCount(0);
            focusInput();
          }}
          className={`flex items-center justify-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
            channel === 'global'
              ? 'bg-sky-400/85 text-slate-950 shadow'
              : 'bg-white/10 text-slate-100 hover:bg-white/18 [text-shadow:0_1px_2px_rgba(0,0,0,0.85)]'
          }`}
        >
          <Globe className="w-3 h-3 shrink-0" />
          <span>Chat chung</span>
          {unreadGlobalCount > 0 && channel !== 'global' && (
            <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-bold tabular-nums">
              {unreadGlobalCount}
            </span>
          )}
        </button>
      </div>

      {/* Body */}
      {channel === 'nearby' ? (
        <div className="px-2.5 py-1.5 text-[10.5px] leading-snug text-slate-100 space-y-1 [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]">
          <div>
            Hiện <strong className="text-amber-300">trên đầu 15s</strong> (~28m),{' '}
            <strong className="text-white">không lưu lịch sử</strong>.
          </div>
          {activeNearbyBubble && (
            <div className="px-2 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10.5px] truncate">
              Đang hiện: &ldquo;{activeNearbyBubble}&rdquo;
            </div>
          )}
        </div>
      ) : (
        <div
          ref={listRef}
          data-allow-scroll="true"
          className="px-2.5 py-1.5 space-y-1 max-h-28 sm:max-h-36 overflow-y-auto text-xs [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]"
        >
          {messages.length === 0 ? (
            <div className="text-[11px] text-slate-400 py-2 text-center">
              {status === 'online'
                ? 'Kênh toàn trường — lưu lịch sử tin nhắn chung cho mọi người.'
                : 'Chế độ Offline — tin nhắn Chat chung chỉ hiện cục bộ.'}
            </div>
          ) : (
            messages.map((msg) => {
              const fac =
                FACULTIES.find((f) => f.id === msg.facultyId) ?? FACULTIES[0];
              const tag = msg.senderClass?.trim() || fac.shortName;
              const isMine = msg.senderId === localSessionId;
              const senderSpeaking = isMine
                ? localSpeaking
                : Boolean(speakingPeerIds?.has(msg.senderId));
              return (
                <div key={msg.id} className="leading-snug break-words">
                  <span
                    className={`inline-flex items-center gap-1 font-bold mr-1 rounded transition-all ${
                      senderSpeaking
                        ? 'px-1 bg-emerald-500/20 ring-1 ring-emerald-400/60 shadow-[0_0_10px_rgba(52,211,153,0.4)]'
                        : ''
                    }`}
                    style={{ color: isMine ? '#fbbf24' : '#38bdf8' }}
                  >
                    {senderSpeaking && (
                      <VoiceSpeakingIndicator
                        peerId={isMine ? undefined : msg.senderId}
                        speakingPeerIds={speakingPeerIds}
                        isSpeaking={senderSpeaking}
                        variant="bars"
                      />
                    )}
                    <span>
                      [{tag}] {msg.senderName}:
                    </span>
                  </span>
                  <span className="text-slate-100">{msg.text}</span>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Cooldown / Hint line */}
      {cooldownHint && (
        <div className="px-3 py-0.5 bg-amber-500/20 text-amber-200 text-[10px] font-medium">
          {cooldownHint}
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="p-1.5 bg-slate-900/28 border-t border-white/12 flex items-center gap-1.5"
      >
        <input
          ref={inputRef}
          type="text"
          enterKeyHint="send"
          autoComplete="off"
          autoCorrect="off"
          maxLength={100}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              (e.target as HTMLInputElement).blur();
            } else if (e.key === 'Tab') {
              e.preventDefault();
              setChannel((prev) => (prev === 'nearby' ? 'global' : 'nearby'));
            }
          }}
          placeholder={
            channel === 'nearby'
              ? 'Nói với người ở gần (15s · Tab đổi kênh)...'
              : 'Nhắn toàn trường (Tab đổi kênh)...'
          }
          className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-900/45 focus:bg-slate-900/65 border border-white/20 text-xs text-white placeholder:text-slate-300/80 focus:outline-none focus:ring-1 transition-colors ${
            channel === 'nearby' ? 'focus:ring-amber-400' : 'focus:ring-sky-400'
          }`}
        />
        {draft.length >= 75 && (
          <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
            {draft.length}/100
          </span>
        )}
        <button
          type="submit"
          aria-label="Gửi tin nhắn"
          aria-disabled={!draft.trim()}
          onMouseDown={(e) => {
            e.preventDefault();
          }}
          onTouchStart={(e) => {
            e.preventDefault();
          }}
          onTouchEnd={(e) => {
            e.preventDefault();
            submitCurrentDraft();
          }}
          className={`p-1.5 rounded-lg text-slate-950 transition-colors shrink-0 ${
            !draft.trim()
              ? 'opacity-40 cursor-not-allowed'
              : 'cursor-pointer'
          } ${
            channel === 'nearby'
              ? 'bg-amber-400 hover:bg-amber-300'
              : 'bg-sky-500 hover:bg-sky-400'
          }`}
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
