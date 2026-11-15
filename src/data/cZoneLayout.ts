import { CampusCollider } from '../types/campus';

export const SKYBRIDGE_Y = 0.24 + 3.6; // WORLD_PLINTH_H + WORLD_FLOOR_H = 3.84m
export const SKYBRIDGE_UNDERSIDE_Y = SKYBRIDGE_Y - 0.22; // 3.62m

export function isLectureHallBuilding(defId: string): boolean {
  return defId === 'bld-c8' || defId === 'bld-c9' || defId === 'bld-b9';
}

export function isTieredLectureHall(defId: string, floorIdx: number): boolean {
  return isLectureHallBuilding(defId) && floorIdx === 0;
}

export function getLectureHallOffsetX(defId: string): number {
  return defId === 'bld-b9' ? -2.0 : 0;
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
  podiumMinX: -4.05,
  podiumMaxX: -2.55,
  podiumMinZ: -3.95,
  podiumMaxZ: 1.35,
  podiumHeight: 0.2,
  teacherDeskX: -3.02,
  teacherDeskZ: -2.55,
  screenX: -4.05,
  screenZ: -1.1,
  screenY: 1.98,
  screenW: 2.6,
  screenH: 1.45,
  whiteboardZ: -3.25,
  whiteboardW: 1.45,
  whiteboardH: 1.0,
  projectorX: -0.75,
  projectorZ: -1.1,
  projectorY: 2.98,
  stairAisleMinZ: 0.78,
  stairAisleMaxZ: 1.75,
  deskMinZ: -3.95,
  deskMaxZ: 0.72,
  seatZs: [-3.35, -2.05, -0.75, 0.35] as readonly number[],
  tiersStartX: -1.55,
  tiersEndX: 4.02,
  tierCount: 5,
  tierRiseStep: 0.16,
  tiers: Array.from({ length: 5 }, (_, i): LectureHallTierSpec => {
    const startX = -1.55;
    const stepD = (4.02 - startX) / 5;
    const minX = startX + i * stepD;
    const maxX = minX + stepD;
    const centerX = (minX + maxX) / 2;
    return {
      tierIdx: i,
      minX,
      maxX,
      centerX,
      rise: 0.16 * (i + 1),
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
    minX: -54.5,
    maxX: -29.9,
    minZ: 4.95,
    maxZ: 7.45,
  },
  {
    id: 'skybridge-c3-c5',
    label: 'Hành lang cầu tầng 2 (C3–C5)',
    minX: -56.85,
    maxX: -54.35,
    minZ: 20.15,
    maxZ: 43.1,
  },
];

// Exterior open staircase descending from C5-C6 skybridge (South side between C9 & C8) to ground courtyard
export const C_ZONE_COURTYARD_STAIR = {
  minX: -44.8,
  maxX: -38.6,
  minZ: 7.35,
  maxZ: 9.25,
  topX: -44.2, // flat landing at [-44.8..-44.2], ramp slopes down to Y=0 at X=-38.6
  bottomX: -38.6,
  gapMinX: -45.0,
  gapMaxX: -43.3,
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
    [-54.4, -51.4],
    [-43.0, -40.6],
    [-32.2, -30.0],
  ] as [number, number][],
  ewSouth: [
    [-54.4, C_ZONE_COURTYARD_STAIR.gapMinX],
    [C_ZONE_COURTYARD_STAIR.gapMaxX, -30.0],
  ] as [number, number][],
  // North-South skybridge (X = -56.8..-54.4)
  nsMinZ: 20.25,
  nsMaxZ: 43.0,
};

export const EW_PIER_SPECS: { x: number; northPier: boolean }[] = [
  { x: -52.8, northPier: true },
  { x: -47.2, northPier: false }, // C9 front uses building facade edge on North side
  { x: -41.8, northPier: true },
  { x: -36.4, northPier: false }, // C8 front uses building facade edge on North side
  { x: -31.2, northPier: true },
];

export const NS_PIER_ZS = [23.2, 28.0, 32.8, 37.6, 41.6];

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
      minX: -56.88,
      maxX: -56.66,
      minZ: C_ZONE_PARAPET_SEGMENTS.nsMinZ,
      maxZ: C_ZONE_PARAPET_SEGMENTS.nsMaxZ,
      minY: pMinY,
      maxY: pMaxY,
    },
    {
      id: 'col-sky-ns-e',
      type: 'box',
      minX: -54.54,
      maxX: -54.32,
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
    [-56.72, -54.48].forEach((px, si) => {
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
