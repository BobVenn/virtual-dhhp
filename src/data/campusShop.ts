import {
  AccessoryType,
  BackpackType,
  DailyQuestId,
  DailyQuestProgress,
  RemotePlayerState,
  VehicleType,
} from '../types/campus';

export interface ShopAccessoryDef {
  id: AccessoryType;
  name: string;
  price: number;
  description: string;
  accentHex: string;
}

export interface ShopBackpackDef {
  id: BackpackType;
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
  seats: 1 | 2;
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
    id: 'bucket_hat',
    name: 'Mũ tai bèo Campus',
    price: 55,
    description: 'Mũ bucket kem viền xanh trẻ trung đi học, check-in cực hợp.',
    accentHex: '#0ea5e9',
  },
  {
    id: 'sunglasses',
    name: 'Kính râm ngầu',
    price: 60,
    description: 'Kính râm gọng đen sành điệu khi đi bộ ngoài nắng Phan Đăng Lưu.',
    accentHex: '#0f172a',
  },
  {
    id: 'bunny_ears',
    name: 'Bờm tai thỏ dễ thương',
    price: 75,
    description: 'Bờm tai thỏ trắng hồng nổi bật khi chụp ảnh cùng bạn bè.',
    accentHex: '#ec4899',
  },
  {
    id: 'headphones',
    name: 'Tai nghe chụp tai',
    price: 80,
    description: 'Tai nghe không dây cực hợp vibe ngồi ghế đá hoặc thư viện C4.',
    accentHex: '#0284c7',
  },
  {
    id: 'cat_headphones',
    name: 'Tai nghe mèo Neon',
    price: 110,
    description: 'Tai nghe tai mèo phát sáng cá tính cho tín đồ âm nhạc.',
    accentHex: '#d946ef',
  },
  {
    id: 'grad_hat',
    name: 'Mũ Cử nhân HPUni',
    price: 150,
    description: 'Mũ tốt nghiệp tua vàng danh giá dành cho sinh viên chăm chỉ.',
    accentHex: '#f59e0b',
  },
  {
    id: 'halo',
    name: 'Vòng hào quang SV 5 Tốt',
    price: 170,
    description: 'Vòng hào quang vàng lơ lửng tỏa sáng trên đầu giữa sân trường.',
    accentHex: '#eab308',
  },
  {
    id: 'crown',
    name: 'Vương miện Thủ khoa',
    price: 220,
    description: 'Vương miện vàng đính đá danh giá dành cho ngôi sao ĐH Hải Phòng.',
    accentHex: '#ca8a04',
  },
];

export const SHOP_BACKPACKS: ShopBackpackDef[] = [
  {
    id: 'classic',
    name: 'Balo ĐHHP mặc định',
    price: 0,
    description: 'Balo đi học gọn gàng truyền thống của sinh viên ĐH Hải Phòng.',
    accentHex: '#334155',
  },
  {
    id: 'none',
    name: 'Không đeo balo',
    price: 0,
    description: 'Tháo balo để khoe trọn bộ đồng phục khi chụp ảnh check-in.',
    accentHex: '#64748b',
  },
  {
    id: 'sport_bag',
    name: 'Balo Thể thao Navy-Cam',
    price: 65,
    description: 'Balo phối xanh navy & viền cam năng động kèm bình nước bên hông.',
    accentHex: '#ea580c',
  },
  {
    id: 'bear_bag',
    name: 'Balo Gấu bông đáng yêu',
    price: 95,
    description: 'Chú gấu bông nâu dễ thương ôm lưng cực kỳ thu hút ánh nhìn.',
    accentHex: '#b45309',
  },
  {
    id: 'guitar',
    name: 'Đàn Guitar Acoustic',
    price: 140,
    description: 'Cây đàn gỗ đeo chéo lưng đậm chất CLB Âm nhạc sinh viên.',
    accentHex: '#92400e',
  },
  {
    id: 'angel_wings',
    name: 'Đôi cánh Thiên thần',
    price: 200,
    description: 'Đôi cánh trắng viền vàng rực rỡ nổi bật khi chạy bộ và chụp ảnh check-in.',
    accentHex: '#0ea5e9',
  },
  {
    id: 'jetpack',
    name: 'Balo Tên lửa Khoa học',
    price: 250,
    description:
      'Động cơ phản lực mini phát sáng xanh cyan từ Khoa Kỹ thuật — mở khóa tính năng bay tự do [V]!',
    accentHex: '#0284c7',
  },
];

