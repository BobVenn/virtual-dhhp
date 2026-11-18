import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Compass,
  CreditCard,
  Lock,
  Pencil,
  RotateCcw,
  Shirt,
  ShoppingBag,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { LANDMARKS } from '../../data/campusData';
import { CANTEEN_MENU_ITEMS } from '../../data/interactables';
import {
  ACHIEVEMENT_BADGES,
  FACULTIES,
  HPUNI_CREST_URL,
  UNIFORM_OUTFITS,
} from '../../data/studentProfile';
import {
  FacultyId,
  GenderType,
  HeldItemType,
  OutfitType,
  QuestStep,
  StudentProfile,
} from '../../types/campus';
import { validateUserText } from '../../utils/moderation';

interface StudentCardModalProps {
  profile: StudentProfile;
  questStep: QuestStep;
  hasStudentCard: boolean;
  visitedIds: Set<string>;
  purchasedItems: HeldItemType[];
  totalPurchases: number;
  workoutsCompleted: number;
  unlockedBadges: string[];
  onChangeOutfit: (outfit: OutfitType) => void;
  onUpdateProfileInfo: (
    name: string,
    classGroup: string,
    facultyId: FacultyId,
    gender: GenderType
  ) => void;
  onResetAll: () => void;
  onClose: () => void;
}

const BADGE_TONE_CLASSES: Record<string, string> = {
  amber: 'bg-amber-50 border-amber-300 text-amber-900',
  emerald: 'bg-emerald-50 border-emerald-300 text-emerald-900',
  sky: 'bg-sky-50 border-sky-300 text-sky-900',
  rose: 'bg-rose-50 border-rose-300 text-rose-900',
  indigo: 'bg-indigo-50 border-indigo-300 text-indigo-900',
};

