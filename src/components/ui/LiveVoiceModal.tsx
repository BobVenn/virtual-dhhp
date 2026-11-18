import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { CampusNpcDef } from '../../data/npcs';
import {
  LiveVoiceName,
  useLiveVoiceSession,
} from '../../hooks/useLiveVoiceSession';

interface LiveVoiceModalProps {
  guideNpc: CampusNpcDef | null;
  playerContext: {
    x: number;
    z: number;
    nearbyLandmarkName: string | null;
    interiorBuildingName: string | null;
    interiorFloor: number | null;
  };
  onClose: () => void;
}

const VOICE_OPTIONS: Array<{
  id: LiveVoiceName;
  label: string;
  desc: string;
}> = [
  { id: 'Zephyr', label: 'Zephyr', desc: 'Tươi sáng, thân thiện' },
  { id: 'Kore', label: 'Kore', desc: 'Nữ nhẹ nhàng, rõ ràng' },
  { id: 'Puck', label: 'Puck', desc: 'Nam trẻ trung, năng động' },
  { id: 'Charon', label: 'Charon', desc: 'Nam trầm ấm, điềm tĩnh' },
  { id: 'Fenrir', label: 'Fenrir', desc: 'Sôi nổi, giàu biểu cảm' },
];

const QUICK_VOICE_PROMPTS = [
  'Thư viện C4 ở đâu vậy ạ?',
  'Chỉ đường ra Sân vận động',
  'Khu Căng-tin ăn uống ở chỗ nào?',
  'Giới thiệu nhanh về ĐH Hải Phòng',
];

function pickDefaultVoice(npc: CampusNpcDef | null): LiveVoiceName {
  if (!npc) return 'Zephyr';
  if (npc.isGuard) return 'Charon';
  if (npc.id.includes('tuan-kiet') || npc.id.includes('main-1')) return 'Puck';
  if (npc.id.includes('thao-vy') || npc.id.includes('khanh-linh')) return 'Kore';
  return 'Zephyr';
}

