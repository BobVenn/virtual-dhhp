import {
  CheckinSpotDef,
  DailyCheckinPhotoProgress,
  DailyStreakProgress,
  DailyTreasureProgress,
  DailyTreasureSpot,
} from '../types/campus';
import { getTodayDateKey } from './campusShop';

export interface StreakDayReward {
  day: number;
  label: string;
  coins: number;
  rep: number;
  highlight?: boolean;
}

export const STREAK_REWARDS: StreakDayReward[] = [
  { day: 1, label: 'Ngày 1', coins: 25, rep: 5 },
  { day: 2, label: 'Ngày 2', coins: 35, rep: 10 },
  { day: 3, label: 'Ngày 3', coins: 50, rep: 15 },
  { day: 4, label: 'Ngày 4', coins: 65, rep: 20 },
  { day: 5, label: 'Ngày 5', coins: 80, rep: 25 },
  { day: 6, label: 'Ngày 6', coins: 100, rep: 30 },
  { day: 7, label: 'Ngày 7', coins: 150, rep: 50, highlight: true },
];

export const DAILY_TREASURE_COUNT = 5;
export const TREASURE_PICKUP_RADIUS = 2.25;
export const TREASURE_REWARD_COINS = 20;
export const TREASURE_REWARD_REP = 5;
export const TREASURE_ALL_BONUS_COINS = 50;
export const TREASURE_ALL_BONUS_REP = 20;

export const CHECKIN_PHOTO_BONUS_COINS = 20;
export const CHECKIN_PHOTO_BONUS_REP = 10;

export function getYesterdayDateKey(todayKey = getTodayDateKey()): string {
  const [y, m, d] = todayKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() - 1);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function createFreshDailyStreak(): DailyStreakProgress {
  return {
    currentStreak: 0,
    lastClaimDateKey: null,
  };
}

export function normalizeDailyStreak(
  raw?: Partial<DailyStreakProgress> | null,
  todayKey = getTodayDateKey()
): DailyStreakProgress {
  if (!raw || typeof raw.currentStreak !== 'number' || !Number.isFinite(raw.currentStreak)) {
    return createFreshDailyStreak();
  }
  const streak = Math.max(0, Math.min(7, Math.floor(raw.currentStreak)));
  const lastClaim =
    typeof raw.lastClaimDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastClaimDateKey)
      ? raw.lastClaimDateKey
      : null;

  if (!lastClaim || streak === 0) {
    return createFreshDailyStreak();
  }

  const yesterdayKey = getYesterdayDateKey(todayKey);
  if (lastClaim !== todayKey && lastClaim !== yesterdayKey) {
    // Streak lapsed because a full calendar day was missed
    return {
      currentStreak: 0,
      lastClaimDateKey: lastClaim,
    };
  }

  return {
    currentStreak: streak,
    lastClaimDateKey: lastClaim,
  };
}

export function canClaimDailyStreakToday(
  streak: DailyStreakProgress,
  todayKey = getTodayDateKey()
): boolean {
  return streak.lastClaimDateKey !== todayKey;
}

/**
 * Returns 0-based index (0..6) of the reward day that will be claimed next,
 * or if already claimed today, returns the index of the day just claimed.
 */
export function getActiveStreakRewardDayIndex(
  streak: DailyStreakProgress,
  todayKey = getTodayDateKey()
): number {
  const normalized = normalizeDailyStreak(streak, todayKey);
  if (normalized.lastClaimDateKey === todayKey) {
    return Math.max(0, Math.min(6, normalized.currentStreak - 1));
  }
  const nextDay = normalized.currentStreak >= 7 ? 1 : normalized.currentStreak + 1;
  return Math.max(0, Math.min(6, nextDay - 1));
}

export function claimDailyStreak(
  streak: DailyStreakProgress,
  todayKey = getTodayDateKey()
): {
  claimed: boolean;
  nextStreak: DailyStreakProgress;
  reward: StreakDayReward;
} {
  const normalized = normalizeDailyStreak(streak, todayKey);
  if (normalized.lastClaimDateKey === todayKey) {
    const idx = Math.max(0, Math.min(6, normalized.currentStreak - 1));
    return {
      claimed: false,
      nextStreak: normalized,
      reward: STREAK_REWARDS[idx],
    };
  }

  const yesterdayKey = getYesterdayDateKey(todayKey);
  const continued =
    normalized.lastClaimDateKey === yesterdayKey && normalized.currentStreak > 0;
  const nextCount = continued
    ? normalized.currentStreak >= 7
      ? 1
      : normalized.currentStreak + 1
    : 1;
  const reward = STREAK_REWARDS[nextCount - 1] ?? STREAK_REWARDS[0];

  return {
    claimed: true,
    nextStreak: {
      currentStreak: nextCount,
      lastClaimDateKey: todayKey,
    },
    reward,
  };
}

