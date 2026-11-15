import { CampusCollider, HeldItemType, WorldInteractable } from '../types/campus';
import type { CanteenMenuItem } from './interactables';

export const BANH_DA_CUA_VENDOR_ID = 'bdc-vendor-cong-b';
export const BANH_DA_CUA_SEAT_PREFIX = 'bdc-seat-';
export const BANH_DA_CUA_STALL_CENTER: [number, number] = [-16.0, 132.4];

export const BANH_DA_CUA_MENU_ITEMS: CanteenMenuItem[] = [
  {
    id: 'banh_da_cua',
    name: 'Bánh đa cua Hải Phòng',
    price: '30.000đ',
    energyRestore: 50,
    badge: '+50 Năng lượng',
    description:
      'Bánh đa đỏ sợi dẻo dai, gạch cua đồng béo ngậy, chả lá lốt, tôm, bề bề và rau muống chần chuẩn vị Đối diện Cổng B.',
    accentHex: '#c2410c',
  },
  {
    id: 'pho_tai',
    name: 'Phở bò tái',
    price: '35.000đ',
    energyRestore: 50,
    badge: '+50 Năng lượng',
    description:
      'Bánh phở mềm mịn, thịt bò tái trần nước dùng ninh xương ngọt thanh, hành hoa và chanh ớt thơm lừng.',
    accentHex: '#d97706',
  },
  {
    id: 'bun_ca',
    name: 'Bún cá cay Hải Phòng',
    price: '30.000đ',
    energyRestore: 45,
    badge: '+45 Năng lượng',
    description:
      'Cá rán giòn rụm, chả cá Hải Phòng dai ngọt, dọc mùng cùng nước dùng chua cay đậm đà.',
    accentHex: '#ea580c',
  },
  {
    id: 'mien_tron',
    name: 'Miến trộn cua bể',
    price: '35.000đ',
    energyRestore: 45,
    badge: '+45 Năng lượng',
    description:
      'Miến dong dai trộn sốt mắm tỏi đậm vị, thịt cua, giò tai, mộc nhĩ và hành phi giòn thơm.',
    accentHex: '#ca8a04',
  },
  {
    id: 'tra_da',
    name: 'Trà đá vỉa hè',
    price: '5.000đ',
    energyRestore: 15,
    badge: '+15 Năng lượng',
    description:
      'Ly trà đá mát lạnh quen thuộc ngồi vỉa hè ngắm cổng trường 171 Phan Đăng Lưu.',
    accentHex: '#16a34a',
  },
];

export interface SidewalkSeatDef {
  id: string;
  x: number;
  z: number;
  yaw: number;
  chairColor: 'red' | 'blue';
  bowlPos: [number, number, number];
}

export interface SidewalkTableDef {
  id: string;
  x: number;
  z: number;
  rotY: number;
  seats: SidewalkSeatDef[];
}

function buildSeat(
  tableId: string,
  seatIdx: number,
  tx: number,
  tz: number,
  dx: number,
  dz: number,
  chairColor: 'red' | 'blue'
): SidewalkSeatDef {
  const sx = +(tx + dx).toFixed(2);
  const sz = +(tz + dz).toFixed(2);
  const yaw = Math.atan2(tx - sx, tz - sz);
  // Place bowl on the red plastic table in front of the diner
  const bx = +(tx + dx * 0.34).toFixed(2);
  const bz = +(tz + dz * 0.34).toFixed(2);
  return {
    id: `${BANH_DA_CUA_SEAT_PREFIX}${tableId}-${seatIdx}`,
    x: sx,
    z: sz,
    yaw,
    chairColor,
    bowlPos: [bx, 0.515, bz],
  };
}

