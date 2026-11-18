import { CampusCollider, InteriorLocationState, WalkableBuildingDef } from '../types/campus';
import { PLAYER_COLLISION_HEIGHT, resolvePlayerCollision } from '../utils/collision';
import { CAMPUS_COLLIDERS } from './campusData';
import {
  getAdminDepartmentRoomName,
  getAdminRoomPlan,
  isAdminOfficeBuilding,
} from './adminOfficeLayout';
import {
  evalPitchedHippedRoofY,
  getBestStaticRoofAt,
  getStaticOverheadCeilingAt,
} from './campusRoofs';
import {
  getLectureHallFloorRise,
  getLectureHallOffsetX,
  getSkybridgeBalconyGaps,
  getSkybridgeOverheadCeilingAt,
  getSkybridgeSupportAt,
  isInsideSkybridgeBalconyGap,
  isLectureHallBuilding,
  isTieredLectureHall,
} from './cZoneLayout';
import {
  evalStadiumRoofY,
  getStadiumOverheadCeilingAt,
  getStadiumRoofAt,
  getStadiumWorldColliders,
  getStairRampY,
  getTierFloorY,
  isInStairAisle,
  resolveStadiumGrandstandMovement,
  STADIUM_CENTER_X,
  STADIUM_CENTER_Z,
  STADIUM_STANDS,
  STAND_FIRST_TIER_Y,
  STAND_FRONT_APRON,
  STAND_TIERS,
  STAND_TIER_DEPTH,
  STAND_TOTAL_DEPTH,
  STAND_TUNNEL_CEILING_Y,
  STAND_TUNNEL_HALF_W,
  TUNNEL_ROOF_HALF_W,
  TUNNEL_ROOF_MAX_D,
} from './stadium';

export const WORLD_FLOOR_H = 4.2;
export const AUDITORIUM_A1_HEIGHT = 5.5;
export const WORLD_PLINTH_H = 0.24;
export const WORLD_CORRIDOR_DEPTH = 2.4;
export const WORLD_STAIR_WIDTH = 3.8;

export function getBuildingTotalHeight(def: WalkableBuildingDef): number {
  return def.id === 'bld-a1' ? AUDITORIUM_A1_HEIGHT : def.floors * WORLD_FLOOR_H;
}

export const LIBRARY_C4_CENTER: [number, number] = [-36.5, 28.2];
export const LIBRARY_C4_RADIUS = 8.4;
export const LIBRARY_C4_FLOOR_H = 3.9;

export const LIBRARY_C4_STAIR = {
  minX: -5.9,
  maxX: -2.4,
  midX: -4.15,
  minZ: -4.4,
  turnZ: -2.8,
  maxZ: 1.0,
} as const;

export const LIBRARY_C4_COLUMNS: readonly [number, number][] = [
  [1.8, -2.8],
  [1.8, 2.8],
  [-1.4, -3.5],
  [-1.4, 3.5],
];

export const LIBRARY_C4_MANAGER_ROOM = {
  cx: -3.8,
  cz: 3.7,
  width: 3.0,
  depth: 3.0,
  wallH: 3.3,
  doorHalfZ: 0.9,
} as const;

export interface LibraryC4ReadingTableDef {
  x: number;
  z: number;
  length: number;
  width: number;
  rotY: number;
}

export const LIBRARY_C4_READING_TABLES: readonly LibraryC4ReadingTableDef[] = [
  { x: 0.0, z: -1.5, length: 1.95, width: 1.02, rotY: 0 },
  { x: 0.0, z: 1.5, length: 1.95, width: 1.02, rotY: 0 },
  { x: 3.4, z: -1.6, length: 1.95, width: 1.02, rotY: 0 },
  { x: 3.4, z: 1.6, length: 1.95, width: 1.02, rotY: 0 },
  { x: 2.1, z: -4.5, length: 1.9, width: 1.0, rotY: 0 },
  { x: 2.1, z: 4.5, length: 1.9, width: 1.0, rotY: 0 },
];

export interface LibraryC4WindowSeatSpec {
  floorIdx: number;
  seatIdx: number;
  ang: number;
  counterX: number;
  counterZ: number;
  seatX: number;
  seatZ: number;
  yFloor: number;
}

export const LIBRARY_C4_WINDOW_SEAT_DEGS: readonly number[] = [
  -52, -37, -22, -7, 7, 22, 37, 52,
];

export function getLibraryC4WindowSeats(): LibraryC4WindowSeatSpec[] {
  const out: LibraryC4WindowSeatSpec[] = [];
  const counterR = LIBRARY_C4_RADIUS - 0.56;
  const seatR = LIBRARY_C4_RADIUS - 1.2;
  [1, 2].forEach((floorIdx) => {
    const yFloor = WORLD_PLINTH_H + floorIdx * LIBRARY_C4_FLOOR_H;
    LIBRARY_C4_WINDOW_SEAT_DEGS.forEach((deg, seatIdx) => {
      const ang = Math.PI / 2 + (deg * Math.PI) / 180;
      const sinA = Math.sin(ang);
      const cosA = Math.cos(ang);
      out.push({
        floorIdx,
        seatIdx,
        ang,
        counterX: sinA * counterR,
        counterZ: cosA * counterR,
        seatX: sinA * seatR,
        seatZ: cosA * seatR,
        yFloor,
      });
    });
  });
  return out;
}

export interface LibraryC4ShelfSlotSpec {
  x: number;
  y: number;
  z: number;
  yaw: number;
  floorIdx: number;
  slotIdx: number;
}

export function getLibraryC4ShelfSlots(): LibraryC4ShelfSlotSpec[] {
  const slots: LibraryC4ShelfSlotSpec[] = [];
  const shelfR = LIBRARY_C4_RADIUS - 0.86;
  const totalPerFloor = 18;

  for (let fIdx = 0; fIdx < 3; fIdx++) {
    const yF = WORLD_PLINTH_H + fIdx * LIBRARY_C4_FLOOR_H;
    for (let i = 0; i < totalPerFloor; i++) {
      const ang = (i / totalPerFloor) * Math.PI * 2;
      const rx = Math.sin(ang) * shelfR;
      const rz = Math.cos(ang) * shelfR;

      // Skip Ground Floor East Doorway (+X, z near 0)
      if (fIdx === 0 && rx > LIBRARY_C4_RADIUS - 2.6 && Math.abs(rz) < 2.7) continue;
      // On Floors 2 & 3, keep the entire East / NE / SE glass wall clear for Panoramic Sightseeing & Reading Lounge!
      if (fIdx > 0 && ang >= Math.PI * 0.16 && ang <= Math.PI * 0.84) continue;
      // Skip Manager / Group Study Room on West-South quadrant
      if (rx < -1.8 && rz > 1.8 && rz < 6.5) continue;
      // Skip Grand Switchback Stairwell bay on West-North quadrant
      if (rx < -1.8 && rz > -5.5 && rz < 1.8) continue;

      slots.push({ x: rx, y: yF, z: rz, yaw: ang, floorIdx: fIdx, slotIdx: i });
    }
  }
  return slots;
}

