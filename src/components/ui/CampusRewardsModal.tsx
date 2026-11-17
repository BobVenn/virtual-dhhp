import { useState } from 'react';
import {
  Award,
  Backpack,
  Bike,
  Camera,
  CheckCircle2,
  Coins,
  Crown,
  Flame,
  Footprints,
  Gem,
  Gift,
  GraduationCap,
  Lock,
  MapPin,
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
import {
  canClaimDailyStreakToday,
  CHECKIN_PHOTO_BONUS_COINS,
  CHECKIN_PHOTO_BONUS_REP,
  getActiveStreakRewardDayIndex,
  STREAK_REWARDS,
  TREASURE_ALL_BONUS_COINS,
  TREASURE_ALL_BONUS_REP,
  TREASURE_REWARD_COINS,
  TREASURE_REWARD_REP,
} from '../../data/dailyRetention';
import { FACULTIES } from '../../data/studentProfile';
import {
  AccessoryType,
  BackpackType,
  DailyCheckinPhotoProgress,
  DailyQuestProgress,
  DailyStreakProgress,
  DailyTreasureProgress,
  DailyTreasureSpot,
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
  dailyStreak: DailyStreakProgress;
  dailyTreasures: DailyTreasureSpot[];
  dailyTreasureProgress: DailyTreasureProgress;
  dailyCheckinPhoto: DailyCheckinPhotoProgress;
  leaderboardEntries: LeaderboardEntry[];
  onClaimDailyStreak: () => void;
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
  dailyStreak,
  dailyTreasures,
  dailyTreasureProgress,
  dailyCheckinPhoto,
  leaderboardEntries,
  onClaimDailyStreak,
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
  const canClaimStreak = canClaimDailyStreakToday(dailyStreak);
  const activeStreakDayIdx = getActiveStreakRewardDayIndex(dailyStreak);
  const collectedTreasureSet = new Set(dailyTreasureProgress.collectedIds);
  const collectedTreasureCount = dailyTreasures.filter((t) =>
    collectedTreasureSet.has(t.id)
  ).length;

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
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'daily'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-stone-200 hover:bg-stone-50'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-orange-400" />
            <span className="tabular-nums">
              Hằng ngày ({completedDailyCount}/3 · {collectedTreasureCount}/5)
            </span>
            {canClaimStreak && (
              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                Quà
              </span>
            )}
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
              {/* 7-Day Daily Login Streak */}
              <section className="rounded-xl bg-white border border-stone-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                      <Gift className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <span>Chuỗi Điểm Danh 7 Ngày</span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-900 text-amber-300 text-[11px] font-bold tabular-nums">
                          Chuỗi: {dailyStreak.currentStreak}/7 ngày
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Quay lại sân trường mỗi ngày để nhận quà tăng dần, mốc Ngày 7 nhận{' '}
                        <strong className="text-amber-700">+150 Xu & +50 ĐRL</strong>.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canClaimStreak}
                    onClick={onClaimDailyStreak}
                    className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                      canClaimStreak
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer shadow-sm'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                    }`}
                  >
                    {canClaimStreak
                      ? `Điểm danh Ngày ${activeStreakDayIdx + 1}`
                      : 'Đã điểm danh hôm nay'}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {STREAK_REWARDS.map((item, idx) => {
                    const isClaimed = canClaimStreak
                      ? idx < dailyStreak.currentStreak
                      : idx <= dailyStreak.currentStreak - 1;
                    const isTodayTarget = canClaimStreak && idx === activeStreakDayIdx;

                    return (
                      <div
                        key={item.day}
                        className={`rounded-xl p-2.5 border text-center flex flex-col justify-between gap-1 ${
                          isClaimed
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                            : isTodayTarget
                            ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-400/25 text-slate-900'
                            : item.highlight
                            ? 'bg-slate-900 text-white border-slate-800'
                            : 'bg-stone-50 border-stone-200 text-slate-700'
                        }`}
                      >
                        <div className="text-[11px] font-bold uppercase tracking-wide opacity-80">
                          {item.label}
                        </div>
                        <div className="text-xs font-extrabold tabular-nums">
                          +{item.coins} Xu
                        </div>
                        <div
                          className={`text-[10px] font-semibold tabular-nums ${
                            item.highlight && !isClaimed && !isTodayTarget
                              ? 'text-sky-300'
                              : 'text-sky-700'
                          }`}
                        >
                          +{item.rep} ĐRL
                        </div>
                        <div className="pt-0.5 text-[10px] font-bold">
                          {isClaimed ? (
                            <span className="text-emerald-700">Đã nhận</span>
                          ) : isTodayTarget ? (
                            <span className="text-amber-700">Hôm nay</span>
                          ) : (
                            <span className="opacity-60">Chờ mở</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Daily 5 Campus Treasures */}
              <section className="rounded-xl bg-white border border-stone-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                      <Gem className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        Săn 5 Kho Báu Sân Trường ({dailyQuests.dateKey})
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Cùng một vị trí cho mọi sinh viên hôm nay! Mỗi viên vàng{' '}
                        <strong className="text-amber-700">
                          +{TREASURE_REWARD_COINS} Xu, +{TREASURE_REWARD_REP} ĐRL
                        </strong>{' '}
                        · Đủ 5/5 thưởng thêm{' '}
                        <strong className="text-emerald-700">
                          +{TREASURE_ALL_BONUS_COINS} Xu, +{TREASURE_ALL_BONUS_REP} ĐRL
                        </strong>
                        .
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-lg text-xs font-extrabold tabular-nums shrink-0 ${
                      collectedTreasureCount >= dailyTreasures.length
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-400 text-slate-950'
                    }`}
                  >
                    {collectedTreasureCount}/{dailyTreasures.length} đã nhặt
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {dailyTreasures.map((spot) => {
                    const found = collectedTreasureSet.has(spot.id);
                    return (
                      <div
                        key={spot.id}
                        className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                          found
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                            : 'bg-stone-50 border-stone-200 text-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <MapPin
                            className={`w-3.5 h-3.5 shrink-0 ${
                              found ? 'text-emerald-600' : 'text-amber-600'
                            }`}
                          />
                          <div className="min-w-0">
                            <div className="font-bold truncate">{spot.label}</div>
                            <div className="text-[11px] opacity-80 truncate">
                              {spot.zoneHint}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded font-bold text-[10px] shrink-0 ${
                            found
                              ? 'bg-emerald-600 text-white'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {found ? 'Đã nhặt' : 'Xem Radar'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Daily Check-in Postcard Bonus */}
              <section className="rounded-xl bg-sky-50 border border-sky-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Camera className="w-4 h-4 text-sky-700 shrink-0" />
                  <div className="text-xs">
                    <div className="font-bold text-slate-900">
                      Check-in Postcard ĐHHP (Phím H)
                    </div>
                    <div className="text-slate-600">
                      Đứng tại 1 trong 5 vòng check-in đẹp và chụp ảnh khung Postcard đầu tiên trong ngày: +{CHECKIN_PHOTO_BONUS_COINS} Xu, +{CHECKIN_PHOTO_BONUS_REP} ĐRL.
                    </div>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
                    dailyCheckinPhoto.rewardedToday
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white text-sky-800 border border-sky-200'
                  }`}
                >
                  {dailyCheckinPhoto.rewardedToday ? 'Đã nhận hôm nay' : 'Chưa chụp'}
                </span>
              </section>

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