// 15 verified open outdoor campus positions (clear of all building footprints, colliders & guestbook pedestals)
export const TREASURE_CANDIDATE_SPOTS: DailyTreasureSpot[] = [
  {
    id: 'tr_cong_a',
    label: 'Huy hiệu Cổng A',
    zoneHint: 'Sân trước Cổng A Khu A',
    position: [53.0, 0, 111.5],
  },
  {
    id: 'tr_dai_lo_nam',
    label: 'Huy hiệu Đại lộ Nam',
    zoneHint: 'Làn Đông Đại lộ Trung tâm (gần Cổng Chính)',
    position: [-15.5, 0, 88.0],
  },
  {
    id: 'tr_dai_lo_giua',
    label: 'Huy hiệu Trục Chính',
    zoneHint: 'Khoảng mở giữa Đại lộ Trung tâm',
    position: [-18.0, 0, 74.0],
  },
  {
    id: 'tr_dai_lo_bac',
    label: 'Huy hiệu Giao lộ C4',
    zoneHint: 'Đại lộ Trung tâm đoạn giao Vườn Sinh Nông',
    position: [-18.0, 0, 38.0],
  },
  {
    id: 'tr_c3_san',
    label: 'Huy hiệu FIT Nhà C3',
    zoneHint: 'Sân trước Nhà C3 (gần biểu tượng I ♥ FIT)',
    position: [-48.0, 0, 54.0],
  },
  {
    id: 'tr_c5_san',
    label: 'Huy hiệu Nhà C5',
    zoneHint: 'Sân trước Nhà C5 Khoa Kế toán - Tài chính',
    position: [-49.5, 0, 18.5],
  },
  {
    id: 'tr_tay_nam_cay',
    label: 'Huy hiệu Vườn Tây Nam',
    zoneHint: 'Khu cây xanh Tây Nam cạnh bãi xe Khu C',
    position: [-41.0, 0, 78.0],
  },
  {
    id: 'tr_canteen_b8',
    label: 'Huy hiệu Căng-tin B8',
    zoneHint: 'Sân dạo trước Căng-tin B8',
    position: [-14.5, 0, 44.5],
  },
  {
    id: 'tr_b3_b7',
    label: 'Huy hiệu Cụm B3–B7',
    zoneHint: 'Sân trước Cụm giảng đường B3–B7',
    position: [7.0, 0, 102.5],
  },
  {
    id: 'tr_duong_b_dong',
    label: 'Huy hiệu Hiệu bộ A8',
    zoneHint: 'Đường dạo phía Đông trước Nhà Hiệu bộ A8',
    position: [30.2, 0, 86.0],
  },
  {
    id: 'tr_vuon_cay_dong',
    label: 'Huy hiệu Vườn Đông',
    zoneHint: 'Vườn cây xanh phía Đông (bên hông Khu A)',
    position: [48.0, 0, 33.0],
  },
  {
    id: 'tr_gdqp_san',
    label: 'Huy hiệu Thao trường QP',
    zoneHint: 'Sân Điều lệnh Trung tâm GDQP&AN',
    position: [48.0, 0, -34.0],
  },
  {
    id: 'tr_ktx_san',
    label: 'Huy hiệu Ký túc xá',
    zoneHint: 'Sân giữa Khu Ký túc xá K1–K4',
    position: [-21.5, 0, -92.4],
  },
  {
    id: 'tr_be_boi_ngoai',
    label: 'Huy hiệu Bể bơi SVĐ',
    zoneHint: 'Hành lang đá bên trong Bể bơi ĐHHP',
    position: [-36.9, 0.5, -39.5],
  },
  {
    id: 'tr_banh_da_cua',
    label: 'Huy hiệu 171 Phan Đăng Lưu',
    zoneHint: 'Vỉa hè Quán Bánh Đa Cua trước cổng trường',
    position: [-16.0, 0, 121.5],
  },
];