export const WALKABLE_BUILDINGS: WalkableBuildingDef[] = [
  // ================= KHU A (Đông Nam — đồng bộ bản đồ vệ tinh & ảnh thực tế A1–A9) =================
  {
    id: 'bld-a1',
    code: 'A1',
    name: 'Hội trường A1 — Khu A',
    sublabel: 'HỘI TRƯỜNG LỚN',
    center: [56.5, 92.2],
    width: 14.4,
    depth: 19.2,
    floors: 1,
    rotationY: 0,
    style: 'white_modern',
    interiorType: 'hall',
    roomPrefix: 'A1',
    stairSide: 'none',
    roofType: 'hipped',
    hasFrontPortico: false,
    signSides: ['back'],
    boardSubject: 'HỘI TRƯỜNG LỚN A1 · TRƯỜNG ĐẠI HỌC HẢI PHÒNG',
    boardLines: [
      'Lịch sử & Sứ mạng Trường Đại học Hải Phòng (1959 – 2026)',
      '1. Đào tạo nguồn nhân lực chất lượng cao vùng Duyên hải Bắc Bộ',
      '2. Không gian Hội trường lớn A1 phục vụ lễ khai giảng, hội thảo & sinh viên',
      '3. Đẩy mạnh chuyển đổi số tại khuôn viên 171 Phan Đăng Lưu',
    ],
  },
  {
    id: 'bld-a2',
    code: 'A2',
    name: 'Nhà A2 — Văn phòng Tiếp nhận & Giấy tờ SV',
    sublabel: 'MỘT CỬA · SV',
    center: [42.2, 107.6],
    width: 13.6,
    depth: 6.2,
    floors: 2,
    rotationY: Math.PI,
    style: 'cream_terracotta',
    interiorType: 'admin',
    roomPrefix: 'A2',
    stairSide: 'right',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'NHÀ A2 · BỘ PHẬN MỘT CỬA & XIN GIẤY TỜ SINH VIÊN',
    boardLines: [
      'Hướng dẫn Thủ tục Hành chính & Xin giấy tờ Sinh viên ĐHHP',
      '• Cấp Giấy xác nhận sinh viên, Giấy vay vốn & Ưu đãi giáo dục',
      '• Tiếp nhận hồ sơ chế độ chính sách, học bổng & rèn luyện',
    ],
  },
  {
    id: 'bld-a3',
    code: 'A3',
    name: 'Nhà A3 — Khu A',
    center: [36.8, 89.0],
    width: 23.2,
    depth: 7.4,
    floors: 2,
    rotationY: Math.PI / 2,
    style: 'white_modern',
    interiorType: 'classroom',
    roomPrefix: 'A3',
    stairSide: 'right',
    roofType: 'hipped',
    hasFrontPortico: true,
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG A3 · KHOA TÂM LÝ – GIÁO DỤC',
    boardLines: [
      'Học phần: Tâm lý học lứa tuổi & Tâm lý học sư phạm',
      '• Đặc điểm phát triển nhận thức học sinh – sinh viên',
      '• Thực hành kỹ năng tham vấn học đường',
    ],
  },
  {
    id: 'bld-a5',
    code: 'A5',
    name: 'Nhà A5 — Văn phòng Tài vụ & Quản trị',
    sublabel: 'TÀI VỤ',
    center: [76.2, 99.6],
    width: 9.2,
    depth: 7.8,
    floors: 2,
    rotationY: -Math.PI / 2,
    style: 'cream_terracotta',
    interiorType: 'admin',
    roomPrefix: 'A5',
    stairSide: 'right',
    roofType: 'hipped',
    signSides: ['front', 'left'],
    boardSubject: 'NHÀ A5 · PHÒNG KẾ HOẠCH – TÀI CHÍNH & QUẢN TRỊ',
    boardLines: [
      'Hướng dẫn Thu học phí, Hóa đơn & Chi trả Học bổng SV',
      '• Xác nhận hoàn thành học phí & Cấp biên lai điện tử',
      '• Giải quyết chế độ miễn giảm học phí & Quản trị thiết bị',
    ],
  },
  {
    id: 'bld-a6',
    code: 'A6',
    name: 'Nhà A6 — Văn phòng Đào tạo & Học vụ',
    sublabel: 'PHÒNG ĐÀO TẠO',
    center: [77.2, 82.0],
    width: 18.6,
    depth: 6.8,
    floors: 2,
    rotationY: -Math.PI / 2,
    style: 'cream_terracotta',
    interiorType: 'admin',
    roomPrefix: 'A6',
    stairSide: 'right',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'NHÀ A6 · PHÒNG ĐÀO TẠO, KHẢO THÍ & CẤP BẢNG ĐIỂM',
    boardLines: [
      'Hướng dẫn Thủ tục Học vụ, Cấp Bảng điểm & Chứng chỉ SV',
      '• Cấp bảng điểm học kỳ, chứng nhận kết quả học tập & tốt nghiệp',
      '• Hỗ trợ đăng ký tín chỉ, phúc khảo bài thi & chuẩn đầu ra',
    ],
  },
  {
    id: 'bld-a7',
    code: 'A7',
    name: 'Nhà A7 — Khu A (4 tầng)',
    center: [58.0, 73.8],
    width: 19.6,
    depth: 7.4,
    floors: 4,
    rotationY: 0,
    style: 'white_modern',
    interiorType: 'classroom',
    roomPrefix: 'A7',
    stairSide: 'right',
    roofType: 'hipped',
    hasFrontPortico: true,
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG A7 · KHOA NGỮ VĂN & KHXH',
    boardLines: [
      'Văn học Việt Nam hiện đại & Văn hóa vùng Duyên hải Bắc Bộ',
      '• Thi pháp không gian văn hóa thành phố Cảng',
      '• Thực hành viết chuyên luận nghiên cứu',
    ],
  },
  {
    id: 'bld-a8',
    code: 'A8',
    name: 'Nhà A8 — Khu Hiệu bộ & Hành chính Khu A',
    sublabel: 'KHU HIỆU BỘ',
    center: [38.8, 66.0],
    width: 10.6,
    depth: 10.8,
    floors: 2,
    rotationY: 0,
    style: 'white_modern',
    interiorType: 'admin',
    roomPrefix: 'A8',
    stairSide: 'right',
    roofType: 'hipped',
    signSides: ['back', 'left'],
    boardSubject: 'NHÀ A8 · HÀNH CHÍNH TỔNG HỢP & TIẾP ĐÓN ĐHHP',
    boardLines: [
      'Công tác Hành chính – Tổ chức & Hợp tác Đối ngoại ĐHHP',
      '• Hỗ trợ thủ tục hành chính một cửa cho sinh viên',
      '• Phòng họp chuyên đề & Kết nối doanh nghiệp Hải Phòng',
    ],
  },
  {
    id: 'bld-a9',
    code: 'A9',
    name: 'Nhà A9 — Khu A',
    center: [58.0, 63.4],
    width: 19.2,
    depth: 6.8,
    floors: 2,
    rotationY: Math.PI,
    style: 'cream_terracotta',
    interiorType: 'classroom',
    roomPrefix: 'A9',
    stairSide: 'right',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG A9 · KHOA LỊCH SỬ – ĐỊA LÝ',
    boardLines: [
      'Địa lý Kinh tế – Xã hội vùng Đồng bằng Sông Hồng',
      '• Vai trò cảng cửa ngõ quốc tế Hải Phòng',
      '• Bản đồ chuyên đề & Hệ thống thông tin địa lý (GIS)',
    ],
  },

  // ================= KHU B (Trung tâm Đông — đồng bộ ảnh drone image_c22f1ebe.png) =================
  {
    id: 'bld-b4',
    code: 'B4',
    name: 'Nhà B4 — Khu B (Cánh Tây)',
    center: [-8.6, 98.5],
    width: 18.6,
    depth: 7.4,
    floors: 2,
    rotationY: Math.PI / 2,
    style: 'cream_terracotta',
    interiorType: 'classroom',
    roomPrefix: 'B4',
    stairSide: 'right',
    roofType: 'hipped',
    signSides: ['front', 'back', 'left'],
    boardSubject: 'GIẢNG ĐƯỜNG B4 · KHOA GIÁO DỤC TIỂU HỌC',
    boardLines: [
      'Phương pháp dạy học Tiếng Việt & Toán ở Tiểu học',
      '• Thiết kế bài giảng tương tác lấy học sinh làm trung tâm',
      '• Thực hành soạn giáo án STEM Tiểu học',
    ],
  },
  {
    id: 'bld-b5',
    code: 'B5',
    name: 'Nhà B5 — Khu B (4 tầng Trắng · Vách kính)',
    center: [7.0, 93.4],
    width: 16.8,
    depth: 8.6,
    floors: 4,
    rotationY: 0,
    style: 'white_modern',
    interiorType: 'classroom',
    roomPrefix: 'B5',
    stairSide: 'center',
    roofType: 'flat_pergola',
    hasFrontPortico: true,
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG B5 · KHOA KHOA HỌC TỰ NHIÊN',
    boardLines: [
      'Vật lý Đại cương & Phương pháp thí nghiệm phổ thông',
      '• Cơ học – Điện từ học – Quang học sóng',
      '• Hướng dẫn thực tập sư phạm tại khu B',
    ],
  },
  {
    id: 'bld-b3',
    code: 'B3',
    name: 'Nhà B3 — Khu B (Cánh Đông)',
    center: [22.9, 98.5],
    width: 18.6,
    depth: 7.6,
    floors: 3,
    rotationY: -Math.PI / 2,
    style: 'warm_terracotta',
    interiorType: 'classroom',
    roomPrefix: 'B3',
    stairSide: 'center',
    roofType: 'hipped',
    signSides: ['front', 'back', 'left'],
    boardSubject: 'GIẢNG ĐƯỜNG B3 · KHOA GIÁO DỤC MẦM NON',
    boardLines: [
      'Tổ chức hoạt động âm nhạc & tạo hình cho trẻ mầm non',
      '• Xây dựng môi trường giáo dục thân thiện, an toàn',
      '• Thực hành kỹ năng sư phạm chuẩn đầu ra',
    ],
  },
  {
    id: 'bld-b7',
    code: 'B7',
    name: 'Nhà B7 — Khu B (2 tầng mái đỏ)',
    center: [7.0, 77.6],
    width: 26.0,
    depth: 8.4,
    floors: 2,
    rotationY: Math.PI,
    style: 'white_modern',
    interiorType: 'classroom',
    roomPrefix: 'B7',
    stairSide: 'center',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG B7 · KHOA GD TIỂU HỌC & MẦM NON',
    boardLines: [
      'Kỹ năng mềm & Giao tiếp sư phạm hiện đại',
      '• Thuyết trình nhóm, làm việc cộng tác',
      '• Ứng dụng công nghệ thông tin trong giảng dạy',
    ],
  },
  {
    id: 'bld-cangtin-b8',
    code: 'B8',
    name: 'Căng tin B8 (Đối diện C4)',
    sublabel: 'CĂNG TIN',
    center: [-8.4, 44.5],
    width: 11.4,
    depth: 7.0,
    floors: 1,
    rotationY: -Math.PI / 2,
    style: 'white_modern',
    interiorType: 'canteen',
    roomPrefix: 'CT.B8',
    stairSide: 'none',
    roofType: 'canteen_pitched',
    hasFrontPortico: true,
    signSides: ['front', 'left', 'right'],
    boardSubject: 'THỰC ĐƠN CĂNG TIN B8 · ĐHHP',
    boardLines: [
      '• Cơm suất sinh viên · Bún chả · Bánh mì pate Hải Phòng',
      '• Trà đá · Cà phê sữa · Nước cam tươi · Sinh tố',
      '• Không gian tầng 1 thoáng mát phục vụ cả ngày',
    ],
  },
  {
    id: 'bld-b8',
    code: 'B8',
    name: 'Nhà B8 — Đoàn TN & Hội Sinh viên',
    sublabel: 'HỘI SV',
    center: [1.9, 46.2],
    width: 10.6,
    depth: 6.8,
    floors: 1,
    rotationY: Math.PI / 2,
    style: 'white_modern',
    interiorType: 'admin',
    roomPrefix: 'B8',
    stairSide: 'none',
    roofType: 'hipped',
    hasFrontPortico: true,
    signSides: ['front', 'back'],
    boardSubject: 'ĐOÀN THANH NIÊN – HỘI SINH VIÊN ĐHHP',
    boardLines: [
      'Tuổi trẻ Trường ĐH Hải Phòng: Đoàn kết · Tiên phong · Bản lĩnh · Sáng tạo',
      '• Văn phòng Đoàn TNCS Hồ Chí Minh & Hội Sinh viên ĐHHP',
      '• Ngày Chủ Nhật Xanh · Mùa hè xanh · Tiếp sức mùa thi & các CLB',
    ],
  },
  {
    id: 'bld-b9',
    code: 'B9',
    name: 'Nhà B9 — Giảng đường B9 (1 tầng)',
    center: [0.4, 31.4],
    width: 9.4,
    depth: 9.8,
    floors: 1,
    rotationY: Math.PI / 2,
    style: 'white_modern',
    interiorType: 'classroom',
    roomPrefix: 'B9',
    stairSide: 'none',
    roofType: 'hipped',
    hasFrontPortico: true,
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG B9 · GIẢNG ĐƯỜNG BẬC THANG',
    boardLines: [
      '• Giảng đường 1 tầng bậc thang trang bị máy chiếu, màn chiếu & bục giảng',
      '• Không gian học tập chuyên đề ngay cạnh Văn phòng Đoàn Thanh niên B8',
    ],
  },
  {
    id: 'bld-b10-n',
    code: 'B10',
    name: 'Nhà B10 (Cánh Bắc · 4 tầng)',
    center: [15.4, 25.8],
    width: 9.4,
    depth: 7.0,
    floors: 4,
    rotationY: 0,
    style: 'cream_terracotta',
    interiorType: 'classroom',
    roomPrefix: 'B10N',
    stairSide: 'none',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG B10 · KHỐI PHÒNG HỌC 4 TẦNG',
    boardLines: [
      'Xã hội học & Công tác Xã hội Cộng đồng',
      '• Cụm giảng đường mái ngói đỏ nối liền 3 cánh quanh sân B10',
      '• Thực hành dự án phục vụ cộng đồng sinh viên ĐHHP',
    ],
  },
  {
    id: 'bld-b10-diag',
    code: 'B10',
    name: 'Nhà B10 (Cánh Chéo · 4 tầng)',
    center: [21.6, 31.4],
    width: 8.4,
    depth: 7.0,
    floors: 4,
    rotationY: -0.785,
    style: 'cream_terracotta',
    interiorType: 'classroom',
    roomPrefix: 'B10',
    stairSide: 'right',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG B10 · KHỐI PHÒNG HỌC 4 TẦNG',
    boardLines: [
      'Xã hội học & Công tác Xã hội Cộng đồng',
      '• Phương pháp điều tra xã hội học định lượng',
      '• Thực hành dự án phục vụ cộng đồng sinh viên ĐHHP',
    ],
  },
  {
    id: 'bld-b10-e',
    code: 'B10',
    name: 'Nhà B10 (Cánh Đông · 4 tầng)',
    center: [23.6, 46.2],
    width: 19.6,
    depth: 7.0,
    floors: 4,
    rotationY: -Math.PI / 2,
    style: 'cream_terracotta',
    interiorType: 'classroom',
    roomPrefix: 'B10',
    stairSide: 'center',
    roofType: 'hipped',
    hasFrontPortico: true,
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG B10 · KHỐI PHÒNG HỌC 4 TẦNG',
    boardLines: [
      'Xã hội học & Công tác Xã hội Cộng đồng',
      '• Phương pháp điều tra xã hội học định lượng',
      '• Thực hành dự án phục vụ cộng đồng sinh viên ĐHHP',
    ],
  },

  // ================= KHU C (Tây — C1 4 tầng đỏ-kem, C2 3 tầng trắng mái bằng theo ảnh thực tế) =================
  {
    id: 'bld-c1',
    code: 'C1',
    name: 'Nhà C1 — Khu C (Cánh Tây · 4 tầng)',
    center: [-56.8, 86.2],
    width: 13.6,
    depth: 10.0,
    floors: 4,
    rotationY: Math.PI / 2,
    style: 'b_red_band',
    interiorType: 'classroom',
    roomPrefix: 'C1',
    stairSide: 'center',
    roofType: 'hipped',
    hasFrontPortico: true,
    signSides: ['front', 'left', 'right'],
    boardSubject: 'GIẢNG ĐƯỜNG C1 · KHOA TOÁN & KHTN',
    boardLines: [
      'Giải tích hàm nhiều biến & Đại số tuyến tính',
      '• Tích phân bội, phương trình vi phân cấp 2',
      '• Xác suất thống kê & Mô hình hóa toán học',
    ],
  },
  {
    id: 'bld-c2',
    code: 'C2',
    name: 'Nhà C2 — Khu C (3 tầng trắng mái bằng)',
    center: [-48.2, 103.6],
    width: 14.8,
    depth: 8.6,
    floors: 3,
    rotationY: Math.PI - 0.22,
    style: 'white_modern',
    interiorType: 'classroom',
    roomPrefix: 'C2',
    stairSide: 'center',
    roofType: 'flat_slate',
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG C2 · THỰC HÀNH KHTN',
    boardLines: [
      'Toán rời rạc & Thuật toán ứng dụng',
      '• Lý thuyết đồ thị, cây khung nhỏ nhất',
      '• Ôn tập chuẩn bị thi Olympic Toán sinh viên',
    ],
  },
  {
    id: 'bld-c3',
    code: 'C3',
    name: 'Nhà C3 — Khoa CNTT (4 tầng)',
    sublabel: 'KHOA CNTT',
    center: [-61.5, 54.0],
    width: 19.6,
    depth: 10.4,
    floors: 4,
    rotationY: Math.PI / 2,
    style: 'c3_pink',
    interiorType: 'classroom',
    roomPrefix: 'C3',
    stairSide: 'center',
    roofType: 'flat_slate',
    hasFrontPortico: true,
    signSides: ['front', 'left', 'right'],
    boardSubject: 'KHOA CÔNG NGHỆ THÔNG TIN · NHÀ C3 (FIT)',
    boardLines: [
      'Cấu trúc dữ liệu, Giải thuật & Lập trình Web 3D',
      '• React + TypeScript + WebGL / Three.js Architecture',
      '• Trí tuệ nhân tạo & Học máy ứng dụng (AI/ML)',
    ],
  },
  {
    id: 'bld-cangtin-c',
    code: 'CĂNG TIN',
    name: 'Căng tin Khu C (Giữa C3 & C5)',
    sublabel: 'KHU C',
    center: [-64.5, 31.8],
    width: 10.2,
    depth: 7.0,
    floors: 1,
    rotationY: Math.PI / 2,
    style: 'white_modern',
    interiorType: 'canteen',
    roomPrefix: 'CT.C',
    stairSide: 'none',
    roofType: 'canteen_pitched',
    hasFrontPortico: true,
    signSides: ['front', 'left', 'right'],
    boardSubject: 'CĂNG TIN KHU C · PHỤC VỤ SINH VIÊN C3–C4–C5',
    boardLines: [
      '• Trà chanh · Trà đào cam sả · Cà phê máy · Nước ép',
      '• Bánh mì que Hải Phòng · Đồ ăn sáng · Cơm văn phòng',
      '• Vị trí thuận tiện ngay cạnh Thư viện C4 & Hành lang cầu C3–C5',
    ],
  },
  {
    id: 'bld-c5',
    code: 'C5',
    name: 'Nhà C5 — Khoa Kế toán - Tài chính (5 tầng)',
    sublabel: 'KẾ TOÁN - TC',
    center: [-62.4, 7.0],
    width: 25.0,
    depth: 9.4,
    floors: 5,
    rotationY: Math.PI / 2,
    style: 'cream_terracotta',
    interiorType: 'classroom',
    roomPrefix: 'C5',
    stairSide: 'center',
    roofType: 'hipped',
    hasFrontPortico: false,
    signSides: ['front', 'left', 'right'],
    boardSubject: 'KHOA KẾ TOÁN - TÀI CHÍNH · NHÀ C5',
    boardLines: [
      'Nguyên lý Kế toán, Kế toán Tài chính & Kiểm toán',
      '• Tài chính Doanh nghiệp · Thuế · Phân tích Báo cáo Tài chính',
      '• Thực hành Nghiệp vụ Kế toán máy & Chuẩn mực VAS/IFRS',
    ],
  },
  {
    id: 'bld-c9',
    code: 'C9',
    name: 'Nhà C9 — Giảng đường Khu C (2 tầng)',
    center: [-50.0, -0.4],
    width: 9.4,
    depth: 10.8,
    floors: 2,
    rotationY: 0,
    style: 'white_modern',
    interiorType: 'classroom',
    roomPrefix: 'C9',
    stairSide: 'none',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG C9 · BẬC THANG & CHUYÊN ĐỀ',
    boardLines: [
      '• Tầng 1: Giảng đường bậc thang trang bị máy chiếu & bục giảng',
      '• Tầng 2: Kết nối trực tiếp qua hành lang cầu sang C5, C8, C6 & C3',
    ],
  },
  {
    id: 'bld-c8',
    code: 'C8',
    name: 'Nhà C8 — Giảng đường Khu C (2 tầng)',
    center: [-38.7, -0.4],
    width: 9.4,
    depth: 10.8,
    floors: 2,
    rotationY: 0,
    style: 'white_modern',
    interiorType: 'classroom',
    roomPrefix: 'C8',
    stairSide: 'none',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG C8 · BẬC THANG & THỰC HÀNH',
    boardLines: [
      '• Tầng 1: Giảng đường bậc thang trang bị máy chiếu & bục giảng',
      '• Tầng 2: Không gian học tập kết nối hành lang cầu C5–C9–C8–C6',
    ],
  },
  {
    id: 'bld-c6',
    code: 'C6',
    name: 'Nhà C6 — Khoa Điện-Cơ & Xây dựng (4 tầng)',
    center: [-28.2, 2.0],
    width: 29.0,
    depth: 7.4,
    floors: 4,
    rotationY: -Math.PI / 2,
    style: 'cream_terracotta',
    interiorType: 'classroom',
    roomPrefix: 'C6',
    stairSide: 'center',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG C6 · KHOA ĐIỆN–CƠ & XÂY DỰNG',
    boardLines: [
      'Sức bền vật liệu, Kết cấu bê tông cốt thép & Tự động hóa',
      '• Thiết kế CAD/BIM công trình dân dụng & công nghiệp',
      '• Hệ thống điều khiển PLC & Mạch điện công suất',
    ],
  },
  {
    id: 'bld-c7-n',
    code: 'C7',
    name: 'Nhà C7 — Khoa Kinh tế & QTKD (4 tầng)',
    center: [-39.5, -23.9],
    width: 25.6,
    depth: 10.0,
    floors: 4,
    rotationY: 0,
    style: 'white_modern',
    interiorType: 'classroom',
    roomPrefix: 'C7',
    stairSide: 'center',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG C7 · KHOA KINH TẾ & KẾ TOÁN',
    boardLines: [
      'Kinh tế vĩ mô, Quản trị Logistics & Tài chính doanh nghiệp',
      '• Chuỗi cung ứng cảng biển và thương mại quốc tế',
      '• Thực hành Kế toán máy & Phân tích báo cáo tài chính',
    ],
  },
  {
    id: 'bld-c7-w',
    code: 'C7',
    name: 'Nhà C7 (Cánh Tây · 4 tầng)',
    center: [-59.8, -16.8],
    width: 11.0,
    depth: 8.6,
    floors: 4,
    rotationY: 0.48,
    style: 'white_modern',
    interiorType: 'classroom',
    roomPrefix: 'C7',
    stairSide: 'right',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG C7 · KHOA KINH TẾ & KẾ TOÁN',
    boardLines: [
      'Kinh tế vĩ mô, Quản trị Logistics & Tài chính doanh nghiệp',
      '• Chuỗi cung ứng cảng biển và thương mại quốc tế',
    ],
  },

  // ================= TRUNG TÂM GDQP - AN NINH (đồng bộ vệ tinh mới image_72bc5600.png & drone image_2a5507e2) =================
  {
    id: 'bld-gdqp-gd',
    code: 'GIẢNG ĐƯỜNG',
    name: 'Giảng đường Trung tâm GDQP&AN (3 tầng)',
    sublabel: 'GDQP & AN · ĐHHP',
    center: [94.5, -24.0],
    width: 14.0,
    depth: 8.6,
    floors: 3,
    rotationY: -Math.PI / 2,
    style: 'gdqp_gold',
    interiorType: 'classroom',
    roomPrefix: 'GĐ.QP',
    stairSide: 'center',
    roofType: 'hipped',
    hasFrontPortico: true,
    hasGdqpEmblem: true,
    hasBanners: true,
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG TRUNG TÂM GDQP&AN · ĐHHP',
    boardLines: [
      'Học phần 1–4: Đường lối QP&AN, Quân sự chung & Kỹ thuật chiến đấu',
      '• Giảng đường bậc thang gỗ 3 tầng · Trang bị bảng xanh & trình chiếu',
      '• Tác phong nghiêm túc – Kỷ luật tự giác – Tinh thần đồng đội',
    ],
  },
  {
    id: 'bld-gdqp-gd-n',
    code: 'GIẢNG ĐƯỜNG',
    name: 'Giảng đường GDQP&AN (Cánh Bắc)',
    center: [85.0, -37.2],
    width: 9.6,
    depth: 5.8,
    floors: 3,
    rotationY: -0.72,
    style: 'gdqp_gold',
    interiorType: 'classroom',
    roomPrefix: 'GĐ.QP',
    stairSide: 'right',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG GDQP&AN · CÁNH BẮC',
    boardLines: [
      'Phòng học chuyên đề Quốc phòng – An ninh',
    ],
  },
  {
    id: 'bld-gdqp-gd-s',
    code: 'GIẢNG ĐƯỜNG',
    name: 'Giảng đường GDQP&AN (Cánh Nam)',
    center: [85.0, -10.8],
    width: 9.6,
    depth: 5.8,
    floors: 3,
    rotationY: -(Math.PI - 0.72),
    style: 'gdqp_gold',
    interiorType: 'classroom',
    roomPrefix: 'GĐ.QP',
    stairSide: 'right',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'GIẢNG ĐƯỜNG GDQP&AN · CÁNH NAM',
    boardLines: [
      'Phòng học chuyên đề Quốc phòng – An ninh',
    ],
  },
  {
    id: 'bld-gdqp-g1',
    code: 'G1',
    name: 'Nhà G1 — Cánh Bắc Sân Điều lệnh GDQP',
    sublabel: 'GDQP & AN',
    center: [58.0, -47.2],
    width: 13.6,
    depth: 7.0,
    floors: 1,
    rotationY: 0,
    style: 'gdqp_gold',
    interiorType: 'classroom',
    roomPrefix: 'G1',
    stairSide: 'none',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'PHÒNG HỌC CHUYÊN ĐỀ G1 · TRUNG TÂM GDQP&AN',
    boardLines: [
      'Huấn luyện đội ngũ từng người không có súng & điều lệnh đội ngũ',
      '• Kết nối trực tiếp ra Sân điều lệnh & Kỳ đài',
    ],
  },
  {
    id: 'bld-gdqp-g2',
    code: 'G2',
    name: 'Nhà G2 — Cánh Nam Sân Điều lệnh GDQP',
    sublabel: 'GDQP & AN',
    center: [58.0, -7.0],
    width: 13.6,
    depth: 6.8,
    floors: 1,
    rotationY: Math.PI,
    style: 'gdqp_gold',
    interiorType: 'classroom',
    roomPrefix: 'G2',
    stairSide: 'none',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'PHÒNG HỌC CHUYÊN ĐỀ G2 · TRUNG TÂM GDQP&AN',
    boardLines: [
      'Phòng học lý thuyết QP&AN & tập huấn quân sự',
      '• Bao quanh sân điều lệnh chính Trung tâm GDQP-AN',
    ],
  },
  {
    id: 'bld-gdqp-hoitruong',
    code: 'HỘI TRƯỜNG',
    name: 'Hội trường Lớn — Trung tâm GDQP&AN',
    sublabel: 'GDQP & AN',
    center: [83.5, -53.0],
    width: 14.8,
    depth: 8.4,
    floors: 2,
    rotationY: 0,
    style: 'cream_terracotta',
    interiorType: 'hall',
    roomPrefix: 'HT.QP',
    stairSide: 'right',
    roofType: 'hipped',
    hasFrontPortico: true,
    signSides: ['front', 'back'],
    boardSubject: 'HỘI TRƯỜNG TRUNG TÂM GDQP&AN · ĐHHP',
    boardLines: [
      'Lễ khai giảng, bế giảng khóa học GDQP&AN sinh viên ĐHHP',
      '• Sinh hoạt chính trị, giáo dục truyền thống & văn nghệ quân đội',
    ],
  },
  {
    id: 'bld-gdqp-ktxb',
    code: 'KTX B',
    name: 'Ký túc xá B — GDQP (4 tầng)',
    sublabel: '4 TẦNG · NỘI TRÚ',
    center: [50.2, -63.0],
    width: 18.0,
    depth: 7.2,
    floors: 4,
    rotationY: -Math.PI / 2,
    style: 'gdqp_gold',
    interiorType: 'dorm',
    roomPrefix: 'KTX.B',
    stairSide: 'center',
    roofType: 'hipped',
    hasFrontPortico: true,
    hasBanners: true,
    signSides: ['front', 'back'],
    boardSubject: 'KÝ TÚC XÁ B (4 TẦNG) · KHU NỘI TRÚ GDQP',
    boardLines: [
      'Nội quy phòng ở nội trú · Chăn màn gấp vuông góc quân đội',
      '• Giờ báo thức: 05:30 · Tắt đèn nghỉ ngơi: 22:00',
    ],
  },
  {
    id: 'bld-gdqp-ktxa',
    code: 'KTX A',
    name: 'Ký túc xá A — GDQP (4 tầng)',
    sublabel: '4 TẦNG · NỘI TRÚ',
    center: [67.5, -66.5],
    width: 19.0,
    depth: 7.2,
    floors: 4,
    rotationY: -Math.PI / 2,
    style: 'gdqp_gold',
    interiorType: 'dorm',
    roomPrefix: 'KTX.A',
    stairSide: 'center',
    roofType: 'hipped',
    hasFrontPortico: true,
    hasBanners: true,
    signSides: ['front', 'back'],
    boardSubject: 'KÝ TÚC XÁ A (4 TẦNG) · KHU NỘI TRÚ GDQP',
    boardLines: [
      'Phòng ở sinh viên khóa học GDQP&AN · Sạch đẹp – Ngăn nắp',
      '• Tủ cá nhân, giường tầng và bàn học chung các tầng 1–4',
    ],
  },
  {
    id: 'bld-gdqp-nhaan',
    code: 'NHÀ ĂN 2 TẦNG',
    name: 'Nhà ăn Sinh viên 2 tầng — GDQP',
    sublabel: 'PHÒNG ĂN GDQP',
    center: [52.5, -80.4],
    width: 13.0,
    depth: 6.6,
    floors: 2,
    rotationY: 0,
    style: 'gdqp_gold',
    interiorType: 'canteen',
    roomPrefix: 'NA.QP',
    stairSide: 'right',
    roofType: 'hipped',
    hasFrontPortico: true,
    signSides: ['front', 'back'],
    boardSubject: 'NHÀ ĂN 2 TẦNG · TRUNG TÂM GDQP&AN',
    boardLines: [
      '• Tầng 1 & Tầng 2 phục vụ ăn uống tập trung 3 bữa/ngày',
      '• Khẩu phần ăn tiêu chuẩn – Vệ sinh an toàn thực phẩm',
    ],
  },

  // ================= KHU THỂ THAO & KTX K1-K4 =================
  {
    id: 'bld-tt-thkt',
    code: 'TT.THKT',
    name: 'Trung tâm Thực hành Kỹ thuật',
    center: [-54.4, -74.0],
    width: 14.6,
    depth: 9.2,
    floors: 2,
    rotationY: 0,
    style: 'cream_terracotta',
    interiorType: 'classroom',
    roomPrefix: 'THKT',
    stairSide: 'right',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'TRUNG TÂM THỰC HÀNH KỸ THUẬT (TT.THKT)',
    boardLines: [
      'Thực hành Cơ khí chính xác, Điện tử công nghiệp & Tự động hóa',
      '• Tuân thủ quy trình an toàn xưởng thực hành',
    ],
  },
  {
    id: 'bld-tt-thkt-w',
    code: 'TT.THKT',
    name: 'Trung tâm Thực hành Kỹ thuật (Cánh Tây)',
    center: [-67.6, -68.5],
    width: 12.4,
    depth: 8.4,
    floors: 2,
    rotationY: Math.PI / 2,
    style: 'cream_terracotta',
    interiorType: 'classroom',
    roomPrefix: 'THKT',
    stairSide: 'right',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'XƯỞNG CƠ KHÍ & TỰ ĐỘNG HÓA · TT.THKT',
    boardLines: [
      'Gia công CNC, Lắp ráp mạch điện công nghiệp',
    ],
  },
  {
    id: 'bld-k3',
    code: 'K3',
    name: 'Ký túc xá K3 (6 tầng)',
    sublabel: 'KÝ TÚC XÁ',
    center: [-58.5, -104.0],
    width: 20.5,
    depth: 7.4,
    floors: 6,
    rotationY: -0.72,
    style: 'cream_terracotta',
    interiorType: 'dorm',
    roomPrefix: 'K3',
    stairSide: 'center',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'KÝ TÚC XÁ SINH VIÊN · TÒA K3 (6 TẦNG)',
    boardLines: [
      'Khu nội trú sinh viên K3 · Đầy đủ bàn học, giường tầng & wifi',
      '• Cầu thang bộ tầng 1 – tầng 6 thông thoáng',
    ],
  },
  {
    id: 'bld-k2',
    code: 'K2',
    name: 'Ký túc xá K2 (6 tầng)',
    sublabel: 'KÝ TÚC XÁ',
    center: [-21.5, -104.0],
    width: 20.5,
    depth: 7.4,
    floors: 6,
    rotationY: -0.72,
    style: 'cream_terracotta',
    interiorType: 'dorm',
    roomPrefix: 'K2',
    stairSide: 'center',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'KÝ TÚC XÁ SINH VIÊN · TÒA K2 (6 TẦNG)',
    boardLines: [
      'Khu nội trú sinh viên K2 · Kết nối Nhà ăn SV hai bên',
      '• Tự quản văn minh – Sạch đẹp – An toàn',
    ],
  },
  {
    id: 'bld-k1',
    code: 'K1',
    name: 'Ký túc xá K1 (6 tầng)',
    sublabel: 'KÝ TÚC XÁ',
    center: [15.5, -104.0],
    width: 20.5,
    depth: 7.4,
    floors: 6,
    rotationY: -0.72,
    style: 'cream_terracotta',
    interiorType: 'dorm',
    roomPrefix: 'K1',
    stairSide: 'center',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'KÝ TÚC XÁ SINH VIÊN · TÒA K1 (6 TẦNG)',
    boardLines: [
      'Khu nội trú sinh viên K1 · Hướng nhìn ra Sân vận động ĐHHP',
      '• Giờ tự học yên tĩnh từ 19:30 – 22:30',
    ],
  },
  {
    id: 'bld-nhaan-sv1',
    code: 'NHÀ ĂN SV',
    name: 'Nhà ăn Sinh viên KTX (Tây)',
    center: [-40.0, -104.0],
    width: 11.2,
    depth: 6.8,
    floors: 2,
    rotationY: 0.72,
    style: 'cream_terracotta',
    interiorType: 'canteen',
    roomPrefix: 'NA.SV',
    stairSide: 'right',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'NHÀ ĂN SINH VIÊN KÝ TÚC XÁ · ĐHHP',
    boardLines: [
      '• Phục vụ sinh viên K1–K4 sáng, trưa, tối với mức giá sinh viên',
    ],
  },
  {
    id: 'bld-nhaan-sv2',
    code: 'NHÀ ĂN SV',
    name: 'Nhà ăn Sinh viên KTX (Đông)',
    center: [-3.0, -104.0],
    width: 11.2,
    depth: 6.8,
    floors: 2,
    rotationY: 0.72,
    style: 'cream_terracotta',
    interiorType: 'canteen',
    roomPrefix: 'NA.SV',
    stairSide: 'right',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'NHÀ ĂN SINH VIÊN KÝ TÚC XÁ · ĐHHP',
    boardLines: [
      '• Không gian thoáng mát ngay giữa cụm K2 – K1',
    ],
  },
  {
    id: 'bld-k4',
    code: 'K4',
    name: 'Ký túc xá K4 (5 tầng)',
    sublabel: 'KÝ TÚC XÁ',
    center: [-58.5, -123.0],
    width: 19.0,
    depth: 7.4,
    floors: 5,
    rotationY: -0.72,
    style: 'cream_terracotta',
    interiorType: 'dorm',
    roomPrefix: 'K4',
    stairSide: 'center',
    roofType: 'hipped',
    signSides: ['front', 'back'],
    boardSubject: 'KÝ TÚC XÁ SINH VIÊN · TÒA K4 (5 TẦNG)',
    boardLines: [
      'Khu nội trú sinh viên K4 · Phía Tây Bắc khuôn viên trường',
      '• Sân chơi & không gian cây xanh quanh ký túc xá',
    ],
  },
];