export const SHOP_VEHICLES: ShopVehicleDef[] = [
  {
    id: 'foot',
    name: 'Đi bộ / Chạy bộ',
    price: 0,
    speedBonusPct: 0,
    multiplier: 1.0,
    seats: 1,
    description: 'Di chuyển linh hoạt mọi nơi trong sân trường và lớp học.',
    accentHex: '#64748b',
  },
  {
    id: 'skateboard',
    name: 'Ván trượt Campus',
    price: 90,
    speedBonusPct: 32,
    multiplier: 1.32,
    seats: 1,
    description: 'Tăng +32% tốc độ ngoài sân trường (tự cất khi vào phòng học hoặc ngồi ghế).',
    accentHex: '#0284c7',
  },
  {
    id: 'scooter',
    name: 'Xe trượt Scooter ĐHHP',
    price: 135,
    speedBonusPct: 42,
    multiplier: 1.42,
    seats: 1,
    description: 'Scooter tay cầm đứng gọn nhẹ, lướt cực êm trên đại lộ trung tâm (+42% tốc độ).',
    accentHex: '#0891b2',
  },
  {
    id: 'bike',
    name: 'Xe đạp Thể thao ĐHHP',
    price: 180,
    speedBonusPct: 52,
    multiplier: 1.52,
    seats: 2,
    description: 'Có yên sau chở 2 người! Tăng +52% tốc độ lướt khắp khuôn viên trường.',
    accentHex: '#dc2626',
  },
  {
    id: 'cruiser_bike',
    name: 'Xe đạp Cổ điển Giỏ mây',
    price: 210,
    speedBonusPct: 54,
    multiplier: 1.54,
    seats: 2,
    description: 'Xe đạp xanh mint có giỏ mây phía trước & yên sau êm ái chở thêm bạn đi dạo.',
    accentHex: '#0d9488',
  },
  {
    id: 'ebike',
    name: 'Xe đạp điện HPUni X',
    price: 280,
    speedBonusPct: 66,
    multiplier: 1.66,
    seats: 2,
    description: 'Xe đạp điện 2 chỗ ngồi nhanh nhất (+66% tốc độ), chở bạn vi vu KTX – Cổng B!',
    accentHex: '#2563eb',
  },
];

export function isTwoSeaterVehicle(vehicle?: VehicleType): boolean {
  return vehicle === 'bike' || vehicle === 'cruiser_bike' || vehicle === 'ebike';
}

export function isBikeStyleVehicle(vehicle?: VehicleType): boolean {
  return vehicle === 'bike' || vehicle === 'cruiser_bike' || vehicle === 'ebike';
}

export function isHostEligibleForBikeRide(
  candidate: RemotePlayerState,
  allRemotePlayers: RemotePlayerState[]
): boolean {
  if (!isTwoSeaterVehicle(candidate.vehicle)) return false;
  if (candidate.isFlying) return false;
  if (candidate.y >= 0.35) return false;
  if (candidate.activity && candidate.activity !== 'idle') return false;
  if (candidate.heldItem) return false;
  if (candidate.ridingHostId) return false;
  for (let i = 0; i < allRemotePlayers.length; i++) {
    const other = allRemotePlayers[i];
    if (other.id !== candidate.id && other.ridingHostId === candidate.id) {
      return false;
    }
  }
  return true;
}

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

// 4-checkpoint oval lap centered on the unobstructed 6-lane red running track (-22, -71.25)
export const STADIUM_TRACK_CHECKPOINTS: TrackCheckpoint[] = [
  { id: 0, label: 'Góc Đông đường Piste', x: -1.8, z: -71.25 },
  { id: 1, label: 'Thẳng Bắc (trước Khán đài Bắc)', x: -22, z: -83.4 },
  { id: 2, label: 'Góc Tây đường Piste', x: -42.2, z: -71.25 },
  { id: 3, label: 'Vạch Đích (trước Khán đài Nam)', x: -22, z: -59.1 },
];

export const TRACK_START_POS: [number, number, number] = [-22, 0, -59.1];

export function parseVndPriceToCoins(priceStr: string): number {
  const digits = priceStr.replace(/[^\d]/g, '');
  const vnd = Number(digits);
  if (!Number.isFinite(vnd) || vnd <= 0) return 10;
  // Convert 30.000đ -> 15 Xu, 5.000đ -> 5 Xu (accessible student pricing!)
  return Math.max(5, Math.round(vnd / 2000));
}
