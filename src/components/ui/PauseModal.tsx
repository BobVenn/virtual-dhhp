import { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Home,
  MapPin,
  Play,
  RotateCcw,
  Settings,
} from 'lucide-react';
import { LANDMARKS } from '../../data/campusData';
import { CampusZoneId, LandmarkData } from '../../types/campus';

interface PauseModalProps {
  visitedIds: Set<string>;
  onResume: () => void;
  onOpenSettings: () => void;
  onTeleportToLandmark: (landmark: LandmarkData) => void;
  onReturnToGate: () => void;
  onReturnToTitle: () => void;
}

const ZONE_FILTERS: { id: 'all' | CampusZoneId; label: string }[] = [
  { id: 'all', label: 'Tất cả (15)' },
  { id: 'south_gates', label: 'Cổng, C1 & Khu A' },
  { id: 'zone_c_west', label: 'Khu C & Thư viện C4' },
  { id: 'zone_b_east', label: 'Khu B & GDQP' },
  { id: 'north_sports', label: 'SVĐ & KTX K1–K4' },
];

export function PauseModal({
  visitedIds,
  onResume,
  onOpenSettings,
  onTeleportToLandmark,
  onReturnToGate,
  onReturnToTitle,
}: PauseModalProps) {
  const [filter, setFilter] = useState<'all' | CampusZoneId>('all');

  const filteredLandmarks =
    filter === 'all'
      ? LANDMARKS
      : LANDMARKS.filter((lm) => lm.zone === filter);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
    >
      <div
        data-allow-scroll="true"
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-[#faf8f4] text-slate-900 border border-stone-200 shadow-2xl p-5 sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2
              id="pause-modal-title"
              className="font-display text-2xl font-semibold text-slate-900"
            >
              Danh sách địa điểm tham quan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Đã khám phá {visitedIds.size} / {LANDMARKS.length} khu vực thuộc
              Trường Đại học Hải Phòng
            </p>
          </div>
          <button
            onClick={onResume}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Tiếp tục</span>
          </button>
        </div>

        {/* Zone Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-stone-200/80 mb-4">
          {ZONE_FILTERS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Scrollable Campus Directory */}
        <div className="flex-1 overflow-y-auto divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white mb-5">
          {filteredLandmarks.map((lm) => {
            const visited = visitedIds.has(lm.id);
            return (
              <div
                key={lm.id}
                className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-stone-50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {visited ? (
                    <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-stone-300 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">
                      {lm.name}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {lm.departments.join(' · ')}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onTeleportToLandmark(lm)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-slate-800 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <MapPin className="w-3.5 h-3.5 text-amber-700" />
                  <span>Đi tới</span>
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-stone-200">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onReturnToGate}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Quay về Cổng trường</span>
            </button>
            <button
              onClick={onReturnToTitle}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-200/75 hover:bg-stone-300/80 text-slate-800 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Màn hình chính</span>
            </button>
          </div>

          <button
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-200/75 hover:bg-stone-300/80 text-slate-800 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Cài đặt</span>
          </button>
        </div>
      </div>
    </div>
  );
}
