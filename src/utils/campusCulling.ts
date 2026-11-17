import * as THREE from 'three';
import {
  getBuildingTotalHeight,
  WALKABLE_BUILDINGS,
  WORLD_PLINTH_H,
} from '../data/inWorldBuildings';
import {
  STADIUM_CENTER_X,
  STADIUM_CENTER_Z,
  STADIUM_STANDS,
  STAND_TOTAL_DEPTH,
} from '../data/stadium';
import { GamePhase } from '../types/campus';

interface OpaqueOccluderOBB {
  id: string;
  cx: number;
  cz: number;
  minY: number;
  maxY: number;
  hw: number;
  hd: number;
  cosY: number;
  sinY: number;
  boundRadius: number;
}

const _projScreenMatrix = new THREE.Matrix4();
const _frustum = new THREE.Frustum();
const _camPos = new THREE.Vector3();
const _box3 = new THREE.Box3();
const _sphere = new THREE.Sphere();

let _cullingInitialized = false;
let _occlusionEnabled = false;

const BUILDING_OCCLUDERS: OpaqueOccluderOBB[] = (() => {
  const list: OpaqueOccluderOBB[] = [];

  for (let i = 0; i < WALKABLE_BUILDINGS.length; i++) {
    const b = WALKABLE_BUILDINGS[i];
    // Only multi-floor masonry buildings or solid Auditorium A1 act as opaque occluders;
    // inset bounds conservatively so open corridors/eaves never cause false culling.
    if (b.floors < 2 && b.id !== 'bld-a1') continue;

    const totalH = getBuildingTotalHeight(b);
    const hw = Math.max(0.6, b.width * 0.5 - 0.75);
    const hd = Math.max(0.6, b.depth * 0.5 - 1.45);
    const cosY = Math.cos(b.rotationY);
    const sinY = Math.sin(b.rotationY);
    // Shift occluder core slightly toward the solid rear wall (-localZ) away from open corridor
    const localShiftZ = -0.45;
    const cx = b.center[0] + sinY * localShiftZ;
    const cz = b.center[1] + cosY * localShiftZ;
    const minY = 0.25;
    const maxY = WORLD_PLINTH_H + totalH - 0.55;

    list.push({
      id: b.id,
      cx,
      cz,
      minY,
      maxY,
      hw,
      hd,
      cosY,
      sinY,
      boundRadius: Math.hypot(hw, (maxY - minY) * 0.5, hd),
    });
  }

  // Stadium concrete grandstands (North & South)
  for (let i = 0; i < STADIUM_STANDS.length; i++) {
    const s = STADIUM_STANDS[i];
    const cz =
      STADIUM_CENTER_Z +
      s.frontLocalZ +
      s.dirZ * (STAND_TOTAL_DEPTH * 0.52);
    const hw = Math.max(2, s.halfW - 1.2);
    const hd = Math.max(1.2, STAND_TOTAL_DEPTH * 0.42);
    list.push({
      id: `stadium-stand-${s.id}`,
      cx: STADIUM_CENTER_X,
      cz,
      minY: 0.2,
      maxY: 4.5,
      hw,
      hd,
      cosY: 1,
      sinY: 0,
      boundRadius: Math.hypot(hw, 2.2, hd),
    });
  }

  // Nhà thi đấu Đa năng (Sports Arena)
  list.push({
    id: 'sports-arena-gym',
    cx: 12,
    cz: -44,
    minY: 0.3,
    maxY: 6.8,
    hw: 5.4,
    hd: 5.8,
    cosY: 1,
    sinY: 0,
    boundRadius: Math.hypot(5.4, 3.25, 5.8),
  });

  return list;
})();

