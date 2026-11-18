import { CampusCollider, InteriorLocationState, WorldInteractable } from '../types/campus';
import { resolvePlayerCollision } from '../utils/collision';

export const STADIUM_CENTER_X = -22;
export const STADIUM_CENTER_Z = -71.25;

export const STAND_TIERS = 6;
export const STAND_FRONT_APRON = 0.75;
export const STAND_TIER_DEPTH = 0.74;
export const STAND_TOTAL_DEPTH = STAND_FRONT_APRON + STAND_TIERS * STAND_TIER_DEPTH; // 5.19m
export const STAND_FIRST_TIER_Y = 1.05;
export const STAND_TIER_STEP_Y = 0.65; // Top tier (tier 5) = 4.30m
export const STAND_TOP_PARAPET_Y = 5.35;
export const STAND_TUNNEL_HALF_W = 1.85; // 3.70m wide central tunnel
export const STAND_TUNNEL_CEILING_Y = 2.9;
export const TUNNEL_ROOF_HALF_W = STAND_TUNNEL_HALF_W + 0.22; // 2.07m (seamlessly meets stair inner edge ±2.00m)
export const TUNNEL_ROOF_MAX_D = STAND_FRONT_APRON + 3 * STAND_TIER_DEPTH; // 2.97m (meets Tier 3 at y = 3.00m)
export const STAND_STAIR_AISLES = [-11.0, -2.75, 2.75, 11.0] as const;
export const STAND_STAIR_HALF_W = 0.75; // 1.50m wide walkable stairways

export const KARAOKE_SPEAKER_ID = 'svd-south-karaoke';
export const KARAOKE_SPEAKER_LOCAL_D = 0.68;
export const KARAOKE_SPEAKER_POS: [number, number, number] = [
  STADIUM_CENTER_X,
  STAND_TUNNEL_CEILING_Y,
  STADIUM_CENTER_Z + 14.65 + KARAOKE_SPEAKER_LOCAL_D,
];
export const KARAOKE_SPEAKER_ROT_Y = Math.PI;
export const STADIUM_KARAOKE_REGION_HALF_X = 24.8;
export const STADIUM_KARAOKE_REGION_HALF_Z = 21.0;

export function isPositionInStadiumKaraokeRegion(x: number, z: number): boolean {
  return (
    Math.abs(x - STADIUM_CENTER_X) <= STADIUM_KARAOKE_REGION_HALF_X &&
    Math.abs(z - STADIUM_CENTER_Z) <= STADIUM_KARAOKE_REGION_HALF_Z
  );
}

export function getKaraokeSpeakerDistance(x: number, y: number, z: number): number {
  const dx = x - KARAOKE_SPEAKER_POS[0];
  const dy = (y - KARAOKE_SPEAKER_POS[1]) * 0.6;
  const dz = z - KARAOKE_SPEAKER_POS[2];
  return Math.hypot(dx, dy, dz);
}

export interface StadiumStandSpec {
  id: 'south' | 'north';
  label: string;
  width: number;
  halfW: number;
  // Local Z of the stand's pitch-facing front edge relative to STADIUM_CENTER_Z
  frontLocalZ: number;
  // +1 for south stand (depth goes +Z away from pitch), -1 for north stand (depth goes -Z away from pitch)
  dirZ: 1 | -1;
  seatYaw: number;
  archXs: readonly number[];
  roofY: number;
}

export const STADIUM_STANDS: readonly StadiumStandSpec[] = [
  {
    id: 'south',
    label: 'Khán đài Nam',
    width: 35.0,
    halfW: 17.5,
    frontLocalZ: 14.65,
    dirZ: 1,
    seatYaw: Math.PI, // Look North (-Z) toward pitch
    archXs: [-15.2, -10.85, -6.5, -2.15, 2.15, 6.5, 10.85, 15.2],
    roofY: 8.85,
  },
  {
    id: 'north',
    label: 'Khán đài Bắc',
    width: 36.0,
    halfW: 18.0,
    frontLocalZ: -14.65,
    dirZ: -1,
    seatYaw: 0, // Look South (+Z) toward pitch
    archXs: [-6.6, -2.2, 2.2, 6.6],
    roofY: 8.75,
  },
] as const;

