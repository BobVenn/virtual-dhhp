import { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  HelpCircle,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { HPU_QUIZZES_AND_LORE, HpuKnowledgeEntry } from '../../data/interactables';
import { LIBRARY_CHALLENGE_INDICES } from '../../data/quests';
import { playCorrectAnswerTing, playWrongAnswerBuzz } from '../../utils/audio';

interface KnowledgeQuizModalProps {
  sourceTitle: string;
  sourceKind: 'bookshelf' | 'librarian' | 'chalkboard';
  initialIndex: number;
  challengeMode?: boolean;
  soundEnabled?: boolean;
  onRewardEnergy: (amount: number, message: string) => void;
  onChallengeComplete?: () => void;
  onClose: () => void;
}

export function KnowledgeQuizModal({
  sourceTitle,
  sourceKind,
  initialIndex,
  challengeMode = false,
  soundEnabled = true,
  onRewardEnergy,
  onChallengeComplete,
  onClose,
}: KnowledgeQuizModalProps) {
  const [challengeCursor, setChallengeCursor] = useState(0);
  const [challengeSolved, setChallengeSolved] = useState<boolean[]>(() =>
    LIBRARY_CHALLENGE_INDICES.map(() => false)
  );
  const [challengeCompleted, setChallengeCompleted] = useState(false);

  const [entryIdx, setEntryIdx] = useState(
    ((initialIndex % HPU_QUIZZES_AND_LORE.length) + HPU_QUIZZES_AND_LORE.length) %
      HPU_QUIZZES_AND_LORE.length
  );
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [rewardClaimedForIdx, setRewardClaimedForIdx] = useState<Record<number, boolean>>({});

  const activeEntryIndex = challengeMode
    ? LIBRARY_CHALLENGE_INDICES[challengeCursor]
    : entryIdx;
  const entry: HpuKnowledgeEntry = HPU_QUIZZES_AND_LORE[activeEntryIndex];
  const isCorrect = selectedOption === entry.correctIndex;
  const hasAnswered = selectedOption !== null;
  const solvedCount = challengeSolved.filter(Boolean).length;

  const handleSelect = (optIdx: number) => {
    if (challengeMode && challengeCompleted) return;
    setSelectedOption(optIdx);

    if (optIdx === entry.correctIndex) {
      playCorrectAnswerTing(soundEnabled);

      if (!rewardClaimedForIdx[activeEntryIndex]) {
        setRewardClaimedForIdx((prev) => ({ ...prev, [activeEntryIndex]: true }));
        onRewardEnergy(10, 'Trả lời đúng! +10 Năng lượng tinh thần học tập');
      }

      if (challengeMode) {
        const nextSolved = [...challengeSolved];
        nextSolved[challengeCursor] = true;
        setChallengeSolved(nextSolved);

        if (nextSolved.every(Boolean) && !challengeCompleted) {
          setChallengeCompleted(true);
          onChallengeComplete?.();
        }
      }
    } else {
      playWrongAnswerBuzz(soundEnabled);
    }
  };

  const handleNextChallengeQuestion = () => {
    if (!challengeMode) {
      setSelectedOption(null);
      setEntryIdx((prev) => (prev + 1) % HPU_QUIZZES_AND_LORE.length);
      return;
    }

    setSelectedOption(null);
    const nextUnsolved = challengeSolved.findIndex((s, i) => !s && i > challengeCursor);
    if (nextUnsolved !== -1) {
      setChallengeCursor(nextUnsolved);
    } else {
      const anyUnsolved = challengeSolved.findIndex((s) => !s);
      if (anyUnsolved !== -1) {
        setChallengeCursor(anyUnsolved);
      } else {
        setChallengeCursor((prev) => (prev + 1) % LIBRARY_CHALLENGE_INDICES.length);
      }
    }
  };

  const handleRetryQuestion = () => {
    setSelectedOption(null);
  };

  const handleResetChallenge = () => {
    setChallengeSolved(LIBRARY_CHALLENGE_INDICES.map(() => false));
    setChallengeCursor(0);
    setSelectedOption(null);
    setChallengeCompleted(false);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Lịch sử & Câu đố Đại học Hải Phòng"
    >
      <div
        data-allow-scroll="true"
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#faf8f4] text-slate-900 shadow-2xl border border-stone-300"
      >
        {/* Header */}
        <div
          className={`px-6 py-4 text-white flex items-center justify-between gap-4 ${
            sourceKind === 'chalkboard' ? 'bg-[#0f3d7a]' : 'bg-[#1b4d3e]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              {sourceKind === 'chalkboard' ? (
                <GraduationCap className="w-5 h-5" />
              ) : (
                <BookOpen className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-amber-200 font-semibold">
                {challengeMode
                  ? `Nhiệm vụ 3 · Thử thách Thư viện (${solvedCount}/3 câu đúng)`
                  : `${sourceTitle} · ${entry.sourceBadge}`}
              </div>
              <h2 className="font-display text-lg font-semibold leading-tight mt-0.5">
                {entry.title}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Đóng"
            className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Challenge Progress Stepper */}
        {challengeMode && (
          <div className="px-6 py-2.5 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {LIBRARY_CHALLENGE_INDICES.map((_, i) => {
                const done = challengeSolved[i];
                const current = i === challengeCursor;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setChallengeCursor(i);
                      setSelectedOption(null);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      done
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : current
                        ? 'bg-amber-400 text-slate-950 border-amber-500'
                        : 'bg-white text-slate-600 border-stone-300'
                    }`}
                  >
                    Câu {i + 1} {done ? '✓' : ''}
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] font-medium text-emerald-900">
              Trả lời đúng cả 3 câu để qua Nhiệm vụ 3
            </span>
          </div>
        )}

        {/* Body */}
        <div className="p-6 space-y-4">
          {challengeCompleted && (
            <div className="rounded-xl bg-emerald-100 border border-emerald-400 p-4 flex items-center gap-3 text-emerald-950">
              <Award className="w-6 h-6 text-emerald-700 shrink-0" />
              <div className="text-xs sm:text-sm">
                <div className="font-bold">
                  Xuất sắc! Hoàn thành Thử thách Thư viện (3/3 câu đúng)!
                </div>
                <div className="text-emerald-800 mt-0.5">
                  Nhiệm vụ 4 (Kịp giờ lên lớp): Hãy đi tới Phòng học mẫu tầng 1 Nhà Hiệu bộ A1 và ngồi vào một ghế trống.
                </div>
              </div>
            </div>
          )}

          {/* Historical Fact Card */}
          <div className="rounded-xl bg-white border border-stone-200 p-4 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
              Tư liệu Lịch sử & Giới thiệu Trường ĐH Hải Phòng
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{entry.historyFact}</p>
          </div>

          {/* Quick Quiz Card */}
          <div className="rounded-xl bg-stone-100/85 border border-stone-200 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <HelpCircle className="w-4 h-4 text-amber-600" />
                {challengeMode
                  ? `Câu hỏi Thử thách ${challengeCursor + 1} / ${LIBRARY_CHALLENGE_INDICES.length}`
                  : 'Câu đố nhanh kiến thức ĐHHP'}
              </span>
              {!challengeMode && (
                <span className="text-[11px] text-slate-500 tabular-nums">
                  Chủ đề {entryIdx + 1} / {HPU_QUIZZES_AND_LORE.length}
                </span>
              )}
            </div>

            <p className="text-sm font-semibold text-slate-900">{entry.question}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {entry.options.map((opt, idx) => {
                const chosen = selectedOption === idx;
                const correctOpt = idx === entry.correctIndex;
                let btnStyle =
                  'bg-white border-stone-200 text-slate-800 hover:border-amber-500 hover:bg-amber-50/40';
                if (hasAnswered) {
                  if (chosen && correctOpt) {
                    btnStyle = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                  } else if (chosen && !correctOpt) {
                    btnStyle = 'bg-rose-50 border-rose-400 text-rose-900';
                  } else if (!challengeMode && correctOpt) {
                    btnStyle = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                  } else {
                    btnStyle = 'bg-white/70 border-stone-200 text-slate-400';
                  }
                }

                return (
                  <button
                    key={opt}
                    onClick={() => handleSelect(idx)}
                    disabled={hasAnswered && isCorrect}
                    className={`px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-between gap-2 disabled:cursor-default ${btnStyle}`}
                  >
                    <span>
                      <strong className="mr-1.5">{String.fromCharCode(65 + idx)}.</strong>
                      {opt}
                    </span>
                    {hasAnswered && chosen && correctOpt && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                    {hasAnswered && !challengeMode && !chosen && correctOpt && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                    {hasAnswered && chosen && !correctOpt && (
                      <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {hasAnswered && (
              <div
                className={`rounded-lg px-3.5 py-2.5 text-xs leading-relaxed flex items-start justify-between gap-3 ${
                  isCorrect
                    ? 'bg-emerald-100/80 text-emerald-900 border border-emerald-300'
                    : 'bg-amber-50 text-amber-900 border border-amber-200'
                }`}
              >
                <div className="flex items-start gap-2">
                  <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                  <span>
                    {isCorrect
                      ? entry.explanation
                      : challengeMode
                      ? 'Chưa chính xác! Hãy đọc kỹ phần tư liệu lịch sử phía trên và thử chọn lại nhé.'
                      : `Gợi ý đáp án đúng: "${entry.options[entry.correctIndex]}". ${entry.explanation}`}
                  </span>
                </div>
                {challengeMode && !isCorrect && (
                  <button
                    type="button"
                    onClick={handleRetryQuestion}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-600 text-white font-semibold shrink-0 hover:bg-amber-500 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Thử lại</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-stone-100 border-t border-stone-200 flex items-center justify-between gap-3">
          {challengeMode ? (
            <div className="flex items-center gap-2">
              {!challengeCompleted && (
                <button
                  type="button"
                  onClick={handleNextChallengeQuestion}
                  className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-600 transition-colors cursor-pointer"
                >
                  Câu hỏi tiếp theo →
                </button>
              )}
              <button
                type="button"
                onClick={handleResetChallenge}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-white border border-stone-300 text-xs font-medium text-slate-700 hover:bg-stone-50 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Làm lại</span>
              </button>
            </div>
          ) : (
            <button
              onClick={handleNextChallengeQuestion}
              className="px-4 py-2 rounded-lg bg-white border border-stone-300 text-xs font-semibold text-slate-800 hover:bg-stone-50 transition-colors cursor-pointer"
            >
              Xem tư liệu / câu đố tiếp theo →
            </button>
          )}
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {challengeCompleted ? 'Tiếp tục tới Nhà A1 →' : 'Đóng (Esc / E)'}
          </button>
        </div>
      </div>
    </div>
  );
}
