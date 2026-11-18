import {
  CampusCollider,
  GameSettings,
  LandmarkData,
  TreePlacement,
} from '../types/campus';
import { OUTDOOR_FITNESS_COLLIDERS } from './fitnessEquipment';
import { BANH_DA_CUA_COLLIDERS } from './banhDaCuaStall';
import { getSkybridgeStaticColliders } from './cZoneLayout';
import { HO_HANH_PHUC_COLLIDERS } from '../components/three/HoHanhPhucComingSoon';
import { EVENT_2011_COLLIDERS } from './event2011';

export const REFERENCE_MAP_URL = '/assets/aistudio/image_c6631ba9.png';
export const AERIAL_MAP_URL = '/assets/aistudio/image_cd28afe9.png';

export const DEFAULT_SETTINGS: GameSettings = {
  quality: 'high',
  sensitivity: 1.0,
  invertY: false,
  cameraMode: 'drag',
  autoFollowCamera: true,
  soundEnabled: true,
  showControls: true,
  touchControlsMode: 'auto',
  weatherMode: 'auto',
};

export const CAMPUS_BOUNDS = {
  minX: -79.2,
  maxX: 114,
  minZ: -134,
  maxZ: 179.6,
};

// Spawn right outside Cổng Chính (Cổng B) on Đường Phan Đăng Lưu facing north along Central Avenue (x = -18)
export const PLAYER_SPAWN: [number, number, number] = [-18, 0, 120.5];
export const PLAYER_RADIUS = 0.32;