export interface StadiumSeatPlacement {
  id: string;
  standId: 'south' | 'north';
  standLabel: string;
  tierIdx: number;
  localX: number;
  localD: number;
  tierY: number;
  worldX: number;
  worldZ: number;
  seatYaw: number;
  colorGroup: 0 | 1 | 2;
  interactive: boolean;
}

export function isInStairAisle(lx: number, pad = 0): boolean {
  for (let i = 0; i < STAND_STAIR_AISLES.length; i++) {
    if (Math.abs(lx - STAND_STAIR_AISLES[i]) <= STAND_STAIR_HALF_W + pad) {
      return true;
    }
  }
  return false;
}

export function getTierFloorY(tierIdx: number): number {
  return STAND_FIRST_TIER_Y + tierIdx * STAND_TIER_STEP_Y;
}

export function getStairRampY(ld: number): number {
  if (ld <= -0.25) return 0.04;
  if (ld < STAND_FRONT_APRON) {
    const t = (ld + 0.25) / (STAND_FRONT_APRON + 0.25);
    return 0.04 + t * (STAND_FIRST_TIER_Y - 0.04);
  }
  const topD = STAND_FRONT_APRON + (STAND_TIERS - 1) * STAND_TIER_DEPTH + 0.25;
  if (ld <= topD) {
    const t = (ld - STAND_FRONT_APRON) / (topD - STAND_FRONT_APRON);
    return STAND_FIRST_TIER_Y + t * ((STAND_TIERS - 1) * STAND_TIER_STEP_Y);
  }
  return getTierFloorY(STAND_TIERS - 1);
}

export function generateStadiumSeats(stand: StadiumStandSpec): StadiumSeatPlacement[] {
  const seats: StadiumSeatPlacement[] = [];
  const xStart = -stand.halfW + 0.6;
  const xEnd = stand.halfW - 0.6;
  const stepX = 0.64;

  for (let tierIdx = 0; tierIdx < STAND_TIERS; tierIdx++) {
    const tierY = getTierFloorY(tierIdx);
    const localD = STAND_FRONT_APRON + tierIdx * STAND_TIER_DEPTH + 0.44;
    const worldZ = STADIUM_CENTER_Z + stand.frontLocalZ + stand.dirZ * localD;

    let seq = 0;
    for (let lx = xStart; lx <= xEnd; lx += stepX) {
      if (isInStairAisle(lx, 0.24)) continue;
      if (tierIdx < 3 && Math.abs(lx) < STAND_TUNNEL_HALF_W + 0.32) continue;

      const rx = Math.round(lx * 100) / 100;
      const worldX = STADIUM_CENTER_X + rx;
      // Alternating royal blue & red-accent stadium sections (blue majority + center VIP gold/red highlights)
      const colorGroup: 0 | 1 | 2 =
        tierIdx >= 3 && Math.abs(rx) < 2.2
          ? 2
          : Math.abs(rx) > 11.8
          ? 1
          : 0;

      seats.push({
        id: `svd-${stand.id}-t${tierIdx}-s${seq}`,
        standId: stand.id,
        standLabel: stand.label,
        tierIdx,
        localX: rx,
        localD,
        tierY,
        worldX,
        worldZ,
        seatYaw: stand.seatYaw,
        colorGroup,
        interactive: seq % 2 === 0,
      });
      seq++;
    }
  }

  return seats;
}

export const SOUTH_STAND_SEATS = generateStadiumSeats(STADIUM_STANDS[0]);
export const NORTH_STAND_SEATS = generateStadiumSeats(STADIUM_STANDS[1]);

export function buildStadiumSeatInteractables(): WorldInteractable[] {
  const all = [...SOUTH_STAND_SEATS, ...NORTH_STAND_SEATS];
  const items: WorldInteractable[] = [];
  for (let i = 0; i < all.length; i++) {
    const s = all[i];
    if (!s.interactive) continue;
    items.push({
      id: `${s.id}-interact`,
      kind: 'seat',
      title: `Ghế ${s.standLabel} · Bậc ${s.tierIdx + 1}`,
      promptLabel: 'Ngồi xem sân vận động',
      buildingId: `svd-${s.standId}`,
      floorIdx: s.tierIdx,
      x: s.worldX,
      y: s.tierY,
      z: s.worldZ,
      seatPos: [s.worldX, s.tierY + 0.43, s.worldZ],
      seatYaw: s.seatYaw,
    });
  }
  return items;
}