export interface BuildingRoomPartition {
  roomIdx: number;
  minX: number;
  maxX: number;
  centerX: number;
  doorMinX: number;
  doorMaxX: number;
}

export interface BuildingLayoutInfo {
  halfW: number;
  halfD: number;
  corridorZMin: number;
  stairMinX: number;
  stairMaxX: number;
  stairMidX: number;
  stairTurnZ: number;
  rooms: BuildingRoomPartition[];
  floorColliders: CampusCollider[];
  floor1Colliders: CampusCollider[];
}

export const MODEL_CLASSROOM_A1 = {
  podiumMinX: -5.5,
  podiumMaxX: 5.5,
  podiumMinZ: -9.35,
  podiumMaxZ: -6.75,
  podiumHeight: 0.34,
  teacherDeskCenter: [3.2, 0.34, -7.55] as [number, number, number],
  teacherDeskSize: [0.92, 0.68] as [number, number],
  rowZs: [-4.2, -2.25, -0.3, 1.65] as readonly number[],
  colXs: [-2.85, 2.85] as readonly number[],
  deskWidth: 3.36,
  deskDepth: 0.56,
};

export interface CanteenTableSpot {
  x: number;
  z: number;
  length: number;
  col: number;
  row: number;
}

export interface CanteenInteriorMetrics {
  hallMinX: number;
  hallMaxX: number;
  hallMinZ: number;
  hallMaxZ: number;
  counterX: number;
  counterZ: number;
  counterDepth: number;
  counterLength: number;
  vendorX: number;
  vendorZ: number;
  tvX: number;
  tvZ: number;
  doorCenterX: number;
  doorHalfW: number;
  tableLength: number;
  tables: CanteenTableSpot[];
}

export function getCanteenInteriorMetrics(
  def: WalkableBuildingDef
): CanteenInteriorMetrics {
  const halfW = def.width / 2;
  const halfD = def.depth / 2;
  const corridorZMin = halfD - WORLD_CORRIDOR_DEPTH;
  const hasStairs = def.stairSide !== 'none' && def.floors > 1;
  let stairMinX = halfW;
  if (hasStairs && def.stairSide !== 'center') {
    const sw = Math.min(4.0, Math.max(3.3, def.width * 0.42));
    stairMinX = halfW - sw;
  }

  const hallMinX = -halfW + 0.22;
  const hallMaxX = (hasStairs ? stairMinX : halfW) - 0.22;
  const hallMinZ = -halfD + 0.22;
  const hallMaxZ = corridorZMin - 0.18;
  const hallD = hallMaxZ - hallMinZ;
  const hallW = hallMaxX - hallMinX;

  const counterDepth = 0.66;
  const counterX = hallMinX + 1.36;
  const counterZ = (hallMinZ + hallMaxZ) / 2 - 0.12;
  const counterLength = Math.min(3.85, Math.max(2.6, hallD - 0.95));

  const vendorX = hallMinX + 0.56;
  const vendorZ = counterZ - 0.25;

  const doorHalfW = Math.min(1.52, Math.max(1.3, hallW * 0.18));
  const doorCenterX = Math.min(
    hallMaxX - doorHalfW - 0.28,
    Math.max(hallMinX + doorHalfW + 0.35, counterX + 1.25)
  );

  const diningMinX = hallMinX + 2.88;
  const diningMaxX = hallMaxX - 0.14;
  const diningW = Math.max(2.8, diningMaxX - diningMinX);
  const centerAisle = Math.min(1.3, Math.max(1.12, diningW * 0.24));
  const tableLength = Math.min(2.1, Math.max(1.15, (diningW - centerAisle) / 2));

  const col0X = diningMinX + tableLength / 2;
  const col1X = diningMaxX - tableLength / 2;
  const firstRowZ = hallMinZ + 0.56;
  const lastRowZ = hallMaxZ - 0.52;

  const tables: CanteenTableSpot[] = [];
  for (let row = 0; row < 4; row++) {
    const rz = firstRowZ + (row / 3) * (lastRowZ - firstRowZ);
    tables.push({ x: col0X, z: rz, length: tableLength, col: 0, row });
    tables.push({ x: col1X, z: rz, length: tableLength, col: 1, row });
  }

  const tvX = (counterX + col1X) * 0.5 + 0.25;
  const tvZ = -halfD + 0.22;

  return {
    hallMinX,
    hallMaxX,
    hallMinZ,
    hallMaxZ,
    counterX,
    counterZ,
    counterDepth,
    counterLength,
    vendorX,
    vendorZ,
    tvX,
    tvZ,
    doorCenterX,
    doorHalfW,
    tableLength,
    tables,
  };
}

const layoutCache = new Map<string, BuildingLayoutInfo>();

