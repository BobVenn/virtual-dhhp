import { useState } from 'react';
import {
  Award,
  Backpack,
  Bike,
  CheckCircle2,
  Coins,
  Crown,
  Flame,
  Footprints,
  GraduationCap,
  Lock,
  ShoppingBag,
  Sparkles,
  Timer,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  DAILY_QUEST_DEFS,
  SHOP_ACCESSORIES,
  SHOP_BACKPACKS,
  SHOP_VEHICLES,
} from '../../data/campusShop';
import { FACULTIES } from '../../data/studentProfile';
import {
  AccessoryType,
  BackpackType,
  DailyQuestProgress,
  LeaderboardEntry,
  VehicleType,
} from '../../types/campus';

export type RewardsModalTab = 'shop' | 'daily' | 'leaderboard';

interface CampusRewardsModalProps {
  initialTab: RewardsModalTab;
  coins: number;
  repPoints: number;
  goalsScored: number;
  bestLapSec: number | null;
  localStudentId: string;
  localStudentName: string;
  equippedAccessory: AccessoryType;
  equippedBackpack: BackpackType;
  equippedVehicle: VehicleType;
  ownedAccessories: AccessoryType[];
  ownedBackpacks: BackpackType[];
  ownedVehicles: VehicleType[];
  dailyQuests: DailyQuestProgress;
  leaderboardEntries: LeaderboardEntry[];
  onBuyOrEquipAccessory: (id: AccessoryType) => void;
  onBuyOrEquipBackpack: (id: BackpackType) => void;
  onBuyOrEquipVehicle: (id: VehicleType) => void;
  onClose: () => void;
}

