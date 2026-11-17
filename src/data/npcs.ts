export interface CampusNpcDef {
  id: string;
  name: string;
  role: string;
  majorYear: string;
  isVolunteer: boolean;
  isGuard?: boolean;
  locationLabel: string;
  greeting: string;
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
  skinColor: string;
  mode: 'walk' | 'stand';
  waypoints?: [number, number][];
  standPos?: [number, number];
  standYaw?: number;
  speed?: number;
}

export const GATE_ONBOARDING_NPC_IDS = new Set([
  'npc-guard-cong-b',
  'npc-vol-cong-b',
  'npc-vol-cong-a',
  'npc-vol-cong-c',
]);

export interface NpcRuntimePos {
  id: string;
  x: number;
  z: number;
}

export const CAMPUS_NPCS: CampusNpcDef[] = [
  // ================= STANDING NPCs (Bảo vệ, SV Tình nguyện Cổng trường & Thư viện C4) =================
  {
    id: 'npc-guard-cong-b',
    name: 'Bác Hùng',
    role: 'Bảo vệ Cổng chính ĐHHP',
    majorYear: 'Tổ Bảo vệ · Trực Cổng 171 Phan Đăng Lưu',
    isVolunteer: true,
    isGuard: true,
    locationLabel: 'Phòng Bảo vệ · Cổng Chính (171 Phan Đăng Lưu)',
    greeting:
      'Chào tân sinh viên! Bác là Hùng, bảo vệ trực Cổng Chính 171 Phan Đăng Lưu. Chào mừng em gia nhập Đại học Hải Phòng — giữ Thẻ Sinh Viên cẩn thận và nhớ ghé Căng-tin nạp năng lượng nhé!',
    shirtColor: '#1e3a8a',
    pantsColor: '#0f172a',
    hairColor: '#374151',
    skinColor: '#e5b592',
    mode: 'stand',
    standPos: [-23.2, 115.6],
    standYaw: 0.55,
  },
  {
    id: 'npc-vol-cong-b',
    name: 'Minh Anh',
    role: 'Sinh viên Tình nguyện ĐHHP',
    majorYear: 'Sinh viên K22 · Khoa CNTT',
    isVolunteer: true,
    locationLabel: 'Cổng Chính (Cổng B)',
    greeting:
      'Chào bạn! Mình là Minh Anh, sinh viên tình nguyện trực tại Cổng Chính 171 Phan Đăng Lưu. Bạn muốn tìm đường tới giảng đường, thư viện hay hỏi gì về ĐHHP cứ nhắn mình nhé!',
    shirtColor: '#0284c7',
    pantsColor: '#1e293b',
    hairColor: '#1c1612',
    skinColor: '#ecc09e',
    mode: 'stand',
    standPos: [-15.2, 113.5],
    standYaw: 0.2,
  },
  {
    id: 'npc-std-cong-b',
    name: 'Hoàng Long',
    role: 'Sinh viên ĐHHP',
    majorYear: 'Sinh viên K24 · Khoa Kinh tế',
    isVolunteer: false,
    locationLabel: 'Cổng Chính (Cổng B)',
    greeting:
      'Chào cậu! Đi thẳng theo trục đại lộ trước mặt là lên thẳng Sân vận động đấy, còn rẽ phải ngay sau cổng là cụm giảng đường B3–B7.',
    shirtColor: '#e2e8f0',
    pantsColor: '#334155',
    hairColor: '#1e1b18',
    skinColor: '#e6b896',
    mode: 'stand',
    standPos: [-21.2, 115.2],
    standYaw: -0.35,
  },
  {
    id: 'npc-vol-cong-a',
    name: 'Thảo Vy',
    role: 'Sinh viên Tình nguyện ĐHHP',
    majorYear: 'Sinh viên K21 · Quản trị Kinh doanh',
    isVolunteer: true,
    locationLabel: 'Cổng A — Hội trường A1 & Khu A',
    greeting:
      'Xin chào! Mình là Thảo Vy, tình nguyện viên trực Cổng A. Đi thẳng vào sân là Hội trường Lớn A1 (1 tầng), bên trong góc Tây Bắc là Nhà Hiệu bộ A8 vách gỗ chữ vàng cùng các dãy A2–A9 nhé!',
    shirtColor: '#0284c7',
    pantsColor: '#1e293b',
    hairColor: '#2c1d16',
    skinColor: '#f1c7a6',
    mode: 'stand',
    standPos: [53.2, 113.0],
    standYaw: -0.2,
  },
  {
    id: 'npc-vol-cong-c',
    name: 'Tuấn Kiệt',
    role: 'Sinh viên Tình nguyện ĐHHP',
    majorYear: 'Sinh viên K22 · Khoa Điện – Điện tử',
    isVolunteer: true,
    locationLabel: 'Cổng C — Khu để xe & Khu C',
    greeting:
      'Chào bạn! Mình là Tuấn Kiệt, đang trực ở Cổng C. Qua trạm lấy vé xe ngay đây là bãi đỗ xe Khu C và dãy giảng đường C1, C3, Thư viện C4. Bạn cần hỏi đường đi đâu nè?',
    shirtColor: '#0284c7',
    pantsColor: '#0f172a',
    hairColor: '#181412',
    skinColor: '#e5b592',
    mode: 'stand',
    standPos: [-61.0, 113.2],
    standYaw: -0.15,
  },
  {
    id: 'npc-vol-thuvien',
    name: 'Khánh Linh',
    role: 'Sinh viên Tình nguyện ĐHHP',
    majorYear: 'Sinh viên K21 · Sư phạm Toán',
    isVolunteer: true,
    locationLabel: 'Thư viện Trung tâm C4',
    greeting:
      'Chào bạn! Mình là Khánh Linh, trực hỗ trợ trước cửa Thư viện C4 mới nâng cấp rộng thoáng. Tầng 1 có quầy Thủ thư, 2 phòng Lab và phòng phụ trách lớn; cầu thang đôi rộng đi lên tầng 2–3 có cả dãy ghế sát kính ngồi đọc sách ngắm toàn cảnh sân trường đó!',
    shirtColor: '#0284c7',
    pantsColor: '#1e293b',
    hairColor: '#261a14',
    skinColor: '#f0c8a8',
    mode: 'stand',
    standPos: [-24.1, 31.0],
    standYaw: Math.PI / 2,
  },
  {
    id: 'npc-std-thuvien',
    name: 'Đức Thịnh',
    role: 'Sinh viên ĐHHP',
    majorYear: 'Sinh viên K23 · Công nghệ Thông tin',
    isVolunteer: false,
    locationLabel: 'Cửa Thư viện C4',
    greeting:
      'Thư viện C4 giờ mở rộng thoáng cực kỳ! Bạn nhớ lên tầng 2 hoặc tầng 3 thử ngồi dãy ghế sát vách kính vừa đọc sách vừa ngắm sân trường nhé!',
    shirtColor: '#0f766e',
    pantsColor: '#1e293b',
    hairColor: '#1c1612',
    skinColor: '#e9ba97',
    mode: 'stand',
    standPos: [-24.1, 25.4],
    standYaw: Math.PI / 2 - 0.3,
  },

  // ================= 9 WALKING NPCs (Trục đường chính & đường dạo) =================
  {
    id: 'npc-walk-main-1',
    name: 'Gia Huy',
    role: 'Sinh viên Tình nguyện ĐHHP',
    majorYear: 'Sinh viên K22 · Kỹ thuật Phần mềm',
    isVolunteer: true,
    locationLabel: 'Đại lộ Trung tâm (làn Tây)',
    greeting:
      'Chào bạn! Mình là Gia Huy, đội tình nguyện hướng dẫn dọc đại lộ trung tâm. Bạn đang muốn đi tới tòa nhà hay khu vực nào của trường?',
    shirtColor: '#0284c7',
    pantsColor: '#1e293b',
    hairColor: '#1c1612',
    skinColor: '#ecc09e',
    mode: 'walk',
    waypoints: [
      [-20.4, 105],
      [-20.4, 65],
    ],
    speed: 1.55,
  },
  {
    id: 'npc-walk-main-2',
    name: 'Bảo Ngọc',
    role: 'Sinh viên ĐHHP',
    majorYear: 'Sinh viên K23 · Ngôn ngữ Anh',
    isVolunteer: false,
    locationLabel: 'Đại lộ Trung tâm (làn Tây)',
    greeting:
      'Từ đây rẽ trái vào nhánh đường ngay phía trước là qua Thư viện C4 và Nhà C5 Khoa Kế toán - Tài chính đấy bạn ơi!',
    shirtColor: '#be123c',
    pantsColor: '#1e293b',
    hairColor: '#2b1d15',
    skinColor: '#f2cab0',
    mode: 'walk',
    waypoints: [
      [-19.8, 60],
      [-19.8, 16],
    ],
    speed: 1.48,
  },
  {
    id: 'npc-walk-main-3',
    name: 'Quốc Bảo',
    role: 'Sinh viên ĐHHP',
    majorYear: 'Sinh viên K24 · Xây dựng',
    isVolunteer: false,
    locationLabel: 'Đại lộ Trung tâm (làn Đông)',
    greeting:
      'Hôm nay trường đông vui ghê! Nếu muốn ngắm toàn cảnh khuôn viên nhanh thì bấm phím V để bay lên cao nhé.',
    shirtColor: '#334155',
    pantsColor: '#0f172a',
    hairColor: '#161311',
    skinColor: '#e4b390',
    mode: 'walk',
    waypoints: [
      [-15.6, 68],
      [-15.6, 106],
    ],
    speed: 1.62,
  },
  {
    id: 'npc-walk-main-4',
    name: 'Phương Thảo',
    role: 'Sinh viên Tình nguyện ĐHHP',
    majorYear: 'Sinh viên K22 · Giáo dục Tiểu học',
    isVolunteer: true,
    locationLabel: 'Đại lộ Trung tâm (ngang Thư viện C4)',
    greeting:
      'Chào bạn! Mình là Phương Thảo, sinh viên tình nguyện khóa trên. Bạn cần hỏi đường sang Khu B, Khu GDQP hay Sân vận động thì cứ hỏi mình nhé!',
    shirtColor: '#0284c7',
    pantsColor: '#1e293b',
    hairColor: '#231712',
    skinColor: '#efc4a4',
    mode: 'walk',
    waypoints: [
      [-16.2, 62],
      [-16.2, 18],
    ],
    speed: 1.52,
  },
  {
    id: 'npc-walk-main-5',
    name: 'Trung Hiếu',
    role: 'Sinh viên ĐHHP',
    majorYear: 'Sinh viên K23 · Giáo dục Thể chất',
    isVolunteer: false,
    locationLabel: 'Đại lộ Trung tâm (hướng Sân vận động)',
    greeting:
      'Đi hết đoạn đường này lên phía Bắc là tới Sân vận động, Nhà thi đấu đa năng mái xanh và Bể bơi trường rồi!',
    shirtColor: '#b45309',
    pantsColor: '#1e293b',
    hairColor: '#1c1612',
    skinColor: '#e2b08d',
    mode: 'walk',
    waypoints: [
      [-19.6, 14],
      [-19.6, -24],
    ],
    speed: 1.7,
  },
  {
    id: 'npc-walk-main-6',
    name: 'Mai Chi',
    role: 'Sinh viên ĐHHP',
    majorYear: 'Sinh viên K24 · Kế toán',
    isVolunteer: false,
    locationLabel: 'Đại lộ Trung tâm (phía Bắc)',
    greeting:
      'Bạn đi bộ rẽ phải ở ngã tư phía trên sẽ tới Trung tâm Giáo dục Quốc phòng – An ninh đó!',
    shirtColor: '#4338ca',
    pantsColor: '#1e293b',
    hairColor: '#261a14',
    skinColor: '#f0c6a6',
    mode: 'walk',
    waypoints: [
      [-15.4, -20],
      [-15.4, 16],
    ],
    speed: 1.5,
  },
  {
    id: 'npc-walk-lib-promenade',
    name: 'Hải Đăng',
    role: 'Sinh viên ĐHHP',
    majorYear: 'Sinh viên K22 · Cơ khí',
    isVolunteer: false,
    locationLabel: 'Sân dạo trước Thư viện C4',
    greeting:
      'Tòa nhà hình bát giác ngay bên cạnh là Thư viện C4, bạn đi thẳng vào cửa chính để lên tham quan 3 tầng sách và phòng Lab nhé.',
    shirtColor: '#1e40af',
    pantsColor: '#334155',
    hairColor: '#181412',
    skinColor: '#e7b996',
    mode: 'walk',
    waypoints: [
      [-23.6, 20],
      [-23.6, 42],
    ],
    speed: 1.38,
  },
  {
    id: 'npc-walk-south-plaza',
    name: 'Ngọc Diệp',
    role: 'Sinh viên ĐHHP',
    majorYear: 'Sinh viên K23 · Văn học',
    isVolunteer: false,
    locationLabel: 'Sân sau Cổng Chính',
    greeting:
      'Cổng Chính có vòm chữ A và quả địa cầu xanh là điểm check-in quen thuộc của sinh viên ĐHHP mỗi mùa khai giảng.',
    shirtColor: '#047857',
    pantsColor: '#1e293b',
    hairColor: '#241914',
    skinColor: '#efc4a3',
    mode: 'walk',
    waypoints: [
      [-22.5, 107.2],
      [-13.5, 107.2],
    ],
    speed: 1.32,
  },
  {
    id: 'npc-walk-east-ave',
    name: 'Thành Đạt',
    role: 'Sinh viên ĐHHP',
    majorYear: 'Sinh viên K21 · Luật',
    isVolunteer: false,
    locationLabel: 'Trục đường Đông (Khu A – GDQP)',
    greeting:
      'Trục đường này nối thẳng từ Khu Hiệu bộ A1 lên Vườn Cây và Trung tâm Giáo dục Quốc phòng – An ninh đấy bạn!',
    shirtColor: '#475569',
    pantsColor: '#0f172a',
    hairColor: '#1a1512',
    skinColor: '#e6b795',
    mode: 'walk',
    waypoints: [
      [29.2, 98],
      [29.2, 54],
    ],
    speed: 1.58,
  },
];

// Mutable runtime coordinate cache updated by CampusNpcs each frame (zero React re-renders)
export const NPC_RUNTIME_POSITIONS: NpcRuntimePos[] = CAMPUS_NPCS.map((npc) => ({
  id: npc.id,
  x: npc.mode === 'stand' ? (npc.standPos?.[0] ?? 0) : (npc.waypoints?.[0]?.[0] ?? 0),
  z: npc.mode === 'stand' ? (npc.standPos?.[1] ?? 0) : (npc.waypoints?.[0]?.[1] ?? 0),
}));
