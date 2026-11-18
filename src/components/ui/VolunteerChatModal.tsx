import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  Compass,
  CreditCard,
  MapPin,
  MessageCircle,
  Mic,
  Send,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { CampusNpcDef } from '../../data/npcs';
import { getStaticNpcReply } from '../../data/quests';
import { QuestStep } from '../../types/campus';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface VolunteerChatModalProps {
  npc: CampusNpcDef;
  questStep: QuestStep;
  justReceivedCard: boolean;
  playerContext: {
    x: number;
    z: number;
    nearbyLandmarkName: string | null;
    interiorBuildingName: string | null;
    interiorFloor: number | null;
  };
  onSwitchToVolunteer: () => void;
  onOpenVoiceChat?: () => void;
  onClose: () => void;
}

const QUICK_PROMPTS = [
  'Nhiệm vụ tiếp theo làm gì?',
  'Đường tới Căng-tin ăn Bánh mì pate ở đâu?',
  'Đường tới Thư viện tròn C4 đi lối nào?',
  'Nhà Hiệu bộ A1 ở đâu vậy ạ?',
  'Chỉ đường ra Sân vận động và GDQP',
];

export function VolunteerChatModal({
  npc,
  questStep,
  justReceivedCard,
  playerContext,
  onSwitchToVolunteer,
  onOpenVoiceChat,
  onClose,
}: VolunteerChatModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'model',
      text: npc.greeting,
    },
  ]);
  const [input, setInput] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMessages([
      {
        id: `welcome-${npc.id}`,
        role: 'model',
        text: npc.greeting,
      },
    ]);
    setInput('');
  }, [npc.id, npc.greeting]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (npc.isVolunteer) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(timer);
    }
  }, [npc.isVolunteer]);

  const sendMessage = (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) {
      inputRef.current?.focus({ preventScroll: true });
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const replyText = getStaticNpcReply(npc, trimmed, playerContext, questStep);

    const modelMsg: ChatMessage = {
      id: `m-${Date.now() + 1}`,
      role: 'model',
      text: replyText,
    };

    setMessages((prev) => [...prev, userMsg, modelMsg]);
    setInput('');
    inputRef.current?.focus({ preventScroll: true });
    window.requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  // Non-volunteer regular student: concise friendly card with optional handoff to gate guide
  if (!npc.isVolunteer) {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/65">
        <div
          data-allow-scroll="true"
          className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-[#faf8f4] text-slate-900 border border-stone-300 shadow-2xl"
        >
          <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5 text-amber-300" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-base font-semibold truncate">{npc.name}</h2>
                <p className="text-xs text-slate-300 truncate">{npc.majorYear}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Đóng"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 bg-stone-200/70 px-2.5 py-1 rounded-md">
              <MapPin className="w-3.5 h-3.5 text-sky-700" />
              <span>{npc.locationLabel}</span>
            </div>

            <p className="text-sm text-slate-800 leading-relaxed bg-white p-3.5 rounded-xl border border-stone-200">
              “{npc.greeting}”
            </p>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              {onOpenVoiceChat && (
                <button
                  type="button"
                  onClick={onOpenVoiceChat}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition-colors cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Gọi Voice AI</span>
                </button>
              )}
              <button
                onClick={onSwitchToVolunteer}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-500 transition-colors cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Hỏi đường SV Tình nguyện</span>
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Tiếp tục đi bộ (Esc)
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/65">
      <div
        data-allow-scroll="true"
        className="w-full max-w-xl h-[min(640px,88vh)] rounded-2xl bg-[#faf8f4] text-slate-900 border border-stone-300 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div
          className={`px-5 py-3.5 text-white flex items-center justify-between gap-3 shrink-0 ${
            npc.isGuard ? 'bg-slate-900' : 'bg-sky-900'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 shadow-inner ${
                npc.isGuard ? 'bg-amber-500 text-slate-950' : 'bg-sky-500'
              }`}
            >
              {npc.isGuard ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <UserCheck className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold truncate">
                  {npc.name} · {npc.isGuard ? 'Bảo vệ Cổng chính' : 'Sinh viên Tình nguyện'}
                </h2>
              </div>
              <p className="text-xs text-sky-100 truncate">
                {npc.majorYear} · Trực tại {npc.locationLabel}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onOpenVoiceChat && (
              <button
                type="button"
                onClick={onOpenVoiceChat}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer shadow-sm"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>Nói chuyện Live</span>
              </button>
            )}
            <button
              onClick={onClose}
              aria-label="Đóng khung chat"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-sky-100 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <span className="font-mono-key text-[11px] hidden sm:inline">Esc</span>
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Quest 1 Student Card Issuance Banner */}
        {justReceivedCard && (
          <div className="px-4 py-3 bg-emerald-50 border-b border-emerald-200 flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-emerald-900">
                Hoàn thành Nhiệm vụ 1 · Đã nhận Thẻ Sinh Viên HPUni!
              </div>
              <div className="text-[11px] text-emerald-800">
                Tiếp theo: Ghé Căng-tin (B8 hoặc Khu C) mua Bánh mì pate Hải Phòng hoặc Trà cúc.
              </div>
            </div>
          </div>
        )}

        {/* Quick Questions */}
        <div className="px-4 py-2.5 bg-sky-50 border-b border-sky-200/70 flex items-center gap-1.5 overflow-x-auto shrink-0">
          <Compass className="w-3.5 h-3.5 text-sky-700 shrink-0 mr-1" />
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              className="text-[11px] font-medium text-sky-900 bg-white hover:bg-sky-100 border border-sky-200 px-2.5 py-1 rounded-lg whitespace-nowrap transition-colors cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#f4f1ea]">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap shadow-sm ${
                  m.role === 'user'
                    ? 'bg-sky-700 text-white rounded-br-sm'
                    : 'bg-white text-slate-800 border border-stone-200 rounded-bl-sm'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={handleSubmit}
          className="p-3 bg-white border-t border-stone-200 flex items-center gap-2 shrink-0"
        >
          <input
            ref={inputRef}
            type="text"
            enterKeyHint="send"
            autoComplete="off"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Hỏi đường hoặc thông tin trường ĐHHP (vd: Thư viện C4 ở đâu?)"
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-stone-100 text-sm text-slate-900 placeholder:text-slate-400 border border-stone-200 focus:outline-none focus:border-sky-500 focus:bg-white"
          />
          <button
            type="submit"
            aria-disabled={!input.trim()}
            onMouseDown={(e) => e.preventDefault()}
            onTouchStart={(e) => e.preventDefault()}
            onTouchEnd={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-700 text-white text-sm font-semibold hover:bg-sky-600 transition-colors shrink-0 ${
              !input.trim() ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Gửi</span>
          </button>
        </form>
      </div>
    </div>
  );
}
