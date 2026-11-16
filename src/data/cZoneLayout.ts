import { CampusCollider } from '../types/campus';

export const SKYBRIDGE_Y = 0.24 + 4.2; // WORLD_PLINTH_H + WORLD_FLOOR_H = 4.44m
export const SKYBRIDGE_UNDERSIDE_Y = SKYBRIDGE_Y - 0.22; // 4.22m

export function isLectureHallBuilding(defId: string): boolean {
  return defId === 'bld-c8' || defId === 'bld-c9' || defId === 'bld-b9';
}

export function isTieredLectureHall(defId: string, floorIdx: number): boolean {
  return isLectureHallBuilding(defId) && floorIdx === 0;
}

export function getLectureHallOffsetX(_defId: string): number {
  return 0;
}

export interface LectureHallTierSpec {
  tierIdx: number;
  minX: number;
  maxX: number;
  centerX: number;
  rise: number;
  deskX: number;
  seatX: number;
}

export const LECTURE_HALL_SPEC = {
  podiumMinX: -4.62,
  podiumMaxX: -3.05,
  podiumMinZ: -5.05,
  podiumMaxZ: 2.05,
  podiumHeight: 0.2,
  teacherDeskX: -3.55,
  teacherDeskZ: -3.35,
  screenX: -4.62,
  screenZ: -1.35,
  screenY: 2.24,
  screenW: 2.8,
  screenH: 1.56,
  whiteboardZ: -3.85,
  whiteboardW: 1.55,
  whiteboardH: 1.06,
  projectorX: -0.95,
  projectorZ: -1.35,
  projectorY: 3.48,
  stairAisleMinZ: 1.48,
  stairAisleMaxZ: 2.65,
  deskMinZ: -5.05,
  deskMaxZ: 1.38,
  seatZs: [-4.3, -2.9, -1.5, -0.1, 0.92] as readonly number[],
  tiersStartX: -1.95,
  tiersEndX: 4.55,
  tierCount: 6,
  tierRiseStep: 0.15,
  tiers: Array.from({ length: 6 }, (_, i): LectureHallTierSpec => {
    const startX = -1.95;
    const stepD = (4.55 - startX) / 6;
    const minX = startX + i * stepD;
    const maxX = minX + stepD;
    const centerX = (minX + maxX) / 2;
    return {
      tierIdx: i,
      minX,
      maxX,
      centerX,
      rise: 0.15 * (i + 1),
      deskX: centerX - 0.14,
      seatX: centerX + 0.24,
    };
  }),
};

/**
 * Returns local floor elevation offset (m) inside C8 / C9 ground-floor tiered lecture hall.
 * Supports raised tiled podium, smooth 10-substep side stair aisle, and 5 seating tiers.
 */
export function getLectureHallFloorRise(lx: number, lz: number): number {
  const s = LECTURE_HALL_SPEC;
  if (
    lx >= s.podiumMinX &&
    lx <= s.podiumMaxX &&
    lz >= s.podiumMinZ &&
    lz <= s.podiumMaxZ
  ) {
    return s.podiumHeight;
  }

  if (lx >= s.tiersStartX && lx <= s.tiersEndX) {
    const totalSpan = s.tiersEndX - s.tiersStartX;
    if (lz >= s.stairAisleMinZ && lz <= s.stairAisleMaxZ) {
      // 10 crisp 0.08m stair steps along the +Z side aisle for smooth climb
      const subSteps = 10;
      const idx = Math.max(
        0,
        Math.min(subSteps - 1, Math.floor(((lx - s.tiersStartX) / totalSpan) * subSteps))
      );
      return ((idx + 1) / subSteps) * (s.tierCount * s.tierRiseStep);
    }
    const tierIdx = Math.max(
      0,
      Math.min(s.tierCount - 1, Math.floor(((lx - s.tiersStartX) / totalSpan) * s.tierCount))
    );
    return s.tiers[tierIdx].rise;
  }

  return 0;
}

export interface BalconyGapSpan {
  minX: number;
  maxX: number;
}

export function getSkybridgeBalconyGaps(defId: string): BalconyGapSpan[] {
  if (defId === 'bld-c5') {
    // East-West skybridge meets C5 front (+X world = +halfD local) around Z=6.2 -> lx ≈ +0.8
    return [{ minX: -0.55, maxX: 2.15 }];
  }
  if (defId === 'bld-c6') {
    // East-West skybridge meets C6 front (-X world = +halfD local) around Z=6.2 -> lx ≈ +4.2
    return [{ minX: 2.85, maxX: 5.55 }];
  }
  if (defId === 'bld-c9' || defId === 'bld-c8') {
    // Center opening onto the East-West skybridge along +Z front balcony
    return [{ minX: -2.1, maxX: 2.1 }];
  }
  return [];
}