// 6 red plastic tables + 18 red/blue plastic chairs scattered along the south sidewalk opposite Cổng B
export const SIDEWALK_DINING_TABLES: SidewalkTableDef[] = [
  {
    id: 't0',
    x: -20.2,
    z: 129.6,
    rotY: 0.04,
    seats: [
      buildSeat('t0', 0, -20.2, 129.6, 0, -0.64, 'red'),
      buildSeat('t0', 1, -20.2, 129.6, -0.7, 0, 'blue'),
      buildSeat('t0', 2, -20.2, 129.6, 0, 0.64, 'red'),
    ],
  },
  {
    id: 't1',
    x: -16.8,
    z: 129.3,
    rotY: -0.05,
    seats: [
      buildSeat('t1', 0, -16.8, 129.3, 0, -0.64, 'blue'),
      buildSeat('t1', 1, -16.8, 129.3, -0.7, 0, 'red'),
      buildSeat('t1', 2, -16.8, 129.3, 0.7, 0, 'red'),
    ],
  },
  {
    id: 't2',
    x: -12.6,
    z: 129.6,
    rotY: 0.06,
    seats: [
      buildSeat('t2', 0, -12.6, 129.6, 0, -0.64, 'red'),
      buildSeat('t2', 1, -12.6, 129.6, 0.7, 0, 'blue'),
      buildSeat('t2', 2, -12.6, 129.6, 0, 0.64, 'red'),
    ],
  },
  {
    id: 't3',
    x: -22.8,
    z: 126.9,
    rotY: -0.04,
    seats: [
      buildSeat('t3', 0, -22.8, 126.9, 0, 0.64, 'red'),
      buildSeat('t3', 1, -22.8, 126.9, -0.7, 0, 'blue'),
      buildSeat('t3', 2, -22.8, 126.9, 0.7, 0, 'red'),
    ],
  },
  {
    id: 't4',
    x: -14.8,
    z: 126.9,
    rotY: 0.03,
    seats: [
      buildSeat('t4', 0, -14.8, 126.9, 0, 0.64, 'blue'),
      buildSeat('t4', 1, -14.8, 126.9, -0.7, 0, 'red'),
      buildSeat('t4', 2, -14.8, 126.9, 0.7, 0, 'red'),
    ],
  },
  {
    id: 't5',
    x: -9.4,
    z: 127.8,
    rotY: -0.06,
    seats: [
      buildSeat('t5', 0, -9.4, 127.8, 0, -0.64, 'red'),
      buildSeat('t5', 1, -9.4, 127.8, 0, 0.64, 'blue'),
      buildSeat('t5', 2, -9.4, 127.8, 0.7, 0, 'red'),
    ],
  },
];

export const BANH_DA_CUA_BOWL_POS_BY_SEAT: Map<string, [number, number, number]> = new Map(
  SIDEWALK_DINING_TABLES.flatMap((table) =>
    table.seats.map((seat) => [seat.id, seat.bowlPos] as const)
  )
);

export const BANH_DA_CUA_INTERACTABLES: WorldInteractable[] = [
  {
    id: BANH_DA_CUA_VENDOR_ID,
    kind: 'canteen_vendor',
    title: 'Quán Bánh Đa Cua Cô Hoa · Đối diện Cổng B',
    promptLabel: 'Gọi món · Bánh đa cua, Phở tái...',
    buildingId: 'bdc-stall',
    floorIdx: 0,
    x: -15.8,
    y: 0,
    z: 131.65,
  },
  ...SIDEWALK_DINING_TABLES.flatMap((table) =>
    table.seats.map((seat) => ({
      id: seat.id,
      kind: 'seat' as const,
      title: 'Bàn vỉa hè · Quán Bánh Đa Cua',
      promptLabel: 'Ngồi vào bàn ăn',
      buildingId: 'bdc-stall',
      floorIdx: 0,
      x: seat.x,
      y: 0,
      z: seat.z,
      seatPos: [seat.x, 0.36, seat.z] as [number, number, number],
      seatYaw: seat.yaw,
    }))
  ),
];

export const BANH_DA_CUA_COLLIDERS: CampusCollider[] = [
  // Glass display counter, soup pot stand & noodle baskets
  {
    id: 'col-bdc-counter',
    type: 'box',
    minX: -19.8,
    maxX: -12.3,
    minZ: 132.35,
    maxZ: 134.4,
    minY: 0,
    maxY: 1.75,
  },
  // Utility pole next to awning (per real photo)
  {
    id: 'col-bdc-utility-pole',
    type: 'circle',
    x: -20.8,
    z: 128.1,
    radius: 0.22,
    minY: 0,
    maxY: 6.5,
  },
  // Awning front corner posts
  {
    id: 'col-bdc-post-l',
    type: 'circle',
    x: -21.0,
    z: 128.0,
    radius: 0.1,
    minY: 0,
    maxY: 3.0,
  },
  {
    id: 'col-bdc-post-r',
    type: 'circle',
    x: -11.0,
    z: 128.0,
    radius: 0.1,
    minY: 0,
    maxY: 3.0,
  },
  // Red plastic sidewalk dining tables
  ...SIDEWALK_DINING_TABLES.map((table) => ({
    id: `col-bdc-${table.id}`,
    type: 'box' as const,
    minX: table.x - 0.39,
    maxX: table.x + 0.39,
    minZ: table.z - 0.28,
    maxZ: table.z + 0.28,
    minY: 0,
    maxY: 0.65,
  })),
];
