import { useState } from 'react';
import { X } from 'lucide-react';
import { AERIAL_MAP_URL, REFERENCE_MAP_URL } from '../../data/campusData';

interface ReferenceMapModalProps {
  onClose: () => void;
}

export function ReferenceMapModal({ onClose }: ReferenceMapModalProps) {
  const [mapType, setMapType] = useState<'blueprint' | 'aerial'>('blueprint');

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-slate-950/75 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ref-map-title"
    >
      <div
        data-allow-scroll="true"
        className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl bg-[#faf8f4] text-slate-900 border border-stone-200 shadow-2xl overflow-hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-stone-200">
          <div>
            <h2
              id="ref-map-title"
              className="font-display text-lg sm:text-xl font-semibold text-slate-900"
            >
              Sơ đồ mặt bằng Trường Đại học Hải Phòng
            </h2>
            <p className="text-xs text-slate-500">
              Số 171 Phan Đăng Lưu, Kiến An, Hải Phòng · Tài liệu tham chiếu chính
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex p-1 rounded-lg bg-stone-200/80">
              <button
                onClick={() => setMapType('blueprint')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                  mapType === 'blueprint'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bản đồ chi tiết
              </button>
              <button
                onClick={() => setMapType('aerial')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                  mapType === 'aerial'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sơ đồ Khoa (K24)
              </button>
            </div>
            <button
              onClick={onClose}
              aria-label="Đóng sơ đồ"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-stone-200/70 hover:bg-stone-300/80 text-slate-700 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-4 h-4" />
              <span>Đóng</span>
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto bg-stone-100 flex justify-center">
          <img
            src={mapType === 'blueprint' ? REFERENCE_MAP_URL : AERIAL_MAP_URL}
            alt={
              mapType === 'blueprint'
                ? 'Sơ đồ chi tiết các khu nhà Trường Đại học Hải Phòng'
                : 'Sơ đồ các khu giảng đường Đại học Hải Phòng K24'
            }
            className="max-h-[74vh] w-auto rounded-lg border border-stone-200 shadow-sm"
          />
        </div>
      </div>
    </div>
  );
}