export function isInsideSkybridgeBalconyGap(defId: string, lx: number, pad = 0): boolean {
  const gaps = getSkybridgeBalconyGaps(defId);
  for (let i = 0; i < gaps.length; i++) {
    if (lx >= gaps[i].minX - pad && lx <= gaps[i].maxX + pad) return true;
  }
  return false;
}

export interface SkybridgeDeckRect {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const C_ZONE_SKYBRIDGE_DECKS: SkybridgeDeckRect[] = [
  {
    id: 'skybridge-c5-c6',
    label: 'Hành lang cầu tầng 2 (C5–C9–C8–C6)',
    minX: -57.75,
    maxX: -31.85,
    minZ: 4.95,
    maxZ: 7.45,
  },
  {
    id: 'skybridge-c3-c5',
    label: 'Hành lang cầu tầng 2 (C3–C5)',
    minX: -57.75,
    maxX: -55.25,
    minZ: 19.45,
    maxZ: 43.25,
  },
];

// Exterior open staircase descending from C5-C6 skybridge (South side between C9 & C8) to ground courtyard
export const C_ZONE_COURTYARD_STAIR = {
  minX: -46.8,
  maxX: -40.6,
  minZ: 7.35,
  maxZ: 9.25,
  topX: -46.2, // flat landing at [-46.8..-46.2], ramp slopes down to Y=0 at X=-40.6
  bottomX: -40.6,
  gapMinX: -47.0,
  gapMaxX: -45.3,
};

export function getSkybridgeSupportAt(
  wx: number,
  wz: number,
  prevY: number
): { y: number; label: string } | null {
  let bestY = -Infinity;
  let bestLabel = '';

  for (let i = 0; i < C_ZONE_SKYBRIDGE_DECKS.length; i++) {
    const d = C_ZONE_SKYBRIDGE_DECKS[i];
    if (wx >= d.minX - 0.1 && wx <= d.maxX + 0.1 && wz >= d.minZ - 0.1 && wz <= d.maxZ + 0.1) {
      if (prevY >= SKYBRIDGE_Y - 0.55 && SKYBRIDGE_Y > bestY) {
        bestY = SKYBRIDGE_Y;
        bestLabel = d.label;
      }
    }
  }

  const st = C_ZONE_COURTYARD_STAIR;
  if (wx >= st.minX - 0.08 && wx <= st.maxX + 0.08 && wz >= st.minZ - 0.05 && wz <= st.maxZ + 0.08) {
    const t = Math.max(0, Math.min(1, (st.bottomX - wx) / (st.bottomX - st.topX)));
    const stairY = t * SKYBRIDGE_Y;
    if (prevY >= stairY - 0.55 && stairY > bestY) {
      bestY = stairY;
      bestLabel = 'Cầu thang lên Hành lang Khu C';
    }
  }

  return bestY > -Infinity ? { y: bestY, label: bestLabel } : null;
}

export function getSkybridgeOverheadCeilingAt(
  wx: number,
  wz: number,
  prevY: number
): number | null {
  let minCeil = Infinity;

  for (let i = 0; i < C_ZONE_SKYBRIDGE_DECKS.length; i++) {
    const d = C_ZONE_SKYBRIDGE_DECKS[i];
    if (wx >= d.minX && wx <= d.maxX && wz >= d.minZ && wz <= d.maxZ) {
      if (prevY + 1.4 <= SKYBRIDGE_UNDERSIDE_Y && SKYBRIDGE_UNDERSIDE_Y < minCeil) {
        minCeil = SKYBRIDGE_UNDERSIDE_Y;
      }
    }
  }

  const st = C_ZONE_COURTYARD_STAIR;
  if (wx >= st.minX && wx <= st.maxX && wz >= st.minZ && wz <= st.maxZ) {
    const t = Math.max(0, Math.min(1, (st.bottomX - wx) / (st.bottomX - st.topX)));
    const under = t * SKYBRIDGE_Y - 0.25;
    if (under > 1.5 && prevY + 1.4 <= under && under < minCeil) {
      minCeil = under;
    }
  }

  return minCeil < Infinity ? minCeil : null;
}

export const C_ZONE_PARAPET_SEGMENTS = {
  // East-West skybridge (Z = 5.0..7.4)
  ewNorth: [
    [-57.7, -54.7],
    [-45.3, -43.4],
    [-34.0, -31.9],
  ] as [number, number][],
  ewSouth: [
    [-57.7, C_ZONE_COURTYARD_STAIR.gapMinX],
    [C_ZONE_COURTYARD_STAIR.gapMaxX, -31.9],
  ] as [number, number][],
  // North-South skybridge (X = -57.75..-55.25)
  nsMinZ: 19.55,
  nsMaxZ: 43.15,
};

export const EW_PIER_SPECS: { x: number; northPier: boolean }[] = [
  { x: -56.0, northPier: true },
  { x: -50.0, northPier: false }, // C9 front uses building facade edge on North side
  { x: -44.35, northPier: true },
  { x: -38.7, northPier: false }, // C8 front uses building facade edge on North side
  { x: -32.95, northPier: true },
];

export const NS_PIER_ZS = [23.0, 28.0, 33.0, 38.0, 41.6];

export function getSkybridgeStaticColliders(): CampusCollider[] {
  const cols: CampusCollider[] = [];
  const pMinY = SKYBRIDGE_UNDERSIDE_Y;
  const pMaxY = SKYBRIDGE_Y + 1.02;

  // 1. East-West Skybridge Parapets (Floor 2 elevation only — ground floor underneath is wide open!)
  C_ZONE_PARAPET_SEGMENTS.ewNorth.forEach(([x1, x2], idx) => {
    cols.push({
      id: `col-sky-ew-n-${idx}`,
      type: 'box',
      minX: x1,
      maxX: x2,
      minZ: 4.92,
      maxZ: 5.14,
      minY: pMinY,
      maxY: pMaxY,
    });
  });
  C_ZONE_PARAPET_SEGMENTS.ewSouth.forEach(([x1, x2], idx) => {
    cols.push({
      id: `col-sky-ew-s-${idx}`,
      type: 'box',
      minX: x1,
      maxX: x2,
      minZ: 7.26,
      maxZ: 7.48,
      minY: pMinY,
      maxY: pMaxY,
    });
  });

  // 2. North-South Skybridge Parapets (C3 <-> C5, Floor 2 elevation only)
  cols.push(
    {
      id: 'col-sky-ns-w',
      type: 'box',
      minX: -57.78,
      maxX: -57.56,
      minZ: C_ZONE_PARAPET_SEGMENTS.nsMinZ,
      maxZ: C_ZONE_PARAPET_SEGMENTS.nsMaxZ,
      minY: pMinY,
      maxY: pMaxY,
    },
    {
      id: 'col-sky-ns-e',
      type: 'box',
      minX: -55.44,
      maxX: -55.22,
      minZ: C_ZONE_PARAPET_SEGMENTS.nsMinZ,
      maxZ: C_ZONE_PARAPET_SEGMENTS.nsMaxZ,
      minY: pMinY,
      maxY: pMaxY,
    }
  );

  // 3. Courtyard Access Stair Outer Railing (segmented by height along ramp)
  const st = C_ZONE_COURTYARD_STAIR;
  const stairSteps = 6;
  for (let i = 0; i < stairSteps; i++) {
    const sx1 = st.minX + ((st.maxX - st.minX) * i) / stairSteps;
    const sx2 = st.minX + ((st.maxX - st.minX) * (i + 1)) / stairSteps;
    const midX = (sx1 + sx2) / 2;
    const t = Math.max(0, Math.min(1, (st.bottomX - midX) / (st.bottomX - st.topX)));
    const rampY = t * SKYBRIDGE_Y;
    cols.push({
      id: `col-sky-stair-rail-${i}`,
      type: 'box',
      minX: sx1,
      maxX: sx2,
      minZ: st.maxZ - 0.18,
      maxZ: st.maxZ + 0.04,
      minY: Math.max(0, rampY - 0.35),
      maxY: rampY + 1.02,
    });
  }
  cols.push({
    id: 'col-sky-stair-west-rail',
    type: 'box',
    minX: st.minX - 0.08,
    maxX: st.minX + 0.14,
    minZ: st.minZ,
    maxZ: st.maxZ,
    minY: pMinY,
    maxY: pMaxY,
  });

  // 4. Support Columns under the two skybridges (ground level 0..3.84m, spaced generously apart)
  EW_PIER_SPECS.forEach((p, idx) => {
    const zs = p.northPier ? [5.08, 7.32] : [7.32];
    zs.forEach((pz, si) => {
      cols.push({
        id: `col-sky-ew-pier-${idx}-${si}`,
        type: 'box',
        minX: p.x - 0.14,
        maxX: p.x + 0.14,
        minZ: pz - 0.14,
        maxZ: pz + 0.14,
        minY: 0,
        maxY: SKYBRIDGE_Y,
      });
    });
  });
  NS_PIER_ZS.forEach((pz, idx) => {
    [-57.62, -55.38].forEach((px, si) => {
      cols.push({
        id: `col-sky-ns-pier-${idx}-${si}`,
        type: 'box',
        minX: px - 0.14,
        maxX: px + 0.14,
        minZ: pz - 0.14,
        maxZ: pz + 0.14,
        minY: 0,
        maxY: SKYBRIDGE_Y,
      });
    });
  });

  return cols;
}
