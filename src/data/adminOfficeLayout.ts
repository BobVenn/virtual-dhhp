import { WalkableBuildingDef } from '../types/campus';
import type {
  BuildingLayoutInfo,
  BuildingRoomPartition,
} from './inWorldBuildings';

export interface AdminWorkstationUnit {
  x: number;
  z: number;
  width: number;
  depth: number;
  hasGlassCounter: boolean;
  pcTowerOffsetX: number;
  staffChairZ: number;
  visitorChairZ: number;
}

export interface AdminCabinetUnit {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
}

export interface AdminRoomPlan {
  roomIdx: number;
  roomW: number;
  roomD: number;
  roomMidZ: number;
  backWallZ: number;
  leftWallX: number;
  cabinets: AdminCabinetUnit[];
  printerX: number;
  printerZ: number;
  printerStandW: number;
  printerStandD: number;
  workstations: AdminWorkstationUnit[];
  lightCentersX: number[];
}

export function isAdminOfficeBuilding(def: WalkableBuildingDef): boolean {
  return def.interiorType === 'admin';
}

export function getAdminDepartmentRoomName(
  buildingId: string,
  roomPrefix: string,
  floorIdx: number,
  roomIdx: number
): string {
  const num = `${floorIdx + 1}0${roomIdx + 1}`;
  if (buildingId === 'bld-a2') {
    const names = [
      'Bộ phận Một cửa · Xin giấy tờ SV',
      'Phòng Công tác Học sinh – Sinh viên',
      'Văn phòng Chế độ Chính sách & Học bổng',
      'Phòng Lưu trữ Hồ sơ Sinh viên',
    ];
    return `${roomPrefix}.${num} · ${names[(floorIdx * 2 + roomIdx) % names.length]}`;
  }
  if (buildingId === 'bld-a5') {
    const names = [
      'Phòng Kế hoạch – Tài chính (Tài vụ)',
      'Phòng Quản trị – Thiết bị Vật tư',
    ];
    return `${roomPrefix}.${num} · ${names[(floorIdx + roomIdx) % names.length]}`;
  }
  if (buildingId === 'bld-a6') {
    const names = [
      'Phòng Đào tạo · Xử lý Học vụ & Bảng điểm',
      'Phòng Khảo thí & Đảm bảo Chất lượng',
      'Văn phòng Cấp Văn bằng & Chứng chỉ',
      'Phòng Quản lý Đào tạo Sau đại học',
      'Phòng Thanh tra & Pháp chế Học đường',
      'Phòng Khoa học Công nghệ',
    ];
    return `${roomPrefix}.${num} · ${names[(floorIdx * 3 + roomIdx) % names.length]}`;
  }
  if (buildingId === 'bld-a8') {
    const names = [
      'Phòng Tổ chức – Hành chính Tổng hợp',
      'Văn phòng Ban Giám hiệu & Tiếp công dân',
      'Phòng Hợp tác Quốc tế',
      'Phòng Hội đồng & Văn thư Đóng dấu',
    ];
    return `${roomPrefix}.${num} · ${names[(floorIdx * 2 + roomIdx) % names.length]}`;
  }
  if (buildingId === 'bld-b8') {
    const names = [
      'Văn phòng Đoàn TNCS Hồ Chí Minh',
      'Văn phòng Hội Sinh viên & CLB',
    ];
    return `${roomPrefix}.${num} · ${names[roomIdx % names.length]}`;
  }
  const fallback = [
    'Bộ phận Một cửa · Tiếp nhận SV',
    'Phòng Hành chính Tổng hợp',
    'Phòng Công tác Sinh viên',
  ];
  return `${roomPrefix}.${num} · ${fallback[roomIdx % fallback.length]}`;
}

export function getAdminDoorSignShort(
  buildingId: string,
  floorIdx: number,
  roomIdx: number
): string {
  if (buildingId === 'bld-a2') {
    const tags = ['MỘT CỬA · GIẤY TỜ SV', 'CÔNG TÁC SINH VIÊN', 'CHẾ ĐỘ & HỌC BỔNG', 'HỒ SƠ SINH VIÊN'];
    return tags[(floorIdx * 2 + roomIdx) % tags.length];
  }
  if (buildingId === 'bld-a5') {
    const tags = ['PHÒNG TÀI VỤ', 'PHÒNG QUẢN TRỊ'];
    return tags[(floorIdx + roomIdx) % tags.length];
  }
  if (buildingId === 'bld-a6') {
    const tags = [
      'PHÒNG ĐÀO TẠO',
      'PHÒNG KHẢO THÍ',
      'CẤP BẢNG ĐIỂM · VĂN BẰNG',
      'SAU ĐẠI HỌC',
      'THANH TRA – PHÁP CHẾ',
      'KHOA HỌC CÔNG NGHỆ',
    ];
    return tags[(floorIdx * 3 + roomIdx) % tags.length];
  }
  if (buildingId === 'bld-a8') {
    const tags = ['HÀNH CHÍNH – VĂN THƯ', 'VĂN PHÒNG HIỆU BỘ', 'HỢP TÁC QUỐC TẾ', 'PHÒNG HỘI ĐỒNG'];
    return tags[(floorIdx * 2 + roomIdx) % tags.length];
  }
  if (buildingId === 'bld-b8') {
    return roomIdx % 2 === 0 ? 'VĂN PHÒNG ĐOÀN TN' : 'VĂN PHÒNG HỘI SV';
  }
  return 'VĂN PHÒNG HÀNH CHÍNH';
}

