import { FormEvent, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Compass,
  CreditCard,
  Map as MapIcon,
  Play,
  RotateCcw,
  Settings,
  Shirt,
  UserPlus,
} from 'lucide-react';
import { LANDMARKS } from '../../data/campusData';
import {
  ACHIEVEMENT_BADGES,
  FACULTIES,
  HPUNI_CREST_URL,
  UNIFORM_OUTFITS,
} from '../../data/studentProfile';
import { FacultyId, GenderType, OutfitType, SavedProgressData } from '../../types/campus';
import { validateUserText } from '../../utils/moderation';

interface StartScreenProps {
  savedProgress: SavedProgressData | null;
  previewOutfit: OutfitType;
  previewGender: GenderType;
  isCreatingCard: boolean;
  onPreviewOutfitChange: (outfit: OutfitType) => void;
  onPreviewGenderChange: (gender: GenderType) => void;
  onSetCreatingCard: (creating: boolean) => void;
  onCreateStudentCard: (params: {
    name: string;
    classGroup?: string;
    gender: GenderType;
    facultyId: FacultyId;
    outfit: OutfitType;
  }) => void;
  onContinueSaved: () => void;
  onResetSavedProgress: () => void;
  onOpenSettings: () => void;
  onOpenReferenceMap: () => void;
}

