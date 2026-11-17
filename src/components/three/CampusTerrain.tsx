import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { QualityPreset } from '../../types/campus';
import { getCampusMaterials } from '../../utils/materials';
import {
  getPBRAsphaltMaps,
  getPBRLawnMaps,
  getPBRPavingMaps,
  getTiledPBRMaps,
  PBRMapSet,
} from '../../utils/textures';

interface CampusTerrainProps {
  quality: QualityPreset;
}

const LAMP_POSITIONS: [number, number][] = [
  [-21.8, 108.5],
  [-14.2, 104],
  [-21.8, 82],
  [-14.2, 82],
  [-21.8, 56],
  [-14.2, 56],
  [-21.8, 28],
  [-14.2, 28],
  [-21.8, 2],
  [-14.2, 2],
  [-21.8, -22],
  [-14.2, -22],
  [27.7, 100],
  [32.7, 100],
  [27.7, 64],
  [32.7, 64],
  [27.7, 20],
  [32.7, 20],
  [27.7, -22],
  [32.7, -22],
  // Vườn hoa Hồ Hạnh Phúc perimeter streetlamps
  [-30.5, 138],
  [-30.5, 162],
  [-71.9, 138],
  [-71.9, 162],
  [-42.0, 172.3],
  [-60.4, 172.3],
];

// Stone & avenue classic park benches placed along avenues, Vườn Sinh Nông & courtyards
export const BENCH_POSITIONS: { x: number; z: number; ry: number }[] = [
  { x: -13.4, z: 92, ry: -Math.PI / 2 },
  { x: -13.4, z: 76, ry: -Math.PI / 2 },
  { x: -13.4, z: 48, ry: -Math.PI / 2 },
  { x: -13.4, z: 22, ry: -Math.PI / 2 },
  { x: -23.4, z: 92, ry: Math.PI / 2 },
  { x: -23.4, z: 84, ry: Math.PI / 2 },
  { x: -23.4, z: 76, ry: Math.PI / 2 },
  { x: -23.4, z: 66, ry: Math.PI / 2 },
  { x: -23.4, z: 48, ry: Math.PI / 2 },
  { x: -49.5, z: 60, ry: Math.PI / 2 },
  { x: -49.5, z: 44, ry: Math.PI / 2 },
  { x: -46.5, z: 16, ry: Math.PI / 2 },
  { x: -46.5, z: 8.5, ry: Math.PI / 2 },
  { x: 4.0, z: 18.8, ry: 0 },
  { x: 10.0, z: 18.8, ry: 0 },
  { x: 4.0, z: -2.0, ry: Math.PI },
  { x: 10.0, z: -2.0, ry: Math.PI },
  { x: 47.4, z: 83.8, ry: 0 },
  { x: 65.6, z: 83.8, ry: 0 },
  { x: -2.0, z: 61.6, ry: 0 },
  { x: 6.0, z: 61.6, ry: 0 },
  { x: 14.0, z: 61.6, ry: 0 },
  { x: -4.0, z: 112.0, ry: Math.PI },
  { x: 6.0, z: 112.0, ry: Math.PI },
  // Vườn hoa Hồ Hạnh Phúc promenade benches
  { x: -43.0, z: 130.8, ry: Math.PI },
  { x: -59.4, z: 130.8, ry: Math.PI },
  { x: -31.2, z: 145.0, ry: Math.PI / 2 },
  { x: -71.2, z: 145.0, ry: -Math.PI / 2 },
];

// Surrounding Kiến An urban blocks beyond campus boundary walls (realistic skyline context)
const SURROUNDING_CONTEXT: { x: number; z: number; w: number; h: number; d: number; color: string }[] = [
  { x: -95, z: 141, w: 18, h: 9, d: 12, color: '#dcd4c5' },
  { x: -92, z: 162, w: 14, h: 10, d: 22, color: '#dfd7c8' },
  { x: -64, z: 187.5, w: 24, h: 11, d: 12, color: '#e3dcd0' },
  { x: -36, z: 187.0, w: 22, h: 9, d: 11, color: '#d6cfc2' },
  { x: 18, z: 143, w: 24, h: 10, d: 10, color: '#e0d8c8' },
  { x: 64, z: 141, w: 20, h: 9, d: 12, color: '#d8d0c2' },
  { x: -92, z: 80, w: 14, h: 10, d: 24, color: '#ded6c7' },
  { x: -93, z: 20, w: 14, h: 9, d: 30, color: '#d7cfc1' },
  { x: -94, z: -45, w: 15, h: 12, d: 28, color: '#e2d9c9' },
  { x: 123, z: 84, w: 14, h: 9, d: 26, color: '#ddd5c7' },
  { x: 124, z: 22, w: 14, h: 11, d: 28, color: '#d6cec0' },
  { x: 126, z: -38, w: 15, h: 10, d: 32, color: '#dfd7c8' },
];

