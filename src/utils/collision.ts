import { CampusCollider } from '../types/campus';

export interface CampusBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function resolvePlayerCollision(
  nextX: number,
  nextZ: number,
  playerRadius: number,
  colliders: CampusCollider[],
  bounds: CampusBounds
): { x: number; z: number } {
  let x = Math.max(bounds.minX + playerRadius, Math.min(bounds.maxX - playerRadius, nextX));
  let z = Math.max(bounds.minZ + playerRadius, Math.min(bounds.maxZ - playerRadius, nextZ));

  // Three passes ensure smooth corner sliding when navigating tight interior furniture aisles
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const col = colliders[i];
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
