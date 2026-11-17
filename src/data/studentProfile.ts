import { LANDMARKS } from './campusData';
import {
  createFreshDailyQuests,
  normalizeDailyQuests,
  SHOP_ACCESSORIES,
  SHOP_BACKPACKS,
  SHOP_VEHICLES,
  STARTING_COINS,
} from './campusShop';
import {
  createFreshDailyCheckinPhoto,
  createFreshDailyStreak,
  createFreshDailyTreasure,
  normalizeDailyCheckinPhoto,
  normalizeDailyStreak,
  normalizeDailyTreasure,
} from './dailyRetention';
import {
  AccessoryType,
  AchievementBadgeDef,
  BackpackType,
  FacultyId,
  GenderType,
  HeldItemType,
  OutfitType,
  QuestStep,
  SavedProgressData,
  StudentProfile,
  VehicleType,
} from '../types/campus';

export const HPUNI_CREST_URL = '/assets/aistudio/image_017a48f0.png';

export const SAVE_STORAGE_KEY = 'dhhp-student-save-v1';
export const LEGACY_VISITED_KEY = 'dhhp-campus-visited-v1';

export interface FacultyInfo {
  id: FacultyId;
  shortName: string;
  fullName: string;
  accentColor: string;
}

export const FACULTIES: FacultyInfo[] = [
  {
    id: 'cntt',
    shortName: 'CNTT',
    fullName: 'Khoa Công nghệ Thông tin',
    accentColor: '#0284c7',
  },
  {
    id: 'kinh_te',
    shortName: 'Kinh tế',
    fullName: 'Khoa Kinh tế & Quản trị Kinh doanh',
    accentColor: '#d97706',
  },
  {
    id: 'ngoai_ngu',
    shortName: 'Ngoại ngữ',
    fullName: 'Khoa Ngoại ngữ',
    accentColor: '#7c3aed',
  },
  {
    id: 'giao_duc',
    shortName: 'Giáo dục',
    fullName: 'Khoa Giáo dục Tiểu học & Mầm non',
    accentColor: '#059669',
  },
  {
    id: 'ky_thuat',
    shortName: 'Kỹ thuật',
    fullName: 'Khoa Kỹ thuật & Công nghệ',
    accentColor: '#ea580c',
  },
  {
    id: 'ke_toan',
    shortName: 'Kế toán',
    fullName: 'Khoa Kế toán – Tài chính',
    accentColor: '#0d9488',
  },
  {
    id: 'luat_xh',
    shortName: 'Luật & XH',
    fullName: 'Khoa Luật & Khoa học Xã hội',
    accentColor: '#be123c',
  },
  {
    id: 'the_chat',
    shortName: 'Thể chất',
    fullName: 'Khoa Giáo dục Thể chất & QP-AN',
    accentColor: '#2563eb',
  },
  {
    id: 'du_lich',
    shortName: 'Du lịch',
    fullName: 'Khoa Du lịch',
    accentColor: '#0e7490',
  },
];

export interface UniformOutfitInfo {
  id: OutfitType;
  label: string;
  shortLabel: string;
  description: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  pantsColor: string;
  previewPhotoUrl: string;
}

