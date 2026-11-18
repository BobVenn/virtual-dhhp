import { HeldItemType, WorldInteractable } from '../types/campus';
import {
  getBuildingLayout,
  getCanteenInteriorMetrics,
  getLibraryC4ShelfSlots,
  getLibraryC4WindowSeats,
  LIBRARY_C4_CENTER,
  LIBRARY_C4_FLOOR_H,
  LIBRARY_C4_MANAGER_ROOM,
  LIBRARY_C4_READING_TABLES,
  MODEL_CLASSROOM_A1,
  WALKABLE_BUILDINGS,
  WORLD_CORRIDOR_DEPTH,
  WORLD_FLOOR_H,
  WORLD_PLINTH_H,
} from './inWorldBuildings';
import { BENCH_POSITIONS } from '../components/three/CampusTerrain';
import { getAcademicRoomPlan, isAcademicClassroomRoom } from './classroomLayout';
import {
  getAdminDepartmentRoomName,
  getAdminRoomPlan,
  isAdminOfficeBuilding,
} from './adminOfficeLayout';
import {
  getLectureHallOffsetX,
  isLectureHallBuilding,
  isTieredLectureHall,
  LECTURE_HALL_SPEC,
} from './cZoneLayout';
import { OUTDOOR_FITNESS_INTERACTABLES } from './fitnessEquipment';
import { BANH_DA_CUA_INTERACTABLES } from './banhDaCuaStall';
import { TRACK_START_POS } from './campusShop';
import {
  buildStadiumKaraokeInteractable,
  buildStadiumSeatInteractables,
} from './stadium';
import { EVENT_2011_INTERACTABLE } from './event2011';

export interface CanteenMenuItem {
  id: HeldItemType;
  name: string;
  price: string;
  energyRestore: number;
  badge: string;
  description: string;
  accentHex: string;
}

export const CANTEEN_MENU_ITEMS: CanteenMenuItem[] = [
  {
    id: 'banh_mi',
    name: 'Bánh mì pate Hải Phòng',
    price: '15.000đ',
    energyRestore: 30,
    badge: '+30 Năng lượng',
    description: 'Bánh mì giòn rụm kèm pate gan béo ngậy chuẩn vị Đất Cảng, thơm lừng giờ giải lao.',
    accentHex: '#d97706',
  },
  {
    id: 'tra_cuc',
    name: 'Trà cúc Hải Phòng',
    price: '12.000đ',
    energyRestore: 25,
    badge: '+25 Năng lượng',
    description: 'Trà hoa cúc vàng thanh mát vị quất và cam thảo, thức uống đặc trưng của sinh viên ĐHHP.',
    accentHex: '#eab308',
  },
  {
    id: 'com_suat',
    name: 'Cơm suất sinh viên ĐHHP',
    price: '25.000đ',
    energyRestore: 45,
    badge: '+45 Năng lượng',
    description: 'Khay cơm nóng hổi đầy đủ sườn ram đậm đà, rau cải luộc xanh và canh chua giải nhiệt.',
    accentHex: '#e11d48',
  },
  {
    id: 'nuoc_mia',
    name: 'Nước mía trân châu mát lạnh',
    price: '10.000đ',
    energyRestore: 20,
    badge: '+20 Năng lượng',
    description: 'Ly nước mía ép tươi ngọt thanh giúp nạp lại năng lượng tức thì sau khi dạo quanh campus.',
    accentHex: '#16a34a',
  },
];

export interface TvChannelInfo {
  channel: number;
  code: string;
  headerTitle: string;
  headline: string;
  bullets: string[];
  tickerText: string;
  bgStart: string;
  bgEnd: string;
  accentColor: string;
  toastText: string;
}