export const LANDMARKS: LandmarkData[] = [
  {
    id: 'cong_a',
    code: 'Cổng A',
    name: 'Cổng A — Khu Hội trường A1 & Khu A',
    subtitle: 'Đường Phan Đăng Lưu · Cổng phía Đông',
    departments: [
      'Hội trường Lớn A1 (1 tầng)',
      'Văn phòng Một cửa & Giấy tờ SV A2, Tài vụ A5, Đào tạo A6',
      'Nhà Hiệu bộ A8 & Các giảng đường A3, A7, A9',
    ],
    zone: 'south_gates',
    category: 'Cổng trường',
    position: [56.0, 0, 114],
    interactPosition: [56.0, 0, 114],
    interactRadius: 6.5,
    spawnFocusPosition: [56.0, 0, 119.5],
    footprint: { x: 56.0, z: 114, width: 9.0, depth: 3.5, color: '#dc2626', shortLabel: 'Cổng A' },
    summary:
      'Cổng A nằm trên mặt đường Phan Đăng Lưu mở thẳng vào Hội trường Lớn A1. Nhìn từ ngoài cổng vào: ngay bên phải cổng là Phòng bảo vệ vuông mái ngói đỏ, tiếp bên phải là khu hàng rào để xe sinh viên nối liền Nhà xe mái tôn xanh dương cạnh Nhà A5.',
    architectureNote:
      'Hai trụ cổng sơn trắng mũ ngói đỏ mở thẳng trục Hội trường A1, bên phải cổng là nhà bảo vệ 1 tầng mái ngói đỏ 4 mái, kế tiếp bên phải là hàng rào sắt để xe cùng mái che tôn xanh dương cạnh Nhà A5.',
    photoUrl: '/assets/aistudio/image_2364ae17.png',
    photoCaption: 'Ảnh thực tế khu vực Cổng A, Phòng bảo vệ, hàng rào để xe và Nhà xe mái xanh cạnh A5.',
    needsRealPhoto: false,
    photoStatusNote: 'Đã dựng đúng vị trí vệ tinh và ảnh thực tế Cổng A.',
    memories: [
      {
        id: 'ca-1',
        author: 'Nguyễn Minh Quân',
        classYear: 'Sinh viên K22',
        quote:
          'Đi qua Cổng A bước vào khoảng sân rộng rợp bóng cau vua trước Hội trường A1 luôn mang lại cảm giác trang trọng mỗi mùa lễ lớn.',
      },
    ],
  },
  {
    id: 'cong_b',
    code: 'Cổng Chính',
    name: 'Cổng Chính (Cổng B) — Vòm chữ A',
    subtitle: 'Số 171 Phan Đăng Lưu · Trục đường chính',
    departments: ['Trục đại lộ trung tâm', 'Lối vào Sân vận động & Khu B/C'],
    zone: 'south_gates',
    category: 'Cổng trường',
    position: [-18, 0, 114],
    interactPosition: [-18, 0, 114],
    interactRadius: 8.5,
    spawnFocusPosition: [-18, 0, 120.5],
    footprint: { x: -18, z: 114, width: 18, depth: 4, color: '#2563eb', shortLabel: 'Cổng Chính' },
    summary:
      'Cổng Chính (Cổng B) nằm trên trục đường chính nối thẳng từ đường Phan Đăng Lưu lên Sân vận động, nổi bật với kết cấu vòm chữ A màu trắng – xanh dương cùng quả địa cầu xanh ở chính giữa.',
    architectureNote:
      'Vòm bê tông chữ A sơn trắng/xanh dương với khung giàn thép tam giác bên dưới, bảng hiệu "TRƯỜNG ĐẠI HỌC HẢI PHÒNG" chữ vàng, hai nhà trực đối xứng gắn cờ đỏ và bồn hoa quả địa cầu giữa lối đi.',
    photoUrl: '/assets/aistudio/image_c336259d.png',
    photoCaption: 'Ảnh thực tế Cổng Chính (Cổng B) nhìn từ trên cao xuống trục đường chính ĐHHP.',
    needsRealPhoto: false,
    photoStatusNote: 'Đã dựng theo bộ ảnh thực tế Cổng Chính (Cổng B).',
    memories: [
      {
        id: 'cb-1',
        author: 'Trần Thu Hà',
        classYear: 'Sinh viên K23',
        quote:
          'Check-in dưới cổng vòm xanh trắng cùng quả địa cầu Cổng Chính gần như là bức ảnh đầu tiên của mọi tân sinh viên ĐHHP.',
      },
    ],
  },
  {
    id: 'cong_c',
    code: 'Cổng C',
    name: 'Cổng C — Lối vào Khu C',
    subtitle: 'Đường Phan Đăng Lưu · Góc Tây Nam',
    departments: ['Lối gửi xe vào Khu C', 'Khu để xe Khu C', 'Nhà C1–C7'],
    zone: 'south_gates',
    category: 'Cổng trường',
    position: [-63.5, 0, 114],
    interactPosition: [-63.5, 0, 114],
    interactRadius: 6.5,
    spawnFocusPosition: [-63.5, 0, 119.5],
    footprint: { x: -63.5, z: 114, width: 8.5, depth: 3.5, color: '#dc2626', shortLabel: 'Cổng C' },
    summary:
      'Cổng C nằm gần góc giao Phan Đăng Lưu – Đại Hồng Môn, căn thẳng theo trục đường Tây Khu C; ngay sau cổng là Trạm lấy vé xe thông minh trước khi rẽ vào Khu để xe C1 và đi tiếp lên các giảng đường C1, C3, Thư viện C4, C5, C6, C7.',
    architectureNote:
      'Trụ cổng xây gạch đỏ chóp trắng, nhà bảo vệ mái ngói đỏ bên trái lối vào, trạm lấy vé xe 2 làn quẹt thẻ thông minh ngay sau cổng trước khu để xe có mái che C1.',
    photoUrl: '/assets/aistudio/image_0891e2d6.png',
    photoCaption: 'Ảnh thực tế Cổng C và dãy tường rào trụ trắng – song sắt xanh trên đường Phan Đăng Lưu.',
    needsRealPhoto: false,
    photoStatusNote: 'Đã dựng theo ảnh thực tế Cổng C.',
    memories: [
      {
        id: 'cc-1',
        author: 'Lê Hoàng Nam',
        classYear: 'Khoa CNTT K21',
        quote:
          'Giờ cao điểm tiết 1 lúc 7h sáng, cổng C lúc nào cũng nhộn nhịp sinh viên gửi xe rồi rẽ sang C1, C3 hoặc C5.',
      },
    ],
  },
  {
    id: 'nha_c1',
    code: 'C1–Xe',
    name: 'Nhà C1–C2, Phòng Bảo vệ & Khu để xe Khu C',
    subtitle: 'Cụm Tây Nam Khu C · Ngay cạnh Cổng Chính & Cổng C',
    departments: ['Khoa Toán và Khoa học Tự nhiên', 'Phòng Bảo vệ Cổng Chính', 'Khu để xe Khu C'],
    zone: 'south_gates',
    category: 'Giảng đường Khu C',
    position: [-52, 0, 96],
    interactPosition: [-24.5, 0, 101.5],
    interactRadius: 8.5,
    spawnFocusPosition: [-22.5, 0, 101.5],
    footprint: { x: -53, z: 95, width: 19, depth: 22, color: '#e2e8f0', shortLabel: 'C1–C2' },
    summary:
      'Cụm Nhà C1–C2 nằm phía trong Cổng C với hai khối cánh ghép góc đặc trưng. Ngay khoảng sân phía Đông giữa Nhà C1–C2 và trục đại lộ Cổng Chính là bãi để xe sinh viên ngoài trời không mái che, có cây xanh bao quanh và trạm lấy vé xe thông minh (quẹt thẻ / barie kiểu AEON Mall) ngay lối vào sau Phòng Bảo vệ.',
    architectureNote:
      'Khối nhà cao tầng C1 cùng cánh C2 3 tầng viền mái đỏ; trước cổng bãi xe có trạm kiểm soát lấy vé xe – quẹt thẻ tự động 2 làn (vào/ra) kèm barie chắn, nối vào sân đỗ xe máy ngoài trời nhiều hàng cây xanh xung quanh.',
    photoUrl: '/assets/aistudio/image_56eafdd7.png',
    photoCaption: 'Ảnh flycam thực tế Nhà C1–C2, bãi để xe rợp bóng cây xung quanh và Phòng Bảo vệ sát Cổng Chính.',
    needsRealPhoto: false,
    photoStatusNote: 'Đã cập nhật Phòng Bảo vệ, trạm lấy vé xe và bãi để xe không mái che theo thực tế.',
    memories: [
      {
        id: 'c1-1',
        author: 'Phạm Khánh Linh',
        classYear: 'Khoa Toán K22',
        quote:
          'Mỗi sáng đi học rẽ vào bãi xe Khu C là qua trạm bấm lấy vé thẻ tự động rồi dắt xe vào hàng ngoài trời dưới tán cây rất thoáng.',
      },
    ],
  },
  {
    id: 'nha_c3',
    code: 'C3',
    name: 'Nhà C3 & Sân Thể thao Khu C',
    subtitle: 'Giảng đường 4 tầng · Khoa Công nghệ Thông tin',
    departments: ['Khoa Công nghệ Thông tin (FIT)', 'Sân Thể thao Khu C'],
    zone: 'zone_c_west',
    category: 'Giảng đường Khu C',
    position: [-61.5, 0, 54],
    interactPosition: [-49.5, 0, 54],
    interactRadius: 8.5,
    spawnFocusPosition: [-47.8, 0, 54],
    footprint: { x: -61.5, z: 54, width: 10.4, depth: 19.6, color: '#d4847a', shortLabel: 'C3' },
    summary:
      'Nhà C3 là tòa giảng đường 4 tầng gắn bó với sinh viên Khoa Công nghệ Thông tin (FIT), nối thông trực tiếp sang Nhà C1 bằng hành lang cột trắng dọc theo sân cỏ xanh rộng lớn phía trước.',
    architectureNote:
      'Tòa nhà 4 tầng mái bằng, cột hành lang trắng kết hợp dải lan can tầng hồng gạch, hành lang trắng nối sang dãy C1 và cụm bàn ghế mái kính trước C2.',
    photoUrl: '/assets/aistudio/image_adf0fbbf.png',
    photoCropTop: true,
    photoCaption: 'Ảnh thực tế tòa Nhà C3 (4 tầng) và biểu tượng I ❤ FIT.',
    needsRealPhoto: false,
    photoStatusNote: 'Đã dựng đúng 4 tầng theo ảnh thực tế Nhà C3 và vị trí cạnh Sân Thể thao trên sơ đồ.',
    memories: [
      {
        id: 'c3-1',
        author: 'Đặng Việt Anh',
        classYear: 'Khoa CNTT K20',
        quote:
          'Học xong ca chiều ở tầng 3 nhà C3 là bọn mình ra thẳng sân thể thao ngay trước cửa đánh bóng chuyền.',
      },
    ],
  },
  {
    id: 'cang_tin_khu_c',
    code: 'CT Khu C',
    name: 'Căng tin Khu C',
    subtitle: 'Giữa Nhà C3 & Nhà C5 · Ngay sát Thư viện C4',
    departments: ['Căng tin & Giải khát Khu C', 'Sân nghỉ giữa giờ sinh viên C3–C4–C5'],
    zone: 'zone_c_west',
    category: 'Dịch vụ & Sinh viên',
    position: [-64.5, 0, 31.8],
    interactPosition: [-50.5, 0, 31.8],
    interactRadius: 8.5,
    spawnFocusPosition: [-48.5, 0, 31.8],
    footprint: { x: -64.5, z: 31.8, width: 7.0, depth: 10.2, color: '#0ea5e9', shortLabel: 'Căng tin C' },
    summary:
      'Căng tin Khu C nằm ngay giữa dãy Nhà C3 và Nhà C5, sát bên cạnh Thư viện Nhà C4. Đây là địa điểm ăn sáng, uống trà đá và nghỉ giải lao quen thuộc của sinh viên học tại các giảng đường Khu C.',
    architectureNote:
      'Công trình 1 tầng tường trắng, mái ngói đỏ, mặt tiền mở hướng Đông ra sân Thư viện C4 kèm mái hiên tôn xanh lam và bàn ghế ô dù ngoài trời.',
    photoUrl: '/assets/aistudio/image_56eafdd7.png',
    photoCaption: 'Toàn cảnh Khu C với vị trí Căng tin Khu C giữa C3 – C5 và ngay cạnh Thư viện C4.',
    needsRealPhoto: false,
    photoStatusNote: 'Đã dựng bổ sung Căng tin Khu C đúng vị trí giữa C3, C5 và sát Thư viện C4.',
    memories: [
      {
        id: 'ctc-1',
        author: 'Phạm Minh Tuấn',
        classYear: 'Khoa CNTT K22',
        quote:
          'Ra khỏi Thư viện C4 hay xuống cầu thang nhà C3, C5 là rẽ ngay vào Căng tin Khu C làm cốc nước mát rất tiện.',
      },
    ],
  },
  {
    id: 'thu_vien_c4',
    code: 'C4 - TV',
    name: 'Thư viện Trung tâm — Nhà C4',
    subtitle: 'Kiến trúc vách kính cong 3 tầng rộng thoáng bên trục đường chính',
    departments: [
      'Thư viện Trung tâm (Nhà C4)',
      'Không gian Đọc mở & Dãy ghế Ngắm cảnh Sân trường Tầng 2–3',
    ],
    zone: 'zone_c_west',
    category: 'Thư viện & Học liệu',
    position: [-36.5, 0, 28.2],
    interactPosition: [-26.2, 0, 28.2],
    interactRadius: 7.5,
    spawnFocusPosition: [-24.6, 0, 28.2],
    footprint: { x: -36.5, z: 28.2, width: 16.8, depth: 16.8, color: '#d97757', shortLabel: 'Thư viện C4' },
    summary:
      'Thư viện Trung tâm (Nhà C4) tọa lạc nổi bật giữa Nhà C3 và cụm C5–C6 với mặt bằng tròn 3 tầng cân đối thoáng đãng, cầu thang đôi êm mượt cùng dãy bàn bar và ghế đọc sách ngắm toàn cảnh sân trường sát vách kính tầng 2, tầng 3.',
    architectureNote:
      'Tòa nhà 3 tầng vách kính cong toàn cảnh đường kính gần 17m, tầng 1 gồm sảnh Information Desk, 2 phòng Lab đa phương tiện và phòng phụ trách; tầng 2 & 3 bố trí kệ sách vòng cung, 6 bàn đọc có đèn bàn và dãy ghế ngồi đọc sách ngắm cảnh hướng ra đại lộ trung tâm.',
    photoUrl: '/assets/aistudio/image_ee9f4118.png',
    photoCaption: 'Ảnh flycam thực tế Thư viện (Nhà C4), cụm C6–C8–C9 và Sân vận động phía xa.',
    needsRealPhoto: false,
    photoStatusNote: 'Đã nâng cấp mở rộng không gian 3 tầng, cầu thang rộng mượt và dãy ghế đọc sách ngắm cảnh tầng 2–3.',
    memories: [
      {
        id: 'c4-1',
        author: 'Nguyễn Thảo Vy',
        classYear: 'Ngôn ngữ Anh K22',
        quote:
          'Ngồi dãy ghế sát vách kính tầng 2, tầng 3 Thư viện C4 vừa đọc sách vừa ngắm hàng cây đại lộ trung tâm cực kỳ thư giãn.',
      },
    ],
  },
  {
    id: 'nha_c5',
    code: 'C5',
    name: 'Nhà C5 — Khoa Kế toán - Tài chính (5 tầng)',
    subtitle: 'Dãy Tây cụm C · Giảng đường 5 tầng nối trực tiếp Hành lang cầu Khu C',
    departments: ['Khoa Kế toán - Tài chính', 'Hệ thống phòng học 5 tầng & Bộ môn Kế toán – Kiểm toán – Tài chính'],
    zone: 'zone_c_west',
    category: 'Giảng đường Khu C',
    position: [-62.4, 0, 7],
    interactPosition: [-50.5, 0, 7],
    interactRadius: 8.5,
    spawnFocusPosition: [-49, 0, 7],
    footprint: { x: -62.4, z: 7, width: 9.4, depth: 25.0, color: '#d97757', shortLabel: 'C5 (5T)' },
    summary:
      'Nhà C5 là giảng đường 5 tầng thuộc Khoa Kế toán - Tài chính chạy dọc phía Tây cụm C (giáp nhà xe đường Đại Hồng Môn), nổi bật với tường sơn vàng kem ấm áp, mái dốc truyền thống và hành lang kết nối trực tiếp với hệ thống hành lang cầu lát gạch trắng liên hoàn C3–C5–C9–C8–C6.',
    architectureNote:
      'Dựng đúng theo ảnh thực tế Nhà C5 Khoa Kế toán - Tài chính: khối nhà 5 tầng sơn vàng kem mái dốc, lan can hành lang bê tông đá rửa và đầu hồi phía Nam kết nối thẳng vào hành lang cầu lát gạch vân mây trắng.',
    photoUrl: '/assets/aistudio/image_977d4b06.png',
    photoCaption: 'Ảnh thực tế Nhà C5 — Khoa Kế toán - Tài chính (5 tầng) nhìn dọc từ hành lang cầu lát gạch trắng.',
    needsRealPhoto: false,
    photoStatusNote: 'Đã cập nhật đúng Khoa Kế toán - Tài chính (5 tầng) và ảnh thực tế từ hành lang cầu.',
    memories: [
      {
        id: 'c5-1',
        author: 'Vũ Ngọc Mai',
        classYear: 'Kế toán Doanh nghiệp K23',
        quote:
          'Đi dọc hành lang cầu lát gạch trắng từ Nhà C3 sang thẳng giảng đường 5 tầng C5 Khoa Kế toán - Tài chính vừa mát vừa tiện, trời nắng hay mưa cũng chẳng ngại.',
      },
    ],
  },
  {
    id: 'nha_c6',
    code: 'C6 & C8-C9',
    name: 'Nhà C6 & Cụm C8, C9',
    subtitle: 'Dãy Đông cụm C · Sát trục đường chính',
    departments: ['Khoa Điện - Cơ', 'Khoa Xây dựng', 'Khối phụ trợ C8, C9'],
    zone: 'zone_c_west',
    category: 'Giảng đường Khu C',
    position: [-28.2, 0, 2],
    interactPosition: [-21.5, 0, 2],
    interactRadius: 8.0,
    spawnFocusPosition: [-20.5, 0, 2],
    footprint: { x: -28.2, z: 2, width: 7.4, depth: 29.0, color: '#b8533e', shortLabel: 'C6' },
    summary:
      'Nhà C6 chạy dọc bên Tây trục đường chính ở phía Đông cụm C, nổi bật với phần sảnh bán nguyệt gọn gàng sát vỉa hè và hành lang cầu tầng 2 lát gạch nối thông sang cụm giảng đường 2 tầng C8, C9, Nhà C5 và Nhà C3.',
    architectureNote:
      'Dãy nhà 4 tầng hướng Bắc–Nam sơn kem-trắng, mái ngói đỏ, kết hợp hành lang cầu tầng 2 mở kết nối liên hoàn C3–C5–C9–C8–C6 và giảng đường bậc thang 2 tầng tại C8, C9.',
    photoUrl: '/assets/aistudio/image_09dd6929.png',
    photoCaption: 'Ảnh flycam thực tế cụm Nhà C5, C6, C7 và C8–C9 nhìn từ hướng Tây Nam.',
    needsRealPhoto: false,
    photoStatusNote: 'Đã cập nhật ảnh flycam thực tế cụm Nhà C5–C6–C7–C8–C9.',
    memories: [
      {
        id: 'c6-1',
        author: 'Bùi Đức Thắng',
        classYear: 'Khoa Xây dựng K19',
        quote:
          'Đi qua lối nối giữa C5 – C9 – C8 sang C6 rất tiện những hôm trời mưa Hải Phòng.',
      },
    ],
  },
  {
    id: 'nha_c7',
    code: 'C7',
    name: 'Nhà C7 — Cụm Tây Bắc Khu C',
    subtitle: 'Góc Tây Bắc Khu C · Giáp đường sang Sân vận động',
    departments: ['Khoa Kinh tế & QTKD', 'Khoa Kế toán - Tài chính'],
    zone: 'zone_c_west',
    category: 'Giảng đường Khu C',
    position: [-41, 0, -23.9],
    interactPosition: [-41, 0, -15.5],
    interactRadius: 8.0,
    spawnFocusPosition: [-41, 0, -14.5],
    footprint: { x: -41, z: -23.9, width: 28.5, depth: 10.4, color: '#b8533e', shortLabel: 'C7' },
    summary:
      'Nhà C7 nằm ở góc Tây Bắc cụm giảng đường Khu C với hình khối vát góc chữ L nối từ đầu Bắc Nhà C5 sang đầu Bắc Nhà C6, đối diện khu Bể bơi và Sân vận động.',
    architectureNote:
      'Cánh nhà 4 tầng hành lang mở hướng Nam và cánh vát góc 45 độ đặc trưng trên bản đồ chi tiết.',
    needsRealPhoto: true,
    photoStatusNote: 'Cần bổ sung ảnh thực tế Nhà C7.',
    memories: [
      {
        id: 'c7-1',
        author: 'Ngô Phương Thảo',
        classYear: 'Kế toán K23',
        quote:
          'Từ tầng trên nhà C7 nhìn sang bể bơi và sân vận động phía Bắc rất mát và thoáng.',
      },
    ],
  },
  {
    id: 'khu_a',
    code: 'A1',
    name: 'Hội trường Lớn A1 (1 tầng) & Cụm Khu A (A2–A9)',
    subtitle: 'Hội trường 1 tầng A1, Khối Văn phòng A2–A5–A6–A8 & Giảng đường A3–A7–A9',
    departments: [
      'Hội trường Lớn A1 (1 tầng)',
      'Văn phòng Một cửa & Xin giấy tờ SV (A2), Tài vụ (A5), Đào tạo (A6)',
      'Nhà Hiệu bộ A8 (Vách gỗ logo ĐHHP) & Giảng đường A3, A7 (4 tầng), A9',
    ],
    zone: 'south_gates',
    category: 'Hội trường & Khu A',
    position: [56.5, 0, 92.2],
    interactPosition: [56.5, 0, 104.5],
    interactRadius: 9.0,
    spawnFocusPosition: [56.5, 0, 107.2],
    footprint: { x: 56.5, z: 92.2, width: 14.4, depth: 19.2, color: '#e2e8f0', shortLabel: 'A1' },
    summary:
      'Tổ hợp Khu A là trung tâm hành chính – hội nghị và đào tạo phía Đông: giữa sân là Hội trường Lớn A1 (1 tầng cao bề thế); Nhà A2 (Bộ phận Một cửa – Công tác SV), Nhà A5 (Phòng Tài vụ – Quản trị) và Nhà A6 (Phòng Đào tạo – Khảo thí) là khối văn phòng làm việc nơi sinh viên xuống xin giấy xác nhận, bảng điểm, biên lai; phía Tây là giảng đường A3 và Nhà Hiệu bộ A8; phía Bắc là giảng đường A7 (4 tầng) và A9.',
    architectureNote:
      'Hội trường A1 cao 1 tầng bề thế với bậc đá hoa cương đen, sảnh 2 cột tròn trắng và chữ nổi "TRƯỜNG ĐẠI HỌC HẢI PHÒNG". Các tòa A2, A5, A6 bố trí nội thất văn phòng hành chính gồm quầy kính một cửa, bàn làm việc cán bộ kèm máy tính cây – màn hình LCD, máy in đa năng và dãy tủ đựng hồ sơ sinh viên.',
    photoUrl: '/assets/aistudio/image_2860d080.png',
    photoCaption: 'Ảnh thực tế Hội trường Lớn A1 (1 tầng) tại trung tâm Khu A Trường Đại học Hải Phòng.',
    needsRealPhoto: false,
    photoStatusNote: 'Đã dựng chuẩn 11 ảnh thực tế & vệ tinh Khu A (Hội trường 1 tầng A1, A2, A3, A5, A6, A7, A8, A9).',
    memories: [
      {
        id: 'ka-1',
        author: 'Hoàng Lan Anh',
        classYear: 'Giáo dục Tiểu học K21',
        quote:
          'Mỗi dịp lễ 20/11 hay khai giảng, bậc thềm đá đen trước Hội trường lớn A1 và góc chữ vàng Nhà A8 luôn tấp nập sinh viên chụp ảnh kỷ niệm.',
      },
    ],
  },
  {
    id: 'cum_b3_b7',
    code: 'B3–B7',
    name: 'Cụm Nhà B3, B4, B5, B6, B7',
    subtitle: 'Tổ hợp giảng đường Khu B phía Nam (sau Cổng Chính)',
    departments: ['Nhà B3, B4', 'Nhà B5', 'Nhà B6, B7', 'Khoa GD Tiểu học & Mầm non · Khoa Tâm lý - GDH'],
    zone: 'zone_b_east',
    category: 'Giảng đường Khu B',
    position: [6, 0, 92],
    interactPosition: [5, 0, 104],
    interactRadius: 8.5,
    spawnFocusPosition: [5, 0, 106],
    footprint: { x: 6, z: 92, width: 34, depth: 32, color: '#c25943', shortLabel: 'B3–B7' },
    summary:
      'Nằm ngay phía Đông trục đường chính sau Cổng Chính, cụm B3–B7 gồm: Nhà B5 4 tầng mặt tiền trắng hiện đại với vách kính trung tâm ở chính giữa sân, Nhà B4 cánh Tây, Nhà B3 cánh Đông và Nhà B7 ở phía Bắc.',
    architectureNote:
      'Nhà B5 nổi bật với 4 tầng sơn trắng hiện đại, sảnh phẳng 2 cột vuông, vách kính xanh trung tâm cao vút cùng hàng cây cảnh cắt tỉa tròn và hai bồn cây viền gạch đỏ giữa sân.',
    photoUrl: '/assets/aistudio/image_b736f7f0.png',
    photoCaption: 'Ảnh thực tế lối đi rộng trồng hàng cau cảnh giữa Nhà B7 (trái) và cụm B8–B9 (phải).',
    needsRealPhoto: false,
    photoStatusNote: 'Đã cập nhật mặt tiền B7 vàng kem và lối đi rộng trồng cau giữa B7 với B8, B9.',
    memories: [
      {
        id: 'b37-1',
        author: 'Nguyễn Thị Hương',
        classYear: 'Giáo dục Mầm non K22',
        quote:
          'Các dãy B3–B7 thông nhau nên đi giữa các phòng học rất nhanh, buổi trưa ngồi hành lang gió thổi cực mát.',
      },
    ],
  },
  {
    id: 'cang_tin_b8',
    code: 'B8',
    name: 'Căng tin B8 (Đối diện Thư viện C4)',
    subtitle: 'Trục đường chính · Đối diện Thư viện C4 qua hàng cau cảnh',
    departments: ['Căng tin B8 & Khu giải khát sinh viên', 'Góc sinh hoạt chung Khu B'],
    zone: 'zone_b_east',
    category: 'Dịch vụ & Sinh viên',
    position: [-8.4, 0, 44.5],
    interactPosition: [-14.2, 0, 44.5],
    interactRadius: 7.5,
    spawnFocusPosition: [-15.2, 0, 44.5],
    footprint: { x: -8.4, z: 44.5, width: 7.0, depth: 11.4, color: '#2563eb', shortLabel: 'Căng tin B8' },
    summary:
      'Căng tin B8 nằm ngay bên Đông trục đại lộ trung tâm, đối diện trực tiếp qua hàng cau cảnh với Thư viện Nhà C4. Đây là điểm nghỉ chân, ăn sáng và uống nước quen thuộc giữa các ca học của sinh viên Khu B và Khu C.',
    architectureNote:
      'Tòa nhà 1 tầng sơn trắng, mái ngói đỏ dốc, hàng lang mở hướng Tây và mái hiên tôn xanh lam vươn rộng phía trước sân gạch.',
    photoUrl: '/assets/aistudio/image_8c7b6862.png',
    photoCaption: 'Ảnh thực tế Căng tin B8 nhìn từ phía Thư viện C4 băng qua đường trục chính.',
    needsRealPhoto: false,
    photoStatusNote: 'Đã dựng đúng vị trí đối diện Thư viện C4 và kiến trúc theo ảnh thực tế.',
    memories: [
      {
        id: 'b8-1',
        author: 'Nguyễn Hải Yến',
        classYear: 'Ngôn ngữ Anh K22',
        quote:
          'Học xong ở Thư viện C4 chỉ cần băng qua đường là sang tới mái hiên xanh Căng tin B8 ngồi nghỉ mát cùng bạn bè.',
      },
    ],
  },
  {
    id: 'cum_b8_b10',
    code: 'B9–B10',
    name: 'Cụm Nhà B8, B9, B10 & Vườn Sinh Nông',
    subtitle: 'Đoàn TN – Hội SV, Giảng đường B9–B10 & Khu Vườn Sinh Nông',
    departments: ['Nhà B8 (Đoàn TN – Hội SV)', 'Nhà B9, B10 (Khoa Du lịch · KHXH)', 'Vườn Sinh Nông'],
    zone: 'zone_b_east',
    category: 'Giảng đường Khu B',
    position: [12, 0, 40],
    interactPosition: [11, 0, 43],
    interactRadius: 9.0,
    spawnFocusPosition: [11, 0, 50],
    footprint: { x: 12, z: 40, width: 28, depth: 30, color: '#d97757', shortLabel: 'B8–B10' },
    summary:
      'Cụm Nhà B8 (Đoàn Thanh niên – Hội Sinh viên) và Giảng đường B9 (1 tầng bậc thang) nằm song song bên trái đối diện lưng Căng tin B8, quay mặt sang khoảng sân rộng nhìn thẳng về khối giảng đường B10 4 tầng mái ngói đỏ nối liền 3 cánh.',
    architectureNote:
      'Bên trái là cụm đôi 1 tầng mái ngói đỏ gồm Nhà Đoàn TN B8 & Giảng đường bậc thang B9, đối diện bên kia sân là khối B10 4 tầng uốn cong.',
    photoUrl: '/assets/aistudio/image_56eafdd7.png',
    photoCaption: 'Ảnh flycam cụm B8–B9–B10 và Vườn Sinh Nông phía bên phải trục đại lộ.',
    needsRealPhoto: false,
    photoStatusNote: 'Đã cập nhật bố cục B8–B9–B10 thông thoáng khớp theo ảnh vệ tinh Google Maps.',
    memories: [
      {
        id: 'b810-1',
        author: 'Lê Minh Tú',
        classYear: 'Khoa Du lịch K23',
        quote:
          'Từ dãy B10 nhìn sang Vườn Sinh Nông rộng thênh thang là khung cảnh rất đặc trưng của khu B.',
      },
    ],
  },
  {
    id: 'tt_gdqp',
    code: 'GDQP&AN',
    name: 'Trung tâm Giáo dục Quốc phòng - An ninh',
    subtitle: 'Khu Đông Bắc · Cổng Chính & Cổng Phụ Nhà ăn · Sân Điều lệnh mở rộng · KTX A/B & Giảng đường',
    departments: ['Cổng Chính & Cổng Phụ', 'Sân điều lệnh rộng mở về phía Đông', 'Ký túc xá A & B (4 tầng)', 'Nhà ăn 2 tầng & Giảng đường'],
    zone: 'zone_b_east',
    category: 'Trung tâm chuyên trách',
    position: [68.75, 0, -44],
    interactPosition: [29.5, 0, -34.0],
    interactRadius: 9.0,
    spawnFocusPosition: [26.5, 0, -34.0],
    footprint: { x: 68.75, z: -44, width: 70.5, depth: 84, color: '#d97757', shortLabel: 'GDQP&AN' },
    summary:
      'Khu Trung tâm Giáo dục Quốc phòng - An ninh được bao bọc bởi tường rào gạch – trụ vàng – song sắt xanh rêu, có Cổng Chính mái ngói cam (z=-34) và Cổng Phụ ngay cạnh Nhà ăn 2 tầng (z=-75). Dọc theo mặt trong hàng rào Tây từ cổng vào là khu vườn cỏ hình chữ nhật rợp bóng cây xanh cùng khu phơi quân phục – xà đơn mái tôn xanh lá, sân điều lệnh rộng với hàng cau vua bồn gạch đỏ, 2 tòa KTX 5 tầng (KTX A, KTX B), Nhà ăn 2 tầng và Giảng đường 3 tầng.',
    architectureNote:
      'Tất cả các tòa KTX A, KTX B (5 tầng), Nhà ăn 2 tầng và Giảng đường 3 tầng đều có hành lang mở đi bộ trực tiếp vào bên trong và lên các tầng.',
    photoUrl: '/assets/aistudio/image_4e6da639.png',
    photoCaption: 'Ảnh thực tế Cổng Trung tâm Giáo dục Quốc phòng - An ninh, hàng rào và vườn cỏ cây xanh.',
    needsRealPhoto: false,
    photoStatusNote: 'Đã bổ sung vườn cỏ hình chữ nhật có cây dọc hàng rào Tây và Cổng Phụ cạnh Nhà ăn GDQP.',
    memories: [
      {
        id: 'gdqp-1',
        author: 'Trần Quang Huy',
        classYear: 'Sinh viên K22',
        quote:
          'Đi qua cổng Trung tâm GDQP-AN là thấy ngay dải vườn cỏ xanh rợp bóng cây dọc hàng rào, khu phơi đồ xà đơn, hai dãy KTX vàng 5 tầng và nhà ăn 2 tầng có cổng phụ rất tiện.',
      },
    ],
  },
  {
    id: 'san_van_dong',
    code: 'SVĐ & TT',
    name: 'Sân vận động, Bể bơi & Nhà thi đấu Đa năng',
    subtitle: 'Tổ hợp thể thao phía Bắc · TT.THKT & Sân Tennis',
    departments: [
      'Sân vận động & Đường chạy',
      'Bể bơi (góc Tây Nam)',
      'Nhà thi đấu Đa năng (góc Đông Nam)',
      'Sân Tennis & TT.THKT',
    ],
    zone: 'north_sports',
    category: 'Khu thể thao',
    position: [-22, 0, -71.25],
    interactPosition: [-12, 0, -44],
    interactRadius: 10.5,
    spawnFocusPosition: [-12, 0, -39],
    footprint: { x: -22, z: -71.25, width: 45, depth: 40, color: '#2f855a', shortLabel: 'Sân vận động' },
    summary:
      'Tổ hợp Sân vận động nằm ngay phía Bắc Quảng trường Thể thao, tiếp giáp Bể bơi (phía Tây Quảng trường) và Nhà thi đấu Đa năng mái xanh (phía Đông Quảng trường), phía Đông Bắc có hai Sân Tennis và phía Tây Bắc có TT.THKT.',
    architectureNote:
      'Sân vận động đường chạy đỏ gạch 6 làn thông suốt với khán đài Nam 8 nhịp vòm cong và khán đài Bắc 4 nhịp vòm nằm tách biệt ngoài mép đường chạy, Nhà thi đấu Đa năng mái vòm xanh lam có 2 tháp tròn hướng Tây ra Quảng trường và Bể bơi khán đài ghế xanh.',
    photoUrl: '/assets/aistudio/image_74683ceb.png',
    photoCaption: 'Ảnh flycam toàn cảnh Bể bơi, Sân vận động 8 nhịp vòm và Nhà thi đấu Đa năng mái xanh.',
    needsRealPhoto: false,
    photoStatusNote: 'Đã đồng bộ vị trí theo ảnh vệ tinh Google Maps & bộ ảnh flycam.',
    memories: [
      {
        id: 'svd-1',
        author: 'Nguyễn Tiến Dũng',
        classYear: 'Đội bóng đá ĐHHP',
        quote:
          'Từ bóng đá ở Sân vận động đến cầu lông trong Nhà thi đấu Đa năng hay học bơi ở Bể bơi, cả khu này lúc nào cũng tràn đầy năng lượng.',
      },
    ],
  },
  {
    id: 'khu_ktx',
    code: 'KTX (K1–K4)',
    name: 'Khu Kí túc xá Sinh viên (K1, K2, K3, K4 & Nhà ăn SV)',
    subtitle: 'Khu cực Bắc · 4 tòa nhà xoay chéo & Nhà ăn Sinh viên',
    departments: ['Tòa K1, K2, K3', 'Tòa K4 (Tây Bắc)', 'Nhà ăn Sinh viên', 'Trung tâm GDTC&TT'],
    zone: 'north_sports',
    category: 'Kí túc xá & Thể chất',
    position: [-23, 0, -108],
    interactPosition: [-22, 0, -92.4],
    interactRadius: 9.5,
    spawnFocusPosition: [-22, 0, -92.0],
    footprint: { x: -23, z: -108, width: 78, depth: 24, color: '#c25943', shortLabel: 'KTX K1–K4' },
    summary:
      'Theo sơ đồ chi tiết các khu nhà, phía Bắc Sân vận động là Khu Kí túc xá Sinh viên gồm 3 dãy nhà xoay chéo K3, K2, K1 nối liền bởi 2 khối Nhà ăn Sinh viên ở giữa, cùng dãy K4 nằm chếch ở góc Tây Bắc dọc ranh giới vát của khuôn viên.',
    architectureNote:
      'Bốn tòa KTX cao tầng (K1–K3 6 tầng, K4 5 tầng) sơn kem-trắng mái đỏ đặt xoay chéo song song cùng cầu nối Nhà ăn SV bám sát đúng ảnh flycam và bản đồ chi tiết.',
    photoUrl: '/assets/aistudio/image_75980fff.png',
    photoCaption: 'Ảnh flycam Khu Kí túc xá Sinh viên (K3, K2, K1) phía Bắc Sân vận động.',
    needsRealPhoto: false,
    photoStatusNote: 'Đã cập nhật chiều cao và phối màu theo ảnh flycam thực tế Khu KTX.',
    memories: [
      {
        id: 'ktx-1',
        author: 'Phạm Hải Đăng',
        classYear: 'Sinh viên K23',
        quote:
          'Buổi tối ở khu K1–K3 đi bộ xuống Nhà ăn SV ăn cơm rồi sang sân vận động chạy bộ là nhịp sống quen thuộc của sinh viên nội trú.',
      },
    ],
  },
];