const FENCE_SEGMENTS = [
  { x: -72.0, w: 8.0 },
  { x: -44.4, w: 29.2 },
  { x: 22.15, w: 58.3 },
  { x: 83.2, w: 45.0 },
];

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const UNIT_PLANE = new THREE.PlaneGeometry(1, 1);
const LAMP_POLE_GEO = new THREE.CylinderGeometry(0.065, 0.1, 4.0, 8);
const LAMP_ARM_GEO = new THREE.CylinderGeometry(0.04, 0.045, 0.95, 6);
const LAMP_BULB_GEO = new THREE.BoxGeometry(0.34, 0.1, 0.18);
const BENCH_SEAT_GEO = new THREE.BoxGeometry(1.65, 0.1, 0.52);
const BENCH_BACK_GEO = new THREE.BoxGeometry(1.65, 0.44, 0.08);
const LAMP_METAL_MAT = new THREE.MeshStandardMaterial({
  color: '#27303a',
  roughness: 0.38,
  metalness: 0.72,
});
const LAMP_BULB_MAT = new THREE.MeshStandardMaterial({
  color: '#fff7d6',
  emissive: '#fbbf24',
  emissiveIntensity: 0.45,
  roughness: 0.25,
});
const BENCH_SEAT_MAT = new THREE.MeshStandardMaterial({
  color: '#27303b',
  roughness: 0.58,
  metalness: 0.28,
});
const BENCH_BACK_MAT = new THREE.MeshStandardMaterial({
  color: '#1f2732',
  roughness: 0.6,
  metalness: 0.3,
});
const WHITE_STRIPE_MAT = new THREE.MeshStandardMaterial({
  color: '#e2e8f0',
  roughness: 0.75,
});
const YELLOW_STRIPE_MAT = new THREE.MeshStandardMaterial({
  color: '#facc15',
  roughness: 0.7,
});
const PLANTER_CURB_MAT = new THREE.MeshStandardMaterial({
  color: '#a69e8e',
  roughness: 0.88,
});
const URBAN_CTX_MAT = new THREE.MeshStandardMaterial({
  color: '#ffffff',
  roughness: 0.86,
});

const FENCE_POST_TOTAL = FENCE_SEGMENTS.reduce(
  (acc, seg) => acc + Math.max(2, Math.floor(seg.w / 4.2)),
  0
);

const SOUTH_LAMPS = LAMP_POSITIONS.filter(([, lz]) => lz >= 45);
const NORTH_LAMPS = LAMP_POSITIONS.filter(([, lz]) => lz < 45);
const SOUTH_BENCHES = BENCH_POSITIONS.filter((b) => b.z >= 45);
const NORTH_BENCHES = BENCH_POSITIONS.filter((b) => b.z < 45);

const WHITE_GROUND_STRIPES: { x: number; y: number; z: number; w: number; d: number }[] = [
  // Crosswalks outside Cổng Chính (-18) & Cổng A (56.0)
  ...[-2.4, -1.2, 0, 1.2, 2.4].map((ox) => ({
    x: -18 + ox,
    y: 0.032,
    z: 120,
    w: 0.55,
    d: 7.8,
  })),
  ...[-2.4, -1.2, 0, 1.2, 2.4].map((ox) => ({
    x: 56.0 + ox,
    y: 0.032,
    z: 119.8,
    w: 0.55,
    d: 7.2,
  })),
  // Crosswalks across Phan Đăng Lưu to Vườn hoa Hồ Hạnh Phúc (opposite Cổng C & East Park corner)
  ...[-2.4, -1.2, 0, 1.2, 2.4].map((ox) => ({
    x: -63.5 + ox,
    y: 0.032,
    z: 120.0,
    w: 0.55,
    d: 7.6,
  })),
  ...[-2.4, -1.2, 0, 1.2, 2.4].map((ox) => ({
    x: -35.0 + ox,
    y: 0.032,
    z: 120.0,
    w: 0.55,
    d: 7.6,
  })),
  // Dashed lane centerlines for the 3 new loop roads around Vườn hoa Hồ Hạnh Phúc
  ...[132, 142, 152, 162, 170].map((rz) => ({
    x: -27.4,
    y: 0.038,
    z: rz,
    w: 0.15,
    d: 3.0,
  })),
  ...[132, 142, 152, 162, 170].map((rz) => ({
    x: -75.8,
    y: 0.038,
    z: rz,
    w: 0.15,
    d: 3.0,
  })),
  ...[-68, -58, -48, -38].map((rx) => ({
    x: rx,
    y: 0.038,
    z: 175.6,
    w: 3.0,
    d: 0.15,
  })),
  // C-zone fenced parking car & motorbike bay stripes (group at [-29.125, 0, 83.6])
  ...[-8.8, -6.4].map((pz) => ({
    x: -29.125 - 1.375,
    y: 0.032,
    z: 83.6 + pz,
    w: 4.2,
    d: 0.11,
  })),
  ...[-2.4, 2.6, 7.2].flatMap((rz) => [
    { x: -29.125 - 1.275, y: 0.032, z: 83.6 + rz - 1.05, w: 6.8, d: 0.11 },
    { x: -29.125 - 1.275, y: 0.032, z: 83.6 + rz + 1.05, w: 6.8, d: 0.11 },
  ]),
  // Ticket-gate parking lines (group at [-36.5, 0, 100.5])
  ...[-8.5, -5.5].map((px) => ({
    x: -36.5 + px,
    y: 0.032,
    z: 100.5 + 3.0,
    w: 0.14,
    d: 4.4,
  })),
  // Khu C sports field lines (group at [-39, 0, 56])
  ...[-10, 0, 10].map((lz) => ({
    x: -39,
    y: 0.036,
    z: 56 + lz,
    w: 15.8,
    d: 0.12,
  })),
  // Khu B car parking bay stripes (group at [7, 0, -21])
  ...[-12, -6, 0, 6, 12].flatMap((px) => [
    { x: 7 + px, y: 0.036, z: -21 - 3.5, w: 0.14, d: 4.8 },
    { x: 7 + px, y: 0.036, z: -21 + 3.5, w: 0.14, d: 4.8 },
  ]),
];