export const TV_CHANNELS: Record<number, TvChannelInfo> = {
  0: {
    channel: 0,
    code: 'OFF',
    headerTitle: 'TIVI ĐÃ TẮT',
    headline: 'Màn hình đang ở chế độ nghỉ',
    bullets: [],
    tickerText: 'Bấm phím E để bật lại Tivi và xem bản tin ĐH Hải Phòng',
    bgStart: '#020617',
    bgEnd: '#0f172a',
    accentColor: '#334155',
    toastText: 'Đã tắt Tivi · Bấm E lần nữa để bật kênh ĐHHP News.',
  },
  1: {
    channel: 1,
    code: 'CH 1 · LIVE',
    headerTitle: 'ĐHHP NEWS · BẢN TIN SINH VIÊN',
    headline: 'CHUYỂN ĐỔI SỐ CAMPUS 171 PHAN ĐĂNG LƯU',
    bullets: [
      '• Ra mắt mô hình Campus 3D Đại học Hải Phòng',
      '• Nhà A1 & Thư viện tròn C4 mở cửa đón sinh viên',
      '• Căng-tin phục vụ đặc sản Bánh mì pate & Trà cúc',
    ],
    tickerText: 'TIN MỚI: Chào đón tân sinh viên K27 Đại học Hải Phòng tại Kiến An',
    bgStart: '#0c2d57',
    bgEnd: '#1e40af',
    accentColor: '#ef4444',
    toastText: 'Kênh 1 (ĐHHP NEWS): Bản tin Sinh viên & Campus thông minh 171 Phan Đăng Lưu.',
  },
  2: {
    channel: 2,
    code: 'CH 2 · EDU',
    headerTitle: 'HẢI PHÒNG EDU · HỌC BỔNG & SỰ KIỆN',
    headline: 'CHƯƠNG TRÌNH HỌC BỔNG KHUYẾN HỌC 2026',
    bullets: [
      '• Học bổng Tài năng cho sinh viên NCKH xuất sắc',
      '• Kết nối thực tập doanh nghiệp Cảng & Khu công nghiệp',
      '• Đăng ký tín chỉ trực tuyến tại Cổng thông tin ĐHHP',
    ],
    tickerText: 'THÔNG BÁO: Tuần lễ Nghiên cứu Khoa học Sinh viên tổ chức tại Giảng đường B5',
    bgStart: '#064e3b',
    bgEnd: '#0f766e',
    accentColor: '#f59e0b',
    toastText: 'Kênh 2 (HẢI PHÒNG EDU): Thông tin học bổng, NCKH & Ngày hội Việc làm ĐHHP.',
  },
  3: {
    channel: 3,
    code: 'CH 3 · SPORT',
    headerTitle: 'CLB & THỂ THAO SINH VIÊN ĐHHP',
    headline: 'GIẢI BÓNG ĐÁ & HỘI THAO TRUYỀN THỐNG',
    bullets: [
      '• Khai mạc Giải Bóng đá Nam/Nữ SV tại Sân vận động',
      '• CLB Tình nguyện tiếp sức mùa thi & hướng dẫn tân SV',
      '• Bể bơi & Nhà thi đấu đa năng mở cửa hàng ngày',
    ],
    tickerText: 'THỂ THAO: Cổ vũ đội tuyển Bóng đá & Cầu lông Đại học Hải Phòng cuối tuần này!',
    bgStart: '#4c0519',
    bgEnd: '#9f1239',
    accentColor: '#38bdf8',
    toastText: 'Kênh 3 (THỂ THAO & CLB): Sôi động Giải thể thao & Hoạt động Đoàn - Hội ĐHHP.',
  },
};

