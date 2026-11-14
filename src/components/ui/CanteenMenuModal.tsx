import { Coffee, Sparkles, UtensilsCrossed, X } from 'lucide-react';
import { CANTEEN_MENU_ITEMS, CanteenMenuItem } from '../../data/interactables';

import { QuestStep } from '../../types/campus';

interface CanteenMenuModalProps {
  buildingTitle: string;
  energy: number;
  questStep?: QuestStep;
  onBuyItem: (item: CanteenMenuItem) => void;
  onClose: () => void;
}

export function CanteenMenuModal({
  buildingTitle,
  energy,
  questStep,
  onBuyItem,
  onClose,
}: CanteenMenuModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Thực đơn Căng-tin ĐH Hải Phòng"
    >
      <div
        data-allow-scroll="true"
        className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#faf8f4] text-slate-900 shadow-2xl border border-stone-300"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold leading-tight">
                {buildingTitle} · Quầy Đồ Ăn & Nước Uống
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Đặc sản Đất Cảng & Cơm sinh viên — Năng lượng hiện tại:{' '}
                <strong className="text-emerald-400 tabular-nums">{Math.round(energy)}%</strong>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Đóng thực đơn"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {questStep === 2 && (
          <div className="px-5 py-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 font-medium">
            Nhiệm vụ 2 (Nạp năng lượng): Hãy chọn mua{' '}
            <strong>Bánh mì pate Hải Phòng</strong> hoặc <strong>Trà cúc Hải Phòng</strong>!
          </div>
        )}

        {/* Menu Cards */}
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {CANTEEN_MENU_ITEMS.map((item) => {
            const isQuest2Target =
              questStep === 2 && (item.id === 'banh_mi' || item.id === 'tra_cuc');
            return (
              <button
                key={item.id}
                onClick={() => onBuyItem(item)}
                className={`group text-left rounded-xl bg-white border p-4 shadow-sm hover:border-amber-500 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isQuest2Target
                    ? 'border-amber-400 ring-2 ring-amber-400/30'
                    : 'border-stone-200'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.accentHex }}
                      />
                      <h3 className="font-semibold text-sm text-slate-900 group-hover:text-amber-700 transition-colors">
                        {item.name}
                      </h3>
                    </div>
                    <span className="text-xs font-bold text-slate-700 bg-stone-100 px-2 py-0.5 rounded-md tabular-nums shrink-0">
                      {item.price}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">
                    <Sparkles className="w-3.5 h-3.5" />
                    {item.badge}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 group-hover:translate-x-0.5 transition-transform">
                    <Coffee className="w-3.5 h-3.5" />
                    {isQuest2Target ? 'Chọn (NV2)' : 'Mua ngay'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-stone-100 border-t border-stone-200 flex items-center justify-between text-xs text-slate-600">
          <span>Khi mua, nhân vật sẽ cầm món đồ trên tay trong vài giây và hồi năng lượng.</span>
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white font-medium hover:bg-slate-800 transition-colors cursor-pointer shrink-0 ml-3"
          >
            Đóng (Esc)
          </button>
        </div>
      </div>
    </div>
  );
}