export const TREE_PLACEMENTS: TreePlacement[] = [
  // Central Avenue (Cổng Chính x = -18 -> Sân vận động) tree-lined boulevard
  { id: 'av-l1', x: -23.0, z: 109.2, scale: 1.05, variant: 'oak', zone: 'south_gates' },
  { id: 'av-r1', x: -13.0, z: 109.2, scale: 1.0, variant: 'oak', zone: 'south_gates' },
  { id: 'av-l2', x: -23.0, z: 82, scale: 1.12, variant: 'oak', zone: 'south_gates' },
  { id: 'av-r2', x: -13.0, z: 82, scale: 1.08, variant: 'maple', zone: 'south_gates' },
  { id: 'av-l3', x: -23.0, z: 62, scale: 1.1, variant: 'oak', zone: 'zone_c_west' },
  { id: 'av-r3', x: -13.0, z: 62, scale: 1.05, variant: 'oak', zone: 'zone_b_east' },
  { id: 'av-l4', x: -23.0, z: 44, scale: 1.08, variant: 'maple', zone: 'zone_c_west' },
  { id: 'av-r4', x: -13.0, z: 51, scale: 1.12, variant: 'oak', zone: 'zone_b_east' },
  { id: 'av-r5', x: -13.0, z: 16, scale: 1.06, variant: 'oak', zone: 'zone_b_east' },
  { id: 'av-r6', x: -13.0, z: -8, scale: 1.1, variant: 'maple', zone: 'zone_b_east' },

  // Vườn cây (along central avenue east of Sân thể thao Khu C, matching map label)
  { id: 'vcc-1', x: -26.5, z: 67, scale: 1.18, variant: 'oak', zone: 'zone_c_west' },
  { id: 'vcc-2', x: -26.5, z: 58, scale: 1.22, variant: 'maple', zone: 'zone_c_west' },
  { id: 'vcc-3', x: -26.5, z: 49, scale: 1.15, variant: 'oak', zone: 'zone_c_west' },

  // Trees framing Nhà C3 & Nhà C5 courtyards
  { id: 'c3-t1', x: -51.5, z: 62.0, scale: 1.1, variant: 'oak', zone: 'zone_c_west' },
  { id: 'c3-t2', x: -51.5, z: 45.0, scale: 1.12, variant: 'oak', zone: 'zone_c_west' },
  { id: 'c5-t1', x: -51.8, z: 14.0, scale: 1.05, variant: 'pine', zone: 'zone_c_west' },
  { id: 'c5-t2', x: -50.8, z: 9.6, scale: 1.05, variant: 'pine', zone: 'zone_c_west' },

  // South street front trees along Phan Đăng Lưu
  { id: 'st-1', x: -42, z: 112.2, scale: 1.1, variant: 'oak', zone: 'south_gates' },
  { id: 'st-2', x: -4, z: 112.2, scale: 1.12, variant: 'maple', zone: 'south_gates' },
  { id: 'st-3', x: 24, z: 112.2, scale: 1.08, variant: 'oak', zone: 'south_gates' },
  { id: 'st-4', x: 68.5, z: 112.6, scale: 1.04, variant: 'oak', zone: 'south_gates' },
  // Cây bóng mát vỉa hè đối diện Cổng B cạnh Quán Bánh Đa Cua
  { id: 'st-bdc-1', x: -26.2, z: 126.8, scale: 1.05, variant: 'oak', zone: 'south_gates' },
  { id: 'st-bdc-2', x: -5.8, z: 126.8, scale: 1.08, variant: 'maple', zone: 'south_gates' },

  // Shade trees ringing the open-air Khu để xe Khu C & bãi đất trống
  { id: 'pk-1', x: -46.2, z: 73.2, scale: 1.16, variant: 'oak', zone: 'south_gates' },
  { id: 'pk-2', x: -39.0, z: 71.2, scale: 1.12, variant: 'maple', zone: 'south_gates' },
  { id: 'pk-3', x: -32.2, z: 71.2, scale: 1.15, variant: 'oak', zone: 'south_gates' },
  { id: 'pk-4', x: -24.5, z: 71.2, scale: 1.18, variant: 'oak', zone: 'south_gates' },
  { id: 'pk-5', x: -25.0, z: 96.5, scale: 1.15, variant: 'maple', zone: 'south_gates' },
  { id: 'pk-6', x: -27.0, z: 108.4, scale: 1.1, variant: 'oak', zone: 'south_gates' },
  { id: 'pk-7', x: -46.4, z: 82.0, scale: 1.1, variant: 'pine', zone: 'south_gates' },
  { id: 'pk-8', x: -38.2, z: 106.5, scale: 1.08, variant: 'oak', zone: 'south_gates' },

  // Vườn Cây (Large East Orchard between Khu A & GDQP — clear of z = 57.6 road)
  { id: 'vc-1', x: 42, z: 52.2, scale: 1.22, variant: 'oak', zone: 'zone_b_east' },
  { id: 'vc-2', x: 54, z: 51.5, scale: 1.28, variant: 'maple', zone: 'zone_b_east' },
  { id: 'vc-3', x: 66, z: 52.2, scale: 1.18, variant: 'oak', zone: 'zone_b_east' },
  { id: 'vc-4', x: 40, z: 44, scale: 1.25, variant: 'pine', zone: 'zone_b_east' },
  { id: 'vc-5', x: 53, z: 42, scale: 1.3, variant: 'oak', zone: 'zone_b_east' },
  { id: 'vc-6', x: 65, z: 44, scale: 1.2, variant: 'maple', zone: 'zone_b_east' },
  { id: 'vc-7', x: 42, z: 26, scale: 1.2, variant: 'oak', zone: 'zone_b_east' },
  { id: 'vc-8', x: 55, z: 24, scale: 1.28, variant: 'oak', zone: 'zone_b_east' },
  { id: 'vc-9', x: 67, z: 26, scale: 1.18, variant: 'pine', zone: 'zone_b_east' },
  { id: 'vc-10', x: 42, z: 8, scale: 1.24, variant: 'maple', zone: 'zone_b_east' },
  { id: 'vc-11', x: 56, z: 6, scale: 1.26, variant: 'oak', zone: 'zone_b_east' },
  { id: 'vc-12', x: 67, z: 8, scale: 1.16, variant: 'oak', zone: 'zone_b_east' },
  { id: 'vc-13', x: 82, z: 50, scale: 1.2, variant: 'oak', zone: 'zone_b_east' },
  { id: 'vc-14', x: 94, z: 48, scale: 1.24, variant: 'maple', zone: 'zone_b_east' },
  { id: 'vc-15', x: 84, z: 30, scale: 1.22, variant: 'pine', zone: 'zone_b_east' },
  { id: 'vc-16', x: 95, z: 22, scale: 1.18, variant: 'oak', zone: 'zone_b_east' },
  { id: 'vc-17', x: 86, z: 8, scale: 1.22, variant: 'oak', zone: 'zone_b_east' },

  // Vườn cỏ hình chữ nhật dọc hàng rào Tây trong Khu GDQP (kéo dài từ Cổng vào)
  { id: 'gdqp-g1', x: 37.7, z: -68.0, scale: 1.14, variant: 'oak', zone: 'zone_b_east' },
  { id: 'gdqp-g2', x: 37.7, z: -61.8, scale: 1.18, variant: 'maple', zone: 'zone_b_east' },
  { id: 'gdqp-g3', x: 37.7, z: -55.6, scale: 1.15, variant: 'oak', zone: 'zone_b_east' },
  { id: 'gdqp-g4', x: 37.7, z: -49.4, scale: 1.16, variant: 'oak', zone: 'zone_b_east' },
  { id: 'gdqp-g5', x: 37.7, z: -44.2, scale: 1.12, variant: 'pine', zone: 'zone_b_east' },
  { id: 'gdqp-g6', x: 37.7, z: -26.5, scale: 1.14, variant: 'oak', zone: 'zone_b_east' },
  { id: 'gdqp-g7', x: 37.7, z: -20.5, scale: 1.16, variant: 'maple', zone: 'zone_b_east' },
  { id: 'gdqp-g8', x: 37.7, z: -14.5, scale: 1.12, variant: 'oak', zone: 'zone_b_east' },
  { id: 'gdqp-g9', x: 37.7, z: -8.5, scale: 1.15, variant: 'oak', zone: 'zone_b_east' },

  // Vườn Sinh Nông border trees
  { id: 'vsn-1', x: -7, z: 16, scale: 1.12, variant: 'oak', zone: 'zone_b_east' },
  { id: 'vsn-2', x: 21, z: 16, scale: 1.15, variant: 'maple', zone: 'zone_b_east' },
  { id: 'vsn-3', x: -7, z: -8, scale: 1.14, variant: 'oak', zone: 'zone_b_east' },
  { id: 'vsn-4', x: 21, z: -8, scale: 1.1, variant: 'oak', zone: 'zone_b_east' },

  // Khu A Courtyard Trees (matching satellite image_d1b7e544 & courtyard photos)
  { id: 'ka-t1', x: 69.8, z: 79.0, scale: 1.14, variant: 'oak', zone: 'south_gates' },
  { id: 'ka-t2', x: 45.2, z: 74.5, scale: 1.02, variant: 'maple', zone: 'south_gates' },
  { id: 'ka-t3', x: 44.8, z: 98.5, scale: 0.96, variant: 'oak', zone: 'south_gates' },
  { id: 'ka-t4', x: 44.8, z: 80.2, scale: 0.96, variant: 'oak', zone: 'south_gates' },
  { id: 'ka-t5', x: 69.8, z: 89.0, scale: 0.98, variant: 'maple', zone: 'south_gates' },

  // Khu B (B3-B7 & B8-B10) Courtyard Trees — 2 cây giữa sân nằm đúng bồn gạch tròn trước B5
  { id: 'kb-f1', x: 0.5, z: 106.0, scale: 0.94, variant: 'oak', zone: 'zone_b_east' },
  { id: 'kb-f2', x: 13.5, z: 106.0, scale: 0.94, variant: 'oak', zone: 'zone_b_east' },
  { id: 'kb-f3', x: -2.8, z: 106.5, scale: 0.85, variant: 'maple', zone: 'zone_b_east' },
  { id: 'kb-f4', x: 17.2, z: 106.5, scale: 0.85, variant: 'maple', zone: 'zone_b_east' },
  { id: 'kb-in1', x: -3.5, z: 86.2, scale: 1.02, variant: 'oak', zone: 'zone_b_east' },
  { id: 'kb-in2', x: 7.0, z: 85.5, scale: 1.04, variant: 'maple', zone: 'zone_b_east' },
  { id: 'kb-in3', x: 16.5, z: 86.2, scale: 1.0, variant: 'oak', zone: 'zone_b_east' },
  { id: 'kb-b8-1', x: -3.2, z: 54.0, scale: 1.06, variant: 'oak', zone: 'zone_b_east' },
  { id: 'kb-b8-2', x: 14.8, z: 49.5, scale: 1.08, variant: 'maple', zone: 'zone_b_east' },
  { id: 'kb-b8-3', x: 15.2, z: 57.5, scale: 1.02, variant: 'oak', zone: 'zone_b_east' },

  // North Sports & Dormitory Trees
  { id: 'ns-1', x: -69, z: -56, scale: 1.22, variant: 'pine', zone: 'north_sports' },
  { id: 'ns-2', x: -70, z: -96, scale: 1.25, variant: 'oak', zone: 'north_sports' },
  { id: 'ns-3', x: -38, z: -120, scale: 1.18, variant: 'maple', zone: 'north_sports' },
  { id: 'ns-4', x: -4, z: -120, scale: 1.2, variant: 'oak', zone: 'north_sports' },
  { id: 'ns-5', x: 27, z: -96, scale: 1.15, variant: 'pine', zone: 'north_sports' },
  { id: 'ns-6', x: 25, z: -60, scale: 1.18, variant: 'oak', zone: 'north_sports' },

  // Vườn hoa Hồ Hạnh Phúc outer sidewalk shade trees (clear of surrounding roads & benches)
  { id: 'hhp-t1', x: -32.2, z: 128.2, scale: 1.05, variant: 'oak', zone: 'south_gates' },
  { id: 'hhp-t2', x: -70.0, z: 128.2, scale: 1.05, variant: 'maple', zone: 'south_gates' },
  { id: 'hhp-t3', x: -32.0, z: 156.5, scale: 1.1, variant: 'oak', zone: 'south_gates' },
  { id: 'hhp-t4', x: -70.2, z: 156.5, scale: 1.1, variant: 'oak', zone: 'south_gates' },
  { id: 'hhp-t5', x: -33.2, z: 170.5, scale: 1.06, variant: 'maple', zone: 'south_gates' },
  { id: 'hhp-t6', x: -69.2, z: 170.5, scale: 1.06, variant: 'oak', zone: 'south_gates' },
  { id: 'hhp-t7', x: -46.0, z: 170.6, scale: 1.08, variant: 'oak', zone: 'south_gates' },
  { id: 'hhp-t8', x: -56.4, z: 170.6, scale: 1.08, variant: 'maple', zone: 'south_gates' },
];

