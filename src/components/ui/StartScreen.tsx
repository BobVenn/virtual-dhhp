import { Map as MapIcon, Settings } from 'lucide-react';
import { LANDMARKS } from '../../data/campusData';

interface StartScreenProps {
  onStart: () => void;
  onOpenSettings: () => void;
  onOpenReferenceMap: () => void;
}

export function StartScreen({
  onStart,
  onOpenSettings,
  onOpenReferenceMap,
}: StartScreenProps) {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center p-3 sm:p-6 bg-slate-950/50 pointer-events-auto">
      <div
        data-allow-scroll="true"
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#faf8f4] text-slate-900 border border-stone-200 shadow-2xl p-5 sm:p-10"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <span className="text-xs font-semibold text-amber-800">
            Trường Đại học Hải Phòng · Số 171 Phan Đăng Lưu, Kiến An
          </span>
          <span className="text-xs text-slate-500 tabular-nums">
            {LANDMARKS.length} Khu vực & Công trình
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-slate-900 mb-4 text-balance">
          Virtual Campus ĐHHP
        </h1>

        <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-7 max-w-xl">
          Khám phá toàn bộ khuôn viên trụ sở chính Trường Đại học Hải Phòng theo
          đúng sơ đồ mặt bằng chi tiết: từ ba cổng A, Chính (B), C trên đường
          Phan Đăng Lưu qua cụm Khu A (A1 Hiệu bộ – A9), Khu C (C1–C7, Thư viện
          C4, Sân thể thao), Khu B (B3–B10, Vườn Sinh Nông), Trung tâm GDQP tới
          Sân vận động, Bể bơi, Nhà thi đấu và Khu KTX Sinh viên K1–K4.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-7 py-4 border-y border-stone-200">
          <div>
            <div className="font-mono-key text-xs font-semibold text-slate-900 mb-0.5">
              W A S D
            </div>
            <div className="text-xs text-slate-500">Di chuyển</div>
          </div>
          <div>
            <div className="font-mono-key text-xs font-semibold text-slate-900 mb-0.5">
              Shift
            </div>
            <div className="text-xs text-slate-500">Chạy nhanh</div>
          </div>
          <div>
            <div className="font-mono-key text-xs font-semibold text-slate-900 mb-0.5">
              Kéo chuột
            </div>
            <div className="text-xs text-slate-500">Xoay camera</div>
          </div>
          <div>
            <div className="font-mono-key text-xs font-semibold text-slate-900 mb-0.5">
              E / Esc
            </div>
            <div className="text-xs text-slate-500">Xem thông tin · Tạm dừng</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onStart}
            className="px-6 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            Bắt đầu tham quan
          </button>

          <button
            onClick={onOpenReferenceMap}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-stone-200/80 text-slate-800 text-sm font-medium hover:bg-stone-300/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <MapIcon className="w-4 h-4" />
            <span>Sơ đồ mặt bằng</span>
          </button>

          <button
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-stone-200/80 text-slate-800 text-sm font-medium hover:bg-stone-300/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Settings className="w-4 h-4" />
            <span>Cài đặt</span>
          </button>
        </div>
      </div>
    </div>
  );
}
