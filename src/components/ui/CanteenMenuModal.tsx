import { Clock, Coffee, HandPlatter, Sparkles, UtensilsCrossed, X } from 'lucide-react';
import {
  BANH_DA_CUA_MENU_ITEMS,
  BANH_DA_CUA_SEAT_PREFIX,
  BANH_DA_CUA_VENDOR_ID,
} from '../../data/banhDaCuaStall';
import { CANTEEN_MENU_ITEMS, CanteenMenuItem } from '../../data/interactables';
import { QuestStep } from '../../types/campus';

export type StallServingMode = 'carry' | 'wait_15s';

interface CanteenMenuModalProps {
  interactableId?: string;
  buildingTitle: string;
  energy: number;
  questStep?: QuestStep;
  isSeatedAtSidewalk?: boolean;
  onBuyItem: (item: CanteenMenuItem, servingMode?: StallServingMode) => void;
  onClose: () => void;
}

export function CanteenMenuModal({
  interactableId,
  buildingTitle,
  energy,
  questStep,
  isSeatedAtSidewalk = false,
  onBuyItem,
  onClose,
}: CanteenMenuModalProps) {
  const isBanhDaCuaStall =
    interactableId === BANH_DA_CUA_VENDOR_ID ||
    Boolean(interactableId?.startsWith(BANH_DA_CUA_SEAT_PREFIX));

  const menuItems = isBanhDaCuaStall ? BANH_DA_CUA_MENU_ITEMS : CANTEEN_MENU_ITEMS;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={
        isBanhDaCuaStall
          ? 'Thực đơn Quán Bánh Đa Cua Đối diện Cổng B'
          : 'Thực đơn Căng-tin ĐH Hải Phòng'
      }
    >
      <div
        data-allow-scroll="true"
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#faf8f4] text-slate-900 shadow-2xl border border-stone-300"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isBanhDaCuaStall
                  ? 'bg-orange-500 text-white'
                  : 'bg-amber-400 text-slate-950'
              }`}
            >
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold leading-tight">
                {isBanhDaCuaStall
                  ? 'Quán Bánh Đa Cua Cô Hoa · Vỉa hè Đối diện Cổng B'
                  : `${buildingTitle} · Quầy Đồ Ăn & Nước Uống`}
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                {isBanhDaCuaStall
                  ? 'Bánh đa cua, Phở tái, Bún cá (6h – 20h) — Năng lượng hiện tại: '
                  : 'Đặc sản Đất Cảng & Cơm sinh viên — Năng lượng hiện tại: '}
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

        {!isBanhDaCuaStall && questStep === 2 && (
          <div className="px-5 py-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 font-medium">
            Nhiệm vụ 2 (Nạp năng lượng): Hãy chọn mua{' '}
            <strong>Bánh mì pate Hải Phòng</strong> hoặc <strong>Trà cúc Hải Phòng</strong>!
          </div>
        )}

        {isBanhDaCuaStall && (
          <div className="px-5 py-2.5 bg-orange-50 border-b border-orange-200 text-xs text-orange-950 font-medium">
            {isSeatedAtSidewalk ? (
              <span>
                Bạn đang ngồi tại bàn vỉa hè: chọn món để cô làm và mang ra tận bàn sau{' '}
                <strong>15 giây</strong>!
              </span>
            ) : (
              <span>
                Chọn <strong>Bưng bát ra bàn</strong> để tự cầm bát đi ngồi, hoặc{' '}
                <strong>Ngồi bàn (Cô bưng 15s)</strong> để ra ngồi trước và cô mang ra sau 15 giây!
              </span>
            )}
          </div>
        )}

        {/* Menu Cards */}
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {menuItems.map((item) => {
            const isQuest2Target =
              !isBanhDaCuaStall &&
              questStep === 2 &&
              (item.id === 'banh_mi' || item.id === 'tra_cuc');

            if (isBanhDaCuaStall) {
              return (
                <div
                  key={item.id}
                  className="rounded-xl bg-white border border-stone-200 p-4 shadow-sm flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.accentHex }}
                        />
                        <h3 className="font-semibold text-sm text-slate-900">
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

                  <div className="space-y-2 pt-2 border-t border-stone-100">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md">
                        <Sparkles className="w-3.5 h-3.5" />
                        {item.badge}
                      </span>
                    </div>

                    {isSeatedAtSidewalk ? (
                      <button
                        type="button"
                        onClick={() => onBuyItem(item, 'wait_15s')}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Gọi món · Cô bưng ra sau 15s</span>
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => onBuyItem(item, 'carry')}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          <HandPlatter className="w-3.5 h-3.5 shrink-0" />
                          <span>Nhận bát tự bưng</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onBuyItem(item, 'wait_15s')}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>Ngồi chờ 15s</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            }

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
          <span>
            {isBanhDaCuaStall
              ? 'Sau khi ăn xong tại bàn, ấn nút "Ăn xong" (hoặc phím E) để rời vị trí.'
              : 'Khi mua, nhân vật sẽ cầm món đồ trên tay trong vài giây và hồi năng lượng.'}
          </span>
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