export function LiveVoiceModal({
  guideNpc,
  playerContext,
  onClose,
}: LiveVoiceModalProps) {
  const [selectedVoice, setSelectedVoice] = useState<LiveVoiceName>(() =>
    pickDefaultVoice(guideNpc)
  );
  const [textFollowUp, setTextFollowUp] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  const {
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
  } = useLiveVoiceSession();

  const guideName = guideNpc?.name ?? 'Minh Anh';
  const guideRole = guideNpc?.isGuard
    ? 'Bảo vệ Cổng chính ĐHHP'
    : guideNpc?.role ?? 'Trợ lý Giọng nói ĐHHP';
  const guideMajorYear = guideNpc?.majorYear ?? 'Sinh viên K22 · Khoa CNTT';
  const guideLocation = guideNpc?.locationLabel ?? 'Khuôn viên 171 Phan Đăng Lưu';

  const isActive = status === 'listening' || status === 'speaking';
  const isConnecting = status === 'connecting';

  useEffect(() => {
    setSelectedVoice(pickDefaultVoice(guideNpc));
  }, [guideNpc]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [transcripts]);

  const handleToggleCall = () => {
    if (isActive || isConnecting) {
      stopSession();
      return;
    }
    void startSession({
      voiceName: selectedVoice,
      npcName: guideName,
      npcRole: guideRole,
      npcMajorYear: guideMajorYear,
      npcLocationLabel: guideLocation,
      playerContext,
    });
  };

  const handleSendText = (e: FormEvent) => {
    e.preventDefault();
    if (!textFollowUp.trim()) return;
    if (sendTextTurn(textFollowUp)) {
      setTextFollowUp('');
    }
  };

  const handleClose = () => {
    stopSession();
    onClose();
  };

  const currentLocationLabel = playerContext.interiorBuildingName
    ? `Trong ${playerContext.interiorBuildingName} · Tầng ${playerContext.interiorFloor ?? 1}`
    : playerContext.nearbyLandmarkName
    ? `Gần ${playerContext.nearbyLandmarkName}`
    : 'Khuôn viên ĐHHP (171 Phan Đăng Lưu)';

  const activeScale =
    status === 'speaking'
      ? 1 + Math.min(0.28, outputLevel * 0.35)
      : status === 'listening' && !isMuted
      ? 1 + Math.min(0.24, inputLevel * 0.3)
      : 1;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75">
      <div
        data-allow-scroll="true"
        className="w-full max-w-xl h-[min(670px,90vh)] rounded-2xl bg-[#faf8f4] text-slate-900 border border-stone-300 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#0b2a58] via-[#0e3a78] to-[#0f4c81] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-inner">
              {guideNpc?.isGuard ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <AudioLines className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold truncate">
                  {guideName} · Hội thoại Giọng nói
                </h2>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-400/20 border border-emerald-300/45 text-[10px] font-bold text-emerald-200 shrink-0">
                  <Sparkles className="w-2.5 h-2.5" />
                  Live
                </span>
              </div>
              <p className="text-xs text-sky-100 truncate">
                {guideMajorYear} · {guideLocation}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Đóng hội thoại giọng nói"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-sky-100 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <span className="font-mono-key text-[11px] hidden sm:inline">Esc</span>
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Location & Voice Selection Bar */}
        <div className="px-4 py-2.5 bg-sky-50 border-b border-sky-200/80 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-sky-900 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span className="truncate">{currentLocationLabel}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <label
              htmlFor="live-voice-select"
              className="text-[11px] font-semibold text-slate-600"
            >
              Giọng:
            </label>
            <select
              id="live-voice-select"
              value={selectedVoice}
              disabled={isActive || isConnecting}
              onChange={(e) => setSelectedVoice(e.target.value as LiveVoiceName)}
              className="text-xs font-semibold bg-white border border-sky-200 rounded-lg px-2 py-1 text-slate-800 focus:outline-none focus:border-sky-500 disabled:opacity-60 cursor-pointer"
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label} — {v.desc}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Central Voice Stage */}
        <div className="px-4 py-4 bg-gradient-to-b from-slate-900 to-slate-950 text-white flex flex-col items-center justify-center gap-3 shrink-0 relative overflow-hidden">
          <div className="flex items-center gap-4">
            {/* Voice Orb */}
            <div className="relative flex items-center justify-center w-20 h-20">
              {(isActive || isConnecting) && (
                <span
                  style={{ transform: `scale(${activeScale})` }}
                  className={`absolute inset-0 rounded-full transition-transform duration-100 ${
                    status === 'speaking'
                      ? 'bg-amber-400/25 border border-amber-300/60'
                      : isMuted
                      ? 'bg-slate-600/20 border border-slate-500/40'
                      : 'bg-sky-400/25 border border-sky-300/60'
                  }`}
                />
              )}
              <button
                type="button"
                onClick={handleToggleCall}
                aria-label={isActive ? 'Kết thúc cuộc gọi' : 'Bắt đầu trò chuyện giọng nói'}
                className={`relative z-10 w-14 h-14 rounded-full flex items-center justify-center shadow-xl transition-all cursor-pointer active:scale-95 ${
                  isConnecting
                    ? 'bg-amber-400 text-slate-950'
                    : isActive
                    ? 'bg-rose-500 hover:bg-rose-400 text-white'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                }`}
              >
                {isConnecting ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : isActive ? (
                  <PhoneOff className="w-6 h-6" />
                ) : (
                  <Phone className="w-6 h-6" />
                )}
              </button>
            </div>

            {/* Status & Controls */}
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    status === 'speaking'
                      ? 'bg-amber-400/20 text-amber-300 border border-amber-400/45'
                      : status === 'listening'
                      ? isMuted
                        ? 'bg-slate-700 text-slate-300 border border-slate-500/50'
                        : 'bg-sky-400/20 text-sky-200 border border-sky-400/45'
                      : status === 'connecting'
                      ? 'bg-amber-400/20 text-amber-200 border border-amber-400/45'
                      : status === 'error'
                      ? 'bg-rose-500/25 text-rose-200 border border-rose-400/50'
                      : 'bg-white/10 text-slate-200 border border-white/15'
                  }`}
                >
                  {status === 'speaking' ? (
                    <>
                      <Volume2 className="w-3 h-3" />
                      <span>{guideName} đang trả lời...</span>
                    </>
                  ) : status === 'listening' ? (
                    isMuted ? (
                      <>
                        <MicOff className="w-3 h-3" />
                        <span>Mic đang tắt tiếng</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-3 h-3" />
                        <span>Đang nghe bạn nói...</span>
                      </>
                    )
                  ) : status === 'connecting' ? (
                    <span>Đang kết nối Gemini Live...</span>
                  ) : status === 'error' ? (
                    <span>Kết nối bị gián đoạn</span>
                  ) : (
                    <span>Sẵn sàng trò chuyện trực tiếp</span>
                  )}
                </span>
              </div>

              <p className="text-xs text-slate-300 max-w-xs leading-snug">
                {isActive
                  ? 'Nói tự nhiên bằng tiếng Việt; bạn có thể ngắt lời bất cứ lúc nào để hỏi câu mới.'
                  : 'Bấm nút xanh để bật micro và trò chuyện thời gian thực với trợ lý ĐHHP.'}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={handleToggleCall}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    isActive || isConnecting
                      ? 'bg-rose-600 hover:bg-rose-500 text-white'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  }`}
                >
                  {isConnecting
                    ? 'Hủy kết nối'
                    : isActive
                    ? 'Kết thúc cuộc gọi'
                    : 'Bắt đầu gọi'}
                </button>

                {isActive && (
                  <button
                    type="button"
                    onClick={toggleMute}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      isMuted
                        ? 'bg-amber-400 text-slate-950 border-amber-300 hover:bg-amber-300'
                        : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                    }`}
                  >
                    {isMuted ? (
                      <>
                        <MicOff className="w-3.5 h-3.5" />
                        <span>Bật lại Mic</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-3.5 h-3.5" />
                        <span>Tắt Mic</span>
                      </>
                    )}
                  </button>
                )}

                {transcripts.length > 0 && (
                  <button
                    type="button"
                    onClick={clearTranscripts}
                    title="Xóa lịch sử hội thoại"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-slate-200 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {errorMessage && (
            <div className="w-full rounded-xl bg-rose-950/90 border border-rose-400/50 px-3 py-2 text-xs text-rose-100 text-center">
              {errorMessage}
            </div>
          )}
        </div>

        {/* Live Transcript Feed */}
        <div
          ref={listRef}
          className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#f4f1ea]"
        >
          {transcripts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4 py-6 text-slate-500 space-y-2">
              <AudioLines className="w-8 h-8 text-sky-600/60" />
              <div className="text-sm font-semibold text-slate-700">
                Phụ đề hội thoại trực tiếp sẽ hiện ở đây
              </div>
              <p className="text-xs max-w-sm leading-relaxed">
                Bạn có thể hỏi đường tới Thư viện C4, Căng-tin, Sân vận động, thông tin tuyển sinh hoặc nhờ hướng dẫn khám phá 17 địa điểm ĐHHP.
              </p>
            </div>
          ) : (
            transcripts.map((entry) => (
              <div
                key={entry.id}
                className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed shadow-sm ${
                    entry.role === 'user'
                      ? 'bg-sky-700 text-white rounded-br-sm'
                      : 'bg-white text-slate-800 border border-stone-200 rounded-bl-sm'
                  }`}
                >
                  <div
                    className={`text-[10px] font-bold uppercase tracking-wider mb-0.5 ${
                      entry.role === 'user' ? 'text-sky-200' : 'text-sky-700'
                    }`}
                  >
                    {entry.role === 'user' ? 'Bạn' : guideName}
                  </div>
                  <div className="whitespace-pre-wrap">{entry.text}</div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Quick Prompts & Optional Text Follow-up while active */}
        <div className="p-3 bg-white border-t border-stone-200 space-y-2 shrink-0">
          {isActive && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {QUICK_VOICE_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendTextTurn(q)}
                  className="text-[11px] font-medium text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2.5 py-1 rounded-lg whitespace-nowrap transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSendText} className="flex items-center gap-2">
            <input
              type="text"
              value={textFollowUp}
              disabled={!isActive}
              onChange={(e) => setTextFollowUp(e.target.value)}
              placeholder={
                isActive
                  ? 'Hoặc gõ nhanh câu hỏi vào phiên gọi trực tiếp...'
                  : 'Bấm "Bắt đầu gọi" ở trên để kích hoạt hội thoại trực tiếp'
              }
              className="flex-1 px-3.5 py-2 rounded-xl bg-stone-100 text-sm text-slate-900 placeholder:text-slate-400 border border-stone-200 focus:outline-none focus:border-sky-500 focus:bg-white disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!isActive || !textFollowUp.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-700 text-white text-sm font-semibold hover:bg-sky-600 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
