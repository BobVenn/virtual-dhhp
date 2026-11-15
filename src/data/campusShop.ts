import {
  AccessoryType,
  DailyQuestId,
  DailyQuestProgress,
  VehicleType,
} from '../types/campus';

export interface ShopAccessoryDef {
  id: AccessoryType;
  name: string;
  price: number;
  description: string;
  accentHex: string;
}

export interface ShopVehicleDef {
  id: VehicleType;
  name: string;
  price: number;
  speedBonusPct: number;
  multiplier: number;
  description: string;
  accentHex: string;
}

export interface DailyQuestDef {
  id: DailyQuestId;
  title: string;
  description: string;
  rewardCoins: number;
  rewardRep: number;
}

export const STARTING_COINS = 60;
export const FOOD_SPEED_BUFF_MS = 120_000;
export const FOOD_SPEED_MULTIPLIER = 1.18;

export const SHOP_ACCESSORIES: ShopAccessoryDef[] = [
  {
    id: 'none',
    name: 'Không đeo phụ kiện',
    price: 0,
    description: 'Kiểu tóc gọn gàng mặc định của sinh viên ĐHHP.',
    accentHex: '#64748b',
  },
  {
    id: 'cap',
    name: 'Mũ lưỡi trai ĐHHP',
    price: 40,
    description: 'Mũ lưỡi trai xanh dương phối logo vàng năng động dạo sân trường.',
    accentHex: '#2563eb',
  },
  {
    id: 'sunglasses',
    name: 'Kính râm ngầu',
    price: 60,
    description: 'Kính râm gọng đen sành điệu khi đi bộ ngoài nắng Phan Đăng Lưu.',
    accentHex: '#0f172a',
  },
  {
    id: 'headphones',
    name: 'Tai nghe chụp tai',
    price: 80,
    description: 'Tai nghe không dây cực hợp vibe ngồi ghế đá hoặc thư viện C4.',
    accentHex: '#0284c7',
  },
  {
    id: 'grad_hat',
    name: 'Mũ Cử nhân HPUni',
    price: 150,
    description: 'Mũ tốt nghiệp tua vàng danh giá dành cho sinh viên chăm chỉ.',
    accentHex: '#f59e0b',
  },
];

export const SHOP_VEHICLES: ShopVehicleDef[] = [
  {
    id: 'foot',
    name: 'Đi bộ / Chạy bộ',
    price: 0,
    speedBonusPct: 0,
    multiplier: 1.0,
    description: 'Di chuyển linh hoạt mọi nơi trong sân trường và lớp học.',
    accentHex: '#64748b',
  },
  {
    id: 'skateboard',
    name: 'Ván trượt Campus',
    price: 90,
    speedBonusPct: 32,
    multiplier: 1.32,
    description: 'Tăng +32% tốc độ ngoài sân trường (tự cất khi vào phòng học hoặc ngồi ghế).',
    accentHex: '#0284c7',
  },
  {
    id: 'bike',
    name: 'Xe đạp Thể thao ĐHHP',
    price: 180,
    speedBonusPct: 52,
    multiplier: 1.52,
    description: 'Tăng +52% tốc độ lướt từ KTX ra Cổng B ăn Bánh Đa Cua cực nhanh.',
    accentHex: '#dc2626',
  },
];

export const DAILY_QUEST_DEFS: DailyQuestDef[] = [
  {
    id: 'daily_eat',
    title: 'Nạp năng lượng sân trường',
    description: 'Ghé Quán Bánh Đa Cua hoặc Căng-tin dùng 1 món ăn/đồ uống.',
    rewardCoins: 30,
    rewardRep: 10,
  },
  {
    id: 'daily_study',
    title: 'Sinh viên chăm chỉ',
    description: 'Ngồi vào bàn giảng đường điểm danh 10 giây hoặc giải Quiz Thư viện C4.',
    rewardCoins: 35,
    rewardRep: 15,
  },
  {
    id: 'daily_sport',
    title: 'Năng động SVĐ ĐHHP',
    description: 'Ghi 1 bàn ở sân bóng, chạy 1 vòng Piste hoặc tập 1 lượt thể dục.',
    rewardCoins: 40,
    rewardRep: 15,
  },
];

export function getTodayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createFreshDailyQuests(): DailyQuestProgress {
  return {
    dateKey: getTodayDateKey(),
    eatDone: false,
    studyDone: false,
    sportDone: false,
  };
}

export function normalizeDailyQuests(
  raw?: Partial<DailyQuestProgress> | null
): DailyQuestProgress {
  const today = getTodayDateKey();
  if (!raw || raw.dateKey !== today) {
    return createFreshDailyQuests();
  }
  return {
    dateKey: today,
    eatDone: Boolean(raw.eatDone),
    studyDone: Boolean(raw.studyDone),
    sportDone: Boolean(raw.sportDone),
  };
}

export interface TrackCheckpoint {
  id: number;
  label: string;
  x: number;
  z: number;
}

// 4-checkpoint oval lap on the red running track around SVĐ & TT (-22, -69)
export const STADIUM_TRACK_CHECKPOINTS: TrackCheckpoint[] = [
  { id: 0, label: 'Góc Đông đường Piste', x: -0.5, z: -69 },
  { id: 1, label: 'Thẳng Bắc (trước Khán đài Bắc)', x: -22, z: -80 },
  { id: 2, label: 'Góc Tây đường Piste', x: -43.5, z: -69 },
  { id: 3, label: 'Vạch Đích (trước Khán đài Nam)', x: -22, z: -58.1 },
];

export const TRACK_START_POS: [number, number, number] = [-22, 0, -58.1];

export function parseVndPriceToCoins(priceStr: string): number {
  const digits = priceStr.replace(/[^\d]/g, '');
  const vnd = Number(digits);
  if (!Number.isFinite(vnd) || vnd <= 0) return 10;
  // Convert 30.000đ -> 15 Xu, 5.000đ -> 5 Xu (accessible student pricing!)
  return Math.max(5, Math.round(vnd / 2000));
}