export const UNIFORM_OUTFITS: UniformOutfitInfo[] = [
  {
    id: 'white_shirt',
    label: 'Áo sơ mi / Polo trắng',
    shortLabel: 'Sơ mi trắng',
    description: 'Áo đồng phục trắng lịch sự viền đỏ cùng logo ĐH Hải Phòng',
    primaryColor: '#f8fafc',
    secondaryColor: '#dc2626',
    accentColor: '#1d4ed8',
    pantsColor: '#1e293b',
    previewPhotoUrl: '/assets/aistudio/image_63e9a1c3.png',
  },
  {
    id: 'volunteer',
    label: 'Áo xanh tình nguyện',
    shortLabel: 'Tình nguyện',
    description: 'Áo xanh thanh niên tình nguyện năng động hỗ trợ tân sinh viên',
    primaryColor: '#0284c7',
    secondaryColor: '#0369a1',
    accentColor: '#facc15',
    pantsColor: '#1e293b',
    previewPhotoUrl: '/assets/aistudio/image_1250814b.png',
  },
  {
    id: 'pe',
    label: 'Áo đồng phục thể dục',
    shortLabel: 'Thể dục ĐHHP',
    description: 'Áo thể dục trắng tay vai đỏ phối sườn xanh dương chuẩn ĐHHP',
    primaryColor: '#f8fafc',
    secondaryColor: '#dc2626',
    accentColor: '#1d4ed8',
    pantsColor: '#0f172a',
    previewPhotoUrl: '/assets/aistudio/image_3b9de0e1.png',
  },
  {
    id: 'windbreaker',
    label: 'Áo khoác gió ĐHHP',
    shortLabel: 'Áo khoác gió',
    description: 'Áo khoác đồng phục xanh-trắng-đỏ truyền thống Đại học Hải Phòng',
    primaryColor: '#1d4ed8',
    secondaryColor: '#f8fafc',
    accentColor: '#dc2626',
    pantsColor: '#1e293b',
    previewPhotoUrl: '/assets/aistudio/image_825dc1d2.png',
  },
  {
    id: 'military',
    label: 'Áo quân sự GDQP',
    shortLabel: 'Áo quân sự',
    description: 'Quân phục xanh lá Trung tâm Giáo dục Quốc phòng – An ninh ĐHHP',
    primaryColor: '#4d6b3c',
    secondaryColor: '#364d29',
    accentColor: '#dc2626',
    pantsColor: '#3b522e',
    previewPhotoUrl: '/assets/aistudio/image_4e6da639.png',
  },
];

export const ACHIEVEMENT_BADGES: AchievementBadgeDef[] = [
  {
    id: 'tan_binh',
    title: 'Tân binh HPUni',
    description: 'Báo danh thành công với Bảo vệ hoặc SV Tình nguyện tại Cổng 171 PĐL.',
    hint: 'Hoàn thành Nhiệm vụ 1',
    tone: 'sky',
  },
  {
    id: 'sanh_an',
    title: 'Sành ăn Căng-tin',
    description: 'Thưởng thức đặc sản Bánh mì pate, Trà cúc hoặc Cơm suất tại Căng-tin trường.',
    hint: 'Mua ít nhất 1 món tại Căng-tin',
    tone: 'amber',
  },
  {
    id: 'hoc_gia_c4',
    title: 'Học giả Thư viện C4',
    description: 'Trả lời đúng hết 3 câu hỏi về lịch sử & truyền thống Đại học Hải Phòng.',
    hint: 'Vượt thử thách Thư viện C4',
    tone: 'indigo',
  },
  {
    id: 'nhap_hoc',
    title: 'Sinh viên Chính thức',
    description: 'Hoàn thành trọn vẹn cả 4 nhiệm vụ ngày nhập học và vào giảng đường A1.',
    hint: 'Hoàn thành chuỗi 4 nhiệm vụ',
    tone: 'emerald',
  },
  {
    id: 'kham_pha_5',
    title: 'Người dẫn đường',
    description: 'Đặt chân khám phá ít nhất 5 địa điểm khác nhau trên bản đồ ĐHHP.',
    hint: 'Khám phá 5/17 địa điểm',
    tone: 'sky',
  },
  {
    id: 'nang_dong',
    title: 'Sinh viên Năng động',
    description: 'Rèn luyện sức khỏe tại khu dụng cụ thể dục ngoài trời trước B8–B10.',
    hint: 'Tập 1 bài thể dục ngoài trời',
    tone: 'rose',
  },
  {
    id: 'tho_dia',
    title: 'Thổ địa 17/17',
    description: 'Khám phá trọn vẹn 100% toàn bộ 17 địa điểm khuôn viên Đại học Hải Phòng.',
    hint: 'Khám phá đủ 17/17 địa điểm',
    tone: 'amber',
  },
];

export function generateStudentId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `HP25-${num}`;
}

export function createDefaultProfile(
  overrides?: Partial<StudentProfile>
): StudentProfile {
  return {
    studentId: overrides?.studentId ?? generateStudentId(),
    name: overrides?.name ?? '',
    classGroup: overrides?.classGroup ?? '',
    gender: overrides?.gender === 'female' ? 'female' : 'male',
    facultyId: overrides?.facultyId ?? 'cntt',
    outfit: overrides?.outfit ?? 'windbreaker',
    accessory: overrides?.accessory ?? 'none',
    backpack: overrides?.backpack ?? 'classic',
    vehicle: overrides?.vehicle ?? 'foot',
    createdAt: overrides?.createdAt ?? Date.now(),
  };
}