export function getBuildingLayout(def: WalkableBuildingDef): BuildingLayoutInfo {
  const cached = layoutCache.get(def.id);
  if (cached) return cached;

  const halfW = def.width / 2;
  const halfD = def.depth / 2;
  const corridorZMin = halfD - WORLD_CORRIDOR_DEPTH;

  const hasStairs = def.stairSide !== 'none' && def.floors > 1;
  let stairMinX = halfW;
  let stairMaxX = halfW;
  if (hasStairs) {
    if (def.stairSide === 'center') {
      const sw = Math.min(3.6, Math.max(3.2, def.width * 0.22));
      stairMinX = -sw / 2;
      stairMaxX = sw / 2;
    } else {
      const sw = Math.min(3.7, Math.max(3.2, def.width * 0.36));
      stairMinX = halfW - sw;
      stairMaxX = halfW;
    }
  }
  const stairMidX = (stairMinX + stairMaxX) / 2;
  const stairTurnZ = Math.min(-halfD + 1.85, corridorZMin - 1.15);

  // Partition room bays on the -Z wing (open hall for canteen/auditorium, partitioned for classrooms/dorms)
  const roomSpans: [number, number][] = [];
  if (def.id === 'bld-a1') {
    roomSpans.push([-halfW, halfW]);
  } else if (def.interiorType === 'canteen') {
    const availMaxX = hasStairs ? stairMinX : halfW;
    roomSpans.push([-halfW, availMaxX]);
  } else if (def.stairSide === 'center' && hasStairs) {
    const leftLen = stairMinX - -halfW;
    const rightLen = halfW - stairMaxX;
    const leftCount = leftLen >= 8.5 ? 2 : 1;
    const rightCount = rightLen >= 8.5 ? 2 : 1;
    for (let i = 0; i < leftCount; i++) {
      roomSpans.push([
        -halfW + (leftLen * i) / leftCount,
        -halfW + (leftLen * (i + 1)) / leftCount,
      ]);
    }
    for (let i = 0; i < rightCount; i++) {
      roomSpans.push([
        stairMaxX + (rightLen * i) / rightCount,
        stairMaxX + (rightLen * (i + 1)) / rightCount,
      ]);
    }
  } else {
    const availMaxX = hasStairs ? stairMinX : halfW;
    const totalLen = availMaxX - -halfW;
    const isC8OrC9 = isLectureHallBuilding(def.id);
    const count = isC8OrC9 ? 1 : totalLen >= 14.5 ? 3 : totalLen >= 7.6 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      roomSpans.push([
        -halfW + (totalLen * i) / count,
        -halfW + (totalLen * (i + 1)) / count,
      ]);
    }
  }

  const canteenMetrics =
    def.interiorType === 'canteen' ? getCanteenInteriorMetrics(def) : null;

  const rooms: BuildingRoomPartition[] = roomSpans.map(([minX, maxX], roomIdx) => {
    if (canteenMetrics) {
      return {
        roomIdx,
        minX,
        maxX,
        centerX: canteenMetrics.doorCenterX,
        doorMinX: canteenMetrics.doorCenterX - canteenMetrics.doorHalfW,
        doorMaxX: canteenMetrics.doorCenterX + canteenMetrics.doorHalfW,
      };
    }
    if (isLectureHallBuilding(def.id)) {
      // Doorway aligned onto the flat front area between podium (-3.05) and Tier 0 (-1.95)
      const doorCenter = -2.5 + getLectureHallOffsetX(def.id);
      return {
        roomIdx,
        minX,
        maxX,
        centerX: doorCenter,
        doorMinX: doorCenter - 0.85,
        doorMaxX: doorCenter + 0.85,
      };
    }
    if (def.id === 'bld-a1') {
      return {
        roomIdx,
        minX,
        maxX,
        centerX: 0,
        doorMinX: -1.15,
        doorMaxX: 1.15,
      };
    }
    if (def.id === 'bld-a8' && roomIdx === 0) {
      // Align left glass entrance doorway right beside the A8 wood-slat HPUni feature wall
      const doorCenter = -2.55;
      return {
        roomIdx,
        minX,
        maxX,
        centerX: doorCenter,
        doorMinX: doorCenter - 0.9,
        doorMaxX: doorCenter + 0.9,
      };
    }
    const centerX = (minX + maxX) / 2;
    const doorHalf = Math.min(0.88, Math.max(0.62, (maxX - minX) * 0.22));
    return {
      roomIdx,
      minX,
      maxX,
      centerX,
      doorMinX: centerX - doorHalf,
      doorMaxX: centerX + doorHalf,
    };
  });

  const totalHeight = getBuildingTotalHeight(def);
  const topY = WORLD_PLINTH_H + totalHeight;
  const hasCenterGlassBay =
    def.stairSide === 'center' &&
    def.floors >= 2 &&
    (def.hasGdqpEmblem || def.style === 'c5_foreign' || def.style === 'white_modern');
  const stairW = stairMaxX - stairMinX;

  const floorColliders: CampusCollider[] = [];

  // Rear exterior wall (lz = -halfD)
  floorColliders.push({
    id: `${def.id}-back`,
    type: 'box',
    minX: -halfW - 0.02,
    maxX: halfW + 0.02,
    minZ: -halfD,
    maxZ: -halfD + 0.18,
    minY: 0,
    maxY: topY,
  });

  // Left & Right exterior gable walls
  const sideMaxZ = def.id === 'bld-a1' ? halfD : corridorZMin + 0.08;
  floorColliders.push({
    id: `${def.id}-left`,
    type: 'box',
    minX: -halfW,
    maxX: -halfW + 0.18,
    minZ: -halfD,
    maxZ: sideMaxZ,
    minY: 0,
    maxY: topY,
  });
  floorColliders.push({
    id: `${def.id}-right`,
    type: 'box',
    minX: halfW - 0.18,
    maxX: halfW,
    minZ: -halfD,
    maxZ: sideMaxZ,
    minY: 0,
    maxY: topY,
  });

  if (def.id === 'bld-a1') {
    // Bespoke 1-story Auditorium A1 front facade & portico colliders (matching image_2860d080.png)
    // 1. Solid outer flanking front wing walls + square portico pilasters (leaving [-4.05..+4.05] open)
    floorColliders.push(
      {
        id: 'bld-a1-fwing-l',
        type: 'box',
        minX: -halfW,
        maxX: -4.05,
        minZ: corridorZMin,
        maxZ: halfD,
        minY: 0,
        maxY: topY,
      },
      {
        id: 'bld-a1-fwing-r',
        type: 'box',
        minX: 4.05,
        maxX: halfW,
        minZ: corridorZMin,
        maxZ: halfD,
        minY: 0,
        maxY: topY,
      }
    );
    // 2. Two round white cylindrical portico columns inside the recessed lobby
    [-1.45, 1.45].forEach((cx, ci) => {
      floorColliders.push({
        id: `bld-a1-round-col-${ci}`,
        type: 'circle',
        x: cx,
        z: halfD - 0.48,
        radius: 0.28,
        minY: 0,
        maxY: topY,
      });
    });
    // 3. Glass vestibule wall at lz = corridorZMin with 3 wide open double-doorways:
    //    Left doorway [-3.45..-2.15], Center doorway [-1.02..+1.02], Right doorway [+2.15..+3.45]
    [
      [-4.05, -3.45],
      [-2.15, -1.02],
      [1.02, 2.15],
      [3.45, 4.05],
    ].forEach(([wx1, wx2], wi) => {
      floorColliders.push({
        id: `bld-a1-vest-${wi}`,
        type: 'box',
        minX: wx1,
        maxX: wx2,
        minZ: corridorZMin - 0.1,
        maxZ: corridorZMin + 0.1,
        minY: 0,
        maxY: topY,
      });
    });
  } else {
    // Front Colonnade Pillars along corridor edge (lz = halfD - 0.15)
    const colCount = Math.max(3, Math.floor(def.width / 4.2) + 1);
    for (let ci = 0; ci < colCount; ci++) {
      const cx = -halfW + 0.22 + ((def.width - 0.44) * ci) / Math.max(1, colCount - 1);
      const blockedBySkybridgeMouth = isInsideSkybridgeBalconyGap(def.id, cx, 0.35);
      floorColliders.push({
        id: `${def.id}-fcol-${ci}`,
        type: 'box',
        minX: cx - 0.16,
        maxX: cx + 0.16,
        minZ: halfD - 0.3,
        maxZ: halfD,
        minY: 0,
        maxY: blockedBySkybridgeMouth ? WORLD_PLINTH_H + WORLD_FLOOR_H : topY,
      });
    }
  }

  // Front Entrance Portico Columns ([±2.2, halfD + 1.80])
  if (def.hasFrontPortico) {
    [-2.2, 2.2].forEach((px, pi) => {
      floorColliders.push({
        id: `${def.id}-portcol-${pi}`,
        type: 'box',
        minX: px - 0.17,
        maxX: px + 0.17,
        minZ: halfD + 1.63,
        maxZ: halfD + 1.97,
        minY: 0,
        maxY: WORLD_PLINTH_H + WORLD_FLOOR_H,
      });
    });
  }

  // Central Stairwell Front Framing Pillars & Upper Glass Curtain Bay (Floors 2..N, or Floors 3..N when Floor 2 connects to a skybridge)
  if (hasCenterGlassBay) {
    const hasF2SkybridgePortal = getSkybridgeBalconyGaps(def.id).some(
      (g) => g.minX < stairW / 2 + 0.25 && g.maxX > -stairW / 2 - 0.25
    );
    [-stairW / 2 - 0.16, stairW / 2 + 0.16].forEach((fx, fi) => {
      if (isInsideSkybridgeBalconyGap(def.id, fx, 0.25)) {
        floorColliders.push({
          id: `${def.id}-st-frame-${fi}-low`,
          type: 'box',
          minX: fx - 0.17,
          maxX: fx + 0.17,
          minZ: halfD - 0.11,
          maxZ: halfD + 0.23,
          minY: 0,
          maxY: WORLD_PLINTH_H + WORLD_FLOOR_H,
        });
        if (topY > WORLD_PLINTH_H + WORLD_FLOOR_H * 2 + 0.1) {
          floorColliders.push({
            id: `${def.id}-st-frame-${fi}-high`,
            type: 'box',
            minX: fx - 0.17,
            maxX: fx + 0.17,
            minZ: halfD - 0.11,
            maxZ: halfD + 0.23,
            minY: WORLD_PLINTH_H + WORLD_FLOOR_H * 2,
            maxY: topY + 0.2,
          });
        }
      } else {
        floorColliders.push({
          id: `${def.id}-st-frame-${fi}`,
          type: 'box',
          minX: fx - 0.17,
          maxX: fx + 0.17,
          minZ: halfD - 0.11,
          maxZ: halfD + 0.23,
          minY: 0,
          maxY: topY + 0.2,
        });
      }
    });
    const glassMinY = hasF2SkybridgePortal
      ? WORLD_PLINTH_H + WORLD_FLOOR_H * 2
      : WORLD_PLINTH_H + WORLD_FLOOR_H;
    if (topY > glassMinY + 0.1) {
      floorColliders.push({
        id: `${def.id}-st-glass`,
        type: 'box',
        minX: -stairW / 2,
        maxX: stairW / 2,
        minZ: halfD + 0.01,
        maxZ: halfD + 0.11,
        minY: glassMinY,
        maxY: topY,
      });
    }
  }

  // Upper Floors Front Balcony Railings (Floors 2..N), split cleanly at Floor 2 skybridge connections
  const balconyGaps = getSkybridgeBalconyGaps(def.id);
  for (let fIdx = 1; fIdx < def.floors; fIdx++) {
    const fY = WORLD_PLINTH_H + fIdx * WORLD_FLOOR_H;
    if (fIdx === 1 && balconyGaps.length > 0) {
      let cursor = -halfW;
      balconyGaps.forEach((gap, gIdx) => {
        if (gap.minX - cursor > 0.15) {
          floorColliders.push({
            id: `${def.id}-rail-f${fIdx}-${gIdx}`,
            type: 'box',
            minX: cursor,
            maxX: gap.minX,
            minZ: halfD - 0.18,
            maxZ: halfD - 0.02,
            minY: fY,
            maxY: fY + 0.94,
          });
        }
        cursor = Math.max(cursor, gap.maxX);
      });
      if (halfW - cursor > 0.15) {
        floorColliders.push({
          id: `${def.id}-rail-f${fIdx}-end`,
          type: 'box',
          minX: cursor,
          maxX: halfW,
          minZ: halfD - 0.18,
          maxZ: halfD - 0.02,
          minY: fY,
          maxY: fY + 0.94,
        });
      }
    } else {
      floorColliders.push({
        id: `${def.id}-rail-f${fIdx}`,
        type: 'box',
        minX: -halfW,
        maxX: halfW,
        minZ: halfD - 0.18,
        maxZ: halfD - 0.02,
        minY: fY,
        maxY: fY + 0.94,
      });
    }
  }

  // Optional Rooftop Cupola Room Box (B3, C2)
  if (def.hasRooftopCupola) {
    floorColliders.push({
      id: `${def.id}-cupola`,
      type: 'box',
      minX: -1.82,
      maxX: 1.82,
      minZ: -1.82,
      maxZ: 1.82,
      minY: topY + 0.35,
      maxY: topY + 2.15,
    });
  }

  // Classroom front corridor wall segments with open doorway gaps + side partition walls
  if (def.id !== 'bld-a1') {
    rooms.forEach((r, idx) => {
      if (r.doorMinX - r.minX > 0.2) {
        floorColliders.push({
          id: `${def.id}-cw-l-${idx}`,
          type: 'box',
          minX: r.minX,
          maxX: r.doorMinX,
          minZ: corridorZMin - 0.07,
          maxZ: corridorZMin + 0.07,
          minY: 0,
          maxY: topY,
        });
      }
      if (r.maxX - r.doorMaxX > 0.2) {
        floorColliders.push({
          id: `${def.id}-cw-r-${idx}`,
          type: 'box',
          minX: r.doorMaxX,
          maxX: r.maxX,
          minZ: corridorZMin - 0.07,
          maxZ: corridorZMin + 0.07,
          minY: 0,
          maxY: topY,
        });
      }
      if (idx > 0 && Math.abs(r.minX - rooms[idx - 1].maxX) < 0.05) {
        floorColliders.push({
          id: `${def.id}-part-${idx}`,
          type: 'box',
          minX: r.minX - 0.07,
          maxX: r.minX + 0.07,
          minZ: -halfD + 0.12,
          maxZ: corridorZMin,
          minY: 0,
          maxY: topY,
        });
      }
    });
  }

  // Stairwell side walls & center handrail separating Flight 1 (left) & Flight 2 (right)
  if (hasStairs) {
    floorColliders.push({
      id: `${def.id}-st-wl`,
      type: 'box',
      minX: stairMinX - 0.07,
      maxX: stairMinX + 0.07,
      minZ: -halfD + 0.12,
      maxZ: corridorZMin - 0.06,
      minY: 0,
      maxY: topY,
    });
    floorColliders.push({
      id: `${def.id}-st-wr`,
      type: 'box',
      minX: stairMaxX - 0.07,
      maxX: stairMaxX + 0.07,
      minZ: -halfD + 0.12,
      maxZ: corridorZMin - 0.06,
      minY: 0,
      maxY: topY,
    });
    floorColliders.push({
      id: `${def.id}-st-mid`,
      type: 'box',
      minX: stairMidX - 0.04,
      maxX: stairMidX + 0.04,
      minZ: stairTurnZ + 0.32,
      maxZ: corridorZMin - 0.22,
      minY: 0,
      maxY: topY,
    });
  }

  const floor1Colliders: CampusCollider[] = [];
  if (canteenMetrics) {
    floor1Colliders.push({
      id: `${def.id}-counter`,
      type: 'box',
      minX: canteenMetrics.counterX - canteenMetrics.counterDepth / 2,
      maxX: canteenMetrics.counterX + canteenMetrics.counterDepth / 2,
      minZ: canteenMetrics.counterZ - canteenMetrics.counterLength / 2,
      maxZ: canteenMetrics.counterZ + canteenMetrics.counterLength / 2,
      minY: 0,
      maxY: WORLD_PLINTH_H + 1.5,
    });
    canteenMetrics.tables.forEach((tbl, tIdx) => {
      floorColliders.push({
        id: `${def.id}-ctbl-${tIdx}`,
        type: 'box',
        minX: tbl.x - tbl.length / 2,
        maxX: tbl.x + tbl.length / 2,
        minZ: tbl.z - 0.33,
        maxZ: tbl.z + 0.33,
        minY: 0,
        maxY: topY,
      });
    });
  }

  if (def.id === 'bld-a8') {
    // Bespoke A8 wood-slat HPUni logo wall & flanking portal piers (matching image_d4e92cb8.png)
    floor1Colliders.push(
      {
        id: 'a8-wood-wall',
        type: 'box',
        minX: -1.15,
        maxX: 2.15,
        minZ: halfD - 0.18,
        maxZ: halfD + 0.12,
        minY: 0,
        maxY: WORLD_PLINTH_H + WORLD_FLOOR_H,
      },
      {
        id: 'a8-portal-pier-l',
        type: 'box',
        minX: -3.25,
        maxX: -2.65,
        minZ: halfD + 0.55,
        maxZ: halfD + 1.15,
        minY: 0,
        maxY: WORLD_PLINTH_H + WORLD_FLOOR_H + 0.9,
      },
      {
        id: 'a8-portal-pier-r',
        type: 'box',
        minX: 2.35,
        maxX: 2.95,
        minZ: halfD + 0.55,
        maxZ: halfD + 1.15,
        minY: 0,
        maxY: WORLD_PLINTH_H + WORLD_FLOOR_H + 0.9,
      }
    );
  }

  if (def.id === 'bld-a1') {
    const [tdx, , tdz] = MODEL_CLASSROOM_A1.teacherDeskCenter;
    const [tdW, tdD] = MODEL_CLASSROOM_A1.teacherDeskSize;
    floor1Colliders.push({
      id: 'a1-teacher-desk',
      type: 'box',
      minX: tdx - tdW / 2,
      maxX: tdx + tdW / 2,
      minZ: tdz - tdD / 2,
      maxZ: tdz + tdD / 2,
      minY: 0,
      maxY: WORLD_PLINTH_H + 1.75,
    });
    MODEL_CLASSROOM_A1.rowZs.forEach((rz, rIdx) => {
      MODEL_CLASSROOM_A1.colXs.forEach((cx, cIdx) => {
        floor1Colliders.push({
          id: `a1-desk-${rIdx}-${cIdx}`,
          type: 'box',
          minX: cx - MODEL_CLASSROOM_A1.deskWidth / 2,
          maxX: cx + MODEL_CLASSROOM_A1.deskWidth / 2,
          minZ: rz - MODEL_CLASSROOM_A1.deskDepth / 2 - 0.08,
          maxZ: rz + MODEL_CLASSROOM_A1.deskDepth / 2 + 0.08,
          minY: 0,
          maxY: WORLD_PLINTH_H + 1.6,
        });
      });
    });
  }

  const info: BuildingLayoutInfo = {
    halfW,
    halfD,
    corridorZMin,
    stairMinX,
    stairMaxX,
    stairMidX,
    stairTurnZ,
    rooms,
    floorColliders,
    floor1Colliders,
  };

  if (isAdminOfficeBuilding(def)) {
    rooms.forEach((rm) => {
      const plan = getAdminRoomPlan(def, info, rm);
      plan.cabinets.forEach((cab, cIdx) => {
        floorColliders.push({
          id: `${def.id}-adm-cab-${rm.roomIdx}-${cIdx}`,
          type: 'box',
          minX: cab.x - cab.width / 2,
          maxX: cab.x + cab.width / 2,
          minZ: cab.z - cab.depth / 2,
          maxZ: cab.z + cab.depth / 2,
          minY: 0,
          maxY: topY,
        });
      });
      floorColliders.push({
        id: `${def.id}-adm-prt-${rm.roomIdx}`,
        type: 'box',
        minX: plan.printerX - plan.printerStandW / 2,
        maxX: plan.printerX + plan.printerStandW / 2,
        minZ: plan.printerZ - plan.printerStandD / 2,
        maxZ: plan.printerZ + plan.printerStandD / 2,
        minY: 0,
        maxY: topY,
      });
      plan.workstations.forEach((ws, wIdx) => {
        floorColliders.push({
          id: `${def.id}-adm-dsk-${rm.roomIdx}-${wIdx}`,
          type: 'box',
          minX: ws.x - ws.width / 2,
          maxX: ws.x + ws.width / 2,
          minZ: ws.z - ws.depth / 2 - 0.18,
          maxZ: ws.z + ws.depth / 2,
          minY: 0,
          maxY: topY,
        });
      });
    });
  }

  layoutCache.set(def.id, info);
  return info;
}

export function getRoomLabelForDef(
  def: WalkableBuildingDef,
  floorIdx: number,
  roomIdx: number
): string {
  const num = `${floorIdx + 1}0${roomIdx + 1}`;
  if (def.id === 'bld-a1') {
    return 'Hội trường Lớn A1 · Khán phòng 1 tầng';
  }
  if (def.interiorType === 'admin') {
    return getAdminDepartmentRoomName(def.id, def.roomPrefix, floorIdx, roomIdx);
  }
  if (def.interiorType === 'canteen') {
    const names = ['Quầy Đồ ăn & Nước', 'Khu Bàn ăn', 'Góc Cafe Sinh viên'];
    return `${def.roomPrefix}.${num} · ${names[roomIdx % names.length]}`;
  }
  if (def.interiorType === 'dorm') {
    return `Phòng ở ${def.roomPrefix}.${num}`;
  }
  return `Phòng ${def.roomPrefix}.${num}`;
}

export interface WorldMoveResult {
  x: number;
  y: number;
  z: number;
  surfaceY: number;
  grounded: boolean;
  ceilingY: number | null;
  inClosedRoom: boolean;
  insideBuilding: boolean;
  location: InteriorLocationState;
}

export interface WorldFlyMoveResult {
  x: number;
  y: number;
  z: number;
  supportY: number;
  grounded: boolean;
}

const EMPTY_LOCATION: InteriorLocationState = {
  buildingId: null,
  buildingCode: null,
  buildingName: null,
  floors: 0,
  floor: 1,
  roomName: null,
  nearExit: false,
};

function toLocal(wx: number, wz: number, cx: number, cz: number, ry: number): [number, number] {
  const dx = wx - cx;
  const dz = wz - cz;
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return [dx * c - dz * s, dx * s + dz * c];
}

function toWorld(lx: number, lz: number, cx: number, cz: number, ry: number): [number, number] {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return [cx + lx * c + lz * s, cz - lx * s + lz * c];
}

export function getWalkableBuildingPorticoRoofY(
  def: WalkableBuildingDef,
  lx: number,
  lz: number
): number | null {
  if (!def.hasFrontPortico) return null;
  const halfD = def.depth / 2;
  const pz = lz - (halfD + 1.15);

  if (def.roofType === 'canteen_pitched') {
    const halfW = def.width / 2;
    if (Math.abs(lx) > halfW + 0.24 || Math.abs(pz + 0.15) > 1.28) return null;
    return (
      WORLD_PLINTH_H +
      WORLD_FLOOR_H -
      0.25 +
      0.07 / Math.cos(0.14) -
      (pz + 0.15) * Math.tan(0.14)
    );
  }

  if (def.style === 'gdqp_gold' || def.style === 'b_red_band') {
    const pw = def.style === 'b_red_band' ? 5.8 : 5.6;
    const pd = def.style === 'b_red_band' ? 2.5 : 2.2;
    return evalPitchedHippedRoofY(
      lx,
      pz,
      pw,
      pd,
      WORLD_PLINTH_H + WORLD_FLOOR_H,
      1.15,
      0.28,
      0.48,
      0.82
    );
  }

  if (Math.abs(lx) <= 2.74 && pz >= -1.42 && pz <= 0.92) {
    if (def.id === 'bld-c5') {
      return WORLD_PLINTH_H + WORLD_FLOOR_H;
    }
    return WORLD_PLINTH_H + WORLD_FLOOR_H + 0.33;
  }
  return null;
}

export function getWalkableBuildingMainRoofY(
  def: WalkableBuildingDef,
  lx: number,
  lz: number,
  prevY: number
): number | null {
  const halfW = def.width / 2;
  const halfD = def.depth / 2;
  const roofBaseY = WORLD_PLINTH_H + getBuildingTotalHeight(def);

  if (def.hasRooftopCupola) {
    const cupolaYBase = roofBaseY + 2.15;
    if (prevY >= cupolaYBase - 0.35) {
      const cupY = evalPitchedHippedRoofY(
        lx,
        lz,
        3.8,
        3.8,
        cupolaYBase,
        1.25,
        0.28,
        0.48,
        0.82
      );
      if (cupY !== null) return cupY;
    }
  }

  if (prevY < roofBaseY - 0.42) return null;

  if (def.roofType === 'flat_pergola') {
    if (Math.abs(lx) <= halfW + 0.4 && Math.abs(lz) <= halfD + 0.4) {
      return roofBaseY + 0.43;
    }
    return null;
  }

  if (def.roofType === 'flat_slate') {
    if (Math.abs(lx) <= halfW + 0.18 && Math.abs(lz) <= halfD + 0.18) {
      return roofBaseY + 0.79;
    }
    if (Math.abs(lx) <= halfW + 0.35 && Math.abs(lz) <= halfD + 0.35) {
      return roofBaseY + 0.4;
    }
    return null;
  }

  return evalPitchedHippedRoofY(
    lx,
    lz,
    def.width,
    def.depth,
    roofBaseY,
    Math.min(2.15, Math.min(def.width, def.depth) * 0.26),
    0.28,
    0.48,
    0.82
  );
}

