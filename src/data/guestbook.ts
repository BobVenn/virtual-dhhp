import { GuestbookEntry, GuestbookHotspot } from '../types/campus';

export const GUESTBOOK_HOTSPOTS: GuestbookHotspot[] = [
  {
    id: 'gb_cong_chinh',
    landmarkId: 'cong_b',
    title: 'Lưu bút Cổng Chính 171 Phan Đăng Lưu',
    subtitle: 'Điểm check-in đầu tiên dưới vòm chữ A ĐHHP',
    position: [-12.5, 0, 108.5],
    radius: 5.0,
    accentColor: '#f59e0b',
  },
  {
    id: 'gb_thu_vien_c4',
    landmarkId: 'thu_vien_c4',
    title: 'Lưu bút Thư viện C4 - TV',
    subtitle: 'Kỷ niệm những mùa ôn thi & ngắm sân trường từ tầng 2–3 Thư viện C4',
    position: [-23.8, 0, 31.8],
    radius: 5.0,
    accentColor: '#0ea5e9',
  },
  {
    id: 'gb_san_van_dong',
    landmarkId: 'san_van_dong',
    title: 'Lưu bút Sân vận động (SVĐ & TT)',
    subtitle: 'Khán đài 8 nhịp vòm & Quảng trường Thể thao ĐHHP',
    position: [-14.0, 0, -45.5],
    radius: 5.0,
    accentColor: '#10b981',
  },
  {
    id: 'gb_nha_a1',
    landmarkId: 'khu_a',
    title: 'Lưu bút Hội trường Lớn A1',
    subtitle: 'Quảng trường trước Hội trường 1 tầng A1 — Khu A',
    position: [56.5, 0, 105.2],
    radius: 5.0,
    accentColor: '#6366f1',
  },
];

export const GUESTBOOK_HOTSPOT_BY_ID = new Map(
  GUESTBOOK_HOTSPOTS.map((h) => [h.id, h])
);

export const STARTER_GUESTBOOK_ENTRIES: Record<string, GuestbookEntry[]> = {
  gb_cong_chinh: [
    {
      id: 'starter-cc-1',
      hotspotId: 'gb_cong_chinh',
      authorName: 'Trần Thu Hà',
      authorClass: 'K23 Ngoại ngữ',
      message: 'Chúc các bạn tân sinh viên có 4 năm thanh xuân thật rực rỡ tại 171 Phan Đăng Lưu!',
      createdAt: 1731540000000,
    },
  ],
  gb_thu_vien_c4: [
    {
      id: 'starter-c4-1',
      hotspotId: 'gb_thu_vien_c4',
      authorName: 'Đặng Việt Anh',
      authorClass: 'K22 CNTT',
      message: 'Tầng 2 Thư viện C4 mùa thi lúc nào cũng kín chỗ nhưng view nhìn ra đường trục chính cực chill.',
      createdAt: 1731541000000,
    },
  ],
  gb_san_van_dong: [
    {
      id: 'starter-svd-1',
      hotspotId: 'gb_san_van_dong',
      authorName: 'Nguyễn Tiến Dũng',
      authorClass: 'K23 Thể chất',
      message: 'Chiều nào cũng tụ tập đá bóng & tập thể dục ở SVĐ ĐHHP, không khí siêu cháy!',
      createdAt: 1731542000000,
    },
  ],
  gb_nha_a1: [
    {
      id: 'starter-a1-1',
      hotspotId: 'gb_nha_a1',
      authorName: 'Hoàng Lan Anh',
      authorClass: 'K21 Giáo dục',
      message: 'Một góc bình yên và trang trọng nhất phía Đông khuôn viên ĐH Hải Phòng.',
      createdAt: 1731543000000,
    },
  ],
};