const YELLOW_GATE_STRIPES: { x: number; y: number; z: number; w: number; d: number }[] = [
  ...[-64.95, -62.05].map((lx) => ({
    x: lx,
    y: 0.032,
    z: 108.4,
    w: 0.16,
    d: 8.8,
  })),
  ...[-2.2, 2.2].map((lz) => ({
    x: -36.5 + 9.2,
    y: 0.032,
    z: 100.5 + 1.0 + lz,
    w: 10.5,
    d: 0.16,
  })),
];

const _dummy = new THREE.Object3D();
const _ctxColor = new THREE.Color();

function LampHalfBatch({
  positions,
  castShad,
}: {
  positions: [number, number][];
  castShad: boolean;
}) {
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const armRef = useRef<THREE.InstancedMesh>(null);
  const bulbRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    if (positions.length === 0 || !poleRef.current || !armRef.current || !bulbRef.current) return;
    positions.forEach(([lx, lz], i) => {
      const sideDir = lx < 0 ? 1 : -1;
      _dummy.position.set(lx, 2.0, lz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      poleRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(lx + sideDir * 0.4, 3.95, lz);
      _dummy.rotation.set(0, 0, -sideDir * 0.25);
      _dummy.updateMatrix();
      armRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(lx + sideDir * 0.72, 3.88, lz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      bulbRef.current!.setMatrixAt(i, _dummy.matrix);
    });
    [poleRef, armRef, bulbRef].forEach((r) => {
      if (!r.current) return;
      r.current.instanceMatrix.needsUpdate = true;
      r.current.computeBoundingBox();
      r.current.computeBoundingSphere();
    });
  }, [positions]);

  if (positions.length === 0) return null;

  return (
    <group>
      <instancedMesh
        ref={poleRef}
        args={[LAMP_POLE_GEO, LAMP_METAL_MAT, positions.length]}
        castShadow={castShad}
      />
      <instancedMesh
        ref={armRef}
        args={[LAMP_ARM_GEO, LAMP_METAL_MAT, positions.length]}
      />
      <instancedMesh
        ref={bulbRef}
        args={[LAMP_BULB_GEO, LAMP_BULB_MAT, positions.length]}
        userData={{ noCastShadow: true }}
      />
    </group>
  );
}

function BenchHalfBatch({
  benches,
  castShad,
}: {
  benches: { x: number; z: number; ry: number }[];
  castShad: boolean;
}) {
  const seatRef = useRef<THREE.InstancedMesh>(null);
  const backRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    if (benches.length === 0 || !seatRef.current || !backRef.current) return;
    benches.forEach((b, i) => {
      _dummy.position.set(b.x, 0.42, b.z);
      _dummy.rotation.set(0, b.ry, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      seatRef.current!.setMatrixAt(i, _dummy.matrix);

      const backOffset = 0.22;
      _dummy.position.set(
        b.x - Math.sin(b.ry) * backOffset,
        0.74,
        b.z - Math.cos(b.ry) * backOffset
      );
      _dummy.rotation.set(-0.12, b.ry, 0);
      _dummy.updateMatrix();
      backRef.current!.setMatrixAt(i, _dummy.matrix);
    });
    [seatRef, backRef].forEach((r) => {
      if (!r.current) return;
      r.current.instanceMatrix.needsUpdate = true;
      r.current.computeBoundingBox();
      r.current.computeBoundingSphere();
    });
  }, [benches]);

  if (benches.length === 0) return null;

  return (
    <group>
      <instancedMesh
        ref={seatRef}
        args={[BENCH_SEAT_GEO, BENCH_SEAT_MAT, benches.length]}
        castShadow={castShad}
        receiveShadow={castShad}
      />
      <instancedMesh
        ref={backRef}
        args={[BENCH_BACK_GEO, BENCH_BACK_MAT, benches.length]}
        castShadow={castShad}
        receiveShadow={castShad}
      />
    </group>
  );
}