export function getLibraryC4RoofY(
  wx: number,
  wz: number,
  prevY: number
): number | null {
  const cx = LIBRARY_C4_CENTER[0];
  const cz = LIBRARY_C4_CENTER[1];
  const R = LIBRARY_C4_RADIUS;
  const roofBaseY = WORLD_PLINTH_H + 3 * LIBRARY_C4_FLOOR_H; // 11.94m
  const dCup = Math.hypot(wx - (cx - 0.9), wz - (cz - 0.8));
  if (prevY >= roofBaseY + 2.75 && dCup <= 2.65) {
    return roofBaseY + 3.05 + 1.4 * Math.max(0, 1 - dCup / 2.65);
  }
  const dMain = Math.hypot(wx - cx, wz - cz);
  if (prevY >= roofBaseY - 0.42 && dMain <= R + 0.9) {
    return roofBaseY + 0.02 + 2.05 * Math.max(0, 1 - dMain / (R + 0.85));
  }
  return null;
}

export function getCampusSupportSurfaceAt(
  wx: number,
  wz: number,
  prevY: number
): { y: number; label: string | null } {
  let bestY = 0;
  let bestLabel: string | null = null;

  const staticRoof = getBestStaticRoofAt(wx, wz, prevY);
  if (staticRoof && staticRoof.y > bestY) {
    bestY = staticRoof.y;
    bestLabel = staticRoof.label;
  }

  const skybridge = getSkybridgeSupportAt(wx, wz, prevY);
  if (skybridge && skybridge.y > bestY) {
    bestY = skybridge.y;
    bestLabel = skybridge.label;
  }

  const stRoof = getStadiumRoofAt(wx, wz, prevY);
  if (stRoof && stRoof.y > bestY) {
    bestY = stRoof.y;
    bestLabel = `Mái vòm ${stRoof.stand.label}`;
  }

  const c4RoofY = getLibraryC4RoofY(wx, wz, prevY);
  if (c4RoofY !== null && c4RoofY > bestY) {
    bestY = c4RoofY;
    bestLabel = 'Mái vòm Thư viện C4';
  }

  for (let i = 0; i < WALKABLE_BUILDINGS.length; i++) {
    const def = WALKABLE_BUILDINGS[i];
    const [lx, lz] = toLocal(wx, wz, def.center[0], def.center[1], def.rotationY);
    const maxReach = Math.max(def.width, def.depth) + 3.5;
    if (Math.abs(lx) > maxReach || Math.abs(lz) > maxReach) continue;

    const mainY = getWalkableBuildingMainRoofY(def, lx, lz, prevY);
    if (mainY !== null && mainY > bestY) {
      bestY = mainY;
      bestLabel = `Mái ${def.code}`;
    }

    const porticoY = getWalkableBuildingPorticoRoofY(def, lx, lz);
    if (porticoY !== null && prevY >= porticoY - 0.42 && porticoY > bestY) {
      bestY = porticoY;
      bestLabel = `Mái sảnh ${def.code}`;
    }
  }

  return { y: bestY, label: bestLabel };
}

function getCampusFlySupportSurfaceAt(wx: number, wz: number, prevY: number): number {
  let bestY = getCampusSupportSurfaceAt(wx, wz, prevY).y;

  // Stadium tiers & stairs
  for (let si = 0; si < STADIUM_STANDS.length; si++) {
    const stand = STADIUM_STANDS[si];
    const lx = wx - STADIUM_CENTER_X;
    const frontW = STADIUM_CENTER_Z + stand.frontLocalZ;
    const ld = (wz - frontW) * stand.dirZ;
    if (Math.abs(lx) <= stand.halfW && ld >= 0 && ld <= STAND_TOTAL_DEPTH) {
      let sy = 0;
      if (Math.abs(lx) <= TUNNEL_ROOF_HALF_W && ld <= TUNNEL_ROOF_MAX_D) {
        sy = STAND_TUNNEL_CEILING_Y;
      } else if (isInStairAisle(lx, 0.08)) {
        sy = getStairRampY(ld);
      } else if (ld >= STAND_FRONT_APRON) {
        const tier = Math.max(
          0,
          Math.min(STAND_TIERS - 1, Math.floor((ld - STAND_FRONT_APRON) / STAND_TIER_DEPTH))
        );
        sy = getTierFloorY(tier);
      }
      if (prevY >= sy - 0.35 && sy > bestY) {
        bestY = sy;
      }
    }
  }

  // Library C4 interior floor slabs
  const c4x = LIBRARY_C4_CENTER[0];
  const c4z = LIBRARY_C4_CENTER[1];
  if (Math.hypot(wx - c4x, wz - c4z) <= LIBRARY_C4_RADIUS - 0.1) {
    for (let f = 0; f < 3; f++) {
      const sy = WORLD_PLINTH_H + f * LIBRARY_C4_FLOOR_H;
      if (
        f > 0 &&
        wx >= c4x + LIBRARY_C4_STAIR.minX &&
        wx <= c4x + LIBRARY_C4_STAIR.maxX &&
        wz >= c4z + LIBRARY_C4_STAIR.minZ &&
        wz <= c4z + LIBRARY_C4_STAIR.maxZ
      ) {
        continue;
      }
      if (prevY >= sy - 0.35 && sy > bestY) {
        bestY = sy;
      }
    }
  }

  // Walkable building floor slabs
  for (let i = 0; i < WALKABLE_BUILDINGS.length; i++) {
    const def = WALKABLE_BUILDINGS[i];
    const [lx, lz] = toLocal(wx, wz, def.center[0], def.center[1], def.rotationY);
    const layout = getBuildingLayout(def);
    if (Math.abs(lx) <= layout.halfW && Math.abs(lz) <= layout.halfD) {
      const hasStairs = def.stairSide !== 'none' && def.floors > 1;
      for (let f = 0; f < def.floors; f++) {
        if (
          f > 0 &&
          hasStairs &&
          lx >= layout.stairMinX &&
          lx <= layout.stairMaxX &&
          lz < layout.corridorZMin - 0.05
        ) {
          continue;
        }
        const sy = WORLD_PLINTH_H + f * WORLD_FLOOR_H;
        if (prevY >= sy - 0.35 && sy > bestY) {
          bestY = sy;
        }
      }
    }
  }

  return bestY;
}

function getCampusFlyOverheadCeilingAt(wx: number, wz: number, prevY: number): number | null {
  let minCeil = Infinity;

  const staticCeil = getStaticOverheadCeilingAt(wx, wz, prevY);
  if (staticCeil !== null) minCeil = Math.min(minCeil, staticCeil);

  const skyCeil = getSkybridgeOverheadCeilingAt(wx, wz, prevY);
  if (skyCeil !== null) minCeil = Math.min(minCeil, skyCeil);

  const stCeil = getStadiumOverheadCeilingAt(wx, wz, prevY);
  if (stCeil !== null) minCeil = Math.min(minCeil, stCeil);

  // Library C4 slabs & cone roof
  const c4x = LIBRARY_C4_CENTER[0];
  const c4z = LIBRARY_C4_CENTER[1];
  const dC4 = Math.hypot(wx - c4x, wz - c4z);
  if (dC4 <= LIBRARY_C4_RADIUS + 0.95) {
    const inStairHole =
      wx >= c4x + LIBRARY_C4_STAIR.minX &&
      wx <= c4x + LIBRARY_C4_STAIR.maxX &&
      wz >= c4z + LIBRARY_C4_STAIR.minZ &&
      wz <= c4z + LIBRARY_C4_STAIR.maxZ;
    for (let k = 1; k <= 3; k++) {
      if (k < 3 && (inStairHole || dC4 > LIBRARY_C4_RADIUS)) continue;
      const slabY = WORLD_PLINTH_H + k * LIBRARY_C4_FLOOR_H - 0.14;
      if (prevY + PLAYER_COLLISION_HEIGHT <= slabY + 0.12) {
        minCeil = Math.min(minCeil, slabY);
      }
    }
  }

  // Walkable buildings floor slabs & roofs
  for (let i = 0; i < WALKABLE_BUILDINGS.length; i++) {
    const def = WALKABLE_BUILDINGS[i];
    const [lx, lz] = toLocal(wx, wz, def.center[0], def.center[1], def.rotationY);
    const layout = getBuildingLayout(def);
    if (Math.abs(lx) <= layout.halfW + 0.35 && Math.abs(lz) <= layout.halfD + 0.35) {
      const hasStairs = def.stairSide !== 'none' && def.floors > 1;
      const inStairHole =
        hasStairs &&
        lx >= layout.stairMinX &&
        lx <= layout.stairMaxX &&
        lz < layout.corridorZMin - 0.05;

      for (let k = 1; k <= def.floors; k++) {
        if (k < def.floors && inStairHole) continue;
        const slabY =
          def.id === 'bld-a1'
            ? WORLD_PLINTH_H + AUDITORIUM_A1_HEIGHT - 0.14
            : WORLD_PLINTH_H + k * WORLD_FLOOR_H - 0.14;
        if (prevY + PLAYER_COLLISION_HEIGHT <= slabY + 0.12) {
          minCeil = Math.min(minCeil, slabY);
        }
      }
    }
    if (def.hasFrontPortico) {
      const porticoY = getWalkableBuildingPorticoRoofY(def, lx, lz);
      if (porticoY !== null) {
        const under = porticoY - 0.35;
        if (prevY + PLAYER_COLLISION_HEIGHT <= under + 0.12) {
          minCeil = Math.min(minCeil, under);
        }
      }
    }
  }

  return minCeil < Infinity ? minCeil : null;
}

const c4FloorCollidersCache = new Map<number, CampusCollider[]>();

function getLibraryC4StairStructureColliders(prevY: number): CampusCollider[] {
  const cx = LIBRARY_C4_CENTER[0];
  const cz = LIBRARY_C4_CENTER[1];
  const st = LIBRARY_C4_STAIR;
  const cols: CampusCollider[] = [
    // Outer West, North, East stairwell safety guardrails
    {
      id: 'c4-st-rail-w',
      type: 'box',
      minX: cx + st.minX - 0.16,
      maxX: cx + st.minX - 0.02,
      minZ: cz + st.minZ - 0.08,
      maxZ: cz + st.maxZ + 0.04,
    },
    {
      id: 'c4-st-rail-n',
      type: 'box',
      minX: cx + st.minX - 0.16,
      maxX: cx + st.maxX + 0.16,
      minZ: cz + st.minZ - 0.16,
      maxZ: cz + st.minZ - 0.02,
    },
    {
      id: 'c4-st-rail-e',
      type: 'box',
      minX: cx + st.maxX + 0.02,
      maxX: cx + st.maxX + 0.16,
      minZ: cz + st.minZ - 0.08,
      maxZ: cz + st.maxZ + 0.04,
    },
    // Center balustrade dividing West UP lane and East DOWN/UP lane (stops at turnZ so U-turn landing is wide open!)
    {
      id: 'c4-st-rail-mid',
      type: 'box',
      minX: cx + st.midX - 0.11,
      maxX: cx + st.midX + 0.11,
      minZ: cz + st.turnZ + 0.04,
      maxZ: cz + st.maxZ + 0.05,
    },
  ];

  // On Ground Floor (prevY < 1.5m), close East under-stair underside so player enters cleanly via wide West UP lane
  if (prevY < WORLD_PLINTH_H + 1.25) {
    cols.push({
      id: 'c4-st-f0-understair-close',
      type: 'box',
      minX: cx + st.midX - 0.05,
      maxX: cx + st.maxX + 0.12,
      minZ: cz + st.maxZ - 0.08,
      maxZ: cz + st.maxZ + 0.08,
    });
  }

  // On Floor 3 (prevY > 8.0m), close West drop-off mouth so player never walks into the open shaft and exits cleanly via wide East DOWN lane
  if (prevY > WORLD_PLINTH_H + 2 * LIBRARY_C4_FLOOR_H - 1.25) {
    cols.push({
      id: 'c4-st-f2-void-guard',
      type: 'box',
      minX: cx + st.minX - 0.12,
      maxX: cx + st.midX + 0.05,
      minZ: cz + st.maxZ - 0.08,
      maxZ: cz + st.maxZ + 0.08,
    });
  }

  return cols;
}

function getLibraryC4FloorColliders(floorIdx: number): CampusCollider[] {
  const cached = c4FloorCollidersCache.get(floorIdx);
  if (cached) return cached;

  const cx = LIBRARY_C4_CENTER[0];
  const cz = LIBRARY_C4_CENTER[1];
  const R = LIBRARY_C4_RADIUS;
  const cols: CampusCollider[] = [];

  // 1. Interior white structural columns (all floors)
  LIBRARY_C4_COLUMNS.forEach(([px, pz], idx) => {
    cols.push({
      id: `c4-f${floorIdx}-col-${idx}`,
      type: 'circle',
      x: cx + px,
      z: cz + pz,
      radius: 0.28,
    });
  });

  // 2. Spacious Manager / Quiet Study Room (4.0m x 4.0m) on West-South bay with wide 2.2m East doorway
  const mgr = LIBRARY_C4_MANAGER_ROOM;
  const mgrMinX = cx + mgr.cx - mgr.width / 2;
  const mgrMaxX = cx + mgr.cx + mgr.width / 2;
  const mgrMinZ = cz + mgr.cz - mgr.depth / 2;
  const mgrMaxZ = cz + mgr.cz + mgr.depth / 2;
  cols.push(
    {
      id: `c4-f${floorIdx}-mgr-w`,
      type: 'box',
      minX: mgrMinX - 0.08,
      maxX: mgrMinX + 0.08,
      minZ: mgrMinZ,
      maxZ: mgrMaxZ,
    },
    {
      id: `c4-f${floorIdx}-mgr-n`,
      type: 'box',
      minX: mgrMinX,
      maxX: mgrMaxX,
      minZ: mgrMinZ - 0.08,
      maxZ: mgrMinZ + 0.08,
    },
    {
      id: `c4-f${floorIdx}-mgr-s`,
      type: 'box',
      minX: mgrMinX,
      maxX: mgrMaxX,
      minZ: mgrMaxZ - 0.08,
      maxZ: mgrMaxZ + 0.08,
    },
    {
      id: `c4-f${floorIdx}-mgr-e-n`,
      type: 'box',
      minX: mgrMaxX - 0.08,
      maxX: mgrMaxX + 0.08,
      minZ: mgrMinZ,
      maxZ: cz + mgr.cz - mgr.doorHalfZ,
    },
    {
      id: `c4-f${floorIdx}-mgr-e-s`,
      type: 'box',
      minX: mgrMaxX - 0.08,
      maxX: mgrMaxX + 0.08,
      minZ: cz + mgr.cz + mgr.doorHalfZ,
      maxZ: mgrMaxZ,
    },
    {
      id: `c4-f${floorIdx}-mgr-desk`,
      type: 'box',
      minX: cx + mgr.cx - 0.7 - 0.38,
      maxX: cx + mgr.cx - 0.7 + 0.38,
      minZ: cz + mgr.cz - 0.7,
      maxZ: cz + mgr.cz + 0.7,
    }
  );

  // 3. Curved perimeter bookshelves (matching getLibraryC4ShelfSlots)
  const shelfSlots = getLibraryC4ShelfSlots().filter((s) => s.floorIdx === floorIdx);
  shelfSlots.forEach((slot, si) => {
    const cosY = Math.cos(slot.yaw);
    const sinY = Math.sin(slot.yaw);
    [-0.54, 0, 0.54].forEach((offset, oi) => {
      cols.push({
        id: `c4-f${floorIdx}-sh-${si}-${oi}`,
        type: 'circle',
        x: cx + slot.x + cosY * offset,
        z: cz + slot.z - sinY * offset,
        radius: 0.22,
      });
    });
  });

  if (floorIdx === 0) {
    // Wide 3.1m East double glass entrance jambs
    cols.push(
      { id: 'c4-door-jamb-n', type: 'circle', x: cx + R - 0.15, z: cz - 1.8, radius: 0.24 },
      { id: 'c4-door-jamb-s', type: 'circle', x: cx + R - 0.15, z: cz + 1.8, radius: 0.24 },
      { id: 'c4-door-leaf-n', type: 'circle', x: cx + R - 0.56, z: cz - 1.72, radius: 0.18 },
      { id: 'c4-door-leaf-s', type: 'circle', x: cx + R - 0.56, z: cz + 1.72, radius: 0.18 }
    );

    // Computer Lab 1 (North) & Lab 2 (South) desks
    [-4.4, 4.4].forEach((lz, labIdx) => {
      [-1.6, 0.2, 2.0].forEach((dx, di) => {
        const deskCx = cx + 1.0 + dx;
        const deskCz = cz + lz;
        cols.push({
          id: `c4-lab-${labIdx}-${di}`,
          type: 'box',
          minX: deskCx - 0.68,
          maxX: deskCx + 0.68,
          minZ: deskCz - 0.34,
          maxZ: deskCz + 0.34,
        });
      });
    });

    cols.push({
      id: 'c4-librarian',
      type: 'circle',
      x: cx + 1.05,
      z: cz,
      radius: 0.34,
    });
  } else {
    // 6 central reading tables
    LIBRARY_C4_READING_TABLES.forEach((tbl, ti) => {
      const halfX = tbl.rotY === 0 ? tbl.length / 2 : tbl.width / 2;
      const halfZ = tbl.rotY === 0 ? tbl.width / 2 : tbl.length / 2;
      cols.push({
        id: `c4-f${floorIdx}-rtbl-${ti}`,
        type: 'box',
        minX: cx + tbl.x - halfX * 0.92,
        maxX: cx + tbl.x + halfX * 0.92,
        minZ: cz + tbl.z - halfZ * 0.92,
        maxZ: cz + tbl.z + halfZ * 0.92,
      });
    });

    // Curved oak panoramic window reading counter along East glass wall (leaves seatR = R - 1.2m clear to walk & sit!)
    const counterR = R - 0.48;
    for (let deg = -56; deg <= 56; deg += 8) {
      const ang = Math.PI / 2 + (deg * Math.PI) / 180;
      cols.push({
        id: `c4-f${floorIdx}-wbar-${deg}`,
        type: 'circle',
        x: cx + Math.sin(ang) * counterR,
        z: cz + Math.cos(ang) * counterR,
        radius: 0.22,
      });
    }
  }

  c4FloorCollidersCache.set(floorIdx, cols);
  return cols;
}

const C4_CUPOLA_BASE_Y = WORLD_PLINTH_H + 3 * LIBRARY_C4_FLOOR_H;

const C4_CUPOLA_COLLIDER: CampusCollider[] = [
  {
    id: 'c4-roof-cupola-drum',
    type: 'circle',
    x: LIBRARY_C4_CENTER[0] - 0.9,
    z: LIBRARY_C4_CENTER[1] - 0.8,
    radius: 2.2,
    minY: C4_CUPOLA_BASE_Y + 0.35,
    maxY: C4_CUPOLA_BASE_Y + 3.2,
  },
];

