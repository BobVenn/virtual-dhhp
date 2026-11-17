export interface StaticFlatBoxRoof {
  kind: 'flat_box';
  id: string;
  label: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotationY?: number;
  minBaseY: number;
  topY: number;
}

export interface StaticSlopedBoxRoof {
  kind: 'sloped_box';
  id: string;
  label: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotationY?: number;
  baseY: number;
  slopeX?: number;
  slopeZ?: number;
}

export interface StaticHippedBoxRoof {
  kind: 'hipped_box';
  id: string;
  label: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  rotationY?: number;
  yBase: number;
  height: number;
  trimH?: number;
  overhang?: number;
  ridgeFactor?: number;
}

export interface StaticPyramidRoof {
  kind: 'pyramid';
  id: string;
  label: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotationY?: number;
  baseY: number;
  height: number;
}

export interface StaticConeRoof {
  kind: 'cone';
  id: string;
  label: string;
  x: number;
  z: number;
  radius: number;
  baseY: number;
  height: number;
}

export interface StaticFlatCylRoof {
  kind: 'flat_cyl';
  id: string;
  label: string;
  x: number;
  z: number;
  radius: number;
  minBaseY: number;
  topY: number;
  halfPlusXOnly?: boolean;
}

export interface StaticBarrelArchRoof {
  kind: 'barrel_arch';
  id: string;
  label: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotationY?: number;
  baseY: number;
  archHeight: number;
}

export type StaticRoofSurface =
  | StaticFlatBoxRoof
  | StaticSlopedBoxRoof
  | StaticHippedBoxRoof
  | StaticPyramidRoof
  | StaticConeRoof
  | StaticFlatCylRoof
  | StaticBarrelArchRoof;

function toLocal2D(
  wx: number,
  wz: number,
  cx: number,
  cz: number,
  ry = 0
): [number, number] {
  const dx = wx - cx;
  const dz = wz - cz;
  if (ry === 0) return [dx, dz];
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return [dx * c - dz * s, dx * s + dz * c];
}

export function evalPitchedHippedRoofY(
  lx: number,
  lz: number,
  width: number,
  depth: number,
  yBase: number,
  height: number,
  trimH = 0.28,
  overhang = 0.48,
  ridgeFactor = 0.82
): number | null {
  const hw = width / 2 + overhang;
  const hd = depth / 2 + overhang;
  const ax = Math.abs(lx);
  const az = Math.abs(lz);
  if (ax > hw || az > hd) return null;

  const ridgeW = Math.max(0, hw - hd * ridgeFactor);
  const ridgeD = Math.max(0, hd - hw * ridgeFactor);
  const rx = width >= depth ? ridgeW : 0;
  const rz = depth > width ? ridgeD : 0;

  const tx = ax > rx ? (ax - rx) / Math.max(0.001, hw - rx) : 0;
  const tz = az > rz ? (az - rz) / Math.max(0.001, hd - rz) : 0;
  const tEdge = Math.min(1, Math.max(tx, tz));
  return yBase + trimH + height * (1 - tEdge);
}