export function StartScreen({
  savedProgress,
  previewOutfit,
  previewGender,
  isCreatingCard,
  onPreviewOutfitChange,
  onPreviewGenderChange,
  onSetCreatingCard,
  onCreateStudentCard,
  onContinueSaved,
  onResetSavedProgress,
  onOpenSettings,
  onOpenReferenceMap,
}: StartScreenProps) {
  const [nameInput, setNameInput] = useState(
    savedProgress?.profile.name ?? ''
  );
  const [classInput, setClassInput] = useState(
    savedProgress?.profile.classGroup ?? ''
  );
  const [facultyId, setFacultyId] = useState<FacultyId>(
    savedProgress?.profile.facultyId ?? 'cntt'
  );
  const [nameError, setNameError] = useState<string | null>(null);

  const showCreationForm = isCreatingCard || !savedProgress;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nameCheck = validateUserText(nameInput, {
      maxLen: 28,
      required: true,
      fieldLabel: 'Tên hiển thị',
    });
    if (!nameCheck.ok) {
      setNameError(
        nameCheck.reason ?? 'Vui lòng nhập tên sinh viên trước khi vào trường nhé!'
      );
      return;
    }

    const classCheck = validateUserText(classInput, {
      maxLen: 18,
      required: false,
      fieldLabel: 'Khóa / Lớp',
    });
    if (!classCheck.ok) {
      setNameError(classCheck.reason ?? 'Khóa / Lớp chứa nội dung không phù hợp.');
      return;
    }

    setNameError(null);
    onCreateStudentCard({
      name: nameCheck.cleaned,
      classGroup: classCheck.cleaned || undefined,
      gender: previewGender,
      facultyId,
      outfit: previewOutfit,
    });
  };

  if (!showCreationForm && savedProgress) {
    const savedFaculty =
      FACULTIES.find((f) => f.id === savedProgress.profile.facultyId) ??
      FACULTIES[0];
    const savedOutfitInfo =
      UNIFORM_OUTFITS.find((o) => o.id === previewOutfit) ?? UNIFORM_OUTFITS[0];
    const pct = Math.round(
      (savedProgress.visitedIds.length / LANDMARKS.length) * 100
    );
    const completedQuests =
      savedProgress.questStep >= 5 ? 4 : savedProgress.questStep - 1;

    return (
      <div className="fixed inset-0 z-20 flex items-center justify-center p-3 sm:p-6 bg-slate-950/50 pointer-events-auto">
        <div
          data-allow-scroll="true"
          className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#faf8f4] text-slate-900 border border-stone-200 shadow-2xl p-5 sm:p-9"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <span className="text-xs font-semibold text-amber-800">
              Trường Đại học Hải Phòng · Số 171 Phan Đăng Lưu, Kiến An
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              {LANDMARKS.length} Khu vực & Công trình
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-slate-900 mb-4 text-balance">
            Chào mừng trở lại, {savedProgress.profile.name}!
          </h1>

          {/* Saved Student ID Card Summary */}
          <div className="rounded-2xl overflow-hidden border-2 border-[#0f3d7a]/25 bg-white shadow-md mb-5">
            <div className="px-4 py-2.5 bg-gradient-to-r from-[#0c3570] via-[#124a98] to-[#0f6258] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={HPUNI_CREST_URL}
                  alt="Logo Đại học Hải Phòng"
                  className="w-8 h-8 rounded-full bg-white p-0.5 object-contain shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-display text-xs sm:text-sm font-bold truncate">
                    THẺ SINH VIÊN · ĐẠI HỌC HẢI PHÒNG
                  </div>
                </div>
              </div>
              <span className="font-mono-key text-xs font-bold text-amber-300 shrink-0">
                {savedProgress.profile.studentId}
              </span>
            </div>

            <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="font-display text-lg font-bold text-slate-900">
                  {savedProgress.profile.name}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`px-2 py-0.5 rounded font-semibold border ${
                      savedProgress.profile.gender === 'female'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-sky-50 text-sky-700 border-sky-200'
                    }`}
                  >
                    {savedProgress.profile.gender === 'female' ? 'Nữ' : 'Nam'}
                  </span>
                  {savedProgress.profile.classGroup && (
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold border border-amber-300">
                      {savedProgress.profile.classGroup}
                    </span>
                  )}
                  <span
                    className="px-2 py-0.5 rounded font-semibold text-white"
                    style={{ backgroundColor: savedFaculty.accentColor }}
                  >
                    {savedFaculty.fullName}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-stone-100 text-slate-700 font-medium border border-stone-200">
                    {savedOutfitInfo.shortLabel}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
                <div className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5">
                  <div className="text-[10px] text-amber-800 font-medium">
                    Khám phá
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-amber-900 tabular-nums">
                    {savedProgress.visitedIds.length}/17 ({pct}%)
                  </div>
                </div>
                <div className="rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-1.5">
                  <div className="text-[10px] text-sky-800 font-medium">
                    Nhiệm vụ
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-sky-900 tabular-nums">
                    {completedQuests}/4
                  </div>
                </div>
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5">
                  <div className="text-[10px] text-emerald-800 font-medium">
                    Huy hiệu
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-emerald-900 tabular-nums">
                    {savedProgress.unlockedBadges.length}/{ACHIEVEMENT_BADGES.length}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={onContinueSaved}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-lg"
            >
              <Play className="w-4 h-4 fill-current text-amber-400" />
              <span>Tiếp tục ({savedProgress.profile.name})</span>
            </button>

            <button
              onClick={() => {
                onResetSavedProgress();
                setNameInput('');
                setClassInput('');
                setFacultyId('cntt');
                onSetCreatingCard(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-sm font-semibold hover:bg-rose-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Tạo lại thẻ mới</span>
            </button>

            <button
              onClick={onOpenReferenceMap}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-stone-200/80 text-slate-800 text-sm font-medium hover:bg-stone-300/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <MapIcon className="w-4 h-4" />
              <span>Sơ đồ</span>
            </button>

            <button
              onClick={onOpenSettings}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-stone-200/80 text-slate-800 text-sm font-medium hover:bg-stone-300/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Settings className="w-4 h-4" />
              <span>Cài đặt</span>
            </button>
          </div>

          <p className="mt-4 pt-3.5 border-t border-stone-200/90 text-[11px] leading-relaxed text-slate-500">
            Lưu ý: Đây là dự án mô phỏng 3D độc lập (fan-made) phi lợi nhuận do cá nhân thực hiện để trải nghiệm, không phải cổng thông tin chính thức của Trường Đại học Hải Phòng. Mọi sự kiện, Xu và ĐRL trong game chỉ mang tính giả lập.
          </p>
        </div>
      </div>
    );
  }

  // First visit OR "Tạo lại thẻ mới": Student Card Registration Modal (aligned left on desktop so 3D student is visible on the right!)
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center md:justify-start p-3 sm:p-6 md:pl-10 bg-slate-950/35 pointer-events-auto">
      <div
        data-allow-scroll="true"
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#faf8f4]/96 backdrop-blur-md text-slate-900 border border-stone-300 shadow-2xl overflow-hidden"
      >
        {/* Official ĐH Hải Phòng Student ID Card Top Strip */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#0c3570] via-[#124a98] to-[#0f6258] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={HPUNI_CREST_URL}
              alt="Logo Trường Đại học Hải Phòng"
              className="w-11 h-11 rounded-full bg-white p-0.5 object-contain shrink-0 shadow"
            />
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
                Virtual Campus · 171 Phan Đăng Lưu
              </div>
              <h1 className="font-display text-base sm:text-lg font-bold leading-tight truncate">
                ĐĂNG KÝ THẺ SINH VIÊN ĐHHP
              </h1>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-medium text-sky-100 shrink-0">
            <CreditCard className="w-3.5 h-3.5 text-amber-300" />
            <span>Mẫu Thẻ K25</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {/* Student Name & Class Input */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="student-name-input"
                className="block text-xs font-semibold text-slate-800 mb-1.5"
              >
                1. Tên hiển thị <span className="text-rose-600">*</span>
              </label>
              <input
                id="student-name-input"
                type="text"
                maxLength={28}
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  if (nameError && e.target.value.trim()) setNameError(null);
                }}
                placeholder="Ví dụ: Nam / Minh Anh"
                className={`w-full px-3.5 py-2.5 rounded-xl bg-white border text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600 ${
                  nameError ? 'border-rose-500 ring-2 ring-rose-200' : 'border-stone-300'
                }`}
              />
              {nameError ? (
                <p className="text-xs text-rose-600 mt-1 font-medium">
                  {nameError}
                </p>
              ) : (
                <p className="text-[11px] text-slate-500 mt-1">
                  Chỉ dùng biệt danh vui — không nhập SĐT, email hoặc mật khẩu thật.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="student-class-input"
                className="block text-xs font-semibold text-slate-800 mb-1.5"
              >
                Khóa / Lớp (hiện trên bảng tên)
              </label>
              <input
                id="student-class-input"
                type="text"
                maxLength={18}
                value={classInput}
                onChange={(e) => {
                  setClassInput(e.target.value);
                  if (nameError) setNameError(null);
                }}
                placeholder="Ví dụ: K24 CNTT"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-300 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>
          </div>

          {/* Gender Selector (Nam / Nữ) */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-semibold text-slate-800">
                Giới tính nhân vật (Nam / Nữ)
              </span>
              <span className="text-[10px] font-medium text-sky-700 hidden md:inline">
                Đổi kiểu tóc 3D ngay →
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    id: 'male' as const,
                    label: 'Nam',
                    desc: 'Tóc ngắn gọn gàng',
                    activeClass: 'border-sky-600 bg-sky-50 text-sky-950 shadow-sm',
                    dotClass: 'bg-sky-600',
                  },
                  {
                    id: 'female' as const,
                    label: 'Nữ',
                    desc: 'Tóc dài buộc đuôi ngựa',
                    activeClass: 'border-rose-500 bg-rose-50 text-rose-950 shadow-sm',
                    dotClass: 'bg-rose-500',
                  },
                ] as const
              ).map((g) => {
                const active = previewGender === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onPreviewGenderChange(g.id)}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border-2 text-left transition-all cursor-pointer ${
                      active
                        ? g.activeClass
                        : 'border-stone-200 bg-white text-slate-700 hover:border-stone-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-tight">{g.label}</div>
                      <div className="text-[10px] text-slate-500 truncate">{g.desc}</div>
                    </div>
                    <span
                      className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 ${
                        active ? `${g.dotClass} border-white shadow` : 'border-stone-300 bg-white'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Faculty Selector */}
          <div>
            <div className="text-xs font-semibold text-slate-800 mb-1.5">
              2. Chọn Khoa trực thuộc
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {FACULTIES.map((fac) => {
                const active = facultyId === fac.id;
                return (
                  <button
                    key={fac.id}
                    type="button"
                    onClick={() => setFacultyId(fac.id)}
                    className={`px-2 sm:px-2.5 py-2 rounded-lg text-xs font-semibold border text-left transition-all cursor-pointer truncate ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                        : 'bg-white text-slate-700 border-stone-200 hover:border-stone-300 hover:bg-stone-50'
                    }`}
                    title={fac.fullName}
                  >
                    {fac.shortName}
                  </button>
                );
              })}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Đã chọn:{' '}
              <strong className="text-slate-700">
                {FACULTIES.find((f) => f.id === facultyId)?.fullName}
              </strong>
            </div>
          </div>

          {/* Uniform Selector (Live 3D Preview on Right!) */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <Shirt className="w-3.5 h-3.5 text-sky-700" />
                <span>3. Chọn Trang phục đồng phục ĐHHP</span>
              </div>
              <span className="text-[10px] font-medium text-sky-700 hidden md:inline">
                Xem trực tiếp trên nhân vật 3D →
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {UNIFORM_OUTFITS.map((outfit) => {
                const active = previewOutfit === outfit.id;
                return (
                  <button
                    key={outfit.id}
                    type="button"
                    onClick={() => onPreviewOutfitChange(outfit.id)}
                    className={`rounded-xl p-1.5 text-left border-2 transition-all cursor-pointer ${
                      active
                        ? 'border-sky-600 bg-sky-50 shadow-sm'
                        : 'border-stone-200 bg-white hover:border-stone-300'
                    }`}
                  >
                    <div className="relative h-16 sm:h-20 rounded-lg overflow-hidden bg-slate-200 mb-1.5">
                      <img
                        src={outfit.previewPhotoUrl}
                        alt={outfit.label}
                        className="w-full h-full object-cover object-top"
                      />
                      {active && (
                        <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-sky-600 text-white flex items-center justify-center shadow">
                          <CheckCircle2 className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-900 leading-tight truncate">
                      {outfit.shortLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Info & Fan-made Disclaimer Strip */}
          <div className="rounded-xl bg-amber-50/90 border border-amber-200 px-3 py-2 text-[11px] leading-relaxed text-amber-900 flex items-start gap-2">
            <Award className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Dự án mô phỏng 3D độc lập (fan-made) phi lợi nhuận, không phải cổng thông tin chính thức của Trường ĐH Hải Phòng. Tiến độ khám phá & vật phẩm lưu tự động trên trình duyệt.
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:scale-[0.99] transition-all cursor-pointer shadow-lg"
            >
              <UserPlus className="w-4 h-4 text-amber-400" />
              <span>Xác nhận Thẻ & Vào trường</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenReferenceMap}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-stone-200/80 text-slate-800 text-xs font-medium hover:bg-stone-300/80 transition-colors cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Sơ đồ</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-stone-200/80 text-slate-800 text-xs font-medium hover:bg-stone-300/80 transition-colors cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Cài đặt</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