// Resolves Thư viện C4 (compact 16.8m-diameter 3-story curved glass library, 3.9m floor height, smooth staircase & panoramic reading lounges)
function resolveLibraryC4Movement(
  prevX: number,
  prevY: number,
  prevZ: number,
  targetX: number,
  nextY: number,
  targetZ: number,
  playerRadius: number,
  _activeStairRef: { current: { buildingId: string | null; flight: number } }
): WorldMoveResult | null {
  const cx = LIBRARY_C4_CENTER[0];
  const cz = LIBRARY_C4_CENTER[1];
  const prevDist = Math.hypot(prevX - cx, prevZ - cz);
  const nextDist = Math.hypot(targetX - cx, targetZ - cz);
  const maxR = LIBRARY_C4_RADIUS;
  const roofBaseY = WORLD_PLINTH_H + 3 * LIBRARY_C4_FLOOR_H; // 11.94m

  if (prevDist > maxR + 1.8 && nextDist > maxR + 1.2) {
    return null;
  }

  // Rooftop Cone & Cupola Mode
  if (prevY >= roofBaseY - 0.42) {
    const resolvedRoof = resolvePlayerCollision(
      targetX,
      targetZ,
      playerRadius,
      C4_CUPOLA_COLLIDER,
      {
        minX: cx - maxR - 5,
        maxX: cx + maxR + 5,
        minZ: cz - maxR - 5,
        maxZ: cz + maxR + 5,
      },
      prevY,
      prevX,
      prevZ
    );
    const c4RoofY = getLibraryC4RoofY(resolvedRoof.x, resolvedRoof.z, prevY);
    if (c4RoofY !== null) {
      let y = nextY;
      let grounded = false;
      if (y <= c4RoofY + 0.045) {
        y = c4RoofY;
        grounded = true;
      }
      return {
        x: resolvedRoof.x,
        y,
        z: resolvedRoof.z,
        surfaceY: c4RoofY,
        grounded,
        ceilingY: null,
        inClosedRoom: false,
        insideBuilding: false,
        location: {
          buildingId: 'bld-c4',
          buildingCode: 'C4',
          buildingName: 'Thư viện Trung tâm — Nhà C4 (3 tầng)',
          floors: 3,
          floor: 3,
          roomName: 'Mái vòm Thư viện C4',
          nearExit: false,
        },
      };
    }
    return null;
  }

  // Real physical East doorway gap (z in [cz - 1.55, cz + 1.55] -> 3.1m wide) on Ground Floor
  const inDoorGapNext =
    Math.abs(targetZ - cz) <= 1.55 && targetX > cx + maxR - 2.6 && prevY < 2.95;
  const inDoorGapPrev =
    Math.abs(prevZ - cz) <= 1.55 && prevX > cx + maxR - 2.6 && prevY < 2.95;
  const wasInside = prevDist <= maxR - 0.02 || (inDoorGapPrev && prevDist <= maxR + 0.55);
  const canEnter = wasInside || inDoorGapNext;

  if (!canEnter) {
    const outerPushR = maxR + playerRadius;
    if (nextDist < outerPushR) {
      const len = Math.max(0.001, nextDist);
      return {
        x: cx + ((targetX - cx) / len) * outerPushR,
        y: Math.max(0, nextY),
        z: cz + ((targetZ - cz) / len) * outerPushR,
        surfaceY: 0,
        grounded: nextY <= 0.02,
        ceilingY: null,
        inClosedRoom: false,
        insideBuilding: false,
        location: EMPTY_LOCATION,
      };
    }
    return null;
  }

  const maxFloor = 2; // 3 floors (0, 1, 2)
  const floorEst = Math.max(
    0,
    Math.min(maxFloor, Math.round((prevY - WORLD_PLINTH_H) / LIBRARY_C4_FLOOR_H))
  );

  const st = LIBRARY_C4_STAIR;
  const stairXMin = cx + st.minX;
  const stairXMax = cx + st.maxX;
  const stairMidX = cx + st.midX;
  const stairZMin = cz + st.minZ;
  const stairZTurn = cz + st.turnZ;
  const stairZMax = cz + st.maxZ;

  const wasInStairShaft =
    prevX >= stairXMin - 0.05 &&
    prevX <= stairXMax + 0.05 &&
    prevZ >= stairZMin - 0.05 &&
    prevZ <= stairZMax - 0.08;

  // Resolve stairwell guardrails + center balustrade + floor furniture (skip floor furniture when already mid-stair!)
  const activeCols = wasInStairShaft
    ? getLibraryC4StairStructureColliders(prevY)
    : [...getLibraryC4StairStructureColliders(prevY), ...getLibraryC4FloorColliders(floorEst)];

  const resolved = resolvePlayerCollision(
    targetX,
    targetZ,
    playerRadius,
    activeCols,
    {
      minX: cx - maxR - 3,
      maxX: cx + maxR + 3,
      minZ: cz - maxR - 3,
      maxZ: cz + maxR + 3,
    },
    prevY,
    prevX,
    prevZ
  );
  let x = resolved.x;
  let z = resolved.z;

  // Ground Floor Information Desk semicircular counter collision ([cx + 1.6, cz], R = 1.65 on East arc)
  if (!wasInStairShaft && floorEst === 0 && x > cx + 1.2) {
    const deskCx = cx + 1.6;
    const deskCz = cz;
    const dDesk = Math.hypot(x - deskCx, z - deskCz);
    const minDeskR = 1.65 + playerRadius * 0.85;
    if (dDesk < minDeskR && dDesk > 0.001) {
      x = deskCx + ((x - deskCx) / dDesk) * minDeskR;
      z = deskCz + ((z - deskCz) / dDesk) * minDeskR;
    }
  }

  // Segmented circular perimeter wall: NEVER clamp inside East doorway corridor on Ground Floor
  const inEastDoorwayCorridor =
    floorEst === 0 && Math.abs(z - cz) <= 1.55 && x >= cx + maxR - 2.5;
  const dist = Math.hypot(x - cx, z - cz);

  if (!inEastDoorwayCorridor) {
    if (wasInside) {
      const innerClampR = maxR - playerRadius - 0.14;
      if (dist > innerClampR && dist > 0.001) {
        x = cx + ((x - cx) / dist) * innerClampR;
        z = cz + ((z - cz) / dist) * innerClampR;
      }
    } else {
      const outerPushR = maxR + playerRadius;
      if (dist < outerPushR && dist > 0.001) {
        x = cx + ((x - cx) / dist) * outerPushR;
        z = cz + ((z - cz) / dist) * outerPushR;
      }
    }
  }

  // Stateless, height-matched continuous switchback staircase solver (0% jitter, works seamlessly UP & DOWN!)
  const onStairArea =
    x >= stairXMin - 0.06 &&
    x <= stairXMax + 0.06 &&
    z >= stairZMin - 0.06 &&
    z <= stairZMax;

  let surfaceY = WORLD_PLINTH_H + floorEst * LIBRARY_C4_FLOOR_H;
  let floorIdx = floorEst;
  let c4CeilingFloorIdx = floorEst;

  if (onStairArea) {
    const halfH = LIBRARY_C4_FLOOR_H / 2;
    const rampLen = stairZMax - stairZTurn; // 5.2m gentle slope
    const computeFlightY = (flightK: number): number => {
      const baseY = WORLD_PLINTH_H + flightK * LIBRARY_C4_FLOOR_H;
      if (z <= stairZTurn) {
        return baseY + halfH;
      }
      const t = Math.max(0, Math.min(1, (stairZMax - z) / rampLen));
      return x < stairMidX ? baseY + t * halfH : baseY + halfH + (1 - t) * halfH;
    };

    const yFlight0 = computeFlightY(0);
    const yFlight1 = computeFlightY(1);
    const chosenFlight =
      Math.abs(yFlight1 - prevY) < Math.abs(yFlight0 - prevY) ? 1 : 0;
    surfaceY = chosenFlight === 1 ? yFlight1 : yFlight0;
    floorIdx = Math.max(
      0,
      Math.min(maxFloor, Math.round((surfaceY - WORLD_PLINTH_H) / LIBRARY_C4_FLOOR_H))
    );
    c4CeilingFloorIdx = Math.min(maxFloor, chosenFlight + 1);
  } else if (floorEst === 0 && x > cx + maxR - 0.1) {
    const outDist = Math.max(0, x - (cx + maxR - 0.1));
    surfaceY = WORLD_PLINTH_H * Math.max(0, 1 - outDist / 1.15);
  }

  let y = nextY;
  let grounded = false;
  if (y <= surfaceY + 0.055) {
    y = surfaceY;
    grounded = true;
  }

  const stillInside = Math.hypot(x - cx, z - cz) <= maxR + 0.14;
  const mgr = LIBRARY_C4_MANAGER_ROOM;
  const inManagerRoom =
    x >= cx + mgr.cx - mgr.width / 2 &&
    x <= cx + mgr.cx + mgr.width / 2 &&
    z >= cz + mgr.cz - mgr.depth / 2 &&
    z <= cz + mgr.cz + mgr.depth / 2;

  let roomName: string | null = 'Sảnh đọc Thư viện C4';
  if (onStairArea) {
    roomName = 'Cầu thang bộ rộng Thư viện C4';
  } else if (floorIdx === 0) {
    if (inManagerRoom) roomName = '103-C4 · Phòng Phụ trách & Nghiệp vụ Tầng 1';
    else if (z < cz - 1.8) roomName = '101-C4 · Phòng Lab Đa phương tiện 1';
    else if (z > cz + 1.8) roomName = '102-C4 · Phòng Lab Đa phương tiện 2';
    else roomName = 'Sảnh lớn & Quầy Information Desk C4';
  } else if (floorIdx === 1) {
    if (inManagerRoom) roomName = '203-C4 · Phòng Đọc nhóm & Phụ trách Tầng 2';
    else if (x > cx + 5.2) roomName = '202-C4 · Góc Đọc sách & Ngắm cảnh Tầng 2';
    else roomName = '201-C4 · Không gian Đọc mở Tầng 2';
  } else {
    if (inManagerRoom) roomName = '303-C4 · Phòng Nghiên cứu & Phụ trách Tầng 3';
    else if (x > cx + 5.2) roomName = '302-C4 · Góc Đọc sách & Ngắm cảnh Tầng 3';
    else roomName = '301-C4 · Kho Học liệu & Phòng Đọc Tầng 3';
  }

  return {
    x,
    y,
    z,
    surfaceY,
    grounded,
    ceilingY: stillInside
      ? WORLD_PLINTH_H + (c4CeilingFloorIdx + 1) * LIBRARY_C4_FLOOR_H - 0.35
      : null,
    inClosedRoom: stillInside,
    insideBuilding: stillInside,
    location: stillInside
      ? {
          buildingId: 'bld-c4',
          buildingCode: 'C4',
          buildingName: 'Thư viện Trung tâm — Nhà C4 (3 tầng)',
          floors: 3,
          floor: floorIdx + 1,
          roomName,
          nearExit: floorIdx === 0 && x > cx + maxR - 2.8,
        }
      : EMPTY_LOCATION,
  };
}

function enforceOtherBuildingsAndStaticColliders(
  prevX: number,
  prevY: number,
  prevZ: number,
  x: number,
  z: number,
  playerRadius: number,
  staticColliders: CampusCollider[],
  campusBounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  skipBuildingId?: string
): { x: number; z: number } {
  let rx = x;
  let rz = z;

  // 1. All static campus colliders (height-filtered & sub-stepped)
  const statRes = resolvePlayerCollision(
    rx,
    rz,
    playerRadius,
    staticColliders,
    campusBounds,
    prevY,
    prevX,
    prevZ
  );
  rx = statRes.x;
  rz = statRes.z;

  // 2. Stadium stand solid exterior/tunnel/tier walls (when outside stadium solver)
  if (skipBuildingId !== 'svd-all') {
    const stCols = getStadiumWorldColliders();
    const stRes = resolvePlayerCollision(
      rx,
      rz,
      playerRadius,
      stCols,
      campusBounds,
      prevY,
      prevX,
      prevZ
    );
    rx = stRes.x;
    rz = stRes.z;
  }

  // 3. Library C4 round exterior wall / cupola (when not inside C4 solver)
  if (skipBuildingId !== 'bld-c4') {
    const cx = LIBRARY_C4_CENTER[0];
    const cz = LIBRARY_C4_CENTER[1];
    const dist = Math.hypot(rx - cx, rz - cz);
    const roofBaseY = WORLD_PLINTH_H + 3 * LIBRARY_C4_FLOOR_H;
    if (prevY < roofBaseY) {
      const inDoorGap =
        Math.abs(rz - cz) <= 1.55 && rx > cx + LIBRARY_C4_RADIUS - 2.6 && prevY < 2.95;
      if (!inDoorGap && dist < LIBRARY_C4_RADIUS + playerRadius && dist > 0.001) {
        const push = LIBRARY_C4_RADIUS + playerRadius;
        rx = cx + ((rx - cx) / dist) * push;
        rz = cz + ((rz - cz) / dist) * push;
      }
    } else {
      const cupRes = resolvePlayerCollision(
        rx,
        rz,
        playerRadius,
        C4_CUPOLA_COLLIDER,
        campusBounds,
        prevY,
        prevX,
        prevZ
      );
      rx = cupRes.x;
      rz = cupRes.z;
    }
  }

  // 4. Nearby Walkable Buildings (protects against clipping from adjacent/overlapping footprints)
  for (let i = 0; i < WALKABLE_BUILDINGS.length; i++) {
    const def = WALKABLE_BUILDINGS[i];
    if (def.id === skipBuildingId) continue;
    const reach = Math.hypot(def.width / 2, def.depth / 2) + playerRadius + 3.0;
    if (Math.hypot(rx - def.center[0], rz - def.center[1]) > reach) continue;

    const layout = getBuildingLayout(def);
    const [plx, plz] = toLocal(prevX, prevZ, def.center[0], def.center[1], def.rotationY);
    const [nlx, nlz] = toLocal(rx, rz, def.center[0], def.center[1], def.rotationY);
    const cols =
      prevY < WORLD_PLINTH_H + 1.8 && layout.floor1Colliders.length > 0
        ? [...layout.floorColliders, ...layout.floor1Colliders]
        : layout.floorColliders;
    const localRes = resolvePlayerCollision(
      nlx,
      nlz,
      playerRadius,
      cols,
      {
        minX: -1e6,
        maxX: 1e6,
        minZ: -1e6,
        maxZ: 1e6,
      },
      prevY,
      plx,
      plz
    );
    const [wx, wz] = toWorld(localRes.x, localRes.z, def.center[0], def.center[1], def.rotationY);
    rx = wx;
    rz = wz;
  }

  return { x: rx, z: rz };
}