export function updateCampusCulling(camera: THREE.Camera, gamePhase: GamePhase): void {
  camera.updateMatrixWorld();
  _projScreenMatrix.multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse
  );
  _frustum.setFromProjectionMatrix(_projScreenMatrix);
  _camPos.copy(camera.position);
  _cullingInitialized = true;
  // Disable building occlusion from elevated overview/high-fly camera so roofs stay 100% solid
  _occlusionEnabled = gamePhase === 'playing' && _camPos.y < 24;
}

function rayBlockedByOccluder(
  tx: number,
  ty: number,
  tz: number,
  targetDistSq: number,
  selfId?: string
): boolean {
  const rdx = tx - _camPos.x;
  const rdy = ty - _camPos.y;
  const rdz = tz - _camPos.z;

  for (let i = 0; i < BUILDING_OCCLUDERS.length; i++) {
    const occ = BUILDING_OCCLUDERS[i];
    if (selfId && occ.id === selfId) continue;

    // Quick distance reject: occluder center cannot be much farther than target
    const ocx = occ.cx - _camPos.x;
    const ocy = (occ.minY + occ.maxY) * 0.5 - _camPos.y;
    const ocz = occ.cz - _camPos.z;
    const occDist = Math.sqrt(ocx * ocx + ocy * ocy + ocz * ocz);
    if (occDist - occ.boundRadius > Math.sqrt(targetDistSq)) continue;

    // Transform ray origin (camPos relative to occ center) & direction into occluder local space
    const relOx = _camPos.x - occ.cx;
    const relOz = _camPos.z - occ.cz;
    const lox = relOx * occ.cosY - relOz * occ.sinY;
    const loz = relOx * occ.sinY + relOz * occ.cosY;
    const ldx = rdx * occ.cosY - rdz * occ.sinY;
    const ldz = rdx * occ.sinY + rdz * occ.cosY;

    let tMin = -Infinity;
    let tMax = Infinity;

    // X slab [-occ.hw, occ.hw]
    if (Math.abs(ldx) < 1e-6) {
      if (lox < -occ.hw || lox > occ.hw) continue;
    } else {
      const invX = 1 / ldx;
      let t1 = (-occ.hw - lox) * invX;
      let t2 = (occ.hw - lox) * invX;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      if (t1 > tMin) tMin = t1;
      if (t2 < tMax) tMax = t2;
      if (tMin > tMax) continue;
    }

    // Y slab [occ.minY, occ.maxY]
    if (Math.abs(rdy) < 1e-6) {
      if (_camPos.y < occ.minY || _camPos.y > occ.maxY) continue;
    } else {
      const invY = 1 / rdy;
      let t1 = (occ.minY - _camPos.y) * invY;
      let t2 = (occ.maxY - _camPos.y) * invY;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      if (t1 > tMin) tMin = t1;
      if (t2 < tMax) tMax = t2;
      if (tMin > tMax) continue;
    }

    // Z slab [-occ.hd, occ.hd]
    if (Math.abs(ldz) < 1e-6) {
      if (loz < -occ.hd || loz > occ.hd) continue;
    } else {
      const invZ = 1 / ldz;
      let t1 = (-occ.hd - loz) * invZ;
      let t2 = (occ.hd - loz) * invZ;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      if (t1 > tMin) tMin = t1;
      if (t2 < tMax) tMax = t2;
      if (tMin > tMax) continue;
    }

    // Strictly between camera (t > 0.015) and target point (t < 0.96)
    if (tMin > 0.015 && tMin < 0.96 && tMin <= tMax) {
      return true;
    }
  }

  return false;
}