export function StudentCardModal({
  profile,
  questStep,
  hasStudentCard,
  visitedIds,
  purchasedItems,
  totalPurchases,
  workoutsCompleted,
  unlockedBadges,
  onChangeOutfit,
  onUpdateProfileInfo,
  onResetAll,
  onClose,
}: StudentCardModalProps) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(profile.name);
  const [draftClassGroup, setDraftClassGroup] = useState(profile.classGroup ?? '');
  const [draftFaculty, setDraftFaculty] = useState<FacultyId>(profile.facultyId);
  const [draftGender, setDraftGender] = useState<GenderType>(profile.gender);
  const [editError, setEditError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const faculty =
    FACULTIES.find((f) => f.id === profile.facultyId) ?? FACULTIES[0];
  const outfitInfo =
    UNIFORM_OUTFITS.find((o) => o.id === profile.outfit) ?? UNIFORM_OUTFITS[0];

  const explorationPct = Math.round(
    (visitedIds.size / LANDMARKS.length) * 100
  );
  const unlockedSet = new Set(unlockedBadges);

  const handleSaveEdit = () => {
    const nameCheck = validateUserText(draftName, {
      maxLen: 28,
      required: true,
      fieldLabel: 'Tên hiển thị',
    });
    if (!nameCheck.ok) {
      setEditError(nameCheck.reason ?? 'Tên hiển thị không hợp lệ.');
      return;
    }
    const classCheck = validateUserText(draftClassGroup, {
      maxLen: 24,
      required: false,
      fieldLabel: 'Khóa / Lớp',
    });
    if (!classCheck.ok) {
      setEditError(classCheck.reason ?? 'Khóa / Lớp chứa từ ngữ không phù hợp.');
      return;
    }
    setEditError(null);
    onUpdateProfileInfo(nameCheck.cleaned, classCheck.cleaned, draftFaculty, draftGender);
    setEditing(false);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-slate-950/65 backdrop-blur-sm pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Hồ sơ & Thẻ Sinh Viên Đại học Hải Phòng"
    >
      <div
        data-allow-scroll="true"
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#faf8f4] text-slate-900 border border-stone-300 shadow-2xl"
      >
        {/* Modal Top Bar */}
        <div className="sticky top-0 z-10 px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <CreditCard className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="font-display text-base sm:text-lg font-semibold truncate">
              Thẻ Sinh Viên & Huy hiệu Thành tựu
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Đóng hồ sơ"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Đóng</span>
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {/* Official ĐH Hải Phòng Student ID Card */}
          <div className="rounded-2xl overflow-hidden border-2 border-[#0f3d7a]/25 bg-white shadow-lg">
            {/* ID Card Header */}
            <div className="px-4 py-3 bg-gradient-to-r from-[#0c3570] via-[#124a98] to-[#0f6258] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={HPUNI_CREST_URL}
                  alt="Logo Đại học Hải Phòng"
                  className="w-10 h-10 rounded-full bg-white p-0.5 object-contain shrink-0 shadow"
                />
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold truncate">
                    Bộ Giáo dục & Đào tạo · TP. Hải Phòng
                  </div>
                  <div className="font-display text-sm sm:text-base font-bold leading-tight truncate">
                    TRƯỜNG ĐẠI HỌC HẢI PHÒNG
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[10px] uppercase tracking-wider text-sky-200">
                  Mã Sinh Viên
                </div>
                <div className="font-mono-key text-xs sm:text-sm font-bold text-amber-300 tabular-nums">
                  {profile.studentId}
                </div>
              </div>
            </div>

            {/* ID Card Body */}
            <div className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-center sm:items-stretch">
              {/* Student Portrait Avatar Reflecting Current Outfit */}
              <div className="w-28 sm:w-32 shrink-0 flex flex-col items-center justify-center rounded-xl bg-gradient-to-b from-sky-50 to-stone-100 border border-stone-200 p-3">
                <div className="relative w-16 h-20 flex flex-col items-center">
                  {/* Long back hair for female portrait */}
                  {profile.gender === 'female' && (
                    <>
                      <div className="absolute top-1.5 w-11 h-9 bg-[#1c1612] rounded-t-full rounded-b-md" />
                      <div className="absolute top-0 right-3 w-2.5 h-2.5 rounded-full bg-rose-600 border border-white/60" />
                    </>
                  )}
                  {/* Head */}
                  <div className="w-8 h-8 rounded-full bg-[#ecc09e] border-2 border-slate-900/15 relative overflow-hidden z-[1]">
                    <div className="absolute top-0 inset-x-0 h-3.5 bg-[#1c1612] rounded-b-md" />
                    {profile.gender === 'female' && (
                      <>
                        <div className="absolute bottom-1.5 left-1 w-1.5 h-1 rounded-full bg-rose-400/70" />
                        <div className="absolute bottom-1.5 right-1 w-1.5 h-1 rounded-full bg-rose-400/70" />
                      </>
                    )}
                  </div>
                  {/* Dynamic Shirt Preview */}
                  <div
                    className="w-12 h-11 rounded-t-xl mt-0.5 border border-black/15 relative overflow-hidden shadow-sm"
                    style={{ backgroundColor: outfitInfo.primaryColor }}
                  >
                    {profile.outfit === 'windbreaker' && (
                      <>
                        <div className="absolute inset-y-0 left-3 right-3 bg-white" />
                        <div className="absolute bottom-0 left-0 w-2.5 h-6 bg-red-600" />
                        <div className="absolute bottom-0 right-0 w-2.5 h-6 bg-red-600" />
                      </>
                    )}
                    {profile.outfit === 'pe' && (
                      <>
                        <div className="absolute top-0 inset-x-0 h-3 bg-red-600" />
                        <div className="absolute bottom-0 left-0 w-2 h-7 bg-blue-700" />
                        <div className="absolute bottom-0 right-0 w-2 h-7 bg-blue-700" />
                      </>
                    )}
                    {profile.outfit === 'white_shirt' && (
                      <>
                        <div className="absolute top-0 inset-x-3 h-2 bg-red-600 rounded-b" />
                        <div className="absolute top-0 left-6 w-1 h-full bg-red-600" />
                      </>
                    )}
                    {profile.outfit === 'volunteer' && (
                      <div className="absolute top-2 right-2 w-2.5 h-2.5 rounded-sm bg-red-600 border border-yellow-300" />
                    )}
                    {profile.outfit === 'military' && (
                      <>
                        <div className="absolute top-1 left-2 w-2 h-1.5 bg-red-600" />
                        <div className="absolute top-1 right-2 w-2 h-1.5 bg-red-600" />
                        <div className="absolute bottom-2 inset-x-0 h-2 bg-[#3f2e21]" />
                      </>
                    )}
                  </div>
                </div>
                <span className="mt-1.5 text-[10px] font-semibold text-slate-700 text-center leading-tight">
                  {outfitInfo.shortLabel}
                </span>
              </div>

              {/* Student Details */}
              <div className="flex-1 w-full space-y-2.5">
                {editing ? (
                  <div className="space-y-2.5 bg-stone-50 p-3 rounded-xl border border-stone-200">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Họ và tên sinh viên
                        </label>
                        <input
                          type="text"
                          maxLength={28}
                          value={draftName}
                          onChange={(e) => setDraftName(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Khóa / Lớp
                        </label>
                        <input
                          type="text"
                          maxLength={18}
                          value={draftClassGroup}
                          onChange={(e) => setDraftClassGroup(e.target.value)}
                          placeholder="Ví dụ: K24 CNTT"
                          className="w-full px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Khoa chuyên ngành
                        </label>
                        <select
                          value={draftFaculty}
                          onChange={(e) => setDraftFaculty(e.target.value as FacultyId)}
                          className="w-full px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
                        >
                          {FACULTIES.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.fullName}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Giới tính nhân vật
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              { id: 'male' as const, label: 'Nam' },
                              { id: 'female' as const, label: 'Nữ' },
                            ] as const
                          ).map((g) => (
                            <button
                              key={g.id}
                              type="button"
                              onClick={() => setDraftGender(g.id)}
                              className={`py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                draftGender === g.id
                                  ? g.id === 'female'
                                    ? 'bg-rose-600 text-white border-rose-600'
                                    : 'bg-sky-600 text-white border-sky-600'
                                  : 'bg-white text-slate-700 border-stone-300 hover:bg-stone-100'
                              }`}
                            >
                              {g.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    {editError && (
                      <p className="text-xs text-rose-600 font-medium">{editError}</p>
                    )}
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDraftName(profile.name);
                          setDraftClassGroup(profile.classGroup ?? '');
                          setDraftFaculty(profile.facultyId);
                          setDraftGender(profile.gender);
                          setEditError(null);
                          setEditing(false);
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-stone-200 cursor-pointer"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveEdit}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                      >
                        Lưu thông tin
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                          Họ và tên sinh viên
                        </div>
                        <div className="font-display text-lg sm:text-xl font-bold text-slate-900">
                          {profile.name}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDraftName(profile.name);
                          setDraftClassGroup(profile.classGroup ?? '');
                          setDraftFaculty(profile.facultyId);
                          setDraftGender(profile.gender);
                          setEditing(true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-slate-700 text-[11px] font-medium transition-colors cursor-pointer shrink-0"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Sửa</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold border ${
                          profile.gender === 'female'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-sky-50 text-sky-700 border-sky-200'
                        }`}
                      >
                        {profile.gender === 'female' ? 'Nữ' : 'Nam'}
                      </span>
                      {profile.classGroup && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300">
                          {profile.classGroup}
                        </span>
                      )}
                      <span
                        className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold text-white"
                        style={{ backgroundColor: faculty.accentColor }}
                      >
                        {faculty.fullName}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border ${
                          hasStudentCard
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : 'bg-amber-50 text-amber-800 border-amber-300'
                        }`}
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>
                          {hasStudentCard
                            ? questStep >= 5
                              ? 'SV Chính thức ĐHHP'
                              : 'Đã báo danh Cổng 171 PĐL'
                            : 'Chờ báo danh Cổng trường'}
                        </span>
                      </span>
                    </div>

                    <div className="text-xs text-slate-500 pt-1">
                      Địa chỉ trường: Số 171 Phan Đăng Lưu, Kiến An, Hải Phòng
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Instant 3D Uniform Wardrobe Switcher */}
          <div className="rounded-xl bg-white border border-stone-200 p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Shirt className="w-4 h-4 text-sky-700" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Thay đổi đồng phục ĐH Hải Phòng (Cập nhật 3D ngay)
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {UNIFORM_OUTFITS.map((item) => {
                const selected = profile.outfit === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeOutfit(item.id)}
                    className={`group rounded-xl p-2 text-left border-2 transition-all cursor-pointer ${
                      selected
                        ? 'border-sky-600 bg-sky-50/70 shadow-sm'
                        : 'border-stone-200 bg-stone-50/60 hover:border-stone-300 hover:bg-white'
                    }`}
                  >
                    <div className="relative h-20 rounded-lg overflow-hidden bg-slate-200 mb-2">
                      <img
                        src={item.previewPhotoUrl}
                        alt={item.label}
                        className="w-full h-full object-cover object-top"
                      />
                      {selected && (
                        <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-sky-600 text-white flex items-center justify-center shadow">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-slate-900 leading-tight">
                      {item.shortLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Campus Exploration Progress & Canteen Inventory */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-xl bg-white border border-stone-200 p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Compass className="w-4 h-4 text-amber-600" />
                  <span>Khám phá khuôn viên</span>
                </div>
                <span className="text-sm font-bold text-amber-700 tabular-nums">
                  {visitedIds.size}/{LANDMARKS.length} ({explorationPct}%)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-stone-200 overflow-hidden mb-2.5">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-300"
                  style={{ width: `${explorationPct}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                {LANDMARKS.map((lm) => {
                  const done = visitedIds.has(lm.id);
                  return (
                    <span
                      key={lm.id}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                        done
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-stone-100 text-slate-400 border-stone-200'
                      }`}
                    >
                      {lm.code}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl bg-white border border-stone-200 p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <ShoppingBag className="w-4 h-4 text-emerald-700" />
                  <span>Hành trang & Hoạt động</span>
                </div>
                <span className="text-xs font-medium text-slate-500 tabular-nums">
                  {totalPurchases} lượt mua
                </span>
              </div>
              {purchasedItems.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {purchasedItems.map((id) => {
                    const info = CANTEEN_MENU_ITEMS.find((m) => m.id === id);
                    return (
                      <span
                        key={id}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900"
                      >
                        <Sparkles className="w-3 h-3 text-amber-600" />
                        <span>{info?.name ?? id}</span>
                      </span>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500 mb-2.5">
                  Chưa mua món nào tại Căng-tin (ghé Căng-tin B8 hoặc Khu C để thưởng thức!).
                </p>
              )}
              <div className="text-xs text-slate-600 pt-2 border-t border-stone-100 flex items-center justify-between">
                <span>Tập thể dục ngoài trời:</span>
                <strong className="text-slate-900 tabular-nums">
                  {workoutsCompleted} lần
                </strong>
              </div>
            </div>
          </div>

          {/* Achievement Badges */}
          <div className="rounded-xl bg-white border border-stone-200 p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Huy hiệu Thành tựu ĐHHP
                </h3>
              </div>
              <span className="text-xs font-semibold text-slate-600 tabular-nums">
                Đã mở {unlockedBadges.length}/{ACHIEVEMENT_BADGES.length}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ACHIEVEMENT_BADGES.map((badge) => {
                const isUnlocked = unlockedSet.has(badge.id);
                const toneClass =
                  BADGE_TONE_CLASSES[badge.tone] ?? BADGE_TONE_CLASSES.amber;
                return (
                  <div
                    key={badge.id}
                    className={`rounded-xl p-3 border flex items-start gap-2.5 transition-colors ${
                      isUnlocked
                        ? toneClass
                        : 'bg-stone-100/70 border-stone-200 text-slate-500 opacity-75'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isUnlocked
                          ? 'bg-white/80 shadow-sm'
                          : 'bg-stone-200 text-slate-400'
                      }`}
                    >
                      {isUnlocked ? (
                        <Award className="w-4 h-4" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold leading-snug flex items-center gap-1.5">
                        <span>{badge.title}</span>
                      </div>
                      <p className="text-[11px] leading-snug mt-0.5 opacity-90">
                        {isUnlocked ? badge.description : `Mở khóa: ${badge.hint}`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer Actions: Auto-save status & Reset Card */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-200">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 hover:text-rose-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Tạo lại thẻ sinh viên mới</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-rose-700 font-medium">
                  Xóa tiến độ cũ & tạo thẻ mới?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetAll();
                  }}
                  className="px-2.5 py-1 rounded-md bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                >
                  Xác nhận
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1 rounded-md bg-stone-200 text-slate-700 text-xs font-medium hover:bg-stone-300 cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Tiếp tục khám phá
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
