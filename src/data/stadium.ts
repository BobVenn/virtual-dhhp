import { CampusCollider, InteriorLocationState, WorldInteractable } from '../types/campus';
import { resolvePlayerCollision } from '../utils/collision';

export const STADIUM_CENTER_X = -22;
export const STADIUM_CENTER_Z = -69;

export const STAND_TIERS = 6;
export const STAND_FRONT_APRON = 1.0;
export const STAND_TIER_DEPTH = 0.85;
export const STAND_TOTAL_DEPTH = STAND_FRONT_APRON + STAND_TIERS * STAND_TIER_DEPTH; // 6.10m
export const STAND_FIRST_TIER_Y = 1.05;
export const STAND_TIER_STEP_Y = 0.65; // Top tier (tier 5) = 4.30m
export const STAND_TOP_PARAPET_Y = 5.35;
export const STAND_TUNNEL_HALF_W = 1.85; // 3.70m wide central tunnel
export const STAND_TUNNEL_CEILING_Y = 2.9;
export const STAND_STAIR_AISLES = [-11.0, -2.75, 2.75, 11.0] as const;
export const STAND_STAIR_HALF_W = 0.75; // 1.50m wide walkable stairways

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
    frontLocalZ: 11.5,
    dirZ: 1,
    seatYaw: Math.PI, // Look North (-Z) toward pitch
    archXs: [-15.2, -10.85, -6.5, -2.15, 2.15, 6.5, 10.85, 15.2],
    roofY: 6.35,
  },
  {
    id: 'north',
    label: 'Khán đài Bắc',
    width: 36.0,
    halfW: 18.0,
    frontLocalZ: -11.9,
    dirZ: -1,
    seatYaw: 0, // Look South (+Z) toward pitch
    archXs: [-6.6, -2.2, 2.2, 6.6],
    roofY: 6.25,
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
  if (ld <= -0.35) return 0.04;
  if (ld < STAND_FRONT_APRON) {
    const t = (ld + 0.35) / (STAND_FRONT_APRON + 0.35);
    return 0.04 + t * (STAND_FIRST_TIER_Y - 0.04);
  }
  const topD = STAND_FRONT_APRON + (STAND_TIERS - 1) * STAND_TIER_DEPTH + 0.3;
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
    const localD = STAND_FRONT_APRON + tierIdx * STAND_TIER_DEPTH + 0.58;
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
  grounded: boolean;
  ceilingY: number | null;
  inClosedRoom: boolean;
  insideBuilding: boolean;
  location: InteriorLocationState;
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
      prevLd <= STAND_TOTAL_DEPTH + margin;
    const nextNear =
      Math.abs(nextLx) <= stand.halfW + margin &&
      nextLd >= -0.75 &&
      nextLd <= STAND_TOTAL_DEPTH + margin;

    if (!prevNear && !nextNear) continue;

    // Determine whether player is down in the ground-level central tunnel or up on tiered bleachers
    const inTunnelPrev =
      prevY < 2.25 &&
      Math.abs(prevLx) <= STAND_TUNNEL_HALF_W + 0.15 &&
      prevLd >= -0.3 &&
      prevLd <= STAND_TOTAL_DEPTH + 0.3;

    const colliders: CampusCollider[] = [];

    // 1. Exterior Left/Right Side Walls (all elevations below top deck parapet)
    if (prevY < STAND_TOP_PARAPET_Y) {
      colliders.push(
        {
          id: `${stand.id}-side-l`,
          type: 'box',
          minX: -stand.halfW - 0.18,
          maxX: -stand.halfW + 0.18,
          minZ: 0,
          maxZ: STAND_TOTAL_DEPTH,
        },
        {
          id: `${stand.id}-side-r`,
          type: 'box',
          minX: stand.halfW - 0.18,
          maxX: stand.halfW + 0.18,
          minZ: 0,
          maxZ: STAND_TOTAL_DEPTH,
        }
      );
    }

    // 2. Rear Exterior Wall (split left & right around Central Tunnel gap [-1.85, +1.85])
    //    Above tunnel (prevY >= 2.85), top parapet spans across the full rear width.
    if (prevY < 2.85) {
      colliders.push(
        {
          id: `${stand.id}-back-l`,
          type: 'box',
          minX: -stand.halfW,
          maxX: -STAND_TUNNEL_HALF_W,
          minZ: STAND_TOTAL_DEPTH - 0.35,
          maxZ: STAND_TOTAL_DEPTH + 0.18,
        },
        {
          id: `${stand.id}-back-r`,
          type: 'box',
          minX: STAND_TUNNEL_HALF_W,
          maxX: stand.halfW,
          minZ: STAND_TOTAL_DEPTH - 0.35,
          maxZ: STAND_TOTAL_DEPTH + 0.18,
        }
      );
    } else if (prevY < STAND_TOP_PARAPET_Y) {
      colliders.push({
        id: `${stand.id}-back-top`,
        type: 'box',
        minX: -stand.halfW,
        maxX: stand.halfW,
        minZ: STAND_TOTAL_DEPTH - 0.22,
        maxZ: STAND_TOTAL_DEPTH + 0.18,
      });
    }

    // 3. Central Tunnel Side Walls (ld in [0, STAND_TOTAL_DEPTH], for ground & lower tiers 0..2)
    if (prevY < 2.85) {
      colliders.push(
        {
          id: `${stand.id}-tun-l`,
          type: 'box',
          minX: -STAND_TUNNEL_HALF_W - 0.18,
          maxX: -STAND_TUNNEL_HALF_W + 0.1,
          minZ: 0,
          maxZ: STAND_TOTAL_DEPTH,
        },
        {
          id: `${stand.id}-tun-r`,
          type: 'box',
          minX: STAND_TUNNEL_HALF_W - 0.1,
          maxX: STAND_TUNNEL_HALF_W + 0.18,
          minZ: 0,
          maxZ: STAND_TOTAL_DEPTH,
        }
      );
    }

    // 4. Front Guardrail & Retaining Wall along ld = 0 (open at Central Tunnel & all 4 Stairway Aisles!)
    if (prevY < STAND_FIRST_TIER_Y + 0.45) {
      const openings: [number, number][] = [
        [-11.0 - STAND_STAIR_HALF_W, -11.0 + STAND_STAIR_HALF_W],
        [-2.75 - STAND_STAIR_HALF_W, -2.75 + STAND_STAIR_HALF_W],
        [-STAND_TUNNEL_HALF_W, STAND_TUNNEL_HALF_W],
        [2.75 - STAND_STAIR_HALF_W, 2.75 + STAND_STAIR_HALF_W],
        [11.0 - STAND_STAIR_HALF_W, 11.0 + STAND_STAIR_HALF_W],
      ];
      // Check if on ground/low level vs already on Tier 0 trying not to walk off front railing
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
        });
      }
    }

    // 5. If outside tunnel and walking along Tiers 0..5, add front-of-tier seat row colliders & high-riser blocks
    const onStairsNext = isInStairAisle(nextLx, 0.05);
    if (!inTunnelPrev && prevY >= STAND_FIRST_TIER_Y - 0.35 && !onStairsNext) {
      for (let t = 0; t < STAND_TIERS; t++) {
        const tY = getTierFloorY(t);
        const dStart = STAND_FRONT_APRON + t * STAND_TIER_DEPTH;
        // Seat backrest/pan strip in back half of current tier so player slides cleanly in front walkway
        if (Math.abs(prevY - tY) < 0.42) {
          const seatMinZ = dStart + 0.5;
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
              });
            }
          });
        }
      }
    }

    const resolved = resolvePlayerCollision(nextLx, nextLd, playerRadius, colliders, {
      minX: -stand.halfW - 3,
      maxX: stand.halfW + 3,
      minZ: -3,
      maxZ: STAND_TOTAL_DEPTH + 3,
    });

    const lx = resolved.x;
    const ld = resolved.z;

    const inFootprint = Math.abs(lx) <= stand.halfW && ld >= 0 && ld <= STAND_TOTAL_DEPTH;
    const inTunnelNow =
      prevY < 2.25 &&
      Math.abs(lx) <= STAND_TUNNEL_HALF_W &&
      ld >= -0.2 &&
      ld <= STAND_TOTAL_DEPTH + 0.2;
    const onStairsNow = isInStairAisle(lx, 0.08) && ld >= -0.35 && ld <= STAND_TOTAL_DEPTH;

    let surfaceY = 0;
    let currentTierIdx = 0;

    if (inTunnelNow) {
      surfaceY = ld >= 0 && ld <= STAND_TOTAL_DEPTH ? 0.05 : 0.02;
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

    let roomName: string | null = null;
    if (insideTunnelChamber) {
      roomName = `Lối đi trung tâm · ${stand.label}`;
    } else if (onStairsNow && inFootprint) {
      roomName = `Cầu thang ${stand.label} (Bậc ${currentTierIdx + 1})`;
    } else if (inFootprint && surfaceY >= STAND_FIRST_TIER_Y - 0.1) {
      roomName = `${stand.label} · Hàng ghế Bậc ${currentTierIdx + 1}`;
    }

    return {
      x: wx,
      y,
      z: wz,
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