export const CAMPUS_STATIC_ROOFS: StaticRoofSurface[] = [
  // 1. Cổng Chính (Cổng B, x = -18, z = 114)
  {
    kind: 'flat_box',
    id: 'roof-gate-b-wing-l',
    label: 'Mái nhà trực Tây Cổng Chính',
    x: -27.0,
    z: 114.0,
    halfW: 2.78,
    halfD: 1.48,
    minBaseY: 2.5,
    topY: 3.0,
  },
  {
    kind: 'flat_box',
    id: 'roof-gate-b-wing-r',
    label: 'Mái nhà trực Đông Cổng Chính',
    x: -9.0,
    z: 114.0,
    halfW: 2.78,
    halfD: 1.48,
    minBaseY: 2.5,
    topY: 3.0,
  },
  {
    kind: 'flat_box',
    id: 'roof-gate-b-beam',
    label: 'Dầm biển tên Cổng Chính',
    x: -18.0,
    z: 114.0,
    halfW: 5.7,
    halfD: 0.48,
    minBaseY: 5.2,
    topY: 5.88,
  },
  {
    kind: 'flat_box',
    id: 'roof-gate-b-crown',
    label: 'Đỉnh vòm Cổng Chính',
    x: -18.0,
    z: 114.0,
    halfW: 2.6,
    halfD: 0.3,
    minBaseY: 6.2,
    topY: 6.86,
  },
  {
    kind: 'pyramid',
    id: 'roof-gate-b-apex',
    label: 'Chóp vòm chữ A Cổng Chính',
    x: -18.0,
    z: 114.0,
    halfW: 0.9,
    halfD: 0.74,
    baseY: 8.2,
    height: 0.83,
  },

  // 2. Phòng Bảo vệ Cổng Chính & mái che xanh
  {
    kind: 'pyramid',
    id: 'roof-phong-baove',
    label: 'Mái Phòng Bảo vệ',
    x: -33.6,
    z: 110.2,
    halfW: 3.39,
    halfD: 3.39,
    baseY: 2.98,
    height: 1.35,
  },
  {
    kind: 'sloped_box',
    id: 'roof-phong-baove-carport',
    label: 'Mái tôn Phòng Bảo vệ',
    x: -38.4,
    z: 110.2,
    halfW: 2.0,
    halfD: 1.9,
    baseY: 2.64,
    slopeX: Math.tan(0.14),
  },
  {
    kind: 'flat_box',
    id: 'roof-ticket-b-booth',
    label: 'Trạm vé xe Cổng Chính',
    x: -28.2,
    z: 101.5,
    halfW: 1.5,
    halfD: 0.78,
    minBaseY: 2.3,
    topY: 2.76,
  },
  {
    kind: 'flat_box',
    id: 'roof-ticket-b-gantry',
    label: 'Khung cổng Trạm vé xe',
    x: -28.2,
    z: 101.5,
    halfW: 0.2,
    halfD: 4.15,
    minBaseY: 3.5,
    topY: 4.06,
  },

  // 2B. Hành lang nối C1 – C3 & Mái kính chòi sinh viên Khu C
  {
    kind: 'flat_box',
    id: 'roof-c1-c3-corridor',
    label: 'Mái hành lang nối C1 – C3',
    x: -56.2,
    z: 71.6,
    halfW: 1.75,
    halfD: 7.9,
    minBaseY: 4.1,
    topY: 4.64,
  },
  ...[86.0, 89.5, 93.0].map((gz, i) => ({
    kind: 'flat_box' as const,
    id: `roof-c2-pergola-${i}`,
    label: 'Mái kính khu ngồi C1–C2',
    x: -41.5,
    z: gz,
    halfW: 1.85,
    halfD: 1.35,
    minBaseY: 2.3,
    topY: 2.74,
  })),

  // 3. Cổng C, Trạm vé xe Cổng C & Cổng A
  {
    kind: 'pyramid',
    id: 'roof-gate-c-booth',
    label: 'Mái nhà trực Cổng C',
    x: -69.0,
    z: 110.8,
    halfW: 1.91,
    halfD: 1.91,
    baseY: 2.48,
    height: 1.35,
  },
  {
    kind: 'flat_box',
    id: 'roof-gate-c-pl',
    label: 'Đỉnh trụ Tây Cổng C',
    x: -67.5,
    z: 114.0,
    halfW: 0.66,
    halfD: 0.66,
    minBaseY: 3.1,
    topY: 3.52,
  },
  {
    kind: 'flat_box',
    id: 'roof-gate-c-pr',
    label: 'Đỉnh trụ Đông Cổng C',
    x: -59.5,
    z: 114.0,
    halfW: 0.66,
    halfD: 0.66,
    minBaseY: 3.1,
    topY: 3.52,
  },
  {
    kind: 'flat_box',
    id: 'roof-ticket-c-booth',
    label: 'Trạm vé xe Cổng C',
    x: -63.5,
    z: 106.8,
    halfW: 0.78,
    halfD: 1.5,
    minBaseY: 2.3,
    topY: 2.76,
  },
  {
    kind: 'flat_box',
    id: 'roof-ticket-c-gantry',
    label: 'Khung cổng vé xe Cổng C',
    x: -63.5,
    z: 106.8,
    halfW: 3.15,
    halfD: 0.2,
    minBaseY: 3.5,
    topY: 4.06,
  },
  {
    kind: 'pyramid',
    id: 'roof-gate-a-booth',
    label: 'Mái nhà bảo vệ Cổng A',
    x: 63.2,
    z: 109.8,
    halfW: 2.44,
    halfD: 2.44,
    baseY: 2.83,
    height: 1.38,
  },
  ...[51.8, 60.2].map((px, idx) => ({
    kind: 'flat_box' as const,
    id: `roof-gate-a-p-${idx}`,
    label: 'Đỉnh trụ Cổng A',
    x: px,
    z: 114.0,
    halfW: 0.63,
    halfD: 0.63,
    minBaseY: 3.2,
    topY: 3.66,
  })),
  {
    kind: 'flat_box',
    id: 'roof-a1-canopy',
    label: 'Mái kính sảnh Hội trường A1',
    x: 56.5,
    z: 102.14,
    halfW: 4.2,
    halfD: 0.83,
    minBaseY: 3.45,
    topY: 3.64,
  },

  // 4. Các nhà xe
  {
    kind: 'flat_box',
    id: 'roof-nhaxe-dn',
    label: 'Mái Nhà xe Đông Nam (Cổng A)',
    x: 75.2,
    z: 109.6,
    halfW: 2.9,
    halfD: 3.8,
    minBaseY: 2.75,
    topY: 3.05,
  },
  {
    kind: 'flat_box',
    id: 'roof-nhaxe-c1',
    label: 'Mái Nhà xe C1',
    x: -70.5,
    z: 95.0,
    halfW: 2.4,
    halfD: 9.5,
    minBaseY: 2.3,
    topY: 2.81,
  },
  {
    kind: 'flat_box',
    id: 'roof-nhaxe-c5',
    label: 'Mái Nhà xe C5',
    x: -70.6,
    z: 7.0,
    halfW: 1.9,
    halfD: 10.0,
    minBaseY: 2.3,
    topY: 2.81,
  },
  {
    kind: 'flat_box',
    id: 'roof-nhaxe-a',
    label: 'Mái Nhà xe Đông Bắc Khu A',
    x: 77.2,
    z: 65.2,
    halfW: 3.6,
    halfD: 4.7,
    minBaseY: 2.65,
    topY: 2.97,
  },

  // 5. Khu C: C6 Bay, Nhà tròn C6, Ô cafe Căng tin C (Hành lang cầu C5–C9–C8–C6 & C3–C5 dùng hệ cầu tầng 2 mở trong cZoneLayout)
  {
    kind: 'flat_cyl',
    id: 'roof-c6-bay',
    label: 'Mái sảnh bán nguyệt Nhà C6',
    x: -24.5,
    z: 3.0,
    radius: 1.5,
    minBaseY: 16.5,
    topY: 17.5,
    halfPlusXOnly: true,
  },
  {
    kind: 'cone',
    id: 'roof-c6-round',
    label: 'Mái Nhà tròn C6',
    x: -37.0,
    z: -11.5,
    radius: 2.35,
    baseY: 3.05,
    height: 1.2,
  },
  ...[-2.8, 2.8].map((tz, idx) => ({
    kind: 'cone' as const,
    id: `roof-ctc-umb-${idx}`,
    label: 'Ô che nắng Căng tin Khu C',
    x: -52.5,
    z: 31.8 + tz,
    radius: 1.18,
    baseY: 1.855,
    height: 0.45,
  })),

  // 6. Khu GDQP-AN: Cổng Chính, Cổng Phụ, Hành lang mái đỏ, Nhà tập gấp, Kỳ đài
  {
    kind: 'hipped_box',
    id: 'roof-gdqp-main-gate',
    label: 'Mái Cổng Chính GDQP-AN',
    x: 33.5,
    z: -33.6,
    width: 3.4,
    depth: 10.4,
    yBase: 4.04,
    height: 1.35,
    trimH: 0.28,
    overhang: 0.45,
    ridgeFactor: 0.85,
  },
  {
    kind: 'flat_box',
    id: 'roof-gdqp-plaque',
    label: 'Đỉnh biển tên GDQP-AN',
    x: 33.5,
    z: -40.5,
    halfW: 0.24,
    halfD: 2.5,
    minBaseY: 2.3,
    topY: 2.7,
  },
  {
    kind: 'flat_box',
    id: 'roof-gdqp-side-gate',
    label: 'Mái Cổng Phụ Nhà ăn GDQP',
    x: 33.5,
    z: -75.0,
    halfW: 0.26,
    halfD: 2.7,
    minBaseY: 3.4,
    topY: 3.93,
  },
  {
    kind: 'hipped_box',
    id: 'roof-gdqp-walk-1',
    label: 'Mái hành lang Bắc sân KTX GDQP',
    x: 58.0,
    z: -64.6,
    width: 2.0,
    depth: 3.6,
    yBase: 2.9,
    height: 0.72,
    trimH: 0.28,
    overhang: 0.45,
    ridgeFactor: 0.85,
  },
  {
    kind: 'hipped_box',
    id: 'roof-gdqp-walk-gate',
    label: 'Mái cổng nội bộ GDQP',
    x: 58.0,
    z: -60.5,
    width: 3.8,
    depth: 4.2,
    yBase: 3.5,
    height: 1.2,
    trimH: 0.28,
    overhang: 0.45,
    ridgeFactor: 0.85,
  },
  {
    kind: 'hipped_box',
    id: 'roof-gdqp-walk-2',
    label: 'Mái hành lang Nam sân KTX GDQP',
    x: 58.0,
    z: -56.4,
    width: 2.0,
    depth: 3.6,
    yBase: 2.9,
    height: 0.72,
    trimH: 0.28,
    overhang: 0.45,
    ridgeFactor: 0.85,
  },
  {
    kind: 'hipped_box',
    id: 'roof-gdqp-noivu',
    label: 'Mái Nhà tập gấp nội vụ',
    x: 96.0,
    z: -68.0,
    width: 6.2,
    depth: 6.2,
    yBase: 3.95,
    height: 1.45,
    trimH: 0.28,
    overhang: 0.45,
    ridgeFactor: 0.85,
  },
  {
    kind: 'flat_box',
    id: 'roof-gdqp-kydai',
    label: 'Bục Kỳ đài GDQP-AN',
    x: 78.0,
    z: -24.0,
    halfW: 1.3,
    halfD: 2.1,
    minBaseY: 0.0,
    topY: 0.56,
  },

  // 7. Bể bơi ĐHHP (x = -33, z = -43, rotY = -PI/2) — Bậc tam cấp 2 cửa & sàn đá quanh hồ
  {
    kind: 'flat_box',
    id: 'roof-pool-step-south',
    label: 'Bậc thềm Cổng Bể bơi ĐHHP',
    x: -34.2,
    z: -35.18,
    halfW: 1.65,
    halfD: 0.58,
    minBaseY: 0.0,
    topY: 0.25,
  },
  {
    kind: 'flat_box',
    id: 'roof-pool-step-west',
    label: 'Bậc thềm Cửa Tây Bể bơi ĐHHP',
    x: -39.08,
    z: -39.45,
    halfW: 0.58,
    halfD: 1.55,
    minBaseY: 0.0,
    topY: 0.25,
  },
  {
    kind: 'flat_box',
    id: 'roof-pool-deck',
    label: 'Khuôn viên Bể bơi ĐHHP',
    x: -34.2,
    z: -43.0,
    halfW: 4.5,
    halfD: 7.4,
    minBaseY: 0.0,
    topY: 0.5,
  },
  {
    kind: 'flat_box',
    id: 'roof-pool-tower-w',
    label: 'Tháp Bể bơi ĐHHP',
    x: -38.35,
    z: -43.0,
    halfW: 0.8,
    halfD: 0.8,
    minBaseY: 4.2,
    topY: 4.9,
  },
  {
    kind: 'flat_box',
    id: 'roof-pool-tower-n',
    label: 'Tháp Bể bơi ĐHHP',
    x: -33.0,
    z: -50.05,
    halfW: 0.8,
    halfD: 0.8,
    minBaseY: 4.2,
    topY: 4.9,
  },
  ...[-3.9, 0, 3.9].map((cx, idx) => ({
    kind: 'sloped_box' as const,
    id: `roof-pool-canopy-${idx}`,
    label: 'Mái che khán đài Bể bơi',
    x: -28.9,
    z: -43.0 + cx,
    halfW: 1.75,
    halfD: 1.25,
    rotationY: -Math.PI / 2,
    baseY: 3.66,
    slopeZ: -Math.tan(0.18),
  })),

  // 8. Nhà thi đấu Đa năng (x = 12, z = -44, rotY = -PI/2)
  {
    kind: 'barrel_arch',
    id: 'roof-nha-thidau-dome',
    label: 'Mái vòm Nhà thi đấu Đa năng',
    x: 12.0,
    z: -44.0,
    halfW: 6.9,
    halfD: 6.6,
    rotationY: -Math.PI / 2,
    baseY: 7.35,
    archHeight: 6.9 * 0.34,
  },
  {
    kind: 'flat_cyl',
    id: 'roof-nha-thidau-tower-n',
    label: 'Tháp Bắc Nhà thi đấu Đa năng',
    x: 6.4,
    z: -50.2,
    radius: 2.35,
    minBaseY: 7.0,
    topY: 7.825,
  },
  {
    kind: 'flat_cyl',
    id: 'roof-nha-thidau-tower-s',
    label: 'Tháp Nam Nhà thi đấu Đa năng',
    x: 6.4,
    z: -37.8,
    radius: 2.35,
    minBaseY: 7.0,
    topY: 7.825,
  },

  // 9. Nhà sân Tennis 3 mái tôn vòm (x = 18.2, z = -73)
  ...[-3.0, 0, 3.0].map((bx, idx) => ({
    kind: 'barrel_arch' as const,
    id: `roof-tennis-bay-${idx}`,
    label: 'Mái vòm Nhà sân Tennis',
    x: 18.2 + bx,
    z: -73.0,
    halfW: 1.52,
    halfD: 6.4,
    baseY: 4.35,
    archHeight: 1.52 * 0.36,
  })),
];