export function resolveWorldBuildingMovement(
  prevX: number,
  prevY: number,
  prevZ: number,
  targetX: number,
  nextY: number,
  targetZ: number,
  playerRadius: number,
  activeStairRef: { current: { buildingId: string | null; flight: number } },
  staticColliders: CampusCollider[],
  campusBounds: { minX: number; maxX: number; minZ: number; maxZ: number }
): WorldMoveResult {
  // 1. Check Thư viện C4 first if nearby
  const c4Res = resolveLibraryC4Movement(
    prevX,
    prevY,
    prevZ,
    targetX,
    nextY,
    targetZ,
    playerRadius,
    activeStairRef
  );
  if (c4Res) {
    const guarded = enforceOtherBuildingsAndStaticColliders(
      prevX,
      prevY,
      prevZ,
      c4Res.x,
      c4Res.z,
      playerRadius,
      staticColliders,
      campusBounds,
      'bld-c4'
    );
    const roofSupport = c4Res.insideBuilding
      ? c4Res.surfaceY
      : getCampusSupportSurfaceAt(guarded.x, guarded.z, prevY).y;
    const finalGroundY = Math.max(c4Res.surfaceY, roofSupport);
    const y = nextY <= finalGroundY + 0.045 ? finalGroundY : c4Res.y;
    return {
      ...c4Res,
      x: guarded.x,
      z: guarded.z,
      y,
      surfaceY: finalGroundY,
      grounded: nextY <= finalGroundY + 0.045,
    };
  }

  // 1b. Check Sân vận động ĐHHP South & North Grandstands (tunnels, stairs, 6 tiers, vaulted canopy roofs)
  const stadiumRes = resolveStadiumGrandstandMovement(
    prevX,
    prevY,
    prevZ,
    targetX,
    nextY,
    targetZ,
    playerRadius
  );
  if (stadiumRes) {
    const guarded = enforceOtherBuildingsAndStaticColliders(
      prevX,
      prevY,
      prevZ,
      stadiumRes.x,
      stadiumRes.z,
      playerRadius,
      staticColliders,
      campusBounds,
      'svd-all'
    );
    const support = getCampusSupportSurfaceAt(guarded.x, guarded.z, prevY).y;
    const finalGroundY = Math.max(stadiumRes.surfaceY, support);
    const y = nextY <= finalGroundY + 0.045 ? finalGroundY : stadiumRes.y;
    return {
      ...stadiumRes,
      x: guarded.x,
      z: guarded.z,
      y,
      surfaceY: finalGroundY,
      grounded: nextY <= finalGroundY + 0.045,
    };
  }

  // 2. Find best matching walkable building (prefer already inside or directly on roof/portico)
  let matchedDef: WalkableBuildingDef | null = null;
  let matchedPrevLx = 0;
  let matchedPrevLz = 0;
  let matchedNextLx = 0;
  let matchedNextLz = 0;

  for (let i = 0; i < WALKABLE_BUILDINGS.length; i++) {
    const def = WALKABLE_BUILDINGS[i];
    const halfW = def.width / 2;
    const halfD = def.depth / 2;
    const [plx, plz] = toLocal(prevX, prevZ, def.center[0], def.center[1], def.rotationY);
    const [nlx, nlz] = toLocal(targetX, targetZ, def.center[0], def.center[1], def.rotationY);

    const margin = playerRadius + 0.6;
    const frontMargin =
      def.hasFrontPortico || def.id === 'bld-a1' || def.id === 'bld-a8' ? 2.85 : 1.05;
    const prevIn =
      Math.abs(plx) <= halfW + margin && plz >= -halfD - margin && plz <= halfD + frontMargin;
    const nextIn =
      Math.abs(nlx) <= halfW + margin && nlz >= -halfD - margin && nlz <= halfD + frontMargin;

    if (prevIn || nextIn) {
      if (!matchedDef || (prevIn && Math.abs(plx) <= halfW && Math.abs(plz) <= halfD)) {
        matchedDef = def;
        matchedPrevLx = plx;
        matchedPrevLz = plz;
        matchedNextLx = nlx;
        matchedNextLz = nlz;
        if (prevIn && Math.abs(plx) <= halfW && plz <= halfD) break;
      }
    }
  }

  if (matchedDef) {
    const layout = getBuildingLayout(matchedDef);
    const { halfW, halfD, corridorZMin, stairMinX, stairMaxX, stairMidX, stairTurnZ } =
      layout;
    const roofBaseY = WORLD_PLINTH_H + getBuildingTotalHeight(matchedDef);

    // 2a. Rooftop Perching & Walking Mode (Main roof, Cupola, or Front Portico Canopy!)
    const onSkybridgeTransition =
      getSkybridgeSupportAt(prevX, prevZ, prevY) !== null ||
      getSkybridgeSupportAt(targetX, targetZ, prevY) !== null ||
      isInsideSkybridgeBalconyGap(matchedDef.id, matchedPrevLx, 0.25) ||
      isInsideSkybridgeBalconyGap(matchedDef.id, matchedNextLx, 0.25);
    const prePorticoY = getWalkableBuildingPorticoRoofY(matchedDef, matchedNextLx, matchedNextLz);
    const onMainRoof = prevY >= roofBaseY - 0.42;
    const onPorticoRoof =
      !onMainRoof &&
      !onSkybridgeTransition &&
      prePorticoY !== null &&
      prevY >= prePorticoY - 0.42 &&
      matchedPrevLz > halfD - 0.35;

    if (onMainRoof || onPorticoRoof) {
      const resolvedRoofLocal = resolvePlayerCollision(
        matchedNextLx,
        matchedNextLz,
        playerRadius,
        layout.floorColliders,
        {
          minX: -1e6,
          maxX: 1e6,
          minZ: -1e6,
          maxZ: 1e6,
        },
        prevY,
        matchedPrevLx,
        matchedPrevLz
      );
      const lx = resolvedRoofLocal.x;
      const lz = resolvedRoofLocal.z;
      const [wxRaw, wzRaw] = toWorld(
        lx,
        lz,
        matchedDef.center[0],
        matchedDef.center[1],
        matchedDef.rotationY
      );
      const guarded = enforceOtherBuildingsAndStaticColliders(
        prevX,
        prevY,
        prevZ,
        wxRaw,
        wzRaw,
        playerRadius,
        staticColliders,
        campusBounds,
        matchedDef.id
      );

      const support = getCampusSupportSurfaceAt(guarded.x, guarded.z, prevY);
      let y = nextY;
      let grounded = false;
      if (y <= support.y + 0.045) {
        y = support.y;
        grounded = true;
      }

      return {
        x: guarded.x,
        y,
        z: guarded.z,
        surfaceY: support.y,
        grounded,
        ceilingY: null,
        inClosedRoom: false,
        insideBuilding: false,
        location:
          support.label !== null
            ? {
                buildingId: matchedDef.id,
                buildingCode: matchedDef.code,
                buildingName: matchedDef.name,
                floors: matchedDef.floors,
                floor: onMainRoof ? matchedDef.floors : 1,
                roomName: support.label,
                nearExit: false,
              }
            : EMPTY_LOCATION,
      };
    }

    // 2b. Interior & Courtyard Walking Mode
    const hasStairs = matchedDef.stairSide !== 'none' && matchedDef.floors > 1;
    const maxFloor = Math.max(0, matchedDef.floors - 1);
    const floorEst = Math.max(
      0,
      Math.min(maxFloor, Math.floor((prevY - WORLD_PLINTH_H + 0.45) / WORLD_FLOOR_H))
    );
    const floorBaseY = WORLD_PLINTH_H + floorEst * WORLD_FLOOR_H;
    const heightAboveFloor = prevY - floorBaseY;

    // Only treat as vaulted-off upper balcony when genuinely at Floor 2+ elevation AND not standing on a connected 2nd-floor skybridge!
    const onSkybridgeHere =
      getSkybridgeSupportAt(prevX, prevZ, prevY) !== null ||
      getSkybridgeSupportAt(targetX, targetZ, prevY) !== null;
    const alreadyOffFrontBalcony =
      !onSkybridgeHere &&
      matchedPrevLz > halfD + 0.15 &&
      prevY >= WORLD_PLINTH_H + WORLD_FLOOR_H - 0.45;

    if (!alreadyOffFrontBalcony) {
      let clLx = matchedNextLx;
      let clLz = matchedNextLz;

      const prevInStair =
        hasStairs &&
        matchedPrevLx >= stairMinX &&
        matchedPrevLx <= stairMaxX &&
        matchedPrevLz < corridorZMin - 0.04;
      const enteringStair =
        hasStairs &&
        matchedNextLx >= stairMinX &&
        matchedNextLx <= stairMaxX &&
        matchedPrevLz >= corridorZMin - 0.04 &&
        matchedNextLz < corridorZMin - 0.04;

      if (enteringStair) {
        if (matchedNextLx < stairMidX) {
          if (floorEst < maxFloor) {
            activeStairRef.current = { buildingId: matchedDef.id, flight: floorEst };
          } else {
            clLz = corridorZMin - 0.02;
          }
        } else {
          if (floorEst > 0) {
            activeStairRef.current = { buildingId: matchedDef.id, flight: floorEst - 1 };
          } else {
            clLz = corridorZMin - 0.02;
          }
        }
      } else if (prevInStair && activeStairRef.current.buildingId !== matchedDef.id) {
        activeStairRef.current = {
          buildingId: matchedDef.id,
          flight:
            matchedPrevLx < stairMidX
              ? Math.min(Math.max(0, maxFloor - 1), floorEst)
              : Math.max(0, floorEst - 1),
        };
      }

      // Upper Floors (floorEst >= 1): front balcony railing blocks walking off unless jumped/vaulted or passing through a Floor 2 skybridge mouth
      const inBridgeMouth =
        floorEst === 1 &&
        (isInsideSkybridgeBalconyGap(matchedDef.id, matchedNextLx) ||
          isInsideSkybridgeBalconyGap(matchedDef.id, matchedPrevLx));
      const canVaultBalcony =
        floorEst >= 1 &&
        (heightAboveFloor >= 0.45 || matchedPrevLz > halfD - 0.38 || inBridgeMouth);
      const frontLimitZ =
        floorEst === 0
          ? halfD + 3.2
          : canVaultBalcony
          ? halfD + 3.2
          : halfD - 0.16 - playerRadius;

      if (prevInStair) {
        clLx = Math.max(
          stairMinX + 0.08 + playerRadius * 0.85,
          Math.min(stairMaxX - 0.08 - playerRadius * 0.85, clLx)
        );
      }

      const activeColliders =
        floorEst === 0 && layout.floor1Colliders.length > 0
          ? [...layout.floorColliders, ...layout.floor1Colliders]
          : layout.floorColliders;

      const resolvedLocal = resolvePlayerCollision(
        clLx,
        clLz,
        playerRadius,
        activeColliders,
        {
          minX: -1e6,
          maxX: 1e6,
          minZ: -1e6,
          maxZ: floorEst >= 1 && !canVaultBalcony ? frontLimitZ : 1e6,
        },
        prevY,
        matchedPrevLx,
        matchedPrevLz
      );

      let lx = resolvedLocal.x;
      const lz = resolvedLocal.z;

      const allowEndBridgeExit =
        floorEst === 1 &&
        lz >= corridorZMin - 0.05 &&
        ((matchedDef.id === 'bld-c5' && lx < -halfW + playerRadius + 0.25) ||
          (matchedDef.id === 'bld-c3' && lx > halfW - playerRadius - 0.25));

      if (
        !allowEndBridgeExit &&
        floorEst >= 1 &&
        lz <= halfD &&
        Math.abs(matchedPrevLx) <= halfW &&
        matchedPrevLz >= -halfD &&
        matchedPrevLz <= halfD
      ) {
        lx = Math.max(-halfW + playerRadius + 0.14, Math.min(halfW - playerRadius - 0.14, lx));
      }

      const inStairNow =
        hasStairs && lx >= stairMinX && lx <= stairMaxX && lz < corridorZMin - 0.05;
      const frontStepDepth =
        matchedDef.id === 'bld-a1' ? 1.85 : matchedDef.id === 'bld-a8' ? 1.7 : 0.9;
      const onPlinthFootprint =
        Math.abs(lx) <= halfW + 0.08 &&
        lz >= -halfD - 0.05 &&
        lz <= halfD + frontStepDepth;

      let surfaceY = 0;
      let floorIdx = floorEst;

      if (!onPlinthFootprint) {
        surfaceY = 0;
      } else if (lz > halfD) {
        if (floorEst === 0) {
          const stepT = Math.max(0, Math.min(1, (lz - halfD) / frontStepDepth));
          surfaceY = WORLD_PLINTH_H * (1 - stepT);
        } else {
          surfaceY = 0;
        }
      } else if (inStairNow) {
        const k =
          activeStairRef.current.buildingId === matchedDef.id
            ? Math.max(0, Math.min(Math.max(0, maxFloor - 1), activeStairRef.current.flight))
            : Math.min(Math.max(0, maxFloor - 1), floorEst);
        const baseY = WORLD_PLINTH_H + k * WORLD_FLOOR_H;
        const halfH = WORLD_FLOOR_H / 2;

        if (lz <= stairTurnZ) {
          surfaceY = baseY + halfH;
        } else {
          const t = Math.max(0, Math.min(1, (corridorZMin - lz) / (corridorZMin - stairTurnZ)));
          if (lx < stairMidX) {
            surfaceY = baseY + t * halfH;
          } else {
            surfaceY = baseY + halfH + (1 - t) * halfH;
          }
        }
        floorIdx = Math.max(
          0,
          Math.min(maxFloor, Math.round((surfaceY - WORLD_PLINTH_H) / WORLD_FLOOR_H))
        );
      } else {
        if (prevInStair && hasStairs) {
          const k =
            activeStairRef.current.buildingId === matchedDef.id
              ? Math.max(0, Math.min(Math.max(0, maxFloor - 1), activeStairRef.current.flight))
              : floorEst;
          floorIdx = matchedPrevLx >= stairMidX ? Math.min(maxFloor, k + 1) : k;
        } else {
          floorIdx = Math.max(
            0,
            Math.min(maxFloor, Math.floor((prevY - WORLD_PLINTH_H + 0.45) / WORLD_FLOOR_H))
          );
        }
        surfaceY = WORLD_PLINTH_H + floorIdx * WORLD_FLOOR_H;
        if (
          matchedDef.id === 'bld-a1' &&
          floorIdx === 0 &&
          lx >= MODEL_CLASSROOM_A1.podiumMinX &&
          lx <= MODEL_CLASSROOM_A1.podiumMaxX &&
          lz >= MODEL_CLASSROOM_A1.podiumMinZ &&
          lz <= MODEL_CLASSROOM_A1.podiumMaxZ
        ) {
          surfaceY += MODEL_CLASSROOM_A1.podiumHeight;
        } else if (isTieredLectureHall(matchedDef.id, floorIdx) && lz < corridorZMin - 0.02) {
          surfaceY += getLectureHallFloorRise(lx - getLectureHallOffsetX(matchedDef.id), lz);
        }
      }

      const [wxRaw, wzRaw] = toWorld(
        lx,
        lz,
        matchedDef.center[0],
        matchedDef.center[1],
        matchedDef.rotationY
      );
      const guarded = enforceOtherBuildingsAndStaticColliders(
        prevX,
        prevY,
        prevZ,
        wxRaw,
        wzRaw,
        playerRadius,
        staticColliders,
        campusBounds,
        matchedDef.id
      );

      const insideNow =
        lz <= halfD + 0.05 && lz >= -halfD - 0.05 && Math.abs(lx) <= halfW + 0.05;
      const staticRoofY = !insideNow
        ? getCampusSupportSurfaceAt(guarded.x, guarded.z, prevY).y
        : 0;
      const finalSurfaceY = Math.max(surfaceY, staticRoofY);

      let y = nextY;
      let grounded = false;
      if (y <= finalSurfaceY + 0.045) {
        y = finalSurfaceY;
        grounded = true;
      }

      let roomName: string | null = null;
      if (insideNow) {
        if (inStairNow) {
          roomName = 'Cầu thang bộ';
        } else if (lz < corridorZMin) {
          if (matchedDef.interiorType === 'canteen') {
            const cm = getCanteenInteriorMetrics(matchedDef);
            roomName =
              floorIdx === 0 && lx < cm.counterX + 0.9
                ? 'Quầy Phục vụ & Thu ngân'
                : `Khu Bàn ăn Căng-tin (Tầng ${floorIdx + 1})`;
          } else {
            const rMatch = layout.rooms.find((r) => lx >= r.minX && lx <= r.maxX);
            roomName = rMatch ? getRoomLabelForDef(matchedDef, floorIdx, rMatch.roomIdx) : 'Phòng học';
          }
        } else {
          roomName =
            matchedDef.id === 'bld-a1'
              ? 'Sảnh đón Hội trường A1'
              : `Hành lang Tầng ${floorIdx + 1}`;
        }
      }

      const stairFlightIdx =
        activeStairRef.current.buildingId === matchedDef.id
          ? Math.max(0, Math.min(Math.max(0, maxFloor - 1), activeStairRef.current.flight))
          : Math.min(Math.max(0, maxFloor - 1), floorEst);
      const ceilingFloorIdx = inStairNow ? Math.min(maxFloor, stairFlightIdx + 1) : floorIdx;

      return {
        x: guarded.x,
        y,
        z: guarded.z,
        surfaceY: finalSurfaceY,
        grounded,
        ceilingY: insideNow
          ? matchedDef.id === 'bld-a1'
            ? WORLD_PLINTH_H + AUDITORIUM_A1_HEIGHT - 0.35
            : WORLD_PLINTH_H + (ceilingFloorIdx + 1) * WORLD_FLOOR_H - 0.35
          : null,
        inClosedRoom: insideNow && (lz < corridorZMin || inStairNow),
        insideBuilding: insideNow,
        location: insideNow
          ? {
              buildingId: matchedDef.id,
              buildingCode: matchedDef.code,
              buildingName: matchedDef.name,
              floors: matchedDef.floors,
              floor: floorIdx + 1,
              roomName,
              nearExit: floorIdx === 0 && lz >= halfD - 0.85,
            }
          : EMPTY_LOCATION,
      };
    }

    // Falling down outside upper front balcony: keep outward from lower facade!
    const fallLz = Math.max(halfD + playerRadius, matchedNextLz);
    const [fxRaw, fzRaw] = toWorld(
      matchedNextLx,
      fallLz,
      matchedDef.center[0],
      matchedDef.center[1],
      matchedDef.rotationY
    );
    const guardedFall = enforceOtherBuildingsAndStaticColliders(
      prevX,
      prevY,
      prevZ,
      fxRaw,
      fzRaw,
      playerRadius,
      staticColliders,
      campusBounds,
      matchedDef.id
    );
    const fallSupport = getCampusSupportSurfaceAt(guardedFall.x, guardedFall.z, prevY).y;
    let fallY = nextY;
    let fallGrounded = false;
    if (fallY <= fallSupport + 0.045) {
      fallY = fallSupport;
      fallGrounded = true;
    }
    return {
      x: guardedFall.x,
      y: fallY,
      z: guardedFall.z,
      surfaceY: fallSupport,
      grounded: fallGrounded,
      ceilingY: null,
      inClosedRoom: false,
      insideBuilding: false,
      location: EMPTY_LOCATION,
    };
  }

  // 3. Outside all walkable buildings (plaza courtyard, static roofs, stadium domes, etc.):
  const guardedOut = enforceOtherBuildingsAndStaticColliders(
    prevX,
    prevY,
    prevZ,
    targetX,
    targetZ,
    playerRadius,
    staticColliders,
    campusBounds
  );

  const support = getCampusSupportSurfaceAt(guardedOut.x, guardedOut.z, prevY);
  let y = nextY;
  let grounded = false;
  if (y <= support.y + 0.045) {
    y = support.y;
    grounded = true;
  }

  return {
    x: guardedOut.x,
    y,
    z: guardedOut.z,
    surfaceY: support.y,
    grounded,
    ceilingY: null,
    inClosedRoom: false,
    insideBuilding: false,
    location: EMPTY_LOCATION,
  };
}

export function resolveWorldFlyMovement(
  prevX: number,
  prevY: number,
  prevZ: number,
  targetX: number,
  nextY: number,
  targetZ: number,
  playerRadius: number,
  staticColliders: CampusCollider[],
  campusBounds: { minX: number; maxX: number; minZ: number; maxZ: number }
): WorldFlyMoveResult {
  const expandedBounds = {
    minX: campusBounds.minX - 6,
    maxX: campusBounds.maxX + 6,
    minZ: campusBounds.minZ - 6,
    maxZ: campusBounds.maxZ + 6,
  };

  const guarded = enforceOtherBuildingsAndStaticColliders(
    prevX,
    prevY,
    prevZ,
    targetX,
    targetZ,
    playerRadius,
    staticColliders,
    expandedBounds
  );

  let y = Math.min(68, Math.max(0, nextY));

  // Prevent flying upward straight through ceilings, floor slabs, or roofs
  const ceilY = getCampusFlyOverheadCeilingAt(guarded.x, guarded.z, prevY);
  if (ceilY !== null && y + PLAYER_COLLISION_HEIGHT > ceilY) {
    y = Math.max(prevY, ceilY - PLAYER_COLLISION_HEIGHT);
  }

  // Allow landing/perching smoothly onto roofs, canopies, stadium domes, or floor slabs below
  const supportY = getCampusFlySupportSurfaceAt(guarded.x, guarded.z, prevY);
  let grounded = false;
  if (y <= supportY + 0.02) {
    y = supportY;
    grounded = true;
  }

  return {
    x: guarded.x,
    y,
    z: guarded.z,
    supportY,
    grounded,
  };
}

function intersectSegmentAABB(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number
): number | null {
  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-7) {
    if (ox < minX || ox > maxX) return null;
  } else {
    const inv = 1 / dx;
    let t1 = (minX - ox) * inv;
    let t2 = (maxX - ox) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dy) < 1e-7) {
    if (oy < minY || oy > maxY) return null;
  } else {
    const inv = 1 / dy;
    let t1 = (minY - oy) * inv;
    let t2 = (maxY - oy) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dz) < 1e-7) {
    if (oz < minZ || oz > maxZ) return null;
  } else {
    const inv = 1 / dz;
    let t1 = (minZ - oz) * inv;
    let t2 = (maxZ - oz) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (tMin > 0.001 && tMin <= 1) return tMin;
  return null;
}

function intersectSegmentCircleXZ(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  cx: number,
  cz: number,
  radius: number,
  minY: number,
  maxY: number
): number | null {
  const a = dx * dx + dz * dz;
  if (a < 1e-8) return null;
  const fx = ox - cx;
  const fz = oz - cz;
  const b = 2 * (fx * dx + fz * dz);
  const c = fx * fx + fz * fz - radius * radius;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const sqrtD = Math.sqrt(disc);
  const inv2a = 1 / (2 * a);
  const t1 = (-b - sqrtD) * inv2a;
  if (t1 > 0.001 && t1 <= 1) {
    const hy = oy + dy * t1;
    if (hy >= minY && hy <= maxY) return t1;
  }
  const t2 = (-b + sqrtD) * inv2a;
  if (t2 > 0.001 && t2 <= 1) {
    const hy = oy + dy * t2;
    if (hy >= minY && hy <= maxY) return t2;
  }
  return null;
}

