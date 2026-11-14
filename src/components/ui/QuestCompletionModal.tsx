import { Award, CheckCircle2, Clock, CreditCard, RotateCcw } from 'lucide-react';
import { ONBOARDING_QUESTS, formatDurationVietnamese } from '../../data/quests';

interface QuestCompletionModalProps {
  elapsedSeconds: number;
  onRestart: () => void;
  onContinue: () => void;
}

export function QuestCompletionModal({
  elapsedSeconds,
  onRestart,
  onContinue,
}: QuestCompletionModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Hoàn thành ngày nhập học"
    >
      <div
        data-allow-scroll="true"
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#faf8f4] text-slate-900 border border-stone-300 shadow-2xl"
      >
        {/* Banner */}
        <div className="px-6 py-6 bg-gradient-to-br from-[#0f3d7a] via-[#1353a3] to-[#1b4d3e] text-white text-center relative">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg mb-3">
            <Award className="w-8 h-8" />
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300 bg-white/10 px-3 py-1 rounded-md mb-2">
            <CreditCard className="w-3.5 h-3.5" />
            <span>Trường Đại học Hải Phòng · 171 Phan Đăng Lưu</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug text-balance">
            Hoàn thành ngày nhập học - Tân sinh viên chính thức của HPUni
          </h2>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-amber-950">
              <Clock className="w-5 h-5 text-amber-600 shrink-0" />
              <span className="text-sm font-semibold">Tổng thời gian hoàn thành</span>
            </div>
            <span className="font-display text-base font-bold text-amber-800 tabular-nums">
              {formatDurationVietnamese(elapsedSeconds)}
            </span>
          </div>

          <div className="space-y-2">
            {ONBOARDING_QUESTS.map((q) => (
              <div
                key={q.step}
                className="flex items-center gap-3 rounded-xl bg-white border border-stone-200 px-3.5 py-2.5 shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-xs sm:text-sm font-medium text-slate-800">
                  {q.title}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onContinue}
              className="px-4 py-2.5 rounded-xl bg-stone-200 text-slate-800 text-xs sm:text-sm font-semibold hover:bg-stone-300 transition-colors cursor-pointer"
            >
              Tiếp tục khám phá trường
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-amber-400" />
              <span>Chơi lại</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