export function buildStadiumKaraokeInteractable(): WorldInteractable {
  return {
    id: KARAOKE_SPEAKER_ID,
    kind: 'karaoke_speaker',
    title: 'Loa Karaoke ĐHHP · Khán đài Nam',
    promptLabel: 'Bắt loa Karaoke · Chọn bài',
    buildingId: 'svd-south',
    floorIdx: 3,
    x: KARAOKE_SPEAKER_POS[0],
    y: KARAOKE_SPEAKER_POS[1],
    z: KARAOKE_SPEAKER_POS[2],
  };
}

const STAND_EMPTY_LOCATION: InteriorLocationState = {
  buildingId: null,
  buildingCode: null,
  buildingName: null,
  floors: 1,
  floor: 1,
  roomName: null,
  nearExit: false,
};

export interface StadiumMoveResult {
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

export function evalStadiumRoofY(
  stand: StadiumStandSpec,
  lx: number,
  ld: number
): number | null {
  if (ld < 0.85 || ld > STAND_TOTAL_DEPTH + 0.65) return null;
  let bestY: number | null = null;
  for (let i = 0; i < stand.archXs.length; i++) {
    const dx = Math.abs(lx - stand.archXs[i]);
    if (dx <= 2.18) {
      const u = Math.min(1, dx / 2.15);
      const ay = stand.roofY + 2.15 * 0.46 * Math.sqrt(Math.max(0, 1 - u * u));
      if (bestY === null || ay > bestY) {
        bestY = ay;
      }
    }
  }
  return bestY;
}

export function getStadiumRoofAt(
  wx: number,
  wz: number,
  prevY: number
): { y: number; stand: StadiumStandSpec } | null {
  for (let i = 0; i < STADIUM_STANDS.length; i++) {
    const stand = STADIUM_STANDS[i];
    const lx = wx - STADIUM_CENTER_X;
    const frontW = STADIUM_CENTER_Z + stand.frontLocalZ;
    const ld = (wz - frontW) * stand.dirZ;
    const ry = evalStadiumRoofY(stand, lx, ld);
    if (ry !== null && prevY >= stand.roofY - 0.42) {
      return { y: ry, stand };
    }
  }
  return null;
}

export function getStadiumOverheadCeilingAt(
  wx: number,
  wz: number,
  prevY: number
): number | null {
  let minCeil = Infinity;
  for (let i = 0; i < STADIUM_STANDS.length; i++) {
    const stand = STADIUM_STANDS[i];
    const lx = wx - STADIUM_CENTER_X;
    const frontW = STADIUM_CENTER_Z + stand.frontLocalZ;
    const ld = (wz - frontW) * stand.dirZ;
    if (
      Math.abs(lx) <= STAND_TUNNEL_HALF_W + 0.15 &&
      ld >= 0 &&
      ld <= STAND_TOTAL_DEPTH &&
      prevY + 1.5 <= STAND_TUNNEL_CEILING_Y - 0.1
    ) {
      minCeil = Math.min(minCeil, STAND_TUNNEL_CEILING_Y - 0.25);
    }
    if (evalStadiumRoofY(stand, lx, ld) !== null && prevY + 1.5 <= stand.roofY - 0.05) {
      minCeil = Math.min(minCeil, stand.roofY - 0.2);
    }
  }
  return minCeil < Infinity ? minCeil : null;
}

let cachedStadiumWorldColliders: CampusCollider[] | null = null;

export function getStadiumWorldColliders(): CampusCollider[] {
  if (cachedStadiumWorldColliders) return cachedStadiumWorldColliders;
  const cols: CampusCollider[] = [];

  for (let si = 0; si < STADIUM_STANDS.length; si++) {
    const stand = STADIUM_STANDS[si];
    const frontW = STADIUM_CENTER_Z + stand.frontLocalZ;
    const toWorldZBox = (ld0: number, ld1: number) => {
      const z0 = frontW + stand.dirZ * ld0;
      const z1 = frontW + stand.dirZ * ld1;
      return { minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) };
    };

    const fullDepthZ = toWorldZBox(0, STAND_TOTAL_DEPTH);
    cols.push(
      {
        id: `svd-w-${stand.id}-side-l`,
        type: 'box',
        minX: STADIUM_CENTER_X - stand.halfW - 0.18,
        maxX: STADIUM_CENTER_X - stand.halfW + 0.18,
        ...fullDepthZ,
        minY: 0,
        maxY: STAND_TOP_PARAPET_Y,
      },
      {
        id: `svd-w-${stand.id}-side-r`,
        type: 'box',
        minX: STADIUM_CENTER_X + stand.halfW - 0.18,
        maxX: STADIUM_CENTER_X + stand.halfW + 0.18,
        ...fullDepthZ,
        minY: 0,
        maxY: STAND_TOP_PARAPET_Y,
      }
    );

    const backZ = toWorldZBox(STAND_TOTAL_DEPTH - 0.35, STAND_TOTAL_DEPTH + 0.18);
    cols.push(
      {
        id: `svd-w-${stand.id}-back-l`,
        type: 'box',
        minX: STADIUM_CENTER_X - stand.halfW,
        maxX: STADIUM_CENTER_X - STAND_TUNNEL_HALF_W,
        ...backZ,
        minY: 0,
        maxY: 2.85,
      },
      {
        id: `svd-w-${stand.id}-back-r`,
        type: 'box',
        minX: STADIUM_CENTER_X + STAND_TUNNEL_HALF_W,
        maxX: STADIUM_CENTER_X + stand.halfW,
        ...backZ,
        minY: 0,
        maxY: 2.85,
      },
      {
        id: `svd-w-${stand.id}-back-top`,
        type: 'box',
        minX: STADIUM_CENTER_X - stand.halfW,
        maxX: STADIUM_CENTER_X + stand.halfW,
        ...backZ,
        minY: 2.85,
        maxY: STAND_TOP_PARAPET_Y,
      }
    );

    cols.push(
      {
        id: `svd-w-${stand.id}-tun-l`,
        type: 'box',
        minX: STADIUM_CENTER_X - STAND_TUNNEL_HALF_W - 0.18,
        maxX: STADIUM_CENTER_X - STAND_TUNNEL_HALF_W + 0.1,
        ...fullDepthZ,
        minY: 0,
        maxY: 2.38,
      },
      {
        id: `svd-w-${stand.id}-tun-r`,
        type: 'box',
        minX: STADIUM_CENTER_X + STAND_TUNNEL_HALF_W - 0.1,
        maxX: STADIUM_CENTER_X + STAND_TUNNEL_HALF_W + 0.18,
        ...fullDepthZ,
        minY: 0,
        maxY: 2.38,
      }
    );

    const frontZ = toWorldZBox(-0.14, 0.24);
    const openings: [number, number][] = [
      [-11.0 - STAND_STAIR_HALF_W, -11.0 + STAND_STAIR_HALF_W],
      [-2.75 - STAND_STAIR_HALF_W, -2.75 + STAND_STAIR_HALF_W],
      [-STAND_TUNNEL_HALF_W, STAND_TUNNEL_HALF_W],
      [2.75 - STAND_STAIR_HALF_W, 2.75 + STAND_STAIR_HALF_W],
      [11.0 - STAND_STAIR_HALF_W, 11.0 + STAND_STAIR_HALF_W],
    ];
    let cursor = -stand.halfW;
    for (let oi = 0; oi < openings.length; oi++) {
      const [opMin, opMax] = openings[oi];
      if (opMin - cursor > 0.2) {
        cols.push({
          id: `svd-w-${stand.id}-front-${oi}`,
          type: 'box',
          minX: STADIUM_CENTER_X + cursor,
          maxX: STADIUM_CENTER_X + opMin,
          ...frontZ,
          minY: 0,
          maxY: STAND_FIRST_TIER_Y + 0.45,
        });
      }
      cursor = Math.max(cursor, opMax);
    }
    if (stand.halfW - cursor > 0.2) {
      cols.push({
        id: `svd-w-${stand.id}-front-end`,
        type: 'box',
        minX: STADIUM_CENTER_X + cursor,
        maxX: STADIUM_CENTER_X + stand.halfW,
        ...frontZ,
        minY: 0,
        maxY: STAND_FIRST_TIER_Y + 0.45,
      });
    }

    // Back canopy support columns above Tier 5
    const tier5Y = getTierFloorY(5);
    const colZ = toWorldZBox(STAND_TOTAL_DEPTH - 0.36, STAND_TOTAL_DEPTH);
    for (let ai = 0; ai < stand.archXs.length; ai++) {
      cols.push({
        id: `svd-w-${stand.id}-acol-${ai}`,
        type: 'box',
        minX: STADIUM_CENTER_X + stand.archXs[ai] - 0.18,
        maxX: STADIUM_CENTER_X + stand.archXs[ai] + 0.18,
        ...colZ,
        minY: tier5Y,
        maxY: stand.roofY,
      });
    }

    if (stand.id === 'south') {
      const spkZ = toWorldZBox(
        KARAOKE_SPEAKER_LOCAL_D - 0.32,
        KARAOKE_SPEAKER_LOCAL_D + 0.32
      );
      cols.push({
        id: 'svd-w-south-karaoke-speaker',
        type: 'box',
        minX: STADIUM_CENTER_X - 0.52,
        maxX: STADIUM_CENTER_X + 0.52,
        ...spkZ,
        minY: STAND_TUNNEL_CEILING_Y - 0.02,
        maxY: STAND_TUNNEL_CEILING_Y + 1.65,
      });
    }
  }