export function evaluateUnlockedBadges(params: {
  existing: string[];
  hasStudentCard: boolean;
  questStep: QuestStep;
  visitedCount: number;
  purchasedCount: number;
  workoutsCompleted: number;
  quizSolved: boolean;
}): string[] {
  const set = new Set<string>(params.existing);
  if (params.hasStudentCard || params.questStep > 1) set.add('tan_binh');
  if (params.purchasedCount > 0 || params.questStep > 2) set.add('sanh_an');
  if (params.quizSolved || params.questStep > 3) set.add('hoc_gia_c4');
  if (params.questStep >= 5) set.add('nhap_hoc');
  if (params.visitedCount >= 5) set.add('kham_pha_5');
  if (params.visitedCount >= LANDMARKS.length) set.add('tho_dia');
  if (params.workoutsCompleted > 0) set.add('nang_dong');
  return Array.from(set);
}

export function loadSavedProgress(): SavedProgressData | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedProgressData>;
    if (!parsed || !parsed.profile || !parsed.profile.name?.trim()) {
      return null;
    }

    const validOutfit = UNIFORM_OUTFITS.some((o) => o.id === parsed.profile?.outfit)
      ? parsed.profile.outfit!
      : 'windbreaker';
    const validFaculty = FACULTIES.some((f) => f.id === parsed.profile?.facultyId)
      ? parsed.profile.facultyId!
      : 'cntt';

    const questStepRaw = Number(parsed.questStep ?? 1);
    const questStep: QuestStep =
      questStepRaw >= 1 && questStepRaw <= 5 ? (questStepRaw as QuestStep) : 1;

    const visitedIds = Array.isArray(parsed.visitedIds)
      ? parsed.visitedIds.filter((id): id is string => typeof id === 'string')
      : [];

    const validFoodIds = new Set<HeldItemType>([
      'banh_mi',
      'tra_cuc',
      'com_suat',
      'nuoc_mia',
      'banh_da_cua',
      'pho_tai',
      'bun_ca',
      'mien_tron',
      'tra_da',
    ]);
    const purchasedItems = Array.isArray(parsed.purchasedItems)
      ? (parsed.purchasedItems.filter((id) =>
          validFoodIds.has(id as HeldItemType)
        ) as HeldItemType[])
      : [];

    const hasStudentCard = Boolean(parsed.hasStudentCard);
    const totalPurchases = Number(parsed.totalPurchases ?? purchasedItems.length) || 0;
    const workoutsCompleted = Number(parsed.workoutsCompleted ?? 0) || 0;
    const quizSolved = Boolean(parsed.quizSolved);

    const unlockedBadges = evaluateUnlockedBadges({
      existing: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : [],
      hasStudentCard,
      questStep,
      visitedCount: visitedIds.length,
      purchasedCount: totalPurchases,
      workoutsCompleted,
      quizSolved,
    });

    const playerPos =
      Array.isArray(parsed.playerPos) &&
      parsed.playerPos.length === 3 &&
      parsed.playerPos.every((n) => typeof n === 'number' && Number.isFinite(n))
        ? (parsed.playerPos as [number, number, number])
        : undefined;

    const validGender: GenderType =
      parsed.profile.gender === 'female' ? 'female' : 'male';

    const validAccessorySet = new Set<AccessoryType>(SHOP_ACCESSORIES.map((a) => a.id));
    const validBackpackSet = new Set<BackpackType>(SHOP_BACKPACKS.map((b) => b.id));
    const validVehicleSet = new Set<VehicleType>(SHOP_VEHICLES.map((v) => v.id));

    const ownedAccessories: AccessoryType[] = Array.from(
      new Set<AccessoryType>([
        'none',
        ...(Array.isArray(parsed.ownedAccessories)
          ? parsed.ownedAccessories.filter((a): a is AccessoryType =>
              validAccessorySet.has(a as AccessoryType)
            )
          : []),
      ])
    );
    const ownedBackpacks: BackpackType[] = Array.from(
      new Set<BackpackType>([
        'classic',
        'none',
        ...(Array.isArray(parsed.ownedBackpacks)
          ? parsed.ownedBackpacks.filter((b): b is BackpackType =>
              validBackpackSet.has(b as BackpackType)
            )
          : []),
      ])
    );
    const ownedVehicles: VehicleType[] = Array.from(
      new Set<VehicleType>([
        'foot',
        ...(Array.isArray(parsed.ownedVehicles)
          ? parsed.ownedVehicles.filter((v): v is VehicleType =>
              validVehicleSet.has(v as VehicleType)
            )
          : []),
      ])
    );

    const activeAccessory: AccessoryType =
      parsed.profile.accessory && ownedAccessories.includes(parsed.profile.accessory)
        ? parsed.profile.accessory
        : 'none';
    const activeBackpack: BackpackType =
      parsed.profile.backpack && ownedBackpacks.includes(parsed.profile.backpack)
        ? parsed.profile.backpack
        : 'classic';
    const activeVehicle: VehicleType =
      parsed.profile.vehicle && ownedVehicles.includes(parsed.profile.vehicle)
        ? parsed.profile.vehicle
        : 'foot';

    const coins =
      typeof parsed.coins === 'number' && Number.isFinite(parsed.coins)
        ? Math.max(0, Math.floor(parsed.coins))
        : STARTING_COINS;
    const repPoints =
      typeof parsed.repPoints === 'number' && Number.isFinite(parsed.repPoints)
        ? Math.max(0, Math.floor(parsed.repPoints))
        : 0;
    const goalsScored =
      typeof parsed.goalsScored === 'number' && Number.isFinite(parsed.goalsScored)
        ? Math.max(0, Math.floor(parsed.goalsScored))
        : 0;
    const bestLapSec =
      typeof parsed.bestLapSec === 'number' &&
      Number.isFinite(parsed.bestLapSec) &&
      parsed.bestLapSec > 2
        ? Number(parsed.bestLapSec.toFixed(2))
        : null;
    const dailyQuests = parsed.dailyQuests
      ? normalizeDailyQuests(parsed.dailyQuests)
      : createFreshDailyQuests();
    const dailyStreak = parsed.dailyStreak
      ? normalizeDailyStreak(parsed.dailyStreak)
      : createFreshDailyStreak();
    const dailyTreasure = parsed.dailyTreasure
      ? normalizeDailyTreasure(parsed.dailyTreasure)
      : createFreshDailyTreasure();
    const dailyCheckinPhoto = parsed.dailyCheckinPhoto
      ? normalizeDailyCheckinPhoto(parsed.dailyCheckinPhoto)
      : createFreshDailyCheckinPhoto();

    return {
      profile: {
        studentId: parsed.profile.studentId || generateStudentId(),
        name: parsed.profile.name.trim(),
        classGroup:
          typeof parsed.profile.classGroup === 'string'
            ? parsed.profile.classGroup.trim().slice(0, 24)
            : '',
        gender: validGender,
        facultyId: validFaculty,
        outfit: validOutfit,
        accessory: activeAccessory,
        backpack: activeBackpack,
        vehicle: activeVehicle,
        createdAt: parsed.profile.createdAt ?? Date.now(),
      },
      questStep,
      hasStudentCard,
      visitedIds,
      purchasedItems,
      totalPurchases,
      workoutsCompleted,
      quizSolved,
      unlockedBadges,
      energy:
        typeof parsed.energy === 'number' && Number.isFinite(parsed.energy)
          ? Math.max(10, Math.min(100, parsed.energy))
          : 72,
      coins,
      repPoints,
      goalsScored,
      bestLapSec,
      ownedAccessories,
      ownedBackpacks,
      ownedVehicles,
      dailyQuests,
      dailyStreak,
      dailyTreasure,
      dailyCheckinPhoto,
      playerPos,
      updatedAt: parsed.updatedAt ?? Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveProgressData(data: SavedProgressData): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
    localStorage.setItem(LEGACY_VISITED_KEY, JSON.stringify(data.visitedIds));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSavedProgress(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
    localStorage.removeItem(LEGACY_VISITED_KEY);
  } catch {
    // Ignore storage quota errors
  }
}
