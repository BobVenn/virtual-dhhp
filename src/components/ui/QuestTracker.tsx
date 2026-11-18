import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ClipboardList,
  CreditCard,
  EyeOff,
  MapPin,
} from 'lucide-react';
import { ONBOARDING_QUESTS } from '../../data/quests';
import { QuestStep } from '../../types/campus';

interface QuestTrackerProps {
  questStep: QuestStep;
  hasStudentCard: boolean;
  onHide?: () => void;
}

export function QuestTracker({ questStep, hasStudentCard, onHide }: QuestTrackerProps) {
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const completedCount = questStep === 5 ? 4 : questStep - 1;
  const activeQuest = ONBOARDING_QUESTS.find((q) => q.step === questStep) ?? null;

  return (
    <div className="pointer-events-auto mt-1.5 md:mt-2 w-full sm:w-[235px] md:w-[292px] rounded-xl bg-slate-950/90 text-white border border-white/15 shadow-lg overflow-hidden">
      <div className="flex items-center justify-between gap-1 px-2 py-1.5 md:px-3 md:py-2 hover:bg-white/5 transition-colors">
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="flex-1 min-w-0 flex items-center justify-between gap-1 cursor-pointer text-left"
        >
          <div className="flex items-center gap-1.5 md:gap-2 min-w-0">
            <ClipboardList className="w-3.5 h-3.5 md:w-4 md:h-4 text-amber-400 shrink-0" />
            <span className="text-[11px] md:text-xs font-semibold tracking-tight truncate">
              <span className="sm:hidden">
                {questStep === 5 ? 'Xong 4/4' : `NV ${completedCount}/4`}
              </span>
              <span className="hidden sm:inline">
                {questStep === 5
                  ? 'Đã hoàn thành (4/4)'
                  : `Nhiệm vụ (${completedCount}/4)`}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {hasStudentCard && (
              <span
                title="Đã nhận Thẻ Sinh Viên ĐHHP"
                className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[9px] md:text-[10px] font-semibold text-emerald-300"
              >
                <CreditCard className="w-2.5 h-2.5 md:w-3 md:h-3" />
                <span>Thẻ SV</span>
              </span>
            )}
            {collapsed ? (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
            )}
          </div>
        </button>

        {onHide && (
          <button
            type="button"
            onClick={onHide}
            title="Ẩn bảng nhiệm vụ (mở lại trong Kho tiện ích)"
            aria-label="Ẩn bảng nhiệm vụ"
            className="p-1 rounded-md hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <EyeOff className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Progress Strip */}
      <div className="h-1 w-full bg-white/10">
        <div
          className="h-full bg-amber-400 transition-all duration-300"
          style={{ width: `${(completedCount / 4) * 100}%` }}
        />
      </div>

      {!collapsed && (
        <div className="p-2 md:p-3 space-y-1.5 md:space-y-2">
          {ONBOARDING_QUESTS.map((q) => {
            const isDone = questStep > q.step;
            const isCurrent = questStep === q.step;

            return (
              <div
                key={q.step}
                className={`${
                  isCurrent ? 'block' : 'hidden md:block'
                } rounded-lg px-2 py-1.5 md:px-2.5 md:py-2 border transition-colors ${
                  isCurrent
                    ? 'bg-amber-400/12 border-amber-400/50'
                    : isDone
                    ? 'bg-emerald-500/8 border-emerald-500/20 opacity-80'
                    : 'bg-white/3 border-white/5 opacity-50'
                }`}
              >
                <div className="flex items-start gap-1.5 md:gap-2">
                  {isDone ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : isCurrent ? (
                    <span className="w-3 h-3 md:w-3.5 md:h-3.5 rounded-full border-2 border-amber-400 bg-amber-400/30 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-[10px] md:text-[11px] font-semibold leading-snug ${
                        isDone
                          ? 'line-through text-emerald-200'
                          : isCurrent
                          ? 'text-amber-300'
                          : 'text-slate-300'
                      }`}
                    >
                      {q.title}
                    </div>
                    {isCurrent && (
                      <>
                        <p className="text-[10px] md:text-[11px] text-slate-200 mt-0.5 md:mt-1 leading-snug md:leading-relaxed">
                          {q.shortDesc}
                        </p>
                        <div className="flex items-center gap-1 text-[9px] md:text-[10px] text-sky-300 mt-0.5 md:mt-1">
                          <MapPin className="w-2.5 h-2.5 md:w-3 md:h-3 shrink-0" />
                          <span className="truncate">{q.locationHint}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {questStep === 5 && !activeQuest && (
            <div className="rounded-lg px-2 py-1.5 md:px-2.5 md:py-2 bg-emerald-500/15 border border-emerald-400/40 text-[10px] md:text-[11px] text-emerald-200 leading-snug md:leading-relaxed">
              Tân sinh viên chính thức của HPUni! Tự do khám phá & check-in.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
