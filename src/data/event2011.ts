import { CampusCollider, EventRsvpEntry, WorldInteractable } from '../types/campus';

export const EVENT_2011_ID = 'event-20-11';
export const EVENT_2011_INTERACTABLE_ID = 'event-billboard-20-11';
export const EVENT_2011_REWARD_SECRET_ID = 'event-20-11-rsvp-reward';
export const EVENT_2011_REWARD_COINS = 30;
export const EVENT_2011_REWARD_REP = 15;

// Backing building block across Phan Đăng Lưu opposite Cổng A (x = 64, z = 141, w = 20, h = 9, d = 12)
export const EVENT_2011_BUILDING = {
  x: 64,
  z: 141,
  width: 20,
  height: 9,
  depth: 12,
  color: '#dad2c4',
} as const;

// North facade Z = 141 - 12/2 = 135.0; giant steel-framed billboard sits flush on North face
export const EVENT_2011_BOARD_POS: [number, number, number] = [64, 4.75, 134.86];
export const EVENT_2011_KIOSK_POS: [number, number, number] = [64, 0, 129.75];

export const EVENT_2011_COLLIDERS: CampusCollider[] = [
  {
    id: 'col-event-2011-building',
    type: 'box',
    minX: EVENT_2011_BUILDING.x - EVENT_2011_BUILDING.width / 2 - 0.15,
    maxX: EVENT_2011_BUILDING.x + EVENT_2011_BUILDING.width / 2 + 0.15,
    minZ: EVENT_2011_BUILDING.z - EVENT_2011_BUILDING.depth / 2 - 0.35,
    maxZ: EVENT_2011_BUILDING.z + EVENT_2011_BUILDING.depth / 2 + 0.15,
    minY: 0,
    maxY: EVENT_2011_BUILDING.height + 0.5,
  },
  {
    id: 'col-event-2011-kiosk',
    type: 'circle',
    x: EVENT_2011_KIOSK_POS[0],
    z: EVENT_2011_KIOSK_POS[2],
    radius: 0.42,
    minY: 0,
    maxY: 1.5,
  },
];

export const EVENT_2011_INTERACTABLE: WorldInteractable = {
  id: EVENT_2011_INTERACTABLE_ID,
  kind: 'event_billboard',
  title: 'Thiệp mời Sự kiện 20/11 · ĐH Hải Phòng',
  promptLabel: 'Xem Thiệp mời & Tham gia 20/11',
  buildingId: 'outdoor-campus',
  floorIdx: 0,
  x: EVENT_2011_KIOSK_POS[0],
  y: 0,
  z: EVENT_2011_KIOSK_POS[2],
};

export interface EventScheduleItem {
  time: string;
  title: string;
  location: string;
}

export const EVENT_2011_INFO = {
  code: '20/11 · ĐH HẢI PHÒNG',
  title: 'Lễ Kỷ niệm Ngày Nhà giáo Việt Nam 20/11',
  subtitle: 'Tri ân thầy cô · Gắn kết các thế hệ sinh viên Đất Cảng',
  dateLabel: 'Thứ Năm, 20/11',
  timeRange: '08:00 – 17:00',
  venue: 'Hội trường Lớn A1 & Sân vận động ĐHHP',
  address: '171 Phan Đăng Lưu, Kiến An, Hải Phòng',
  organizer: 'Ban Giám hiệu, Công đoàn & Đoàn Thanh niên ĐH Hải Phòng',
  invitationNote:
    'Trân trọng kính mời quý thầy cô, cựu sinh viên cùng toàn thể sinh viên các khoa về dự ngày hội tri ân 20/11 tại cơ sở chính 171 Phan Đăng Lưu.',
  schedule: [
    {
      time: '08:00 – 10:00',
      title: 'Lễ Mít-tinh Kỷ niệm & Tuyên dương Nhà giáo tiêu biểu',
      location: 'Hội trường Lớn A1',
    },
    {
      time: '10:15 – 12:00',
      title: 'Gặp mặt cựu sinh viên, viết Lưu bút tri ân & Check-in kỷ yếu',
      location: 'Sảnh Nhà A1 & Thư viện C4',
    },
    {
      time: '14:30 – 17:00',
      title: 'Đêm nhạc Sinh viên & Giao lưu Loa Khán đài Nam',
      location: 'Sân vận động ĐH Hải Phòng',
    },
  ] as EventScheduleItem[],
};

export const STARTER_EVENT_2011_ATTENDEES: EventRsvpEntry[] = [
  {
    id: 'starter-2011-1',
    sessionId: 'starter-1',
    name: 'Nguyễn Minh Anh',
    facultyId: 'giao_duc',
    classGroup: 'Sư phạm Toán K22',
    joinedAt: 1763400000000,
  },
  {
    id: 'starter-2011-2',
    sessionId: 'starter-2',
    name: 'Trần Đức Hải',
    facultyId: 'cntt',
    classGroup: 'CNTT K23',
    joinedAt: 1763400600000,
  },
  {
    id: 'starter-2011-3',
    sessionId: 'starter-3',
    name: 'Phạm Thu Hà',
    facultyId: 'ngoai_ngu',
    classGroup: 'Ngôn ngữ Anh K21',
    joinedAt: 1763401200000,
  },
  {
    id: 'starter-2011-4',
    sessionId: 'starter-4',
    name: 'Lê Hoàng Nam',
    facultyId: 'kinh_te',
    classGroup: 'QTKD K22',
    joinedAt: 1763401800000,
  },
];