  cachedStadiumWorldColliders = cols;
  return cols;
}

export function resolveStadiumGrandstandMovement(
  prevX: number,
  prevY: number,
  prevZ: number,
  targetX: number,
  nextY: number,
  targetZ: number,
  playerRadius: number
): StadiumMoveResult | null {
  for (let si = 0; si < STADIUM_STANDS.length; si++) {
    const stand = STADIUM_STANDS[si];
    const prevLx = prevX - STADIUM_CENTER_X;
    const nextLx = targetX - STADIUM_CENTER_X;
    const frontW = STADIUM_CENTER_Z + stand.frontLocalZ;
    const prevLd = (prevZ - frontW) * stand.dirZ;
    const nextLd = (targetZ - frontW) * stand.dirZ;

    const margin = playerRadius + 0.85;
    const prevNear =
      Math.abs(prevLx) <= stand.halfW + margin &&
      prevLd >= -0.75 &&
      prevLd <= STAND_TOTAL_DEPTH + margin + 0.8;
    const nextNear =
      Math.abs(nextLx) <= stand.halfW + margin &&
      nextLd >= -0.75 &&
      nextLd <= STAND_TOTAL_DEPTH + margin + 0.8;

    if (!prevNear && !nextNear) continue;

    // Rooftop canopy arch walking/landing mode
    if (prevY >= stand.roofY - 0.42) {
      const roofY = evalStadiumRoofY(stand, nextLx, nextLd);
      if (roofY !== null) {
        let y = nextY;
        let grounded = false;
        if (y <= roofY + 0.045) {
          y = roofY;
          grounded = true;
        }
        return {
          x: targetX,
          y,
          z: targetZ,
          surfaceY: roofY,
          grounded,
          ceilingY: null,
          inClosedRoom: false,
          insideBuilding: false,
          location: {
            buildingId: `svd-${stand.id}`,
            buildingCode: 'SVĐ',
            buildingName: `Sân vận động ĐHHP · ${stand.label}`,
            floors: STAND_TIERS,
            floor: STAND_TIERS,
            roomName: `Mái vòm ${stand.label}`,
            nearExit: false,
          },
        };
      }
    }

    // Determine whether player is down in the ground-level central tunnel or up on tiered bleachers/terrace
    const inTunnelPrev =
      prevY < 2.05 &&
      Math.abs(prevLx) <= STAND_TUNNEL_HALF_W + 0.15 &&
      prevLd >= -0.3 &&
      prevLd <= STAND_TOTAL_DEPTH + 0.3;

    const colliders: CampusCollider[] = [
      // 1. Exterior Left/Right Side Walls
      {
        id: `${stand.id}-side-l`,
        type: 'box',
        minX: -stand.halfW - 0.18,
        maxX: -stand.halfW + 0.18,
        minZ: 0,
        maxZ: STAND_TOTAL_DEPTH,
        minY: 0,
        maxY: STAND_TOP_PARAPET_Y,
      },
      {
        id: `${stand.id}-side-r`,
        type: 'box',
        minX: stand.halfW - 0.18,
        maxX: stand.halfW + 0.18,
        minZ: 0,
        maxZ: STAND_TOTAL_DEPTH,
        minY: 0,
        maxY: STAND_TOP_PARAPET_Y,
      },
      // 2. Rear Exterior Wall (below 2.85m splits around tunnel, above 2.85m spans full width)
      {
        id: `${stand.id}-back-l`,
        type: 'box',
        minX: -stand.halfW,
        maxX: -STAND_TUNNEL_HALF_W,
        minZ: STAND_TOTAL_DEPTH - 0.35,
        maxZ: STAND_TOTAL_DEPTH + 0.18,
        minY: 0,
        maxY: 2.85,
      },
      {
        id: `${stand.id}-back-r`,
        type: 'box',
        minX: STAND_TUNNEL_HALF_W,
        maxX: stand.halfW,
        minZ: STAND_TOTAL_DEPTH - 0.35,
        maxZ: STAND_TOTAL_DEPTH + 0.18,
        minY: 0,
        maxY: 2.85,
      },
      {
        id: `${stand.id}-back-top`,
        type: 'box',
        minX: -stand.halfW,
        maxX: stand.halfW,
        minZ: STAND_TOTAL_DEPTH - 0.22,
        maxZ: STAND_TOTAL_DEPTH + 0.18,
        minY: 2.85,
        maxY: STAND_TOP_PARAPET_Y,
      },
      // 3. Central Tunnel Side Walls (solid for ground tunnel & lower tiers, open above 2.24m for stepping/jumping onto terrace)
      {
        id: `${stand.id}-tun-l`,
        type: 'box',
        minX: -STAND_TUNNEL_HALF_W - 0.18,
        maxX: -STAND_TUNNEL_HALF_W + 0.1,
        minZ: 0,
        maxZ: STAND_TOTAL_DEPTH,
        minY: 0,
        maxY: 2.38,
      },
      {
        id: `${stand.id}-tun-r`,
        type: 'box',
        minX: STAND_TUNNEL_HALF_W - 0.1,
        maxX: STAND_TUNNEL_HALF_W + 0.18,
        minZ: 0,
        maxZ: STAND_TOTAL_DEPTH,
        minY: 0,
        maxY: 2.38,
      },
    ];

    // 4. Front Guardrail & Retaining Wall along ld = 0 (open at Central Tunnel & all 4 Stairway Aisles!)
    const openings: [number, number][] = [
      [-11.0 - STAND_STAIR_HALF_W, -11.0 + STAND_STAIR_HALF_W],
      [-2.75 - STAND_STAIR_HALF_W, -2.75 + STAND_STAIR_HALF_W],
      [-STAND_TUNNEL_HALF_W, STAND_TUNNEL_HALF_W],
      [2.75 - STAND_STAIR_HALF_W, 2.75 + STAND_STAIR_HALF_W],
      [11.0 - STAND_STAIR_HALF_W, 11.0 + STAND_STAIR_HALF_W],
    ];
    let cursor = -stand.halfW;
    for (let oi = 0; oi < openings.length; oi++) {
      const [opMin, opMax] = openings[oi];
      if (opMin - cursor > 0.2) {
        colliders.push({
          id: `${stand.id}-front-${oi}`,
          type: 'box',
          minX: cursor,
          maxX: opMin,
          minZ: -0.14,
          maxZ: 0.24,
          minY: 0,
          maxY: STAND_FIRST_TIER_Y + 0.45,
        });
      }
      cursor = Math.max(cursor, opMax);
    }
    if (stand.halfW - cursor > 0.2) {
      colliders.push({
        id: `${stand.id}-front-end`,
        type: 'box',
        minX: cursor,
        maxX: stand.halfW,
        minZ: -0.14,
        maxZ: 0.24,
        minY: 0,
        maxY: STAND_FIRST_TIER_Y + 0.45,
      });
    }

    // Back canopy support columns above Tier 5
    const tier5Y = getTierFloorY(5);
    for (let ai = 0; ai < stand.archXs.length; ai++) {
      colliders.push({
        id: `${stand.id}-acol-${ai}`,
        type: 'box',
        minX: stand.archXs[ai] - 0.18,
        maxX: stand.archXs[ai] + 0.18,
        minZ: STAND_TOTAL_DEPTH - 0.36,
        maxZ: STAND_TOTAL_DEPTH,
        minY: tier5Y,
        maxY: stand.roofY,
      });
    }

    if (stand.id === 'south') {
      colliders.push({
        id: 'south-karaoke-speaker',
        type: 'box',
        minX: -0.52,
        maxX: 0.52,
        minZ: KARAOKE_SPEAKER_LOCAL_D - 0.32,
        maxZ: KARAOKE_SPEAKER_LOCAL_D + 0.32,
        minY: STAND_TUNNEL_CEILING_Y - 0.02,
        maxY: STAND_TUNNEL_CEILING_Y + 1.65,
      });
    }

    // 5. If outside tunnel and walking along Tiers 0..5, add front-of-tier seat row colliders
    const onStairsNext = isInStairAisle(nextLx, 0.05);
    if (!inTunnelPrev && prevY >= STAND_FIRST_TIER_Y - 0.35 && !onStairsNext) {
      for (let t = 0; t < STAND_TIERS; t++) {
        const tY = getTierFloorY(t);
        const dStart = STAND_FRONT_APRON + t * STAND_TIER_DEPTH;
        if (Math.abs(prevY - tY) < 0.42) {
          const seatMinZ = dStart + 0.36;
          const seatMaxZ = dStart + STAND_TIER_DEPTH - 0.04;
          const seatRanges: [number, number][] =
            t < 3
              ? [
                  [-stand.halfW + 0.2, -11.0 - STAND_STAIR_HALF_W - 0.05],
                  [-11.0 + STAND_STAIR_HALF_W + 0.05, -2.75 - STAND_STAIR_HALF_W - 0.05],
                  [-2.75 + STAND_STAIR_HALF_W + 0.05, -STAND_TUNNEL_HALF_W - 0.1],
                  [STAND_TUNNEL_HALF_W + 0.1, 2.75 - STAND_STAIR_HALF_W - 0.05],
                  [2.75 + STAND_STAIR_HALF_W + 0.05, 11.0 - STAND_STAIR_HALF_W - 0.05],
                  [11.0 + STAND_STAIR_HALF_W + 0.05, stand.halfW - 0.2],
                ]
              : [
                  [-stand.halfW + 0.2, -11.0 - STAND_STAIR_HALF_W - 0.05],
                  [-11.0 + STAND_STAIR_HALF_W + 0.05, -2.75 - STAND_STAIR_HALF_W - 0.05],
                  [-2.75 + STAND_STAIR_HALF_W + 0.05, 2.75 - STAND_STAIR_HALF_W - 0.05],
                  [2.75 + STAND_STAIR_HALF_W + 0.05, 11.0 - STAND_STAIR_HALF_W - 0.05],
                  [11.0 + STAND_STAIR_HALF_W + 0.05, stand.halfW - 0.2],
                ];

          seatRanges.forEach(([sx0, sx1], sri) => {
            if (sx1 - sx0 > 0.2) {
              colliders.push({
                id: `${stand.id}-seatrow-${t}-${sri}`,
                type: 'box',
                minX: sx0,
                maxX: sx1,
                minZ: seatMinZ,
                maxZ: seatMaxZ,
                minY: tY,
                maxY: tY + 0.9,
              });
            }
          });
        }
      }
    }

    const resolved = resolvePlayerCollision(
      nextLx,
      nextLd,
      playerRadius,
      colliders,
      {
        minX: -stand.halfW - 3,
        maxX: stand.halfW + 3,
        minZ: -3,
        maxZ: STAND_TOTAL_DEPTH + 3,
      },
      prevY,
      prevLx,
      prevLd
    );

    const lx = resolved.x;
    const ld = resolved.z;

    const inFootprint = Math.abs(lx) <= stand.halfW && ld >= 0 && ld <= STAND_TOTAL_DEPTH;
    const inTunnelNow =
      prevY < 2.05 &&
      Math.abs(lx) <= STAND_TUNNEL_HALF_W &&
      ld >= -0.2 &&
      ld <= STAND_TOTAL_DEPTH + 0.2;
    const onTunnelRoofNow =
      !inTunnelNow &&
      (prevY >= 2.22 || nextY >= STAND_TUNNEL_CEILING_Y - 0.2) &&
      Math.abs(lx) <= TUNNEL_ROOF_HALF_W &&
      ld >= -0.06 &&
      ld <= TUNNEL_ROOF_MAX_D + 0.04;
    const onStairsNow =
      !onTunnelRoofNow &&
      isInStairAisle(lx, 0.08) &&
      ld >= -0.35 &&
      ld <= STAND_TOTAL_DEPTH;

    let surfaceY = 0;
    let currentTierIdx = 0;

    if (inTunnelNow) {
      surfaceY = ld >= 0 && ld <= STAND_TOTAL_DEPTH ? 0.05 : 0.02;
    } else if (onTunnelRoofNow) {
      surfaceY = STAND_TUNNEL_CEILING_Y;
      currentTierIdx = 2;
    } else if (onStairsNow && (prevY >= 0.0 || ld >= -0.35)) {
      surfaceY = getStairRampY(ld);
      currentTierIdx = Math.max(
        0,
        Math.min(
          STAND_TIERS - 1,
          Math.floor((surfaceY - STAND_FIRST_TIER_Y + 0.3) / STAND_TIER_STEP_Y)
        )
      );
    } else if (inFootprint) {
      if (ld < STAND_FRONT_APRON) {
        surfaceY = prevY >= 0.7 ? STAND_FIRST_TIER_Y : 0.03;
      } else {
        const tier = Math.max(
          0,
          Math.min(STAND_TIERS - 1, Math.floor((ld - STAND_FRONT_APRON) / STAND_TIER_DEPTH))
        );
        currentTierIdx = tier;
        surfaceY = getTierFloorY(tier);
      }
    } else {
      surfaceY = 0;
    }

    let y = nextY;
    let grounded = false;
    if (y <= surfaceY + 0.045) {
      y = surfaceY;
      grounded = true;
    }

    const wx = STADIUM_CENTER_X + lx;
    const wz = frontW + stand.dirZ * ld;
    const insideTunnelChamber =
      inTunnelNow && ld >= 0.1 && ld <= STAND_TOTAL_DEPTH - 0.1;
    if (insideTunnelChamber) {
      const maxTunnelFeetY = STAND_TUNNEL_CEILING_Y - 1.74;
      if (y > maxTunnelFeetY) {
        y = maxTunnelFeetY;
      }
    }

    let roomName: string | null = null;
    if (insideTunnelChamber) {
      roomName = `Lối đi trung tâm · ${stand.label}`;
    } else if (onTunnelRoofNow) {
      roomName = `${stand.label} · Thềm mái trung tâm`;
    } else if (onStairsNow && inFootprint) {
      roomName = `Cầu thang ${stand.label} (Bậc ${currentTierIdx + 1})`;
    } else if (inFootprint && surfaceY >= STAND_FIRST_TIER_Y - 0.1) {
      roomName = `${stand.label} · Hàng ghế Bậc ${currentTierIdx + 1}`;
    }

    return {
      x: wx,
      y,
      z: wz,
      surfaceY,
      grounded,
      ceilingY: insideTunnelChamber ? STAND_TUNNEL_CEILING_Y - 0.25 : null,
      inClosedRoom: insideTunnelChamber,
      insideBuilding: insideTunnelChamber,
      location:
        roomName !== null
          ? {
              buildingId: `svd-${stand.id}`,
              buildingCode: 'SVĐ',
              buildingName: `Sân vận động ĐHHP · ${stand.label}`,
              floors: STAND_TIERS,
              floor: insideTunnelChamber ? 1 : currentTierIdx + 1,
              roomName,
              nearExit: insideTunnelChamber && (ld <= 0.8 || ld >= STAND_TOTAL_DEPTH - 0.8),
            }
          : STAND_EMPTY_LOCATION,
    };
  }

  return null;
}