export interface HpuKnowledgeEntry {
  id: string;
  category: 'history' | 'quiz';
  sourceBadge: string;
  title: string;
  historyFact: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const HPU_QUIZZES_AND_LORE: HpuKnowledgeEntry[] = [
  {
    id: 'hpu-1959',
    category: 'history',
    sourceBadge: 'Lịch sử ĐH Hải Phòng · Cột mốc 1959',
    title: 'Tiền thân lâu đời hơn 65 năm truyền thống',
    historyFact:
      'Trường Đại học Hải Phòng khởi nguồn từ Phân hiệu Trường Sư phạm cấp II Hải Phòng thành lập năm 1959, trải qua nhiều giai đoạn nâng cấp thành Cao đẳng Sư phạm, Đại học Sư phạm Hải Phòng và chính thức mang tên Trường Đại học Hải Phòng từ năm 2004.',
    question: 'Tiền thân đầu tiên của Trường Đại học Hải Phòng được thành lập vào năm nào?',
    options: ['1959', '1975', '1991', '2004'],
    correctIndex: 0,
    explanation:
      'Chính xác! Năm 1959 đánh dấu sự ra đời của Trường Sư phạm cấp II Hải Phòng — nền móng hơn 65 năm xây dựng và phát triển của ĐH Hải Phòng.',
  },
  {
    id: 'hpu-address',
    category: 'quiz',
    sourceBadge: 'Địa danh Campus · Kiến An',
    title: 'Trụ sở chính 171 Phan Đăng Lưu',
    historyFact:
      'Cơ sở chính của Trường Đại học Hải Phòng tọa lạc tại số 171 đường Phan Đăng Lưu, phường Ngọc Sơn, quận Kiến An, TP. Hải Phòng với quần thể giảng đường Khu A, B, C, Thư viện tròn C4, Khu thể thao và Trung tâm GDQP-AN.',
    question: 'Cơ sở chính của Trường Đại học Hải Phòng hiện nay nằm trên tuyến đường nào ở quận Kiến An?',
    options: [
      '171 Lạch Tray',
      '171 Phan Đăng Lưu',
      '484 Trần Nhân Tông',
      '20 Trần Phú',
    ],
    correctIndex: 1,
    explanation:
      'Chuẩn luôn! 171 Phan Đăng Lưu, Kiến An là địa chỉ quen thuộc gắn bó với bao thế hệ sinh viên Đại học Hải Phòng.',
  },
  {
    id: 'hpu-c4',
    category: 'history',
    sourceBadge: 'Kiến trúc Thư viện C4',
    title: 'Thư viện Trung tâm hình trụ tròn độc đáo',
    historyFact:
      'Thư viện Nhà C4 nổi bật với thiết kế hình khối trụ tròn 3 tầng vách kính xanh đón ánh sáng tự nhiên. Tầng 1 có quầy Information Desk và 2 phòng Lab đa phương tiện; tầng 2 & 3 bố trí kệ sách vòng cung cùng hàng trăm chỗ ngồi đọc yên tĩnh.',
    question: 'Khu vực quầy Information Desk và hai phòng Lab đa phương tiện của Thư viện C4 nằm ở tầng mấy?',
    options: ['Tầng 1', 'Tầng 2', 'Tầng 3', 'Tầng hầm'],
    correctIndex: 0,
    explanation:
      'Đúng rồi! Tầng 1 Thư viện C4 là nơi đặt quầy Information Desk với cô thủ thư trực hỗ trợ tra cứu và 2 phòng Lab 1–2.',
  },
  {
    id: 'hpu-zones',
    category: 'quiz',
    sourceBadge: 'Sơ đồ Khu giảng đường',
    title: 'Hệ thống Khu A, B, C & GDQP-AN',
    historyFact:
      'Từ Cổng chính Phan Đăng Lưu bước vào, phía Đông Nam là cụm Khu A với Hội trường lớn A1 (1 tầng) ở trung tâm sân và Khu Hiệu bộ A8 cùng các dãy A2, A3, A5, A6, A7, A9; chính giữa là Khu B (B3–B10) và phía Tây là Khu C (C1–C9).',
    question: 'Hội trường lớn 1 tầng nằm ở trung tâm sân trong Khu A mang ký hiệu tòa nhà nào?',
    options: ['Nhà C4', 'Nhà B3', 'Hội trường A1', 'Nhà G1'],
    correctIndex: 2,
    explanation:
      'Chính xác! Tòa A1 là Hội trường lớn 1 tầng bề thế nằm ngay trung tâm sân Khu A với mặt kính xanh và sảnh 2 cột tròn trắng.',
  },
  {
    id: 'hpu-food',
    category: 'quiz',
    sourceBadge: 'Đời sống Sinh viên Đất Cảng',
    title: 'Hương vị Căng-tin & Ẩm thực Hải Phòng',
    historyFact:
      'Ngoài giờ lên lớp tại giảng đường, sinh viên ĐH Hải Phòng thường tụ tập tại Căng-tin Khu B8 hoặc Khu C để thưởng thức cơm suất, bánh mì pate Hải Phòng giòn thơm và trà cúc ấm áp mỗi dịp thu về.',
    question: 'Món đồ uống & thức ăn đặc sản Hải Phòng nào xuất hiện ngay trong thực đơn Căng-tin trường?',
    options: [
      'Phở bò & Cà phê trứng',
      'Bánh mì pate & Trà cúc Hải Phòng',
      'Bún bò Huế & Chè bưởi',
      'Cơm tấm & Trà đào',
    ],
    correctIndex: 1,
    explanation:
      'Tuyệt vời! Bánh mì pate Hải Phòng và Trà cúc chính là bộ đôi đặc sản biểu tượng của Đất Cảng.',
  },
  {
    id: 'hpu-mission',
    category: 'history',
    sourceBadge: 'Sứ mạng & Tầm nhìn ĐHHP',
    title: 'Trung tâm đào tạo đa ngành vùng Duyên hải Bắc Bộ',
    historyFact:
      'Ngày nay, Trường Đại học Hải Phòng đào tạo đa ngành từ Sư phạm, Công nghệ thông tin, Kinh tế, Ngoại ngữ đến Kỹ thuật & Du lịch, góp phần cung cấp nguồn nhân lực chất lượng cao phục vụ phát triển kinh tế – xã hội thành phố Cảng.',
    question: 'Khoa Công nghệ Thông tin (FIT) của trường gắn liền với cụm tòa nhà nào ở phía Tây?',
    options: ['Khu A2–A5', 'Khu C3 – Khu C', 'Khu B9–B10', 'Ký túc xá K4'],
    correctIndex: 1,
    explanation:
      'Chính xác! Biểu tượng "I ♥ FIT" nằm ngay trước Nhà C3 thuộc cụm giảng đường Khu C.',
  },
];

function toWorld(
  lx: number,
  lz: number,
  cx: number,
  cz: number,
  ry: number
): [number, number] {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return [cx + lx * c + lz * s, cz - lx * s + lz * c];
}

function buildCampusInteractables(): WorldInteractable[] {
  const items: WorldInteractable[] = [];
  let quizCursor = 0;

  // 1. WALKABLE BUILDINGS: Canteens, Model Classroom A1, Other Classrooms & Admin
  for (const def of WALKABLE_BUILDINGS) {
    const layout = getBuildingLayout(def);
    const [cx, cz] = def.center;
    const ry = def.rotationY;

    if (def.interiorType === 'canteen') {
      const m = getCanteenInteriorMetrics(def);
      const yF0 = WORLD_PLINTH_H;

      // 1a. Quầy đồ ăn & Người bán hàng ở Căng-tin (Floor 1)
      [-0.85, 0.85].forEach((dzOffset, idx) => {
        const [wx, wz] = toWorld(m.counterX + 0.65, m.counterZ + dzOffset, cx, cz, ry);
        items.push({
          id: `${def.id}-vendor-${idx}`,
          kind: 'canteen_vendor',
          title: `Quầy Căng-tin (${def.code})`,
          promptLabel: 'Mở thực đơn mua đồ ăn / nước uống',
          buildingId: def.id,
          floorIdx: 0,
          x: wx,
          y: yF0,
          z: wz,
        });
      });

      // 1b. Tivi treo tường Căng-tin (Floor 1)
      {
        const [wx, wz] = toWorld(m.tvX, m.tvZ + 0.68, cx, cz, ry);
        items.push({
          id: `${def.id}-tv`,
          kind: 'tv',
          title: `Tivi bản tin (${def.code})`,
          promptLabel: 'Bật/tắt & Chuyển kênh Tivi ĐHHP',
          buildingId: def.id,
          floorIdx: 0,
          x: wx,
          y: yF0,
          z: wz,
          tvId: `${def.id}-tv`,
        });
      }

      // 1c. Bàn ghế Căng-tin (skip 4 spots occupied by seated student NPCs)
      for (let fIdx = 0; fIdx < def.floors; fIdx++) {
        const yFloor = WORLD_PLINTH_H + fIdx * WORLD_FLOOR_H;
        m.tables.forEach((tbl, tIdx) => {
          ([-0.35, 0.35] as const).forEach((benchDz) => {
            const occupiedFloor0 =
              (tIdx === 0 && benchDz > 0) ||
              (tIdx === 3 && benchDz < 0) ||
              (tIdx === 4 && benchDz < 0) ||
              (tIdx === 7 && benchDz > 0);
            const occupiedUpper =
              (tIdx === 0 && benchDz > 0) ||
              (tIdx === 3 && benchDz < 0) ||
              (tIdx === 4 && benchDz < 0);
            if ((fIdx === 0 && occupiedFloor0) || (fIdx > 0 && occupiedUpper)) {
              return;
            }

            const [wx, wz] = toWorld(tbl.x, tbl.z + benchDz, cx, cz, ry);
            const localYaw = benchDz < 0 ? 0 : Math.PI;
            items.push({
              id: `${def.id}-f${fIdx}-seat-${tIdx}-${benchDz > 0 ? 'b' : 'f'}`,
              kind: 'seat',
              title: `Bàn ăn Căng-tin ${def.code}`,
              promptLabel: 'Ngồi xuống nghỉ ngơi',
              buildingId: def.id,
              floorIdx: fIdx,
              x: wx,
              y: yFloor,
              z: wz,
              seatPos: [wx, yFloor + 0.43, wz],
              seatYaw: localYaw + ry,
            });
          });
        });
      }
      continue;
    }

    // 2. HỘI TRƯỜNG LỚN A1 (1 TẦNG)
    if (def.id === 'bld-a1') {
      const yF0 = WORLD_PLINTH_H;

      // 2a. Bảng chuyên đề / lịch sử trên sân khấu Hội trường A1
      {
        const [wx, wz] = toWorld(-3.65, -8.35, cx, cz, ry);
        items.push({
          id: 'bld-a1-chalkboard',
          kind: 'chalkboard',
          title: 'Bảng chuyên đề Hội trường A1',
          promptLabel: 'Đọc câu đố & Lịch sử ĐH Hải Phòng',
          buildingId: 'bld-a1',
          floorIdx: 0,
          x: wx,
          y: yF0 + MODEL_CLASSROOM_A1.podiumHeight,
          z: wz,
          quizIndex: 0,
        });
      }

      // 2b. Màn hình LED / Tivi trung tâm Hội trường A1
      {
        const [wx, wz] = toWorld(0.25, -8.35, cx, cz, ry);
        items.push({
          id: 'bld-a1-tv',
          kind: 'tv',
          title: 'Màn hình LED Hội trường A1',
          promptLabel: 'Bật/tắt & Chuyển kênh LED ĐHHP',
          buildingId: 'bld-a1',
          floorIdx: 0,
          x: wx,
          y: yF0 + MODEL_CLASSROOM_A1.podiumHeight,
          z: wz,
          tvId: 'bld-a1-tv',
        });
      }

      // 2c. 4 dãy ghế nệm đỏ Hội trường A1 (hướng mặt về sân khấu phía Bắc -Z -> seatYaw = PI + ry)
      MODEL_CLASSROOM_A1.rowZs.forEach((rz, rIdx) => {
        MODEL_CLASSROOM_A1.colXs.forEach((colX, cIdx) => {
          [-1.08, 0, 1.08].forEach((seatOff, sIdx) => {
            const [wx, wz] = toWorld(colX + seatOff, rz + 0.24, cx, cz, ry);
            items.push({
              id: `bld-a1-seat-${rIdx}-${cIdx}-${sIdx}`,
              kind: 'seat',
              title: 'Ghế đại biểu / sinh viên Hội trường A1',
              promptLabel: 'Ngồi vào hàng ghế Hội trường A1',
              buildingId: 'bld-a1',
              floorIdx: 0,
              x: wx,
              y: yF0,
              z: wz,
              seatPos: [wx, yF0 + 0.44, wz],
              seatYaw: Math.PI + ry,
            });
          });
        });
      });
    }

    // 3. CÁC GIẢNG ĐƯỜNG & PHÒNG HỌC KHÁC (Bảng xanh & Ghế bàn học trên tầng 1–3)
    const qIdx = quizCursor++ % HPU_QUIZZES_AND_LORE.length;
    const room0 = layout.rooms[0];
    if (room0) {
      const roomMidZ = (-def.depth / 2 + (def.depth / 2 - WORLD_CORRIDOR_DEPTH)) / 2;
      if (def.id !== 'bld-a1') {
        const [bx, bz] = toWorld(
          room0.centerX - (room0.maxX - room0.minX) * 0.26,
          roomMidZ,
          cx,
          cz,
          ry
        );
        const isAdminBld = isAdminOfficeBuilding(def);
        items.push({
          id: `${def.id}-chalkboard`,
          kind: 'chalkboard',
          title: isAdminBld
            ? `Bảng thủ tục hành chính ${def.code}.101`
            : `Bảng xanh ${def.code}.101`,
          promptLabel: isAdminBld
            ? 'Xem hướng dẫn xin giấy tờ & Câu đố ĐHHP'
            : 'Đọc câu đố & Lịch sử ĐH Hải Phòng',
          buildingId: def.id,
          floorIdx: 0,
          x: bx,
          y: WORLD_PLINTH_H,
          z: bz,
          quizIndex: qIdx,
        });
      }

      if (def.interiorType === 'classroom' || def.interiorType === 'admin') {
        for (let fIdx = 0; fIdx < def.floors; fIdx++) {
          const yFloor = WORLD_PLINTH_H + fIdx * WORLD_FLOOR_H;
          layout.rooms.forEach((rm, rIdx) => {
            if (def.id === 'bld-a1' && fIdx === 0 && rIdx === 0) return;

            if (isTieredLectureHall(def.id, fIdx)) {
              const s = LECTURE_HALL_SPEC;
              const offX = getLectureHallOffsetX(def.id);
              const [px, pz] = toWorld(s.podiumMaxX + offX + 0.35, s.screenZ, cx, cz, ry);
              items.push({
                id: `${def.id}-f0-r0-proj`,
                kind: 'tv',
                title: `Máy chiếu Giảng đường ${def.code}.101`,
                promptLabel: 'Bật/tắt & Đổi slide Máy chiếu',
                buildingId: def.id,
                floorIdx: fIdx,
                x: px,
                y: yFloor,
                z: pz,
                tvId: `${def.id}-tv`,
              });

              s.tiers.forEach((tier) => {
                const tierY = yFloor + tier.rise;
                s.seatZs.forEach((szLocal, sIdx) => {
                  const [sx, sz] = toWorld(tier.seatX + offX, szLocal, cx, cz, ry);
                  items.push({
                    id: `${def.id}-f0-tier-${tier.tierIdx}-seat-${sIdx}`,
                    kind: 'seat',
                    title: `Giảng đường ${def.code}.101 (Hàng ${tier.tierIdx + 1})`,
                    promptLabel: 'Ngồi vào bàn học',
                    buildingId: def.id,
                    floorIdx: fIdx,
                    x: sx,
                    y: tierY,
                    z: sz,
                    seatPos: [sx, tierY + 0.43, sz],
                    seatYaw: -Math.PI / 2 + ry,
                  });
                });
              });
            } else if (isAcademicClassroomRoom(def, fIdx, rIdx)) {
              const plan = getAcademicRoomPlan(def, layout, rm);
              const isC8C9 = isLectureHallBuilding(def.id);
              const [tvx, tvz] = toWorld(plan.frontWallX + 0.85, plan.tvZ, cx, cz, ry);
              items.push({
                id: `${def.id}-f${fIdx}-r${rIdx}-tv`,
                kind: 'tv',
                title: isC8C9
                  ? `Máy chiếu ${def.code}.${fIdx + 1}0${rIdx + 1}`
                  : `Tivi phòng ${def.code}.${fIdx + 1}0${rIdx + 1}`,
                promptLabel: isC8C9 ? 'Bật/tắt & Đổi slide Máy chiếu' : 'Bật/tắt & Chuyển kênh Tivi',
                buildingId: def.id,
                floorIdx: fIdx,
                x: tvx,
                y: yFloor,
                z: tvz,
                tvId: `${def.id}-tv`,
              });

              plan.desks.forEach((desk, dIdx) => {
                desk.seatOffsetsZ.forEach((offZ, sIdx) => {
                  const [sx, sz] = toWorld(desk.x + 0.22, desk.z + offZ, cx, cz, ry);
                  items.push({
                    id: `${def.id}-f${fIdx}-r${rIdx}-seat-${dIdx}-${sIdx}`,
                    kind: 'seat',
                    title: `Bàn học ${def.code}.${fIdx + 1}0${rIdx + 1}`,
                    promptLabel: 'Ngồi vào bàn học',
                    buildingId: def.id,
                    floorIdx: fIdx,
                    x: sx,
                    y: yFloor,
                    z: sz,
                    seatPos: [sx, yFloor + 0.43, sz],
                    seatYaw: -Math.PI / 2 + ry,
                  });
                });
              });
            } else if (isAdminOfficeBuilding(def)) {
              const plan = getAdminRoomPlan(def, layout, rm);
              const deptTitle = getAdminDepartmentRoomName(
                def.id,
                def.roomPrefix,
                fIdx,
                rIdx
              );
              const [prx, prz] = toWorld(
                plan.printerX,
                plan.printerZ + 0.14,
                cx,
                cz,
                ry
              );
              items.push({
                id: `${def.id}-f${fIdx}-r${rIdx}-office`,
                kind: 'office_service',
                title: `Máy in & Hồ sơ · ${deptTitle}`,
                promptLabel: 'Xin giấy xác nhận & In hồ sơ SV',
                buildingId: def.id,
                floorIdx: fIdx,
                x: prx,
                y: yFloor,
                z: prz,
              });

              plan.workstations.forEach((ws, wIdx) => {
                const [sx, sz] = toWorld(ws.x, ws.visitorChairZ, cx, cz, ry);
                items.push({
                  id: `${def.id}-f${fIdx}-r${rIdx}-admin-seat-${wIdx}`,
                  kind: 'seat',
                  title: deptTitle,
                  promptLabel: ws.hasGlassCounter
                    ? 'Ngồi quầy Một cửa làm thủ tục / xin giấy tờ'
                    : 'Ngồi bàn làm việc gặp cán bộ phụ trách',
                  buildingId: def.id,
                  floorIdx: fIdx,
                  x: sx,
                  y: yFloor,
                  z: sz,
                  seatPos: [sx, yFloor + 0.43, sz],
                  seatYaw: Math.PI + ry,
                });
              });
            } else if (fIdx < Math.min(2, def.floors)) {
              [-0.55, 1.05].forEach((dz, dIdx) => {
                const [sx, sz] = toWorld(rm.centerX + 0.2, roomMidZ + dz, cx, cz, ry);
                items.push({
                  id: `${def.id}-f${fIdx}-r${rIdx}-seat-${dIdx}`,
                  kind: 'seat',
                  title: `Bàn ghế ${def.code}.${fIdx + 1}0${rIdx + 1}`,
                  promptLabel: 'Ngồi xuống nghỉ ngơi',
                  buildingId: def.id,
                  floorIdx: fIdx,
                  x: sx,
                  y: yFloor,
                  z: sz,
                  seatPos: [sx, yFloor + 0.43, sz],
                  seatYaw: Math.PI + ry,
                });
              });
            }
          });
        }
      }
    }
  }

  // 4. THƯ VIỆN TRÒN C4 MỞ RỘNG: Kệ sách vòng cung, Quầy Thủ thư, Bàn đọc lớn & Dãy Ghế Đọc Sách Ngắm Cảnh Tầng 2–3
  const [libCx, libCz] = LIBRARY_C4_CENTER;
  const c4Shelves = getLibraryC4ShelfSlots();
  c4Shelves.forEach((slot, si) => {
    const sinA = Math.sin(slot.yaw);
    const cosA = Math.cos(slot.yaw);
    // Walkable approach point 0.65m inward from the shelf front
    const px = libCx + slot.x - sinA * 0.65;
    const pz = libCz + slot.z - cosA * 0.65;
    items.push({
      id: `c4-f${slot.floorIdx}-shelf-${slot.slotIdx}`,
      kind: 'bookshelf',
      title: `Kệ sách Thư viện C4 (Tầng ${slot.floorIdx + 1})`,
      promptLabel: 'Đọc sách · Lịch sử & Câu đố ĐHHP',
      buildingId: 'bld-c4',
      floorIdx: slot.floorIdx,
      x: px,
      y: slot.y,
      z: pz,
      quizIndex: (si + slot.floorIdx * 2) % HPU_QUIZZES_AND_LORE.length,
    });
  });

  // 4b. Cô Thủ thư tại Quầy Information Desk Tầng 1 Thư viện C4
  items.push({
    id: 'c4-librarian-interact',
    kind: 'librarian',
    title: 'Cô Thủ thư · Quầy trực Thư viện C4',
    promptLabel: 'Trò chuyện & Mở Thử thách Thư viện',
    buildingId: 'bld-c4',
    floorIdx: 0,
    x: libCx + 3.55,
    y: WORLD_PLINTH_H,
    z: libCz,
    quizIndex: 0,
  });

  // 4c. Ghế phòng Phụ trách & Đọc nhóm (Tầng 1, 2, 3)
  const mgr = LIBRARY_C4_MANAGER_ROOM;
  [0, 1, 2].forEach((fIdx) => {
    const yF = WORLD_PLINTH_H + fIdx * LIBRARY_C4_FLOOR_H;
    const sx = libCx + mgr.cx - 0.08;
    const sz = libCz + mgr.cz + 0.3;
    items.push({
      id: `c4-f${fIdx}-mgr-seat`,
      kind: 'seat',
      title: `Phòng Phụ trách & Đọc nhóm (Tầng ${fIdx + 1} C4)`,
      promptLabel: 'Ngồi trao đổi & đọc tài liệu chuyên đề',
      buildingId: 'bld-c4',
      floorIdx: fIdx,
      x: sx,
      y: yF,
      z: sz,
      seatPos: [sx, yF + 0.45, sz],
      seatYaw: -Math.PI / 2,
    });
  });

  // 4d. Bàn đọc trung tâm rộng rãi trên Tầng 2 & Tầng 3 (6 bàn × 4 ghế / tầng)
  [1, 2].forEach((fIdx) => {
    const yF = WORLD_PLINTH_H + fIdx * LIBRARY_C4_FLOOR_H;
    LIBRARY_C4_READING_TABLES.forEach((tbl, ti) => {
      const cosR = Math.cos(tbl.rotY);
      const sinR = Math.sin(tbl.rotY);
      let cIdx = 0;
      [-tbl.length * 0.26, tbl.length * 0.26].forEach((cxLocal) => {
        [-tbl.width * 0.56, tbl.width * 0.56].forEach((czLocal) => {
          const wx = libCx + tbl.x + cosR * cxLocal + sinR * czLocal;
          const wz = libCz + tbl.z - sinR * cxLocal + cosR * czLocal;
          const chairYaw = tbl.rotY + (czLocal > 0 ? Math.PI : 0);
          items.push({
            id: `c4-f${fIdx}-chair-${ti}-${cIdx++}`,
            kind: 'seat',
            title: `Ghế đọc Thư viện C4 (Tầng ${fIdx + 1})`,
            promptLabel: 'Ngồi xuống đọc sách',
            buildingId: 'bld-c4',
            floorIdx: fIdx,
            x: wx,
            y: yF,
            z: wz,
            seatPos: [wx, yF + 0.45, wz],
            seatYaw: chairYaw,
          });
        });
      });
    });
  });

  // 4e. Dãy ghế đọc sách & ngắm cảnh sân trường sát vách kính cong Tầng 2 & Tầng 3 (quay mặt hướng ra ngoài kính!)
  const windowSeats = getLibraryC4WindowSeats();
  windowSeats.forEach((ws) => {
    const wx = libCx + ws.seatX;
    const wz = libCz + ws.seatZ;
    items.push({
      id: `c4-f${ws.floorIdx}-winseat-${ws.seatIdx}`,
      kind: 'seat',
      title: `Ghế Đọc sách & Ngắm cảnh (Tầng ${ws.floorIdx + 1} C4)`,
      promptLabel: 'Ngồi đọc sách & ngắm toàn cảnh sân trường',
      buildingId: 'bld-c4',
      floorIdx: ws.floorIdx,
      x: wx,
      y: ws.yFloor,
      z: wz,
      seatPos: [wx, ws.yFloor + 0.46, wz],
      seatYaw: ws.ang,
    });
  });

  // 5. GHẾ ĐÁ SÂN TRƯỜNG & CỤM BÀN GHẾ MÁI KÍNH C1–C2
  BENCH_POSITIONS.forEach((b, bi) => {
    const cosR = Math.cos(b.ry);
    const sinR = Math.sin(b.ry);
    [-0.42, 0.42].forEach((offX, si) => {
      const sx = b.x + cosR * offX;
      const sz = b.z - sinR * offX;
      items.push({
        id: `campus-bench-${bi}-${si}`,
        kind: 'seat',
        title: 'Ghế đá sân trường ĐHHP',
        promptLabel: 'Ngồi ghế đá nghỉ ngơi',
        buildingId: 'outdoor-campus',
        floorIdx: 0,
        x: sx,
        y: 0,
        z: sz,
        seatPos: [sx, 0.42, sz],
        seatYaw: b.ry,
      });
    });
  });

  [86.0, 89.5, 93.0].forEach((gz, gi) => {
    ([-0.62, 0.62] as const).forEach((dz, sideIdx) => {
      [-0.55, 0.55].forEach((dx, seatIdx) => {
        const sx = -41.5 + dx;
        const sz = gz + dz;
        items.push({
          id: `c2-pergola-seat-${gi}-${sideIdx}-${seatIdx}`,
          kind: 'seat',
          title: 'Bàn ghế mái kính Khu C1–C2',
          promptLabel: 'Ngồi nghỉ dưới mái kính',
          buildingId: 'outdoor-campus',
          floorIdx: 0,
          x: sx,
          y: 0,
          z: sz,
          seatPos: [sx, 0.42, sz],
          seatYaw: dz < 0 ? 0 : Math.PI,
        });
      });
    });
  });

  items.push(...OUTDOOR_FITNESS_INTERACTABLES);
  items.push(...BANH_DA_CUA_INTERACTABLES);
  items.push(...buildStadiumSeatInteractables());
  items.push(buildStadiumKaraokeInteractable());
  items.push(EVENT_2011_INTERACTABLE);
  items.push({
    id: 'svd-track-start',
    kind: 'track_start',
    title: 'Đường chạy Piste · SVĐ ĐHHP',
    promptLabel: 'Đua chạy 1 vòng Piste (+35 Xu)',
    buildingId: 'svd-tt',
    floorIdx: 0,
    x: TRACK_START_POS[0],
    y: 0,
    z: TRACK_START_POS[2],
  });

  return items;
}

export const CAMPUS_INTERACTABLES: WorldInteractable[] = buildCampusInteractables();

export const INTERACTABLE_BY_ID: Map<string, WorldInteractable> = new Map(
  CAMPUS_INTERACTABLES.map((item) => [item.id, item])
);