export const CAMPUS_COLLIDERS: CampusCollider[] = [
  // South Perimeter Fence along Đường Phan Đăng Lưu (z = 114)
  { id: 'fence-s-1', type: 'box', minX: -76, maxX: -67.8, minZ: 113.3, maxZ: 114.7, minY: 0, maxY: 2.0 },
  { id: 'fence-s-2', type: 'box', minX: -59.2, maxX: -29.8, minZ: 113.3, maxZ: 114.7, minY: 0, maxY: 2.0 },
  { id: 'fence-s-3', type: 'box', minX: -7, maxX: 51.3, minZ: 113.3, maxZ: 114.7, minY: 0, maxY: 2.0 },
  { id: 'fence-s-4', type: 'box', minX: 60.7, maxX: 105.7, minZ: 113.3, maxZ: 114.7, minY: 0, maxY: 2.0 },

  // Cổng C Pillars, Leaves, Guardhouse & Smart Ticket Booth (x = -63.5)
  { id: 'gate-c-l', type: 'box', minX: -68.1, maxX: -66.9, minZ: 113.2, maxZ: 114.8, minY: 0, maxY: 3.55 },
  { id: 'gate-c-r', type: 'box', minX: -60.1, maxX: -58.9, minZ: 113.2, maxZ: 114.8, minY: 0, maxY: 3.55 },
  { id: 'gate-c-leaf-l', type: 'box', minX: -66.9, maxX: -66.6, minZ: 112.1, maxZ: 113.9, minY: 0, maxY: 2.25 },
  { id: 'gate-c-leaf-r', type: 'box', minX: -60.4, maxX: -60.1, minZ: 112.1, maxZ: 113.9, minY: 0, maxY: 2.25 },
  { id: 'gate-c-booth', type: 'box', minX: -70.6, maxX: -67.4, minZ: 109.2, maxZ: 112.4, minY: 0, maxY: 3.85 },
  { id: 'col-ticket-booth-c', type: 'box', minX: -64.2, maxX: -62.8, minZ: 105.6, maxZ: 108.0, minY: 0, maxY: 2.8 },

  // Phòng Bảo vệ Cổng Chính (-33.6, 110.2), 4 trụ mái che xanh & Trạm lấy vé xe (-28.2, 101.5)
  { id: 'col-phong-baove', type: 'box', minX: -36.8, maxX: -30.4, minZ: 108.3, maxZ: 112.1, minY: 0, maxY: 3.2 },
  ...[-40.0, -37.0].flatMap((px, xi) =>
    [108.7, 111.7].map((pz, zi) => ({
      id: `col-baove-post-${xi}-${zi}`,
      type: 'circle' as const,
      x: px,
      z: pz,
      radius: 0.1,
      minY: 0,
      maxY: 2.55,
    }))
  ),
  { id: 'col-ticket-booth', type: 'box', minX: -29.5, maxX: -26.9, minZ: 100.8, maxZ: 102.2, minY: 0, maxY: 2.78 },
  { id: 'col-ticket-post-n', type: 'circle', x: -28.2, z: 97.55, radius: 0.14, minY: 0, maxY: 4.1 },
  { id: 'col-ticket-post-s', type: 'circle', x: -28.2, z: 105.45, radius: 0.14, minY: 0, maxY: 4.1 },
  { id: 'col-c-car-inside', type: 'box', minX: -32.4, maxX: -28.6, minZ: 75.1, maxZ: 76.9, minY: 0, maxY: 1.32 },
  { id: 'col-c-car-outside', type: 'box', minX: -42.4, maxX: -38.6, minZ: 95.9, maxZ: 97.7, minY: 0, maxY: 1.32 },
  { id: 'col-bike-row-1', type: 'box', minX: -33.7, maxX: -27.1, minZ: 80.15, maxZ: 82.25, minY: 0, maxY: 0.92 },
  { id: 'col-bike-row-2', type: 'box', minX: -33.7, maxX: -27.1, minZ: 85.15, maxZ: 87.25, minY: 0, maxY: 0.92 },
  { id: 'col-bike-row-3', type: 'box', minX: -33.7, maxX: -27.1, minZ: 89.75, maxZ: 91.85, minY: 0, maxY: 0.92 },

  // Cổng Chính (Cổng B) Wide A-frame Arch Side Wing Booths, Iron Gates & Center Blue Globe Planter (x = -18)
  { id: 'gate-b-wing-l', type: 'box', minX: -29.8, maxX: -24.2, minZ: 112.4, maxZ: 115.6, minY: 0, maxY: 3.05 },
  { id: 'gate-b-wing-r', type: 'box', minX: -11.8, maxX: -6.2, minZ: 112.4, maxZ: 115.6, minY: 0, maxY: 3.05 },
  { id: 'gate-b-leaf-l', type: 'box', minX: -24.4, maxX: -21.2, minZ: 113.2, maxZ: 113.6, minY: 0, maxY: 1.92 },
  { id: 'gate-b-leaf-r', type: 'box', minX: -14.8, maxX: -11.6, minZ: 113.2, maxZ: 113.6, minY: 0, maxY: 1.92 },
  { id: 'gate-b-arch-beam', type: 'box', minX: -23.7, maxX: -12.3, minZ: 113.5, maxZ: 114.5, minY: 4.6, maxY: 5.9 },
  { id: 'gate-b-globe', type: 'circle', x: -18, z: 111.2, radius: 1.65, minY: 0, maxY: 2.25 },

  // Central boulevard median planter islands (x = -18, low curbs can be jumped over)
  { id: 'median-1', type: 'box', minX: -18.6, maxX: -17.4, minZ: 80.0, maxZ: 102.0, minY: 0, maxY: 0.32 },
  { id: 'median-2', type: 'box', minX: -18.6, maxX: -17.4, minZ: 46.0, maxZ: 68.0, minY: 0, maxY: 0.32 },
  { id: 'median-3', type: 'box', minX: -18.6, maxX: -17.4, minZ: 8.0, maxZ: 30.0, minY: 0, maxY: 0.32 },
  { id: 'median-4', type: 'box', minX: -18.6, maxX: -17.4, minZ: -20.0, maxZ: 2.0, minY: 0, maxY: 0.32 },

  // Cổng A Pillars (x = 56.0), Guardhouse on Right ([63.2, 109.8]), then Fenced Parking & SE Carport SUV
  { id: 'gate-a-l', type: 'box', minX: 51.2, maxX: 52.4, minZ: 113.4, maxZ: 114.6, minY: 0, maxY: 3.7 },
  { id: 'gate-a-r', type: 'box', minX: 59.6, maxX: 60.8, minZ: 113.4, maxZ: 114.6, minY: 0, maxY: 3.7 },
  { id: 'gate-a-booth', type: 'box', minX: 61.1, maxX: 65.3, minZ: 107.7, maxZ: 111.9, minY: 0, maxY: 3.9 },
  { id: 'col-ka-se-pkf-n', type: 'box', minX: 67.5, maxX: 78.2, minZ: 105.7, maxZ: 105.9, minY: 0, maxY: 0.65 },
  { id: 'col-ka-se-pkf-e', type: 'box', minX: 78.1, maxX: 78.3, minZ: 105.8, maxZ: 113.4, minY: 0, maxY: 0.65 },
  { id: 'col-ka-se-bikes-1', type: 'box', minX: 67.0, maxX: 71.4, minZ: 107.5, maxZ: 109.1, minY: 0, maxY: 0.9 },
  { id: 'col-ka-se-bikes-2', type: 'box', minX: 67.0, maxX: 71.4, minZ: 110.7, maxZ: 112.3, minY: 0, maxY: 0.9 },
  { id: 'gate-a-nhaxe-suv', type: 'box', minX: 72.8, maxX: 76.9, minZ: 107.0, maxZ: 109.0, minY: 0, maxY: 1.45 },
  { id: 'col-a1-topiary-l', type: 'circle', x: 51.35, z: 102.45, radius: 0.72, minY: 0, maxY: 2.6 },
  { id: 'col-a1-topiary-r', type: 'circle', x: 61.65, z: 102.45, radius: 0.72, minY: 0, maxY: 2.6 },
  { id: 'col-a1-planter-w', type: 'box', minX: 45.7, maxX: 47.3, minZ: 86.8, maxZ: 97.6, minY: 0, maxY: 0.3 },
  { id: 'col-a1-planter-e', type: 'box', minX: 65.8, maxX: 67.4, minZ: 86.8, maxZ: 97.6, minY: 0, maxY: 0.3 },
  { id: 'col-a3-planter', type: 'box', minX: 42.65, maxX: 44.15, minZ: 81.6, maxZ: 96.4, minY: 0, maxY: 0.3 },
  { id: 'col-a7-planter', type: 'box', minX: 48.7, maxX: 52.9, minZ: 78.5, maxZ: 80.7, minY: 0, maxY: 0.3 },
  { id: 'col-a8-planter-l', type: 'box', minX: 33.4, maxX: 35.55, minZ: 71.4, maxZ: 72.36, minY: 0, maxY: 0.78 },
  { id: 'col-a8-planter-r', type: 'box', minX: 41.75, maxX: 43.9, minZ: 71.4, maxZ: 72.36, minY: 0, maxY: 0.78 },

  // Nhà xe ngoài trời & Biểu tượng sân
  { id: 'col-nhaxe-c1', type: 'box', minX: -72.9, maxX: -68.1, minZ: 85.5, maxZ: 104.5, minY: 0, maxY: 2.82 },
  { id: 'col-c3-fit', type: 'box', minX: -52.1, maxX: -50.9, minZ: 52.1, maxZ: 55.9, minY: 0, maxY: 1.75 },
  { id: 'col-nhaxe-c5', type: 'box', minX: -72.5, maxX: -68.7, minZ: -3.0, maxZ: 17.0, minY: 0, maxY: 2.82 },
  { id: 'col-c6-bay', type: 'circle', x: -24.5, z: 3.0, radius: 1.32, minY: 0, maxY: 17.5 },
  { id: 'col-c6-round', type: 'circle', x: -37.0, z: -11.5, radius: 2.1, minY: 0, maxY: 4.3 },
  { id: 'col-a-nhaxe-ne-bikes', type: 'box', minX: 75.8, maxX: 77.4, minZ: 61.6, maxZ: 68.8, minY: 0, maxY: 0.92 },

  // Cột hành lang trắng nối C1 – C3 (mỗi cột 0.3x0.3 để đi bộ lọt giữa thoải mái)
  ...[64.1, 69.1, 73.2, 76.5, 79.3].flatMap((cz, ci) =>
    [-57.55, -54.85].map((cx, sideIdx) => ({
      id: `col-c13-${ci}-${sideIdx}`,
      type: 'box' as const,
      minX: cx - 0.16,
      maxX: cx + 0.16,
      minZ: cz - 0.16,
      maxZ: cz + 0.16,
      minY: 0,
      maxY: 4.66,
    }))
  ),

  // Bàn ghế gỗ dưới mái kính xanh sân vườn giữa C1 – C2
  ...[86.0, 89.5, 93.0].map((gz, gi) => ({
    id: `col-c2-bench-${gi}`,
    type: 'box' as const,
    minX: -42.65,
    maxX: -40.35,
    minZ: gz - 0.8,
    maxZ: gz + 0.8,
    minY: 0,
    maxY: 0.85,
  })),

  // Hành lang cầu tầng 2 (C5–C9–C8–C6 & C3–C5) + Ô cafe ngoài trời Căng tin Khu C
  ...getSkybridgeStaticColliders(),
  ...[-2.8, 2.8].map((tz, i) => ({
    id: `col-ctc-umb-${i}`,
    type: 'circle' as const,
    x: -52.5,
    z: 31.8 + tz,
    radius: 0.65,
    minY: 0,
    maxY: 2.32,
  })),

  // Bụi cây cắt tỉa bo tròn trước mặt tiền Nhà B5 (ZoneBEast)
  ...[0.2, 2.6, 11.4, 13.8].map((sx, idx) => ({
    id: `col-b5-shrub-${idx}`,
    type: 'circle' as const,
    x: sx,
    z: 101.0,
    radius: 0.95,
    minY: 0,
    maxY: 2.3,
  })),

  // Trung tâm GDQP-AN: Hàng rào bao quanh mở rộng (x=33.5..104.0, z=-86.0..-2.0)
  { id: 'col-gdqp-fence-w-top', type: 'box', minX: 33.2, maxX: 33.8, minZ: -86.0, maxZ: -77.5, minY: 0, maxY: 2.2 },
  { id: 'col-gdqp-fence-wn', type: 'box', minX: 33.2, maxX: 33.8, minZ: -72.5, maxZ: -37.0, minY: 0, maxY: 2.2 },
  { id: 'col-gdqp-fence-ws', type: 'box', minX: 33.2, maxX: 33.8, minZ: -29.5, maxZ: -2.0, minY: 0, maxY: 2.2 },
  { id: 'col-gdqp-fence-e', type: 'box', minX: 103.7, maxX: 104.3, minZ: -86.0, maxZ: -2.0, minY: 0, maxY: 2.2 },
  { id: 'col-gdqp-fence-sw', type: 'box', minX: 33.5, maxX: 42.5, minZ: -2.3, maxZ: -1.7, minY: 0, maxY: 2.2 },
  { id: 'col-gdqp-fence-se', type: 'box', minX: 49.5, maxX: 104.0, minZ: -2.3, maxZ: -1.7, minY: 0, maxY: 2.2 },
  { id: 'col-gdqp-fence-nw', type: 'box', minX: 33.5, maxX: 38.5, minZ: -86.3, maxZ: -85.7, minY: 0, maxY: 2.2 },
  { id: 'col-gdqp-fence-ne', type: 'box', minX: 43.5, maxX: 104.0, minZ: -86.3, maxZ: -85.7, minY: 0, maxY: 2.2 },

  // Cổng Chính & Cổng Phụ GDQP, Hành lang mái đỏ & Nhà tập gấp nội vụ
  { id: 'col-gdqp-plaque', type: 'box', minX: 33.25, maxX: 33.75, minZ: -43.0, maxZ: -38.0, minY: 0, maxY: 2.75 },
  ...[-38.0, -31.8, -29.2].map((gz, i) => ({
    id: `col-gdqp-gcol-${i}`,
    type: 'box' as const,
    minX: 33.2,
    maxX: 33.8,
    minZ: gz - 0.3,
    maxZ: gz + 0.3,
    minY: 0,
    maxY: 3.85,
  })),
  { id: 'col-gdqp-gleaf', type: 'box', minX: 33.4, maxX: 33.6, minZ: -38.0, maxZ: -35.8, minY: 0, maxY: 2.0 },
  ...[-77.4, -72.6].map((gz, i) => ({
    id: `col-gdqp-sgcol-${i}`,
    type: 'box' as const,
    minX: 33.2,
    maxX: 33.8,
    minZ: gz - 0.3,
    maxZ: gz + 0.3,
    minY: 0,
    maxY: 3.55,
  })),
  { id: 'col-gdqp-w1-l', type: 'box', minX: 57.13, maxX: 57.37, minZ: -64.72, maxZ: -64.48, minY: 0, maxY: 2.95 },
  { id: 'col-gdqp-w1-r', type: 'box', minX: 58.63, maxX: 58.87, minZ: -64.72, maxZ: -64.48, minY: 0, maxY: 2.95 },
  ...[-1.55, 1.55].flatMap((px, xi) =>
    [-1.75, 1.75].map((pz, zi) => ({
      id: `col-gdqp-wg-${xi}-${zi}`,
      type: 'box' as const,
      minX: 58.0 + px - 0.2,
      maxX: 58.0 + px + 0.2,
      minZ: -60.5 + pz - 0.2,
      maxZ: -60.5 + pz + 0.2,
      minY: 0,
      maxY: 3.55,
    }))
  ),
  { id: 'col-gdqp-w2-l', type: 'box', minX: 57.13, maxX: 57.37, minZ: -56.52, maxZ: -56.28, minY: 0, maxY: 2.95 },
  { id: 'col-gdqp-w2-r', type: 'box', minX: 58.63, maxX: 58.87, minZ: -56.52, maxZ: -56.28, minY: 0, maxY: 2.95 },
  ...[-2.6, 2.6].flatMap((px, xi) =>
    [-2.6, 2.6].map((pz, zi) => ({
      id: `col-gdqp-nv-${xi}-${zi}`,
      type: 'circle' as const,
      x: 96.0 + px,
      z: -68.0 + pz,
      radius: 0.24,
      minY: 0,
      maxY: 4.0,
    }))
  ),

  // Các hạng mục sân GDQP (Kỳ đài bước lên được, Cột cờ, Đội hình SV, Giàn phơi xà đơn, Bồn cau vua)
  { id: 'col-gdqp-kydai', type: 'box', minX: 76.7, maxX: 79.3, minZ: -26.1, maxZ: -21.9, minY: 0, maxY: 0.56 },
  { id: 'col-gdqp-flagpole', type: 'circle', x: 78.4, z: -24.0, radius: 0.14, minY: 0, maxY: 9.3 },
  { id: 'col-gdqp-squad', type: 'box', minX: 58.6, maxX: 62.4, minZ: -25.9, maxZ: -22.1, minY: 0, maxY: 1.55 },
  { id: 'col-gdqp-rack', type: 'box', minX: 40.8, maxX: 42.6, minZ: -71.0, maxZ: -58.0, minY: 0, maxY: 2.8 },
  ...[-28.0, -21.0, -14.0, -7.5].map((pz, idx) => ({
    id: `col-gdqp-palm-${idx}`,
    type: 'box' as const,
    minX: 40.8,
    maxX: 42.4,
    minZ: pz - 0.8,
    maxZ: pz + 0.8,
    minY: 0,
    maxY: 8.5,
  })),

  // Bể bơi ĐHHP (-33, -43 — mở Cổng Chính phía Nam & Cửa Phụ phía Tây để đi bộ vào trong), Nhà thi đấu Đa năng (12, -44) & Khu Sân Tennis (15, -73)
  { id: 'col-be-boi-wall-n', type: 'box', minX: -38.7, maxX: -27.4, minZ: -50.45, maxZ: -49.7, minY: 0, maxY: 2.55 },
  { id: 'col-be-boi-wall-wn', type: 'box', minX: -38.7, maxX: -37.95, minZ: -50.45, maxZ: -40.8, minY: 0, maxY: 2.55 },
  { id: 'col-be-boi-wall-ws', type: 'box', minX: -38.7, maxX: -37.95, minZ: -38.1, maxZ: -35.6, minY: 0, maxY: 2.55 },
  { id: 'col-be-boi-wall-se', type: 'box', minX: -32.8, maxX: -27.4, minZ: -36.3, maxZ: -35.6, minY: 0, maxY: 2.55 },
  { id: 'col-be-boi-wall-sw', type: 'box', minX: -38.7, maxX: -35.6, minZ: -36.3, maxZ: -35.6, minY: 0, maxY: 2.55 },
  { id: 'col-be-boi-stand', type: 'box', minX: -30.3, maxX: -27.4, minZ: -50.4, maxZ: -35.6, minY: 0, maxY: 3.7 },
  { id: 'col-be-boi-t1', type: 'box', minX: -39.15, maxX: -37.55, minZ: -43.8, maxZ: -42.2, minY: 0, maxY: 4.9 },
  { id: 'col-be-boi-t2', type: 'box', minX: -33.8, maxX: -32.2, minZ: -50.85, maxZ: -49.25, minY: 0, maxY: 4.9 },

  { id: 'col-nha-thidau', type: 'box', minX: 5.5, maxX: 18.5, minZ: -50.8, maxZ: -37.2, minY: 0, maxY: 7.4 },
  { id: 'col-nha-thidau-t1', type: 'circle', x: 6.4, z: -50.2, radius: 2.42, minY: 0, maxY: 7.83 },
  { id: 'col-nha-thidau-t2', type: 'circle', x: 6.4, z: -37.8, radius: 2.42, minY: 0, maxY: 7.83 },

  { id: 'col-tennis-net', type: 'box', minX: 7.2, maxX: 12.4, minZ: -73.12, maxZ: -72.88, minY: 0, maxY: 0.9 },
  ...[-4.4, -1.5, 1.5, 4.4].flatMap((cx, xi) =>
    [-6.1, 0, 6.1].map((cz, zi) => ({
      id: `col-tennis-post-${xi}-${zi}`,
      type: 'circle' as const,
      x: 18.2 + cx,
      z: -73.0 + cz,
      radius: 0.11,
      minY: 0,
      maxY: 4.45,
    }))
  ),

  // Outdoor Fitness Stations on B8 courtyard
  ...OUTDOOR_FITNESS_COLLIDERS,

  // Quán Bánh Đa Cua vỉa hè đối diện Cổng B & Vườn hoa Hồ Hạnh Phúc (Coming Soon)
  ...BANH_DA_CUA_COLLIDERS,
  ...HO_HANH_PHUC_COLLIDERS,
  ...EVENT_2011_COLLIDERS,

  // Tree trunk colliders (height-bounded so you can fly cleanly above treetops)
  ...TREE_PLACEMENTS.map((t) => ({
    id: `col-${t.id}`,
    type: 'circle' as const,
    x: t.x,
    z: t.z,
    radius: 0.48 * t.scale,
    minY: 0,
    maxY: 3.6 * t.scale,
  })),
];