export function evalStaticRoofSurface(
  roof: StaticRoofSurface,
  wx: number,
  wz: number
): number | null {
  if (roof.kind === 'flat_box') {
    const [lx, lz] = toLocal2D(wx, wz, roof.x, roof.z, roof.rotationY);
    if (Math.abs(lx) <= roof.halfW + 0.05 && Math.abs(lz) <= roof.halfD + 0.05) {
      return roof.topY;
    }
    return null;
  }

  if (roof.kind === 'sloped_box') {
    const [lx, lz] = toLocal2D(wx, wz, roof.x, roof.z, roof.rotationY);
    if (Math.abs(lx) <= roof.halfW + 0.05 && Math.abs(lz) <= roof.halfD + 0.05) {
      return roof.baseY + (roof.slopeX ?? 0) * lx + (roof.slopeZ ?? 0) * lz;
    }
    return null;
  }

  if (roof.kind === 'hipped_box') {
    const [lx, lz] = toLocal2D(wx, wz, roof.x, roof.z, roof.rotationY);
    return evalPitchedHippedRoofY(
      lx,
      lz,
      roof.width,
      roof.depth,
      roof.yBase,
      roof.height,
      roof.trimH ?? 0.28,
      roof.overhang ?? 0.48,
      roof.ridgeFactor ?? 0.82
    );
  }

  if (roof.kind === 'pyramid') {
    const [lx, lz] = toLocal2D(wx, wz, roof.x, roof.z, roof.rotationY);
    const tx = Math.abs(lx) / Math.max(0.001, roof.halfW);
    const tz = Math.abs(lz) / Math.max(0.001, roof.halfD);
    const tMax = Math.max(tx, tz);
    if (tMax > 1.02) return null;
    return roof.baseY + roof.height * Math.max(0, 1 - tMax);
  }

  if (roof.kind === 'cone') {
    const dist = Math.hypot(wx - roof.x, wz - roof.z);
    if (dist > roof.radius + 0.05) return null;
    const t = Math.min(1, dist / Math.max(0.001, roof.radius));
    return roof.baseY + roof.height * (1 - t);
  }

  if (roof.kind === 'flat_cyl') {
    if (roof.halfPlusXOnly && wx < roof.x - 0.1) return null;
    const dist = Math.hypot(wx - roof.x, wz - roof.z);
    if (dist <= roof.radius + 0.05) return roof.topY;
    return null;
  }

  // barrel_arch
  const [lx, lz] = toLocal2D(wx, wz, roof.x, roof.z, roof.rotationY);
  if (Math.abs(lx) > roof.halfW + 0.05 || Math.abs(lz) > roof.halfD + 0.05) return null;
  const u = Math.min(1, Math.abs(lx) / Math.max(0.001, roof.halfW));
  return roof.baseY + roof.archHeight * Math.sqrt(Math.max(0, 1 - u * u));
}