export function CampusRewardsModal({
  initialTab,
  coins,
  repPoints,
  goalsScored,
  bestLapSec,
  localStudentId,
  localStudentName,
  equippedAccessory,
  equippedBackpack,
  equippedVehicle,
  ownedAccessories,
  ownedBackpacks,
  ownedVehicles,
  dailyQuests,
  leaderboardEntries,
  onBuyOrEquipAccessory,
  onBuyOrEquipBackpack,
  onBuyOrEquipVehicle,
  onClose,
}: CampusRewardsModalProps) {
  const [activeTab, setActiveTab] = useState<RewardsModalTab>(initialTab);

  const completedDailyCount =
    (dailyQuests.eatDone ? 1 : 0) +
    (dailyQuests.studyDone ? 1 : 0) +
    (dailyQuests.sportDone ? 1 : 0);

  const localEntryCleanId = localStudentId.replace(/[.#$/[\]]/g, '_');

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Cửa hàng, Nhiệm vụ ngày và Bảng Vàng ĐHHP"
    >
      <div
        data-allow-scroll="true"
        className="relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-[#faf8f4] text-slate-900 shadow-2xl border border-stone-300 overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold leading-tight">
                Đời sống Sinh viên ĐH Hải Phòng
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Tích Xu & Điểm Rèn Luyện · Sắm phụ kiện 3D · Đua top Bảng Vàng
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-400/50 text-amber-300 text-xs font-bold tabular-nums">
              <Coins className="w-3.5 h-3.5" />
              <span>{coins} Xu</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-400/20 border border-sky-400/50 text-sky-200 text-xs font-bold tabular-nums">
              <Award className="w-3.5 h-3.5" />
              <span>{repPoints} ĐRL</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng"
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="px-4 sm:px-5 pt-3 pb-2 bg-stone-100 border-b border-stone-200 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('shop')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'shop'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-stone-200 hover:bg-stone-50'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
            <span>Cửa hàng & Đồ dùng</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('daily')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'daily'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-stone-200 hover:bg-stone-50'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-orange-400" />
            <span>Nhiệm vụ ngày ({completedDailyCount}/3)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('leaderboard')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'leaderboard'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-stone-200 hover:bg-stone-50'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>Bảng Vàng ĐHHP</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {activeTab === 'shop' && (
            <>
              {/* Vehicles */}
              <section>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <Bike className="w-4 h-4 text-rose-600" />
                    <span>Phương tiện dạo sân trường (Hiển thị 3D)</span>
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Tự cất gọn khi vào lớp hoặc ngồi ghế
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {SHOP_VEHICLES.map((veh) => {
                    const owned = veh.price === 0 || ownedVehicles.includes(veh.id);
                    const equipped = equippedVehicle === veh.id;
                    const canAfford = coins >= veh.price;

                    return (
                      <div
                        key={veh.id}
                        className={`rounded-xl p-3.5 border flex flex-col justify-between gap-3 transition-all ${
                          equipped
                            ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/20'
                            : 'bg-white border-stone-200'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                                style={{ backgroundColor: veh.accentHex }}
                              >
                                {veh.id === 'foot' ? (
                                  <Footprints className="w-4 h-4" />
                                ) : (
                                  <Bike className="w-4 h-4" />
                                )}
                              </span>
                              <div className="font-semibold text-xs sm:text-sm text-slate-900 leading-tight">
                                {veh.name}
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-2">
                            {veh.speedBonusPct > 0 && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-sky-700 text-[11px] font-bold">
                                <Sparkles className="w-3 h-3" />+{veh.speedBonusPct}% tốc độ chạy
                              </span>
                            )}
                            {veh.seats === 2 && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-300 text-amber-800 text-[11px] font-bold">
                                <Users className="w-3 h-3" />
                                Chở 2 người
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                            {veh.description}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={!owned && !canAfford}
                          onClick={() => onBuyOrEquipVehicle(veh.id)}
                          className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            equipped
                              ? 'bg-emerald-600 text-white'
                              : owned
                              ? 'bg-slate-900 hover:bg-slate-800 text-white'
                              : canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          {equipped ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Đang sử dụng</span>
                            </>
                          ) : owned ? (
                            <span>Trang bị</span>
                          ) : (
                            <>
                              {canAfford ? (
                                <Coins className="w-3.5 h-3.5" />
                              ) : (
                                <Lock className="w-3.5 h-3.5" />
                              )}
                              <span>Mua · {veh.price} Xu</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Head Accessories */}
              <section>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-blue-600" />
                    <span>Phụ kiện đội đầu 3D</span>
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Người chơi khác trong phòng sẽ thấy trực tiếp
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {SHOP_ACCESSORIES.map((acc) => {
                    const owned = acc.price === 0 || ownedAccessories.includes(acc.id);
                    const equipped = equippedAccessory === acc.id;
                    const canAfford = coins >= acc.price;

                    return (
                      <div
                        key={acc.id}
                        className={`rounded-xl p-3.5 border flex flex-col justify-between gap-3 transition-all ${
                          equipped
                            ? 'bg-sky-50 border-sky-500 ring-2 ring-sky-500/20'
                            : 'bg-white border-stone-200'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: acc.accentHex }}
                            />
                            <div className="font-semibold text-xs sm:text-sm text-slate-900 leading-tight">
                              {acc.name}
                            </div>
                          </div>
                          <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                            {acc.description}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={!owned && !canAfford}
                          onClick={() => onBuyOrEquipAccessory(acc.id)}
                          className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            equipped
                              ? 'bg-sky-600 text-white'
                              : owned
                              ? 'bg-slate-900 hover:bg-slate-800 text-white'
                              : canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          {equipped ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Đang đeo</span>
                            </>
                          ) : owned ? (
                            <span>Đeo ngay</span>
                          ) : (
                            <>
                              {canAfford ? (
                                <Coins className="w-3.5 h-3.5" />
                              ) : (
                                <Lock className="w-3.5 h-3.5" />
                              )}
                              <span>Mua · {acc.price} Xu</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Backpacks & Back Props */}
              <section>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <Backpack className="w-4 h-4 text-emerald-600" />
                    <span>Balo & Phụ kiện lưng 3D</span>
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Đeo đi học, dạo sân trường (Balo Tên lửa mở khóa bay [V])
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {SHOP_BACKPACKS.map((bp) => {
                    const owned = bp.price === 0 || ownedBackpacks.includes(bp.id);
                    const equipped = equippedBackpack === bp.id;
                    const canAfford = coins >= bp.price;

                    return (
                      <div
                        key={bp.id}
                        className={`rounded-xl p-3.5 border flex flex-col justify-between gap-3 transition-all ${
                          equipped
                            ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/20'
                            : 'bg-white border-stone-200'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: bp.accentHex }}
                            />
                            <div className="font-semibold text-xs sm:text-sm text-slate-900 leading-tight">
                              {bp.name}
                            </div>
                          </div>
                          <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                            {bp.description}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={!owned && !canAfford}
                          onClick={() => onBuyOrEquipBackpack(bp.id)}
                          className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            equipped
                              ? 'bg-emerald-600 text-white'
                              : owned
                              ? 'bg-slate-900 hover:bg-slate-800 text-white'
                              : canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          {equipped ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Đang đeo</span>
                            </>
                          ) : owned ? (
                            <span>Đeo ngay</span>
                          ) : (
                            <>
                              {canAfford ? (
                                <Coins className="w-3.5 h-3.5" />
                              ) : (
                                <Lock className="w-3.5 h-3.5" />
                              )}
                              <span>Mua · {bp.price} Xu</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {activeTab === 'daily' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs sm:text-sm font-bold text-amber-950">
                    Nhiệm vụ hằng ngày ({dailyQuests.dateKey})
                  </div>
                  <div className="text-xs text-amber-800 mt-0.5">
                    Hoàn thành mỗi mục để nhận thưởng Xu & Điểm Rèn Luyện, làm mới mỗi ngày!
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-xs font-extrabold tabular-nums">
                  {completedDailyCount}/3 hoàn thành
                </span>
              </div>

              <div className="space-y-2.5">
                {DAILY_QUEST_DEFS.map((dq) => {
                  const done =
                    dq.id === 'daily_eat'
                      ? dailyQuests.eatDone
                      : dq.id === 'daily_study'
                      ? dailyQuests.studyDone
                      : dailyQuests.sportDone;
                  return (
                    <div
                      key={dq.id}
                      className={`rounded-xl border p-4 flex items-center justify-between gap-3 ${
                        done
                          ? 'bg-emerald-50 border-emerald-300'
                          : 'bg-white border-stone-200'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            done
                              ? 'bg-emerald-600 text-white'
                              : 'bg-stone-100 text-slate-500'
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-sm text-slate-900">
                            {dq.title}
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5">
                            {dq.description}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0 space-y-1">
                        <div className="text-xs font-bold text-amber-700 tabular-nums">
                          +{dq.rewardCoins} Xu · +{dq.rewardRep} ĐRL
                        </div>
                        <div
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-md inline-block ${
                            done
                              ? 'bg-emerald-600 text-white'
                              : 'bg-stone-100 text-slate-600'
                          }`}
                        >
                          {done ? 'Đã nhận' : 'Chưa xong'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl bg-white border border-stone-200 p-4 space-y-2">
                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500">
                  Cách kiếm thêm Xu & Điểm Rèn Luyện không giới hạn
                </h4>
                <ul className="text-xs text-slate-700 space-y-1.5 list-disc pl-4">
                  <li>
                    <strong>Ngồi điểm danh giảng đường (10 giây)</strong> tại Nhà A1, C8, C9, B9, B10, Thư viện C4: <strong>+20 Xu, +10 ĐRL</strong>.
                  </li>
                  <li>
                    <strong>Đua chạy 1 vòng Piste SVĐ ĐHHP</strong> (điểm bắt đầu trước khán đài Nam): <strong>+35 Xu, +15 ĐRL</strong> & lưu kỷ lục.
                  </li>
                  <li>
                    <strong>Ghi bàn bóng đá tại Sân vận động</strong>: <strong>+25 Xu, +10 ĐRL</strong> mỗi bàn thắng.
                  </li>
                  <li>
                    <strong>Giải Quiz tại Thư viện C4 / Bảng lớp & Tập thể dục ngoài trời</strong>: <strong>+15 Xu, +5 ĐRL</strong>.
                  </li>
                  <li>
                    <strong>Ăn Bánh Đa Cua / Căng-tin</strong>: Nhận buff <strong>+18% tốc độ chạy trong 2 phút</strong>.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'leaderboard' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-white border border-stone-200 p-3 text-center">
                  <div className="text-[11px] text-slate-500 font-medium">Điểm Rèn Luyện</div>
                  <div className="text-lg font-extrabold text-sky-700 tabular-nums mt-0.5">
                    {repPoints} ĐRL
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-stone-200 p-3 text-center">
                  <div className="text-[11px] text-slate-500 font-medium">Bàn thắng SVĐ</div>
                  <div className="text-lg font-extrabold text-emerald-700 tabular-nums mt-0.5">
                    {goalsScored} ⚽
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-stone-200 p-3 text-center">
                  <div className="text-[11px] text-slate-500 font-medium">Kỷ lục Piste</div>
                  <div className="text-lg font-extrabold text-amber-700 tabular-nums mt-0.5 flex items-center justify-center gap-1">
                    <Timer className="w-4 h-4" />
                    <span>{bestLapSec !== null ? `${bestLapSec.toFixed(1)}s` : '—'}</span>
                  </div>
                </div>
              </div>

              {leaderboardEntries.length === 0 ? (
                <div className="rounded-xl bg-white border border-stone-200 p-6 text-center text-xs text-slate-500">
                  Chưa có dữ liệu trên Bảng Vàng ĐHHP. Hãy ghi bàn, điểm danh giảng đường hoặc chạy 1 vòng Piste để lên bảng xếp hạng ngay!
                </div>
              ) : (
                <div className="rounded-xl bg-white border border-stone-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-900 text-white text-xs font-bold flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Crown className="w-4 h-4 text-amber-400" />
                      Top Sinh Viên Tiêu Biểu ĐH Hải Phòng
                    </span>
                    <span className="text-slate-300 font-normal">
                      {leaderboardEntries.length} sinh viên
                    </span>
                  </div>
                  <div className="divide-y divide-stone-100">
                    {leaderboardEntries.map((row, idx) => {
                      const isMe =
                        row.id === localEntryCleanId ||
                        (row.name === localStudentName && row.repPoints === repPoints);
                      const facultyShort =
                        FACULTIES.find((f) => f.id === row.facultyId)?.shortName ?? 'ĐHHP';
                      return (
                        <div
                          key={row.id}
                          className={`px-4 py-2.5 flex items-center justify-between gap-3 text-xs ${
                            isMe ? 'bg-amber-50/90' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-6 h-6 rounded-lg flex items-center justify-center font-extrabold text-[11px] shrink-0 ${
                                idx === 0
                                  ? 'bg-amber-400 text-slate-950'
                                  : idx === 1
                                  ? 'bg-slate-300 text-slate-900'
                                  : idx === 2
                                  ? 'bg-orange-300 text-slate-950'
                                  : 'bg-stone-100 text-slate-600'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 truncate flex items-center gap-1.5">
                                <span className="truncate">{row.name}</span>
                                {isMe && (
                                  <span className="px-1.5 py-0.5 rounded bg-sky-600 text-white text-[10px] font-bold shrink-0">
                                    Bạn
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {row.classGroup ? `${row.classGroup} · ` : ''}
                                {facultyShort}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0 tabular-nums text-[11px] sm:text-xs">
                            {typeof row.bestLapSec === 'number' && (
                              <span className="text-amber-700 font-semibold hidden sm:inline">
                                🏃 {row.bestLapSec.toFixed(1)}s
                              </span>
                            )}
                            <span className="text-emerald-700 font-semibold">
                              ⚽ {row.goalsScored}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-900 font-extrabold">
                              {row.repPoints} ĐRL
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-stone-100 border-t border-stone-200 flex items-center justify-between text-xs text-slate-600">
          <span>
            Tiến trình Xu, ĐRL, phụ kiện và phương tiện được lưu tự động.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Đóng (Esc)
          </button>
        </div>
      </div>
    </div>
  );
}