const PAPERWORK_DOCS_BY_BUILDING: Record<string, string[]> = {
  'bld-a2': [
    'Giấy xác nhận đang là Sinh viên ĐH Hải Phòng (đã đóng dấu đỏ)',
    'Giấy xác nhận ưu đãi giáo dục & Vay vốn Ngân hàng Chính sách',
    'Giấy giới thiệu thực tập & Xác nhận rèn luyện sinh viên',
  ],
  'bld-a5': [
    'Biên lai xác nhận hoàn thành học phí học kỳ (Phòng Tài vụ A5)',
    'Phiếu xác nhận chi trả học bổng khuyến khích học tập ĐHHP',
  ],
  'bld-a6': [
    'Bảng điểm học tập tích lũy có xác nhận của Phòng Đào tạo A6',
    'Giấy chứng nhận kết quả học tập & Xác nhận lịch thi học kỳ',
    'Đơn đăng ký học phần bổ sung & Cấp chứng chỉ chuẩn đầu ra',
  ],
  'bld-a8': [
    'Giấy giới thiệu công tác & Sao y bản chính văn bằng tại Khu Hiệu bộ A8',
    'Phiếu tiếp nhận hồ sơ hành chính đóng dấu Văn thư Trường ĐH Hải Phòng',
  ],
  'bld-b8': [
    'Giấy chứng nhận Sinh viên Tình nguyện & Sổ Đoàn viên ĐHHP',
  ],
};

export function getAdminOfficeServiceToast(buildingId: string, stepSeed: number): string {
  const list = PAPERWORK_DOCS_BY_BUILDING[buildingId] ?? PAPERWORK_DOCS_BY_BUILDING['bld-a2'];
  return list[Math.abs(stepSeed) % list.length];
}

export function getAdminRoomPlan(
  _def: WalkableBuildingDef,
  layout: BuildingLayoutInfo,
  room: BuildingRoomPartition
): AdminRoomPlan {
  const roomW = room.maxX - room.minX;
  const roomD = layout.corridorZMin - -layout.halfD;
  const roomMidZ = (-layout.halfD + layout.corridorZMin) / 2;
  const backWallZ = -layout.halfD + 0.16;
  const leftWallX = room.minX + 0.14;

  // 1. Tall filing cabinets (tủ đựng hồ sơ giấy tờ) lined neatly along back wall (-Z)
  const cabZ = backWallZ + 0.25;
  const cabinets: AdminCabinetUnit[] = [];
  if (roomW >= 4.8) {
    cabinets.push(
      {
        x: room.minX + 0.72,
        z: cabZ,
        width: 0.92,
        depth: 0.44,
        height: 1.92,
      },
      {
        x: room.minX + 1.74,
        z: cabZ,
        width: 0.92,
        depth: 0.44,
        height: 1.92,
      },
      {
        x: room.centerX + 0.25,
        z: cabZ,
        width: 0.92,
        depth: 0.44,
        height: 1.92,
      }
    );
  } else {
    cabinets.push(
      {
        x: room.minX + 0.68,
        z: cabZ,
        width: 0.88,
        depth: 0.44,
        height: 1.92,
      },
      {
        x: room.minX + 1.66,
        z: cabZ,
        width: 0.88,
        depth: 0.44,
        height: 1.92,
      }
    );
  }

  // 2. Multifunction Office Printer / Photocopier stand in right-rear corner
  const printerStandW = 0.78;
  const printerStandD = 0.54;
  const printerX = room.maxX - 0.62;
  const printerZ = backWallZ + 0.35;

  // 3. Staff Office Desks (with Desktop PC Tower, LCD Monitor, Keyboard, Drawer Pedestal)
  // Positioned mid-room so the front doorway zone near corridorZMin stays wide open!
  const deskZ = Math.min(
    layout.corridorZMin - 1.48,
    Math.max(backWallZ + 1.62, backWallZ + roomD * 0.46)
  );
  const deskW = Math.min(1.32, Math.max(1.06, roomW * 0.24));
  const deskD = 0.64;

  const workstations: AdminWorkstationUnit[] = [];
  if (roomW >= 4.6) {
    workstations.push(
      {
        x: room.minX + roomW * 0.27,
        z: deskZ,
        width: deskW,
        depth: deskD,
        hasGlassCounter: true,
        pcTowerOffsetX: -deskW / 2 + 0.16,
        staffChairZ: deskZ - 0.52,
        visitorChairZ: deskZ + 0.56,
      },
      {
        x: room.minX + roomW * 0.71,
        z: deskZ,
        width: deskW,
        depth: deskD,
        hasGlassCounter: false,
        pcTowerOffsetX: deskW / 2 - 0.16,
        staffChairZ: deskZ - 0.52,
        visitorChairZ: deskZ + 0.56,
      }
    );
  } else {
    workstations.push({
      x: room.centerX + 0.18,
      z: deskZ,
      width: deskW,
      depth: deskD,
      hasGlassCounter: true,
      pcTowerOffsetX: -deskW / 2 + 0.16,
      staffChairZ: deskZ - 0.52,
      visitorChairZ: deskZ + 0.56,
    });
  }

  const lightCentersX =
    roomW >= 4.8
      ? [room.minX + roomW * 0.32, room.minX + roomW * 0.7]
      : [room.centerX];

  return {
    roomIdx: room.roomIdx,
    roomW,
    roomD,
    roomMidZ,
    backWallZ,
    leftWallX,
    cabinets,
    printerX,
    printerZ,
    printerStandW,
    printerStandD,
    workstations,
    lightCentersX,
  };
}
