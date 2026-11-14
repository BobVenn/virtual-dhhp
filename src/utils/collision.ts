import { CampusCollider } from '../types/campus';

export interface CampusBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const PLAYER_COLLISION_HEIGHT = 1.62;

function resolveSingleStepPasses(
  startX: number,
  startZ: number,
  playerY: number,
  playerRadius: number,
  colliders: CampusCollider[],
  bounds: CampusBounds
): { x: number; z: number } {
  let x = Math.max(bounds.minX + playerRadius, Math.min(bounds.maxX - playerRadius, startX));
  let z = Math.max(bounds.minZ + playerRadius, Math.min(bounds.maxZ - playerRadius, startZ));
  const headY = playerY + PLAYER_COLLISION_HEIGHT;

  // Three passes ensure smooth corner sliding when navigating tight interior furniture aisles
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const col = colliders[i];
      const cMinY = col.minY ?? -Infinity;
      const cMaxY = col.maxY ?? Infinity;
      if (playerY >= cMaxY - 0.14 || headY <= cMinY + 0.04) {
        continue;
      }

      if (col.type === 'box') {
        const closestX = Math.max(col.minX, Math.min(x, col.maxX));
        const closestZ = Math.max(col.minZ, Math.min(z, col.maxZ));
        const dx = x - closestX;
        const dz = z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < playerRadius * playerRadius) {
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const overlap = playerRadius - dist;
            x += (dx / dist) * overlap;
            z += (dz / dist) * overlap;
          } else {
            const leftPen = x - col.minX;
            const rightPen = col.maxX - x;
            const topPen = z - col.minZ;
            const bottomPen = col.maxZ - z;
            const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
            if (minPen === leftPen) x = col.minX - playerRadius;
            else if (minPen === rightPen) x = col.maxX + playerRadius;
            else if (minPen === topPen) z = col.minZ - playerRadius;
            else z = col.maxZ + playerRadius;
          }
        }
      } else if (col.type === 'obox') {
        const rx = x - col.x;
        const rz = z - col.z;
        const cos = Math.cos(col.rotationY);
        const sin = Math.sin(col.rotationY);
        let lx = rx * cos - rz * sin;
        let lz = rx * sin + rz * cos;

        const closestX = Math.max(-col.halfW, Math.min(lx, col.halfW));
        const closestZ = Math.max(-col.halfD, Math.min(lz, col.halfD));
        const dx = lx - closestX;
        const dz = lz - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < playerRadius * playerRadius) {
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const overlap = playerRadius - dist;
            lx += (dx / dist) * overlap;
            lz += (dz / dist) * overlap;
          } else {
            const leftPen = lx + col.halfW;
            const rightPen = col.halfW - lx;
            const topPen = lz + col.halfD;
            const bottomPen = col.halfD - lz;
            const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
            if (minPen === leftPen) lx = -col.halfW - playerRadius;
            else if (minPen === rightPen) lx = col.halfW + playerRadius;
            else if (minPen === topPen) lz = -col.halfD - playerRadius;
            else lz = col.halfD + playerRadius;
          }
          x = col.x + lx * cos + lz * sin;
          z = col.z - lx * sin + lz * cos;
        }
      } else {
        const dx = x - col.x;
        const dz = z - col.z;
        const minDist = playerRadius + col.radius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const overlap = minDist - dist;
            x += (dx / dist) * overlap;
            z += (dz / dist) * overlap;
          } else {
            z = col.z + minDist;
          }
        }
      }
    }

    x = Math.max(bounds.minX + playerRadius, Math.min(bounds.maxX - playerRadius, x));
    z = Math.max(bounds.minZ + playerRadius, Math.min(bounds.maxZ - playerRadius, z));
  }

  return { x, z };
}

export function resolvePlayerCollision(
  nextX: number,
  nextZ: number,
  playerRadius: number,
  colliders: CampusCollider[],
  bounds: CampusBounds,
  playerY = 0,
  prevX?: number,
  prevZ?: number
): { x: number; z: number } {
  if (prevX === undefined || prevZ === undefined) {
    return resolveSingleStepPasses(nextX, nextZ, playerY, playerRadius, colliders, bounds);
  }

  const moveDist = Math.hypot(nextX - prevX, nextZ - prevZ);
  if (moveDist <= 0.11) {
    return resolveSingleStepPasses(nextX, nextZ, playerY, playerRadius, colliders, bounds);
  }

  // Horizontal sub-stepping prevents tunneling through 0.14m-0.28m walls while sprinting/flying
  const steps = Math.max(1, Math.min(18, Math.ceil(moveDist / 0.11)));
  const stepDx = (nextX - prevX) / steps;
  const stepDz = (nextZ - prevZ) / steps;

  let curX = prevX;
  let curZ = prevZ;
  for (let s = 0; s < steps; s++) {
    const res = resolveSingleStepPasses(
      curX + stepDx,
      curZ + stepDz,
      playerY,
      playerRadius,
      colliders,
      bounds
    );
    curX = res.x;
    curZ = res.z;
  }

  return { x: curX, z: curZ };
}