export function getBestStaticRoofAt(
  wx: number,
  wz: number,
  prevY: number
): { y: number; label: string } | null {
  let bestY = -Infinity;
  let bestLabel = '';

  for (let i = 0; i < CAMPUS_STATIC_ROOFS.length; i++) {
    const r = CAMPUS_STATIC_ROOFS[i];
    const sy = evalStaticRoofSurface(r, wx, wz);
    if (sy === null) continue;
    // Allow landing onto roof if player is at or above roof eave / canopy level (tolerance 0.45m)
    if (prevY >= sy - 0.45 && sy > bestY) {
      bestY = sy;
      bestLabel = r.label;
    }
  }

  return bestY > -Infinity ? { y: bestY, label: bestLabel } : null;
}

export function getStaticOverheadCeilingAt(
  wx: number,
  wz: number,
  prevY: number
): number | null {
  let minCeil = Infinity;

  for (let i = 0; i < CAMPUS_STATIC_ROOFS.length; i++) {
    const r = CAMPUS_STATIC_ROOFS[i];
    const sy = evalStaticRoofSurface(r, wx, wz);
    if (sy === null) continue;
    // If player head is below the roof underside, treat its base as an overhead ceiling
    const underside =
      r.kind === 'flat_box'
        ? r.minBaseY
        : r.kind === 'flat_cyl'
        ? r.minBaseY
        : r.kind === 'sloped_box'
        ? sy - 0.18
        : r.kind === 'hipped_box'
        ? r.yBase
        : r.baseY;
    if (prevY + 1.4 <= underside && underside < minCeil) {
      minCeil = underside;
    }
  }

  return minCeil < Infinity ? minCeil : null;
}