export function CampusTerrain({ quality }: CampusTerrainProps) {
  const lawnMaps = useMemo(() => getPBRLawnMaps(quality), [quality]);
  const asphaltMaps = useMemo(() => getPBRAsphaltMaps(quality), [quality]);
  const pavingMaps = useMemo(() => getPBRPavingMaps(quality), [quality]);
  const mats = useMemo(() => getCampusMaterials(quality), [quality]);

  const roadDashRef = useRef<THREE.InstancedMesh>(null);
  const whiteStripeRef = useRef<THREE.InstancedMesh>(null);
  const yellowStripeRef = useRef<THREE.InstancedMesh>(null);
  const fencePostRef = useRef<THREE.InstancedMesh>(null);
  const fenceCapRef = useRef<THREE.InstancedMesh>(null);
  const planterCurbRef = useRef<THREE.InstancedMesh>(null);
  const planterLawnRef = useRef<THREE.InstancedMesh>(null);
  const urbanCtxRef = useRef<THREE.InstancedMesh>(null);

  const isLow = quality === 'low';
  const showFurniture = !isLow;
  const receiveShad = true;

  useLayoutEffect(() => {
    if (isLow || !roadDashRef.current) return;
    for (let i = 0; i < 32; i++) {
      _dummy.position.set(-95 + i * 7, 0.03, 120);
      _dummy.rotation.set(-Math.PI / 2, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      roadDashRef.current.setMatrixAt(i, _dummy.matrix);
    }
    roadDashRef.current.instanceMatrix.needsUpdate = true;
    roadDashRef.current.computeBoundingBox();
    roadDashRef.current.computeBoundingSphere();
  }, [isLow]);

  useLayoutEffect(() => {
    if (whiteStripeRef.current) {
      WHITE_GROUND_STRIPES.forEach((s, i) => {
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.rotation.set(-Math.PI / 2, 0, 0);
        _dummy.scale.set(s.w, s.d, 1);
        _dummy.updateMatrix();
        whiteStripeRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      whiteStripeRef.current.instanceMatrix.needsUpdate = true;
      whiteStripeRef.current.computeBoundingBox();
      whiteStripeRef.current.computeBoundingSphere();
    }
    if (yellowStripeRef.current) {
      YELLOW_GATE_STRIPES.forEach((s, i) => {
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.rotation.set(-Math.PI / 2, 0, 0);
        _dummy.scale.set(s.w, s.d, 1);
        _dummy.updateMatrix();
        yellowStripeRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      yellowStripeRef.current.instanceMatrix.needsUpdate = true;
      yellowStripeRef.current.computeBoundingBox();
      yellowStripeRef.current.computeBoundingSphere();
    }
  }, [isLow]);

  useLayoutEffect(() => {
    if (!fencePostRef.current || !fenceCapRef.current) return;
    let idx = 0;
    FENCE_SEGMENTS.forEach((seg) => {
      const postCount = Math.max(2, Math.floor(seg.w / 4.2));
      for (let pIdx = 0; pIdx < postCount; pIdx++) {
        const px = seg.x - seg.w / 2 + ((pIdx + 0.5) / postCount) * seg.w;
        _dummy.position.set(px, 0.92, 114);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(0.38, 1.84, 0.46);
        _dummy.updateMatrix();
        fencePostRef.current!.setMatrixAt(idx, _dummy.matrix);

        _dummy.position.set(px, 1.89, 114);
        _dummy.scale.set(0.46, 0.1, 0.54);
        _dummy.updateMatrix();
        fenceCapRef.current!.setMatrixAt(idx, _dummy.matrix);
        idx++;
      }
    });
    fencePostRef.current.instanceMatrix.needsUpdate = true;
    fenceCapRef.current.instanceMatrix.needsUpdate = true;
    fencePostRef.current.computeBoundingBox();
    fencePostRef.current.computeBoundingSphere();
    fenceCapRef.current.computeBoundingBox();
    fenceCapRef.current.computeBoundingSphere();
  }, []);

  useLayoutEffect(() => {
    if (!planterCurbRef.current || !planterLawnRef.current) return;
    let idx = 0;
    [-9, 0, 9].forEach((bx) => {
      [-9, 0, 9].forEach((bz) => {
        _dummy.position.set(bx, 0.05, bz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(7.5, 0.1, 7.2);
        _dummy.updateMatrix();
        planterCurbRef.current!.setMatrixAt(idx, _dummy.matrix);

        _dummy.position.set(bx, 0.105, bz);
        _dummy.rotation.set(-Math.PI / 2, 0, 0);
        _dummy.scale.set(7.0, 6.7, 1);
        _dummy.updateMatrix();
        planterLawnRef.current!.setMatrixAt(idx, _dummy.matrix);
        idx++;
      });
    });
    planterCurbRef.current.instanceMatrix.needsUpdate = true;
    planterLawnRef.current.instanceMatrix.needsUpdate = true;
    planterCurbRef.current.computeBoundingBox();
    planterCurbRef.current.computeBoundingSphere();
    planterLawnRef.current.computeBoundingBox();
    planterLawnRef.current.computeBoundingSphere();
  }, []);

  useLayoutEffect(() => {
    if (isLow || !urbanCtxRef.current) return;
    SURROUNDING_CONTEXT.forEach((b, i) => {
      _dummy.position.set(b.x, b.h / 2, b.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(b.w, b.h, b.d);
      _dummy.updateMatrix();
      urbanCtxRef.current!.setMatrixAt(i, _dummy.matrix);
      _ctxColor.set(b.color);
      urbanCtxRef.current!.setColorAt(i, _ctxColor);
    });
    urbanCtxRef.current.instanceMatrix.needsUpdate = true;
    if (urbanCtxRef.current.instanceColor) {
      urbanCtxRef.current.instanceColor.needsUpdate = true;
    }
    urbanCtxRef.current.computeBoundingBox();
    urbanCtxRef.current.computeBoundingSphere();
  }, [isLow]);

  const makeAsphaltProps = (w: number, h: number) => {
    const rx = Math.max(1, Math.round(w / 4.2));
    const ry = Math.max(1, Math.round(h / 4.2));
    const set: PBRMapSet = getTiledPBRMaps(asphaltMaps, `asph-${quality}`, rx, ry);
    return {
      map: set.map,
      bumpMap: isLow ? undefined : set.bumpMap,
      bumpScale: 0.032,
      roughnessMap: isLow ? undefined : set.roughnessMap,
      roughness: 0.9,
      metalness: 0.03,
      envMapIntensity: 0.35,
    };
  };

  const makePavingProps = (w: number, h: number) => {
    const rx = Math.max(1, Math.round(w / 2.4));
    const ry = Math.max(1, Math.round(h / 2.4));
    const set: PBRMapSet = getTiledPBRMaps(pavingMaps, `pav-${quality}`, rx, ry);
    return {
      map: set.map,
      bumpMap: isLow ? undefined : set.bumpMap,
      bumpScale: 0.042,
      roughnessMap: isLow ? undefined : set.roughnessMap,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.36,
    };
  };

  const makeLawnProps = (w: number, h: number) => {
    const rx = Math.max(1, Math.round(w / 8));
    const ry = Math.max(1, Math.round(h / 8));
    const set: PBRMapSet = getTiledPBRMaps(lawnMaps, `lawn-${quality}`, rx, ry);
    return {
      map: set.map,
      bumpMap: isLow ? undefined : set.bumpMap,
      bumpScale: 0.04,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.32,
    };
  };

  return (
    <group name="campus-terrain-dhhp">
      {/* Expansive realistic campus grass */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[460, 520]} />
        <meshStandardMaterial {...makeLawnProps(460, 520)} />
      </mesh>

      {/* =========================================================
          ĐƯỜNG BAO QUANH TRƯỜNG (Phan Đăng Lưu, Đại Hồng Môn, Khúc Trì)
      ========================================================= */}
      <mesh position={[10, 0.02, 120]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[260, 10.2]} />
        <meshStandardMaterial {...makeAsphaltProps(260, 10.2)} color="#989fa8" />
      </mesh>
      {/* Đường Phan Đăng Lưu dashed center lane markings */}
      {!isLow && (
        <instancedMesh
          ref={roadDashRef}
          args={[undefined, undefined, 32]}
          receiveShadow={receiveShad}
          userData={{ noCastShadow: true }}
        >
          <planeGeometry args={[3.0, 0.16]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
        </instancedMesh>
      )}

      {/* Sidewalk along Phan Đăng Lưu with stone pavers & concrete curb */}
      <mesh position={[17, 0.035, 114.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[192, 3.0]} />
        <meshStandardMaterial {...makePavingProps(192, 3.0)} />
      </mesh>
      <mesh position={[17, 0.07, 115.9]} receiveShadow={receiveShad}>
        <boxGeometry args={[192, 0.14, 0.22]} />
        <meshStandardMaterial color="#b5afa3" roughness={0.86} />
      </mesh>

      {/* Batched Crosswalks, Parking Bay Stripes & Sports Field Lines (InstancedMesh) */}
      <instancedMesh
        ref={whiteStripeRef}
        args={[UNIT_PLANE, WHITE_STRIPE_MAT, WHITE_GROUND_STRIPES.length]}
        receiveShadow={receiveShad}
        userData={{ noCastShadow: true }}
      />
      <instancedMesh
        ref={yellowStripeRef}
        args={[UNIT_PLANE, YELLOW_STRIPE_MAT, YELLOW_GATE_STRIPES.length]}
        userData={{ noCastShadow: true }}
      />

      {/* Vỉa hè phía Nam đường Phan Đăng Lưu (đối diện cổng trường — phía Đông đường bao Hồ Hạnh Phúc) */}
      <mesh position={[50.2, 0.034, 127.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[149.6, 5.0]} />
        <meshStandardMaterial {...makePavingProps(149.6, 5.0)} color="#cfc9bd" />
      </mesh>
      {/* Sân vỉa hè lát gạch rộng khu vực Quán Bánh Đa Cua đối diện Cổng B (gọn phía Đông đường bao X=-27.4) */}
      <mesh position={[-14.2, 0.037, 130.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[19.6, 10.6]} />
        <meshStandardMaterial {...makePavingProps(19.6, 10.6)} color="#d5cfc3" />
      </mesh>
      {/* Bó vỉa hè phía Nam từ cạnh Đông đường bao Hồ Hạnh Phúc (X = -24.6) sang phía Đông */}
      <mesh position={[50.2, 0.04, 125.12]} receiveShadow={receiveShad}>
        <boxGeometry args={[149.6, 0.08, 0.24]} />
        <meshStandardMaterial color="#b5afa3" roughness={0.86} />
      </mesh>

      {/* Đường Đại Hồng Môn (West perimeter — kéo dài qua phía Tây Vườn hoa Hồ Hạnh Phúc tới Z = 178.4) */}
      <mesh position={[-75.8, 0.025, 23.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[6.8, 310.4]} />
        <meshStandardMaterial {...makeAsphaltProps(6.8, 310.4)} color="#9aa1aa" />
      </mesh>

      {/* Đường bao phía Đông Vườn hoa Hồ Hạnh Phúc (nối từ Phan Đăng Lưu Z=124.8 xuống Z=178.4) */}
      <mesh position={[-27.4, 0.026, 151.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[5.6, 53.6]} />
        <meshStandardMaterial {...makeAsphaltProps(5.6, 53.6)} color="#9aa1aa" />
      </mesh>

      {/* Đường bao phía Nam Vườn hoa Hồ Hạnh Phúc (nối thông đường Tây X=-79.2 sang đường Đông X=-24.6) */}
      <mesh position={[-51.9, 0.026, 175.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[54.6, 5.6]} />
        <meshStandardMaterial {...makeAsphaltProps(54.6, 5.6)} color="#9aa1aa" />
      </mesh>

      {/* Đường Khúc Trì (East perimeter shifted East for wider campus & expanded GDQP) */}
      <mesh position={[109, 0.02, 16]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[6.8, 212]} />
        <meshStandardMaterial {...makeAsphaltProps(6.8, 212)} color="#9aa1aa" />
      </mesh>

      {/* =========================================================
          HỆ THỐNG ĐƯỜNG NỘI BỘ CHẤT LIỆU NHỰA & BÓ VỈA BÊ TÔNG
      ========================================================= */}
      {/* Trục đường chính (Cổng Chính x = -18 -> Sân vận động) */}
      <mesh position={[-18, 0.026, 36]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[9.2, 158]} />
        <meshStandardMaterial {...makeAsphaltProps(9.2, 158)} color="#a4abb5" />
      </mesh>
      {/* Dải phân cách trồng cau cảnh giữa đại lộ Cổng Chính */}
      {[91, 57, 19, -9].map((mz, idx) => (
        <group key={`median-${idx}`} position={[-18, 0, mz]}>
          <mesh position={[0, 0.08, 0]} receiveShadow={receiveShad}>
            <boxGeometry args={[1.15, 0.16, 22]} />
            <meshStandardMaterial color="#c4beb2" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.165, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
            <planeGeometry args={[0.85, 21.4]} />
            <meshStandardMaterial {...makeLawnProps(1, 21.4)} color="#8fb076" />
          </mesh>
        </group>
      ))}
      {/* Quảng trường Thể thao lát đá sáng giữa Bể bơi (-33) và Nhà thi đấu Đa năng (+12) */}
      <mesh position={[-11, 0.027, -43]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[32, 22]} />
        <meshStandardMaterial {...makePavingProps(32, 22)} color="#ddd7cc" />
      </mesh>
      {/* Concrete curbs + West tiled stone sidewalk + East palm lawn curb */}
      {!isLow && (
        <>
          <mesh position={[-22.7, 0.06, 28]} receiveShadow={receiveShad}>
            <boxGeometry args={[0.24, 0.12, 138]} />
            <meshStandardMaterial color="#b9b2a5" roughness={0.86} />
          </mesh>
          <mesh position={[-22.7, 0.06, 109.5]} receiveShadow={receiveShad}>
            <boxGeometry args={[0.24, 0.12, 7]} />
            <meshStandardMaterial color="#b9b2a5" roughness={0.86} />
          </mesh>
          <mesh position={[-13.3, 0.06, 36]} receiveShadow={receiveShad}>
            <boxGeometry args={[0.24, 0.12, 154]} />
            <meshStandardMaterial color="#b9b2a5" roughness={0.86} />
          </mesh>
          {/* West stone-tiled sidewalk from Cổng Chính along tree-lined yard (z = 44..97 & 105.5..112.5) */}
          <mesh position={[-24.15, 0.028, 70.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
            <planeGeometry args={[2.7, 53.0]} />
            <meshStandardMaterial {...makePavingProps(2.7, 53.0)} color="#cbc5b9" />
          </mesh>
          <mesh position={[-24.15, 0.028, 109.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
            <planeGeometry args={[2.7, 7.0]} />
            <meshStandardMaterial {...makePavingProps(2.7, 7.0)} color="#cbc5b9" />
          </mesh>
          {/* West stone-tiled sidewalk along Thư viện C4 & Nhà C6 (z = -13..43) */}
          <mesh position={[-23.65, 0.028, 15.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
            <planeGeometry args={[1.7, 56.0]} />
            <meshStandardMaterial {...makePavingProps(1.7, 56.0)} color="#cbc5b9" />
          </mesh>
          {/* East green palm planting strip along main boulevard curb (z = 72..108) */}
          <mesh position={[-12.82, 0.032, 90.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
            <planeGeometry args={[0.85, 36.0]} />
            <meshStandardMaterial {...makeLawnProps(1, 36)} color="#63964a" />
          </mesh>
        </>
      )}

      {/* Trục đường Đông-Trung tâm (x = 30.2, lùi gọn tránh mái B10 & hàng rào GDQP) */}
      <mesh position={[30.2, 0.025, 14]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[4.8, 200]} />
        <meshStandardMaterial {...makeAsphaltProps(4.8, 200)} color="#a0a7b0" />
      </mesh>

      {/* Sân nhựa rộng toàn cụm Khu A (A1–A9) & Lối vào Cổng A (x = 56.0) */}
      <mesh position={[58.5, 0.0245, 86.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[50.2, 55.2]} />
        <meshStandardMaterial {...makeAsphaltProps(50.2, 55.2)} color="#a6adb7" />
      </mesh>
      <mesh position={[56.0, 0.026, 113.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[9.2, 5.6]} />
        <meshStandardMaterial {...makeAsphaltProps(9.2, 5.6)} color="#a2a9b3" />
      </mesh>
      {/* Đường nội bộ phía Bắc Khu A nối từ trục Đông (x = 30) qua A9/Nhà xe ra đường Khúc Trì (x = 109) */}
      <mesh position={[69.5, 0.025, 57.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[79.0, 4.4]} />
        <meshStandardMaterial {...makeAsphaltProps(79.0, 4.4)} color="#a0a7b0" />
      </mesh>

      {/* Trục đường Tây Khu C (nối thẳng từ Cổng C x = -63.5 qua Trạm lấy vé xe vào Nhà xe C1 & lên Bắc) */}
      <mesh position={[-63.5, 0.025, 109.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[6.8, 13.6]} />
        <meshStandardMaterial {...makeAsphaltProps(6.8, 13.6)} color="#a2a9b3" />
      </mesh>
      {/* Nền nhựa khu để xe C1 ([-70.5, 95]) nối thông vào Trục Tây Khu C */}
      <mesh position={[-70.5, 0.0245, 95]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[9.4, 20.4]} />
        <meshStandardMaterial {...makeAsphaltProps(9.4, 20.4)} color="#989fa9" />
      </mesh>
      <mesh position={[-64.8, 0.024, 86.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[4.2, 42]} />
        <meshStandardMaterial {...makeAsphaltProps(4.2, 42)} color="#9da4ae" />
      </mesh>

      {/* Đường ngang nội bộ Khu C – Khu B (tới trục x = 30) */}
      <mesh position={[-21.5, 0.023, 66.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[103, 4.8]} />
        <meshStandardMaterial {...makeAsphaltProps(103, 4.8)} color="#a0a7b0" />
      </mesh>
      {/* Lối đi rộng lát nhựa giữa Nhà B7 (z=73.4) với cụm B8–B9 (z=56.0) */}
      <mesh position={[6.5, 0.025, 66.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[42, 11.6]} />
        <meshStandardMaterial {...makeAsphaltProps(42, 11.6)} color="#a2a9b3" />
      </mesh>
      {!isLow &&
        [60.4, 72.0].map((cz, i) => (
          <mesh key={`b7-curb-${i}`} position={[6.5, 0.06, cz]} receiveShadow={receiveShad}>
            <boxGeometry args={[38, 0.12, 0.24]} />
            <meshStandardMaterial color="#b9b2a5" roughness={0.86} />
          </mesh>
        ))}
      {/* Nhánh đường ngang Khu C (nam Thư viện C4) */}
      <mesh position={[-41, 0.023, 41.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[46, 4.8]} />
        <meshStandardMaterial {...makeAsphaltProps(46, 4.8)} color="#a0a7b0" />
      </mesh>
      {/* Nhánh đường ngang giữa B8-B10 và Vườn Sinh Nông (bắc Căng tin B8) */}
      <mesh position={[16, 0.023, 19.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[72, 3.8]} />
        <meshStandardMaterial {...makeAsphaltProps(72, 3.8)} color="#a0a7b0" />
      </mesh>
      {/* Đường ngang dẫn thẳng qua Cổng Chính Trung tâm GDQP-AN (x=-60..+65, z=-34) */}
      <mesh position={[2, 0.026, -34]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[128, 5.4]} />
        <meshStandardMaterial {...makeAsphaltProps(128, 5.4)} color="#a2a9b3" />
      </mesh>
      {/* Đường dẫn vào Cổng Phụ bên cạnh Nhà ăn 2 tầng GDQP (x=30..53, z=-75) */}
      <mesh position={[41.5, 0.026, -75]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[23, 4.8]} />
        <meshStandardMaterial {...makeAsphaltProps(23, 4.8)} color="#a2a9b3" />
      </mesh>
      <mesh position={[-12, 0.023, -92.45]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[124, 2.5]} />
        <meshStandardMaterial {...makeAsphaltProps(124, 2.5)} color="#a0a7b0" />
      </mesh>

      {/* =========================================================
          KHU C: KHU ĐỂ XE (SAU PHÒNG BẢO VỆ), SÂN GẠCH C3, SÂN THỂ THAO CỎ XANH & SÂN BÊ TÔNG C5
      ========================================================= */}
      <mesh position={[-39.875, 0.025, 78.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[10.75, 10.8]} />
        <meshStandardMaterial
          color="#9c896a"
          bumpMap={isLow ? undefined : lawnMaps.bumpMap}
          bumpScale={0.045}
          roughness={0.96}
          metalness={0}
        />
      </mesh>
      <mesh position={[-41.5, 0.026, 89.7]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[12.8, 11.8]} />
        <meshStandardMaterial {...makeLawnProps(12.8, 11.8)} color="#68984f" />
      </mesh>
      <mesh position={[-41.5, 0.032, 89.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[5.4, 10.8]} />
        <meshStandardMaterial {...makePavingProps(5.4, 10.8)} color="#d5cfc4" />
      </mesh>
      <group position={[-29.125, 0, 83.6]}>
        <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
          <planeGeometry args={[10.75, 21.2]} />
          <meshStandardMaterial {...makeAsphaltProps(10.75, 21.2)} color="#969ea8" />
        </mesh>
      </group>
      <group position={[-36.5, 0, 100.5]}>
        <mesh position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
          <planeGeometry args={[23, 13.5]} />
          <meshStandardMaterial {...makeAsphaltProps(23, 13.5)} color="#9aa2ac" />
        </mesh>
        {/* Driveway apron connecting Central Avenue (x = -22.6) straight through Ticket Gate (x = -28.2, z = 101.5) */}
        <mesh position={[12.8, 0.025, 1.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
          <planeGeometry args={[6.2, 9.2]} />
          <meshStandardMaterial {...makeAsphaltProps(6.2, 9.2)} color="#9ca4ae" />
        </mesh>
      </group>

      <mesh position={[-50.5, 0.032, 52]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[9.2, 22]} />
        <meshStandardMaterial {...makePavingProps(9.2, 22)} />
      </mesh>
      <mesh position={[-50.5, 0.031, 74.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[7.2, 22.0]} />
        <meshStandardMaterial {...makePavingProps(7.2, 22.0)} />
      </mesh>

      {/* Sân thể thao Khu C — Thảm cỏ xanh rộng */}
      <group position={[-39, 0, 56]}>
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
          <planeGeometry args={[18, 24]} />
          <meshStandardMaterial {...makeLawnProps(18, 24)} color="#6fa053" />
        </mesh>
      </group>

      {/* Sân lát trước Nhà C5 & lối nối Căng tin Khu C – Thư viện C4 */}
      <mesh position={[-44, 0.029, 6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[20, 34]} />
        <meshStandardMaterial {...makePavingProps(20, 34)} color="#cfc9bd" />
      </mesh>
      <mesh position={[-44.5, 0.028, 31.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[21, 17]} />
        <meshStandardMaterial {...makePavingProps(21, 17)} color="#d3cdc1" />
      </mesh>

      {/* =========================================================
          KHU B: VƯỜN SINH NÔNG & BÃI ĐỂ XE Ô TÔ
      ========================================================= */}
      <group position={[7, 0, 4]}>
        <mesh position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
          <planeGeometry args={[32, 30]} />
          <meshStandardMaterial {...makePavingProps(32, 30)} color="#cdc7ba" />
        </mesh>
        <instancedMesh
          ref={planterCurbRef}
          args={[UNIT_BOX, PLANTER_CURB_MAT, 9]}
          receiveShadow={receiveShad}
          userData={{ noCastShadow: true }}
        />
        <instancedMesh
          ref={planterLawnRef}
          args={[UNIT_PLANE, undefined, 9]}
          receiveShadow={receiveShad}
          userData={{ noCastShadow: true }}
        >
          <meshStandardMaterial {...makeLawnProps(7, 6.7)} color="#a5be8b" />
        </instancedMesh>
        <group position={[0, 0.12, 2]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
            <circleGeometry args={[5.4, 28]} />
            <meshStandardMaterial color="#d2cbc0" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
            <circleGeometry args={[4.4, 28]} />
            <meshStandardMaterial {...makeLawnProps(9, 9)} color="#65984c" />
          </mesh>
          <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[9.4, 0.95]} />
            <meshStandardMaterial color="#d8d1c6" roughness={0.84} />
          </mesh>
          <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.95, 9.4]} />
            <meshStandardMaterial color="#d8d1c6" roughness={0.84} />
          </mesh>
        </group>
      </group>

      {/* Bãi để xe Ô tô */}
      <group position={[7, 0, -21]}>
        <mesh position={[0, 0.028, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
          <planeGeometry args={[32, 16]} />
          <meshStandardMaterial {...makeAsphaltProps(32, 16)} color="#9ca4ae" />
        </mesh>
      </group>

      {/* Vườn Cây phía Bắc Khu A (z = -3..55) & Sân gạch đá toàn Khu GDQP-AN */}
      <mesh position={[69.0, 0.018, 26]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[70, 58]} />
        <meshStandardMaterial {...makeLawnProps(70, 58)} color="#8fa979" />
      </mesh>
      <mesh position={[68.75, 0.024, -44.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[70.5, 84.0]} />
        <meshStandardMaterial {...makePavingProps(70.5, 84.0)} color="#cfc2b0" />
      </mesh>

      {/* Hàng rào mặt tiền Phan Đăng Lưu (Rails + Instanced Fence Posts & Caps) */}
      {FENCE_SEGMENTS.map((seg, i) => (
        <group key={i} position={[seg.x, 0, 114]}>
          <mesh position={[0, 0.32, 0]} material={mats.brickRed} castShadow={receiveShad} receiveShadow={receiveShad}>
            <boxGeometry args={[seg.w, 0.64, 0.44]} />
          </mesh>
          <mesh position={[0, 1.38, 0]} material={mats.greenIron} castShadow={receiveShad}>
            <boxGeometry args={[seg.w - 0.3, 0.07, 0.08]} />
          </mesh>
          <mesh position={[0, 0.86, 0]} material={mats.greenIron} castShadow={receiveShad}>
            <boxGeometry args={[seg.w - 0.3, 0.06, 0.08]} />
          </mesh>
        </group>
      ))}
      <instancedMesh
        ref={fencePostRef}
        args={[UNIT_BOX, mats.stuccoWarm, FENCE_POST_TOTAL]}
        castShadow={receiveShad}
      />
      <instancedMesh
        ref={fenceCapRef}
        args={[UNIT_BOX, mats.concretePlinth, FENCE_POST_TOTAL]}
        userData={{ noCastShadow: true }}
      />

      {/* Regional Instanced Street Lamps (South & North frustum-culled halves) */}
      <LampHalfBatch positions={SOUTH_LAMPS} castShad={receiveShad} />
      <LampHalfBatch positions={NORTH_LAMPS} castShad={receiveShad} />

      {/* Regional Outdoor Campus Park Benches (South & North frustum-culled halves) */}
      {showFurniture && (
        <>
          <BenchHalfBatch benches={SOUTH_BENCHES} castShad={receiveShad} />
          <BenchHalfBatch benches={NORTH_BENCHES} castShad={receiveShad} />
        </>
      )}

      {/* Surrounding Kiến An Urban Context (Batched into 1 InstancedMesh) */}
      {!isLow && (
        <instancedMesh
          ref={urbanCtxRef}
          args={[UNIT_BOX, URBAN_CTX_MAT, SURROUNDING_CONTEXT.length]}
          userData={{ noCastShadow: true }}
        />
      )}
    </group>
  );
}