function hashDateSeed(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic daily 5-treasure selection so every friend online on the same calendar day
 * sees and hunts the exact same 5 spots across campus.
 */
export function getDailyTreasuresForDate(
  dateKey = getTodayDateKey()
): DailyTreasureSpot[] {
  const pool = [...TREASURE_CANDIDATE_SPOTS];
  let state = hashDateSeed(dateKey) || 1337;
  const nextRand = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, DAILY_TREASURE_COUNT);
}

export function createFreshDailyTreasure(
  dateKey = getTodayDateKey()
): DailyTreasureProgress {
  return {
    dateKey,
    collectedIds: [],
  };
}

export function normalizeDailyTreasure(
  raw?: Partial<DailyTreasureProgress> | null,
  todayKey = getTodayDateKey()
): DailyTreasureProgress {
  if (!raw || raw.dateKey !== todayKey) {
    return createFreshDailyTreasure(todayKey);
  }
  const validIds = new Set(
    getDailyTreasuresForDate(todayKey).map((spot) => spot.id)
  );
  const collectedIds = Array.isArray(raw.collectedIds)
    ? Array.from(
        new Set(
          raw.collectedIds.filter(
            (id): id is string => typeof id === 'string' && validIds.has(id)
          )
        )
      )
    : [];
  return {
    dateKey: todayKey,
    collectedIds,
  };
}

export const CHECKIN_SPOTS: CheckinSpotDef[] = [
  {
    id: 'checkin_cong_b',
    landmarkId: 'cong_b',
    title: 'Vòm Chữ A · Cổng Chính 171 PĐL',
    subtitle: 'Góc check-in biểu tượng Đại học Hải Phòng',
    accentColor: '#f59e0b',
    position: [-21.2, 0, 104.0],
    radius: 3.4,
  },
  {
    id: 'checkin_thu_vien_c4',
    landmarkId: 'thu_vien_c4',
    title: 'Quảng trường Thư viện Tròn C4',
    subtitle: 'View Thư viện Tròn & Đại lộ Trung tâm',
    accentColor: '#0ea5e9',
    position: [-23.5, 0, 23.0],
    radius: 3.4,
  },
  {
    id: 'checkin_san_van_dong',
    landmarkId: 'san_van_dong',
    title: 'Khán đài 8 Nhịp Vòm SVĐ ĐHHP',
    subtitle: 'Góc chụp sân vận động & đường chạy Piste',
    accentColor: '#10b981',
    position: [-10.5, 0, -37.5],
    radius: 3.4,
  },
  {
    id: 'checkin_hoi_truong_a1',
    landmarkId: 'khu_a',
    title: 'Sảnh Hội trường Lớn A1 · Khu A',
    subtitle: 'Góc kỷ yếu trang trọng trước Hội trường A1',
    accentColor: '#6366f1',
    position: [56.5, 0, 99.0],
    radius: 3.4,
  },
  {
    id: 'checkin_vuon_sinh_nong',
    landmarkId: 'vuon_sinh_nong',
    title: 'Vườn Sinh Nông & Tiểu cảnh Tròn',
    subtitle: 'Không gian xanh giữa cụm giảng đường Khu B',
    accentColor: '#ec4899',
    position: [7.0, 0, 6.0],
    radius: 3.4,
  },
];

export const CHECKIN_SPOT_BY_ID = new Map(
  CHECKIN_SPOTS.map((spot) => [spot.id, spot])
);

export function createFreshDailyCheckinPhoto(
  dateKey = getTodayDateKey()
): DailyCheckinPhotoProgress {
  return {
    dateKey,
    rewardedSpotIds: [],
    rewardedToday: false,
  };
}

export function normalizeDailyCheckinPhoto(
  raw?: Partial<DailyCheckinPhotoProgress> | null,
  todayKey = getTodayDateKey()
): DailyCheckinPhotoProgress {
  if (!raw || raw.dateKey !== todayKey) {
    return createFreshDailyCheckinPhoto(todayKey);
  }
  const rewardedSpotIds = Array.isArray(raw.rewardedSpotIds)
    ? Array.from(
        new Set(
          raw.rewardedSpotIds.filter(
            (id): id is string => typeof id === 'string' && CHECKIN_SPOT_BY_ID.has(id)
          )
        )
      )
    : [];
  return {
    dateKey: todayKey,
    rewardedSpotIds,
    rewardedToday: Boolean(raw.rewardedToday || rewardedSpotIds.length > 0),
  };
}