// Pre-allocated 5-ray camera frustum-wedge buffers (center + 4 near-plane corners, zero GC)
const _losOx = new Float64Array(5);
const _losOy = new Float64Array(5);
const _losOz = new Float64Array(5);
const _losDx = new Float64Array(5);
const _losDy = new Float64Array(5);
const _losDz = new Float64Array(5);
const _locOx = new Float64Array(5);
const _locOz = new Float64Array(5);
const _locDx = new Float64Array(5);
const _locDz = new Float64Array(5);
const _whiskerSX = [0, -1, 1, -1, 1];
const _whiskerSY = [0, -1, -1, 1, 1];

/**
 * Analytic multi-ray frustum sightline occlusion check against campus buildings,
 * floor slabs, Library C4, Stadium stands, and solid exterior walls/structures.
 * Pulls camera strictly inside walls/ceilings so rooms & outdoor wall corners never clip.
 */
export function clampCameraLineOfSight(
  originX: number,
  originY: number,
  originZ: number,
  desiredX: number,
  desiredY: number,
  desiredZ: number
): { x: number; y: number; z: number; occluded: boolean } {
  const wdx = desiredX - originX;
  const wdy = desiredY - originY;
  const wdz = desiredZ - originZ;
  const segLen = Math.hypot(wdx, wdy, wdz);
  if (segLen < 0.08) {
    return { x: desiredX, y: desiredY, z: desiredZ, occluded: false };
  }

  const hLen = Math.hypot(wdx, wdz);
  const rx = hLen > 0.01 ? -wdz / hLen : 1;
  const rz = hLen > 0.01 ? wdx / hLen : 0;

  let rayMinX = Infinity;
  let rayMaxX = -Infinity;
  let rayMinY = Infinity;
  let rayMaxY = -Infinity;
  let rayMinZ = Infinity;
  let rayMaxZ = -Infinity;

  for (let k = 0; k < 5; k++) {
    const sx = _whiskerSX[k];
    const sy = _whiskerSY[k];
    const ox = originX + sx * 0.04 * rx;
    const oy = originY + sy * 0.025;
    const oz = originZ + sx * 0.04 * rz;
    const ex = desiredX + sx * 0.22 * rx;
    const ey = desiredY + sy * 0.14;
    const ez = desiredZ + sx * 0.22 * rz;
    _losOx[k] = ox;
    _losOy[k] = oy;
    _losOz[k] = oz;
    _losDx[k] = ex - ox;
    _losDy[k] = ey - oy;
    _losDz[k] = ez - oz;
    if (ox < rayMinX) rayMinX = ox;
    if (ex < rayMinX) rayMinX = ex;
    if (ox > rayMaxX) rayMaxX = ox;
    if (ex > rayMaxX) rayMaxX = ex;
    if (oy < rayMinY) rayMinY = oy;
    if (ey < rayMinY) rayMinY = ey;
    if (oy > rayMaxY) rayMaxY = oy;
    if (ey > rayMaxY) rayMaxY = ey;
    if (oz < rayMinZ) rayMinZ = oz;
    if (ez < rayMinZ) rayMinZ = ez;
    if (oz > rayMaxZ) rayMaxZ = oz;
    if (ez > rayMaxZ) rayMaxZ = ez;
  }

  let bestT = 1.0;

  const checkWorldBoxAllRays = (
    bMinX: number,
    bMaxX: number,
    bMinY: number,
    bMaxY: number,
    bMinZ: number,
    bMaxZ: number
  ) => {
    if (
      rayMaxX < bMinX ||
      rayMinX > bMaxX ||
      rayMaxY < bMinY ||
      rayMinY > bMaxY ||
      rayMaxZ < bMinZ ||
      rayMinZ > bMaxZ
    ) {
      return;
    }
    for (let k = 0; k < 5; k++) {
      const hit = intersectSegmentAABB(
        _losOx[k],
        _losOy[k],
        _losOz[k],
        _losDx[k],
        _losDy[k],
        _losDz[k],
        bMinX,
        bMaxX,
        bMinY,
        bMaxY,
        bMinZ,
        bMaxZ
      );
      if (hit !== null && hit < bestT) {
        bestT = hit;
      }
    }
  };

  // 1. Check nearby walkable buildings (walls, lintels, admin cabinets, A8/canteen walls & floor slabs)
  for (let i = 0; i < WALKABLE_BUILDINGS.length; i++) {
    const def = WALKABLE_BUILDINGS[i];
    const reach = Math.hypot(def.width / 2, def.depth / 2) + segLen + 3.2;
    if (Math.hypot(originX - def.center[0], originZ - def.center[1]) > reach) continue;

    for (let k = 0; k < 5; k++) {
      const [lox, loz] = toLocal(
        _losOx[k],
        _losOz[k],
        def.center[0],
        def.center[1],
        def.rotationY
      );
      const [lex, lez] = toLocal(
        _losOx[k] + _losDx[k],
        _losOz[k] + _losDz[k],
        def.center[0],
        def.center[1],
        def.rotationY
      );
      _locOx[k] = lox;
      _locOz[k] = loz;
      _locDx[k] = lex - lox;
      _locDz[k] = lez - loz;
    }

    const layout = getBuildingLayout(def);
    for (let c = 0; c < layout.floorColliders.length; c++) {
      const col = layout.floorColliders[c];
      if (col.type !== 'box') continue;
      // Let camera look smoothly over low open handrails, colonnade pillars, canteen tables & office desks
      if (
        col.id.includes('-st-mid') ||
        col.id.includes('-rail-') ||
        col.id.includes('-ctbl-') ||
        col.id.includes('-fcol-') ||
        col.id.includes('-adm-dsk-') ||
        col.id.includes('-adm-prt-')
      ) {
        continue;
      }
      if (col.id.includes('-adm-cab-')) {
        // Filing cabinets are 1.92m tall per floor
        for (let f = 0; f < def.floors; f++) {
          const cabMinY = WORLD_PLINTH_H + f * WORLD_FLOOR_H;
          const cabMaxY = cabMinY + 1.92;
          if (rayMaxY < cabMinY || rayMinY > cabMaxY) continue;
          for (let k = 0; k < 5; k++) {
            const hit = intersectSegmentAABB(
              _locOx[k],
              _losOy[k],
              _locOz[k],
              _locDx[k],
              _losDy[k],
              _locDz[k],
              col.minX,
              col.maxX,
              cabMinY,
              cabMaxY,
              col.minZ,
              col.maxZ
            );
            if (hit !== null && hit < bestT) bestT = hit;
          }
        }
        continue;
      }
      const cMinY = col.minY ?? 0;
      const cMaxY = col.maxY ?? WORLD_PLINTH_H + getBuildingTotalHeight(def);
      if (rayMaxY < cMinY || rayMinY > cMaxY) continue;
      for (let k = 0; k < 5; k++) {
        const hit = intersectSegmentAABB(
          _locOx[k],
          _losOy[k],
          _locOz[k],
          _locDx[k],
          _losDy[k],
          _locDz[k],
          col.minX,
          col.maxX,
          cMinY,
          cMaxY,
          col.minZ,
          col.maxZ
        );
        if (hit !== null && hit < bestT) {
          bestT = hit;
        }
      }
    }

    // Ground-floor architectural features (A8 wood slat wall, A8 portal piers, Canteen serving counter)
    if (rayMinY < WORLD_PLINTH_H + WORLD_FLOOR_H + 1.0 && layout.floor1Colliders.length > 0) {
      for (let c = 0; c < layout.floor1Colliders.length; c++) {
        const col = layout.floor1Colliders[c];
        if (col.type !== 'box') continue;
        if (col.id.startsWith('a1-desk-') || col.id === 'a1-teacher-desk') continue;
        const cMinY = col.minY ?? 0;
        const cMaxY = col.maxY ?? WORLD_PLINTH_H + WORLD_FLOOR_H;
        if (rayMaxY < cMinY || rayMinY > cMaxY) continue;
        for (let k = 0; k < 5; k++) {
          const hit = intersectSegmentAABB(
            _locOx[k],
            _losOy[k],
            _locOz[k],
            _locDx[k],
            _losDy[k],
            _locDz[k],
            col.minX,
            col.maxX,
            cMinY,
            cMaxY,
            col.minZ,
            col.maxZ
          );
          if (hit !== null && hit < bestT) bestT = hit;
        }
      }
    }

    // Classroom door header lintels (y = 2.48..4.04m above each floor)
    if (def.id !== 'bld-a1') {
      for (let f = 0; f < def.floors; f++) {
        const lMinY = WORLD_PLINTH_H + f * WORLD_FLOOR_H + 2.46;
        const lMaxY = WORLD_PLINTH_H + (f + 1) * WORLD_FLOOR_H;
        if (rayMaxY < lMinY || rayMinY > lMaxY) continue;
        for (let r = 0; r < layout.rooms.length; r++) {
          const rm = layout.rooms[r];
          for (let k = 0; k < 5; k++) {
            const hit = intersectSegmentAABB(
              _locOx[k],
              _losOy[k],
              _locOz[k],
              _locDx[k],
              _losDy[k],
              _locDz[k],
              rm.doorMinX,
              rm.doorMaxX,
              lMinY,
              lMaxY,
              layout.corridorZMin - 0.07,
              layout.corridorZMin + 0.07
            );
            if (hit !== null && hit < bestT) bestT = hit;
          }
        }
      }
    }

    // Floor slabs (Floors 2..N + roof slab) excluding stairwell opening
    const hasStairs = def.stairSide !== 'none' && def.floors > 1;
    for (let s = 1; s <= def.floors; s++) {
      const slabTop =
        s === def.floors && def.id === 'bld-a1'
          ? WORLD_PLINTH_H + AUDITORIUM_A1_HEIGHT + 0.04
          : WORLD_PLINTH_H + s * WORLD_FLOOR_H + 0.04;
      const slabBot = slabTop - 0.22;
      if (rayMaxY < slabBot || rayMinY > slabTop) continue;
      for (let k = 0; k < 5; k++) {
        const hit = intersectSegmentAABB(
          _locOx[k],
          _losOy[k],
          _locOz[k],
          _locDx[k],
          _losDy[k],
          _locDz[k],
          -layout.halfW,
          layout.halfW,
          slabBot,
          slabTop,
          -layout.halfD,
          layout.halfD
        );
        if (hit !== null && hit < bestT) {
          if (s < def.floors && hasStairs) {
            const hx = _locOx[k] + _locDx[k] * hit;
            const hz = _locOz[k] + _locDz[k] * hit;
            if (
              hx >= layout.stairMinX &&
              hx <= layout.stairMaxX &&
              hz < layout.corridorZMin - 0.05
            ) {
              continue;
            }
          }
          bestT = hit;
        }
      }
    }
  }

  // 2. Check Library C4 (exact curved glass cylinder + interior floor slabs + manager room walls + cupola)
  const c4x = LIBRARY_C4_CENTER[0];
  const c4z = LIBRARY_C4_CENTER[1];
  const c4TopY = WORLD_PLINTH_H + 3 * LIBRARY_C4_FLOOR_H + 0.15;
  if (Math.hypot(originX - c4x, originZ - c4z) <= LIBRARY_C4_RADIUS + segLen + 2.5) {
    // 2a. Outer circular glass wall (skip only inside wide East ground doorway)
    if (rayMinY < c4TopY) {
      for (let k = 0; k < 5; k++) {
        const hit = intersectSegmentCircleXZ(
          _losOx[k],
          _losOy[k],
          _losOz[k],
          _losDx[k],
          _losDy[k],
          _losDz[k],
          c4x,
          c4z,
          LIBRARY_C4_RADIUS,
          0,
          c4TopY
        );
        if (hit !== null && hit < bestT) {
          const hx = _losOx[k] + _losDx[k] * hit;
          const hy = _losOy[k] + _losDy[k] * hit;
          const hz = _losOz[k] + _losDz[k] * hit;
          const inDoor =
            Math.abs(hz - c4z) <= 1.52 && hx > c4x + LIBRARY_C4_RADIUS - 1.5 && hy < 2.95;
          if (!inDoor) {
            bestT = hit;
          }
        }
      }
    }

    // 2b. Library C4 intermediate floor slabs (k = 1, 2, 3) skipping stairwell shaft on k = 1, 2
    for (let s = 1; s <= 3; s++) {
      const slabTop = WORLD_PLINTH_H + s * LIBRARY_C4_FLOOR_H + 0.04;
      const slabBot = slabTop - 0.22;
      if (rayMaxY < slabBot || rayMinY > slabTop) continue;
      for (let k = 0; k < 5; k++) {
        const hit = intersectSegmentAABB(
          _losOx[k],
          _losOy[k],
          _losOz[k],
          _losDx[k],
          _losDy[k],
          _losDz[k],
          c4x - LIBRARY_C4_RADIUS,
          c4x + LIBRARY_C4_RADIUS,
          slabBot,
          slabTop,
          c4z - LIBRARY_C4_RADIUS,
          c4z + LIBRARY_C4_RADIUS
        );
        if (hit !== null && hit < bestT) {
          const hx = _losOx[k] + _losDx[k] * hit;
          const hz = _losOz[k] + _losDz[k] * hit;
          if (Math.hypot(hx - c4x, hz - c4z) > LIBRARY_C4_RADIUS + 0.05) continue;
          if (
            s < 3 &&
            hx >= c4x + LIBRARY_C4_STAIR.minX &&
            hx <= c4x + LIBRARY_C4_STAIR.maxX &&
            hz >= c4z + LIBRARY_C4_STAIR.minZ &&
            hz <= c4z + LIBRARY_C4_STAIR.maxZ
          ) {
            continue;
          }
          bestT = hit;
        }
      }
    }

    // 2c. Library C4 Manager / Quiet Study Room walls (all 3 floors) + Roof Cupola
    const mgr = LIBRARY_C4_MANAGER_ROOM;
    const mgrMinX = c4x + mgr.cx - mgr.width / 2;
    const mgrMaxX = c4x + mgr.cx + mgr.width / 2;
    const mgrMinZ = c4z + mgr.cz - mgr.depth / 2;
    const mgrMaxZ = c4z + mgr.cz + mgr.depth / 2;
    for (let f = 0; f < 3; f++) {
      const wMinY = WORLD_PLINTH_H + f * LIBRARY_C4_FLOOR_H;
      const wMaxY = wMinY + mgr.wallH;
      if (rayMaxY < wMinY || rayMinY > wMaxY) continue;
      checkWorldBoxAllRays(mgrMinX - 0.08, mgrMinX + 0.08, wMinY, wMaxY, mgrMinZ, mgrMaxZ);
      checkWorldBoxAllRays(mgrMinX, mgrMaxX, wMinY, wMaxY, mgrMinZ - 0.08, mgrMinZ + 0.08);
      checkWorldBoxAllRays(mgrMinX, mgrMaxX, wMinY, wMaxY, mgrMaxZ - 0.08, mgrMaxZ + 0.08);
      checkWorldBoxAllRays(
        mgrMaxX - 0.08,
        mgrMaxX + 0.08,
        wMinY,
        wMaxY,
        mgrMinZ,
        c4z + mgr.cz - mgr.doorHalfZ
      );
      checkWorldBoxAllRays(
        mgrMaxX - 0.08,
        mgrMaxX + 0.08,
        wMinY,
        wMaxY,
        c4z + mgr.cz + mgr.doorHalfZ,
        mgrMaxZ
      );
    }
    if (rayMaxY >= C4_CUPOLA_BASE_Y + 0.2) {
      for (let k = 0; k < 5; k++) {
        const hit = intersectSegmentCircleXZ(
          _losOx[k],
          _losOy[k],
          _losOz[k],
          _losDx[k],
          _losDy[k],
          _losDz[k],
          c4x - 0.9,
          c4z - 0.8,
          2.2,
          C4_CUPOLA_BASE_Y + 0.2,
          C4_CUPOLA_BASE_Y + 3.2
        );
        if (hit !== null && hit < bestT) bestT = hit;
      }
    }
  }

  // 3. Check Stadium Grandstand solid concrete walls & tunnel walls
  if (
    Math.abs(originX - STADIUM_CENTER_X) <= 45 + segLen &&
    Math.abs(originZ - STADIUM_CENTER_Z) <= 55 + segLen
  ) {
    const stCols = getStadiumWorldColliders();
    for (let i = 0; i < stCols.length; i++) {
      const col = stCols[i];
      if (col.type !== 'box') continue;
      checkWorldBoxAllRays(
        col.minX,
        col.maxX,
        col.minY ?? 0,
        col.maxY ?? 5.5,
        col.minZ,
        col.maxZ
      );
    }
  }

  // 4. Check solid outdoor campus walls, gates, booths, fences, swimming pool, sports hall & monuments
  for (let i = 0; i < CAMPUS_COLLIDERS.length; i++) {
    const col = CAMPUS_COLLIDERS[i];
    const cMaxY = col.maxY ?? 3.0;
    if (cMaxY < 1.55) continue;
    if (col.id.startsWith('col-sky-')) continue;

    if (col.type === 'box') {
      // Skip slender canopy/corridor/lamp posts (< 0.55m wide in both X and Z) to prevent jitter
      if (col.maxX - col.minX < 0.55 && col.maxZ - col.minZ < 0.55) continue;
      checkWorldBoxAllRays(col.minX, col.maxX, col.minY ?? 0, cMaxY, col.minZ, col.maxZ);
    } else if (col.type === 'circle') {
      // Only occlude large solid structures (globes, rotundas, silos), skip thin tree trunks & poles
      if (col.radius < 1.2) continue;
      const cMinY = col.minY ?? 0;
      if (rayMaxY < cMinY || rayMinY > cMaxY) continue;
      if (
        rayMaxX < col.x - col.radius ||
        rayMinX > col.x + col.radius ||
        rayMaxZ < col.z - col.radius ||
        rayMinZ > col.z + col.radius
      ) {
        continue;
      }
      for (let k = 0; k < 5; k++) {
        const hit = intersectSegmentCircleXZ(
          _losOx[k],
          _losOy[k],
          _losOz[k],
          _losDx[k],
          _losDy[k],
          _losDz[k],
          col.x,
          col.z,
          col.radius,
          cMinY,
          cMaxY
        );
        if (hit !== null && hit < bestT) bestT = hit;
      }
    }
  }

  if (bestT < 1.0) {
    const hitDist = bestT * segLen;
    const margin = Math.min(0.24, hitDist * 0.45);
    const safeDist = Math.max(0.05, hitDist - margin);
    const scale = Math.min(1, safeDist / segLen);
    return {
      x: originX + wdx * scale,
      y: originY + wdy * scale,
      z: originZ + wdz * scale,
      occluded: true,
    };
  }

  return { x: desiredX, y: desiredY, z: desiredZ, occluded: false };
}