export function isCampusBoxVisible(
  cx: number,
  cy: number,
  cz: number,
  halfW: number,
  halfH: number,
  halfD: number,
  rotationY = 0,
  selfId?: string,
  nearExemptDist = 24
): boolean {
  if (!_cullingInitialized) return true;

  const dx = cx - _camPos.x;
  const dy = cy - _camPos.y;
  const dz = cz - _camPos.z;
  const distSq = dx * dx + dy * dy + dz * dz;
  if (distSq <= nearExemptDist * nearExemptDist) return true;

  const cosY = Math.cos(rotationY);
  const sinY = Math.sin(rotationY);
  const worldHalfX = Math.abs(cosY) * halfW + Math.abs(sinY) * halfD;
  const worldHalfZ = Math.abs(sinY) * halfW + Math.abs(cosY) * halfD;

  _box3.min.set(cx - worldHalfX, cy - halfH, cz - worldHalfZ);
  _box3.max.set(cx + worldHalfX, cy + halfH, cz + worldHalfZ);
  if (!_frustum.intersectsBox(_box3)) {
    return false;
  }

  if (!_occlusionEnabled || distSq <= 676) {
    return true;
  }

  // Test center + 4 extreme corners; visible if ANY point has clear line-of-sight
  if (!rayBlockedByOccluder(cx, cy, cz, distSq, selfId)) return true;

  const sx = halfW * 0.92;
  const sy = halfH * 0.85;
  const sz = halfD * 0.92;

  const c1x = cx + cosY * sx + sinY * sz;
  const c1z = cz - sinY * sx + cosY * sz;
  if (!rayBlockedByOccluder(c1x, cy + sy, c1z, distSq, selfId)) return true;

  const c2x = cx - cosY * sx - sinY * sz;
  const c2z = cz + sinY * sx - cosY * sz;
  if (!rayBlockedByOccluder(c2x, cy + sy, c2z, distSq, selfId)) return true;

  const c3x = cx + cosY * sx - sinY * sz;
  const c3z = cz - sinY * sx - cosY * sz;
  if (!rayBlockedByOccluder(c3x, Math.max(0.4, cy - sy * 0.5), c3z, distSq, selfId)) {
    return true;
  }

  const c4x = cx - cosY * sx + sinY * sz;
  const c4z = cz + sinY * sx + cosY * sz;
  if (!rayBlockedByOccluder(c4x, Math.max(0.4, cy - sy * 0.5), c4z, distSq, selfId)) {
    return true;
  }

  // Remaining two upper corners to prevent diagonal corner pop on wide buildings
  if (!rayBlockedByOccluder(c3x, cy + sy, c3z, distSq, selfId)) return true;
  if (!rayBlockedByOccluder(c4x, cy + sy, c4z, distSq, selfId)) return true;

  return false;
}

export function isCampusSphereVisible(
  cx: number,
  cy: number,
  cz: number,
  radius: number,
  nearExemptDist = 18
): boolean {
  if (!_cullingInitialized) return true;

  const dx = cx - _camPos.x;
  const dy = cy - _camPos.y;
  const dz = cz - _camPos.z;
  const distSq = dx * dx + dy * dy + dz * dz;
  if (distSq <= nearExemptDist * nearExemptDist) return true;

  _sphere.center.set(cx, cy, cz);
  _sphere.radius = radius;
  if (!_frustum.intersectsSphere(_sphere)) {
    return false;
  }

  if (!_occlusionEnabled || distSq <= 484) {
    return true;
  }

  // Test center first
  if (!rayBlockedByOccluder(cx, cy, cz, distSq)) return true;

  // Test top & bottom offsets
  const r = radius * 0.82;
  if (!rayBlockedByOccluder(cx, cy + r, cz, distSq)) return true;
  if (!rayBlockedByOccluder(cx, Math.max(0.3, cy - r * 0.5), cz, distSq)) return true;

  // Test horizontal left & right tangent points relative to camera sightline
  const horizLen = Math.hypot(dx, dz);
  if (horizLen > 0.1) {
    const rx = (-dz / horizLen) * r;
    const rz = (dx / horizLen) * r;
    if (!rayBlockedByOccluder(cx + rx, cy + 0.3, cz + rz, distSq)) return true;
    if (!rayBlockedByOccluder(cx - rx, cy + 0.3, cz - rz, distSq)) return true;
  }

  return false;
}
