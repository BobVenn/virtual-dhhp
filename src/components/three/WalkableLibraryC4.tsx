import { MutableRefObject, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getLibraryC4ShelfSlots,
  getLibraryC4WindowSeats,
  LIBRARY_C4_CENTER,
  LIBRARY_C4_COLUMNS,
  LIBRARY_C4_FLOOR_H,
  LIBRARY_C4_MANAGER_ROOM,
  LIBRARY_C4_RADIUS,
  LIBRARY_C4_READING_TABLES,
  LIBRARY_C4_STAIR,
  WORLD_PLINTH_H,
} from '../../data/inWorldBuildings';
import { GamePhase } from '../../types/campus';
import { isCampusSphereVisible } from '../../utils/campusCulling';
import { CampusMaterialPalette, getSignMaterial } from '../../utils/materials';
import { getSignTexture } from '../../utils/textures';
import { DetailLevel, useNearBuilding } from './BuildingLOD';
import { BuildingSign } from './BuildingSign';

interface WalkableLibraryC4Props {
  mats: CampusMaterialPalette;
  lod: DetailLevel;
  castShad: boolean;
  gamePhase: GamePhase;
  playerPosRef: MutableRefObject<THREE.Vector3>;
}

// =========================================================
// SHARED LOW-POLY GEOMETRIES & MATERIALS (VRAM OPTIMIZED)
// =========================================================
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const UNIT_CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
const LAMP_SHADE_GEO = new THREE.ConeGeometry(0.14, 0.14, 10, 1, true);

const NPC_TORSO_GEO = new THREE.CapsuleGeometry(0.17, 0.32, 4, 8);
const NPC_HEAD_GEO = new THREE.SphereGeometry(0.15, 10, 8);
const NPC_HAIR_GEO = new THREE.SphereGeometry(0.156, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.62);
const NPC_LIMB_GEO = new THREE.CapsuleGeometry(0.055, 0.27, 3, 6);
const NPC_LEG_GEO = new THREE.CapsuleGeometry(0.068, 0.32, 3, 6);

const LIB_CURVED_GLASS = new THREE.MeshPhysicalMaterial({
  color: '#1f6f7e',
  roughness: 0.08,
  metalness: 0.12,
  transparent: true,
  opacity: 0.28,
  depthWrite: false,
  clearcoat: 0.85,
  side: THREE.DoubleSide,
});

const LIB_PARTITION_GLASS = new THREE.MeshPhysicalMaterial({
  color: '#bae6fd',
  roughness: 0.12,
  metalness: 0.08,
  transparent: true,
  opacity: 0.34,
  depthWrite: false,
  side: THREE.DoubleSide,
});

const LIB_TILE_FLOOR = new THREE.MeshStandardMaterial({
  color: '#efeae0',
  roughness: 0.54,
  metalness: 0.04,
});

const LIB_DESK_WOOD = new THREE.MeshStandardMaterial({
  color: '#8f4f28',
  roughness: 0.56,
});

const LIB_READING_TOP = new THREE.MeshStandardMaterial({
  color: '#deb887',
  roughness: 0.48,
  metalness: 0.04,
});

const LIB_ACCENT_BLUE = new THREE.MeshStandardMaterial({
  color: '#0369a1',
  roughness: 0.6,
});

const LIB_SHELF_WOOD = new THREE.MeshStandardMaterial({
  color: '#8c552b',
  roughness: 0.64,
});

const LIB_CHAIR_FABRIC = new THREE.MeshStandardMaterial({
  color: '#1e40af',
  roughness: 0.76,
});

const LIB_LOUNGE_TEAL = new THREE.MeshStandardMaterial({
  color: '#0f766e',
  roughness: 0.7,
});

const LIB_LAMP_BRASS = new THREE.MeshStandardMaterial({
  color: '#475569',
  roughness: 0.38,
  metalness: 0.65,
});

const LIB_RAIL_STEEL = new THREE.MeshStandardMaterial({
  color: '#cbd5e1',
  roughness: 0.28,
  metalness: 0.72,
});

const LIB_LAMP_SHADE = new THREE.MeshStandardMaterial({
  color: '#fef3c7',
  emissive: '#fde68a',
  emissiveIntensity: 0.82,
  roughness: 0.3,
  side: THREE.DoubleSide,
});

const LIB_BOOK_PALETTE = [
  new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.78 }),
  new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.78 }),
  new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.78 }),
  new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.78 }),
];

const LIB_MONITOR = new THREE.MeshStandardMaterial({
  color: '#1e293b',
  emissive: '#38bdf8',
  emissiveIntensity: 0.32,
  roughness: 0.35,
});

const MAT_SKIN = new THREE.MeshStandardMaterial({ color: '#ecc09e', roughness: 0.65 });
const MAT_HAIR = new THREE.MeshStandardMaterial({ color: '#1c1612', roughness: 0.85 });
const MAT_LIBRARIAN_BLAZER = new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.72 });
const MAT_LIBRARIAN_SHIRT = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.76 });
const MAT_PANTS_DARK = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.85 });

const _dummy = new THREE.Object3D();

interface ReadingTableInstanceSpec {
  x: number;
  y: number;
  z: number;
  length: number;
  width: number;
  rotY: number;
}

function LibrarianNpc({ x, z }: { x: number; z: number }) {
  const headRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.95) * 0.24;
      headRef.current.rotation.x = Math.sin(t * 1.7) * 0.05;
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = -0.78 + Math.sin(t * 2.8) * 0.08;
    }
  });

  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI / 2, 0]}>
      <mesh position={[0, 0.21, -0.06]} scale={[0.08, 0.42, 0.08]} geometry={UNIT_CYL} material={LIB_LAMP_BRASS} />
      <mesh position={[0, 0.42, -0.04]} scale={[0.42, 0.05, 0.42]} geometry={UNIT_BOX} material={MAT_PANTS_DARK} />
      <mesh position={[0, 0.72, -0.24]} scale={[0.38, 0.48, 0.05]} geometry={UNIT_BOX} material={MAT_PANTS_DARK} />

      <mesh
        position={[-0.095, 0.46, 0.14]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={NPC_LEG_GEO}
        material={MAT_PANTS_DARK}
      />
      <mesh
        position={[0.095, 0.46, 0.14]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={NPC_LEG_GEO}
        material={MAT_PANTS_DARK}
      />
      <mesh position={[-0.095, 0.23, 0.27]} geometry={NPC_LEG_GEO} material={MAT_PANTS_DARK} />
      <mesh position={[0.095, 0.23, 0.27]} geometry={NPC_LEG_GEO} material={MAT_PANTS_DARK} />

      <group position={[0, 0.52, -0.02]}>
        <mesh
          position={[0, 0.34, 0]}
          scale={[1.06, 0.96, 0.7]}
          geometry={NPC_TORSO_GEO}
          material={MAT_LIBRARIAN_BLAZER}
        />
        <mesh position={[0, 0.42, 0.12]} scale={[0.14, 0.34, 0.04]} geometry={UNIT_BOX} material={MAT_LIBRARIAN_SHIRT} />
        <group position={[-0.22, 0.42, 0.06]} rotation={[-0.78, 0, 0.1]}>
          <mesh position={[0, -0.15, 0]} geometry={NPC_LIMB_GEO} material={MAT_LIBRARIAN_BLAZER} />
        </group>
        <group ref={rightArmRef} position={[0.22, 0.42, 0.06]} rotation={[-0.78, 0, -0.1]}>
          <mesh position={[0, -0.15, 0]} geometry={NPC_LIMB_GEO} material={MAT_LIBRARIAN_BLAZER} />
        </group>

        <group ref={headRef} position={[0, 0.78, 0]}>
          <mesh geometry={NPC_HEAD_GEO} material={MAT_SKIN} />
          <mesh position={[0, 0.04, -0.01]} geometry={NPC_HAIR_GEO} material={MAT_HAIR} />
          <mesh position={[0, 0.06, -0.17]} scale={[0.11, 0.11, 0.11]} geometry={NPC_HEAD_GEO} material={MAT_HAIR} />
        </group>
      </group>
    </group>
  );
}

function LibraryFurnishedInterior({
  R,
  mats,
  castShad,
  infoDeskTex,
  lab1Tex,
  lab2Tex,
  managerTex,
  stairUpTex,
}: {
  R: number;
  mats: CampusMaterialPalette;
  castShad: boolean;
  infoDeskTex: THREE.CanvasTexture;
  lab1Tex: THREE.CanvasTexture;
  lab2Tex: THREE.CanvasTexture;
  managerTex: THREE.CanvasTexture;
  stairUpTex: THREE.CanvasTexture;
}) {
  const shelfSlots = useMemo(() => getLibraryC4ShelfSlots(), []);
  const windowSeats = useMemo(() => getLibraryC4WindowSeats(), []);

  const readingTables = useMemo<ReadingTableInstanceSpec[]>(() => {
    const tables: ReadingTableInstanceSpec[] = [];
    [1, 2].forEach((fIdx) => {
      const yF = WORLD_PLINTH_H + fIdx * LIBRARY_C4_FLOOR_H;
      LIBRARY_C4_READING_TABLES.forEach((t) => {
        tables.push({
          x: t.x,
          y: yF,
          z: t.z,
          length: t.length,
          width: t.width,
          rotY: t.rotY,
        });
      });
    });
    return tables;
  }, []);

  // InstancedMesh refs for Curved Bookshelves + Book Rows
  const shelfBacksRef = useRef<THREE.InstancedMesh>(null);
  const shelfBoardsRef = useRef<THREE.InstancedMesh>(null);
  const bookRowsRef0 = useRef<THREE.InstancedMesh>(null);
  const bookRowsRef1 = useRef<THREE.InstancedMesh>(null);
  const bookRowsRef2 = useRef<THREE.InstancedMesh>(null);
  const bookRowsRef3 = useRef<THREE.InstancedMesh>(null);

  // InstancedMesh refs for Central Reading Tables, Chairs & Desk Lamps
  const tableTopsRef = useRef<THREE.InstancedMesh>(null);
  const tableLegsRef = useRef<THREE.InstancedMesh>(null);
  const chairSeatsRef = useRef<THREE.InstancedMesh>(null);
  const chairBacksRef = useRef<THREE.InstancedMesh>(null);
  const lampShadesRef = useRef<THREE.InstancedMesh>(null);
  const lampStemsRef = useRef<THREE.InstancedMesh>(null);

  // InstancedMesh refs for Panoramic Window Sightseeing & Reading Lounge (Floors 2 & 3)
  const winChairSeatsRef = useRef<THREE.InstancedMesh>(null);
  const winChairBacksRef = useRef<THREE.InstancedMesh>(null);
  const winChairStemsRef = useRef<THREE.InstancedMesh>(null);
  const winCounterSegsRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    if (
      !shelfBacksRef.current ||
      !shelfBoardsRef.current ||
      !bookRowsRef0.current ||
      !bookRowsRef1.current ||
      !bookRowsRef2.current ||
      !bookRowsRef3.current
    ) {
      return;
    }

    const bookRefs = [
      bookRowsRef0.current,
      bookRowsRef1.current,
      bookRowsRef2.current,
      bookRowsRef3.current,
    ];
    const counts = [0, 0, 0, 0];

    shelfSlots.forEach((slot, si) => {
      const cosY = Math.cos(slot.yaw);
      const sinY = Math.sin(slot.yaw);

      _dummy.position.set(slot.x + sinY * 0.19, slot.y + 1.16, slot.z + cosY * 0.19);
      _dummy.rotation.set(0, slot.yaw, 0);
      _dummy.scale.set(1.78, 2.32, 0.06);
      _dummy.updateMatrix();
      shelfBacksRef.current!.setMatrixAt(si, _dummy.matrix);

      [0.12, 0.76, 1.4, 2.04].forEach((sy, bi) => {
        _dummy.position.set(slot.x, slot.y + sy, slot.z);
        _dummy.rotation.set(0, slot.yaw, 0);
        _dummy.scale.set(1.76, 0.048, 0.42);
        _dummy.updateMatrix();
        shelfBoardsRef.current!.setMatrixAt(si * 6 + bi, _dummy.matrix);
      });
      [-0.85, 0.85].forEach((sx, sideIdx) => {
        _dummy.position.set(slot.x + cosY * sx, slot.y + 1.16, slot.z - sinY * sx);
        _dummy.rotation.set(0, slot.yaw, 0);
        _dummy.scale.set(0.055, 2.32, 0.44);
        _dummy.updateMatrix();
        shelfBoardsRef.current!.setMatrixAt(si * 6 + 4 + sideIdx, _dummy.matrix);
      });

      [0.38, 1.02, 1.66].forEach((by, rowLevel) => {
        [-0.38, 0.38].forEach((bx, halfIdx) => {
          const paletteIdx = (slot.slotIdx + slot.floorIdx + rowLevel + halfIdx) % 4;
          const bRef = bookRefs[paletteIdx];
          const bIdx = counts[paletteIdx]++;
          _dummy.position.set(
            slot.x + cosY * bx - sinY * 0.02,
            slot.y + by,
            slot.z - sinY * bx - cosY * 0.02
          );
          _dummy.rotation.set(0, slot.yaw, 0);
          _dummy.scale.set(0.66, 0.36, 0.25);
          _dummy.updateMatrix();
          bRef.setMatrixAt(bIdx, _dummy.matrix);
        });
      });
    });

    shelfBacksRef.current.instanceMatrix.needsUpdate = true;
    shelfBoardsRef.current.instanceMatrix.needsUpdate = true;
    shelfBacksRef.current.computeBoundingBox();
    shelfBacksRef.current.computeBoundingSphere();
    shelfBoardsRef.current.computeBoundingBox();
    shelfBoardsRef.current.computeBoundingSphere();

    bookRefs.forEach((bRef, idx) => {
      bRef.count = counts[idx];
      bRef.instanceMatrix.needsUpdate = true;
      bRef.computeBoundingBox();
      bRef.computeBoundingSphere();
    });
  }, [shelfSlots]);

  useLayoutEffect(() => {
    if (
      !tableTopsRef.current ||
      !tableLegsRef.current ||
      !chairSeatsRef.current ||
      !chairBacksRef.current ||
      !lampShadesRef.current ||
      !lampStemsRef.current ||
      !winChairSeatsRef.current ||
      !winChairBacksRef.current ||
      !winChairStemsRef.current ||
      !winCounterSegsRef.current
    ) {
      return;
    }

    readingTables.forEach((tbl, ti) => {
      const cosR = Math.cos(tbl.rotY);
      const sinR = Math.sin(tbl.rotY);

      _dummy.position.set(tbl.x, tbl.y + 0.74, tbl.z);
      _dummy.rotation.set(0, tbl.rotY, 0);
      _dummy.scale.set(tbl.length, 0.06, tbl.width);
      _dummy.updateMatrix();
      tableTopsRef.current!.setMatrixAt(ti, _dummy.matrix);

      [-tbl.length * 0.41, tbl.length * 0.41].forEach((lx, li) => {
        _dummy.position.set(tbl.x + cosR * lx, tbl.y + 0.36, tbl.z - sinR * lx);
        _dummy.rotation.set(0, tbl.rotY, 0);
        _dummy.scale.set(0.06, 0.72, tbl.width * 0.84);
        _dummy.updateMatrix();
        tableLegsRef.current!.setMatrixAt(ti * 2 + li, _dummy.matrix);
      });

      [-tbl.length * 0.24, tbl.length * 0.24].forEach((lx, lmi) => {
        const wx = tbl.x + cosR * lx;
        const wz = tbl.z - sinR * lx;

        _dummy.position.set(wx, tbl.y + 0.94, wz);
        _dummy.rotation.set(0, tbl.rotY, 0);
        _dummy.scale.set(0.035, 0.36, 0.035);
        _dummy.updateMatrix();
        lampStemsRef.current!.setMatrixAt(ti * 2 + lmi, _dummy.matrix);

        _dummy.position.set(wx, tbl.y + 1.13, wz);
        _dummy.rotation.set(0, tbl.rotY, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        lampShadesRef.current!.setMatrixAt(ti * 2 + lmi, _dummy.matrix);
      });

      let cOffset = 0;
      [-tbl.length * 0.26, tbl.length * 0.26].forEach((cxLocal) => {
        [-tbl.width * 0.56, tbl.width * 0.56].forEach((czLocal) => {
          const wx = tbl.x + cosR * cxLocal + sinR * czLocal;
          const wz = tbl.z - sinR * cxLocal + cosR * czLocal;
          const chairYaw = tbl.rotY + (czLocal > 0 ? Math.PI : 0);
          const backSign = czLocal > 0 ? 1 : -1;
          const bx = tbl.x + cosR * cxLocal + sinR * (czLocal + backSign * 0.2);
          const bz = tbl.z - sinR * cxLocal + cosR * (czLocal + backSign * 0.2);

          _dummy.position.set(wx, tbl.y + 0.44, wz);
          _dummy.rotation.set(0, chairYaw, 0);
          _dummy.scale.set(0.44, 0.05, 0.44);
          _dummy.updateMatrix();
          chairSeatsRef.current!.setMatrixAt(ti * 4 + cOffset, _dummy.matrix);

          _dummy.position.set(bx, tbl.y + 0.68, bz);
          _dummy.rotation.set(0, chairYaw, 0);
          _dummy.scale.set(0.42, 0.42, 0.048);
          _dummy.updateMatrix();
          chairBacksRef.current!.setMatrixAt(ti * 4 + cOffset, _dummy.matrix);

          cOffset++;
        });
      });
    });

    // Panoramic Window Reading & Sightseeing Counter + Cushioned Chairs facing OUTWARD (+ang)
    let lampIdx = readingTables.length * 2;
    windowSeats.forEach((ws, wi) => {
      const sinA = Math.sin(ws.ang);
      const cosA = Math.cos(ws.ang);

      // Curved oak bar counter segment right along the floor-to-ceiling glass
      _dummy.position.set(ws.counterX, ws.yFloor + 0.74, ws.counterZ);
      _dummy.rotation.set(0, ws.ang, 0);
      _dummy.scale.set(1.9, 0.065, 0.52);
      _dummy.updateMatrix();
      winCounterSegsRef.current!.setMatrixAt(wi, _dummy.matrix);

      // Cushioned sightseeing chair seat facing outward toward campus courtyard
      _dummy.position.set(ws.seatX, ws.yFloor + 0.45, ws.seatZ);
      _dummy.rotation.set(0, ws.ang, 0);
      _dummy.scale.set(0.5, 0.065, 0.48);
      _dummy.updateMatrix();
      winChairSeatsRef.current!.setMatrixAt(wi, _dummy.matrix);

      // Chair backrest on the INNER side (-sinA, -cosA) so player sits facing OUTWARD through the glass!
      _dummy.position.set(
        ws.seatX - sinA * 0.22,
        ws.yFloor + 0.71,
        ws.seatZ - cosA * 0.22
      );
      _dummy.rotation.set(0, ws.ang, 0);
      _dummy.scale.set(0.48, 0.46, 0.055);
      _dummy.updateMatrix();
      winChairBacksRef.current!.setMatrixAt(wi, _dummy.matrix);

      // Sleek swivel pedestal stem + round base
      _dummy.position.set(ws.seatX, ws.yFloor + 0.22, ws.seatZ);
      _dummy.rotation.set(0, ws.ang, 0);
      _dummy.scale.set(0.09, 0.44, 0.09);
      _dummy.updateMatrix();
      winChairStemsRef.current!.setMatrixAt(wi, _dummy.matrix);

      // Warm window reading lamp on every other station
      if (ws.seatIdx % 2 === 0) {
        const lx = ws.counterX + Math.cos(ws.ang) * 0.52;
        const lz = ws.counterZ - Math.sin(ws.ang) * 0.52;
        _dummy.position.set(lx, ws.yFloor + 0.94, lz);
        _dummy.rotation.set(0, ws.ang, 0);
        _dummy.scale.set(0.032, 0.34, 0.032);
        _dummy.updateMatrix();
        lampStemsRef.current!.setMatrixAt(lampIdx, _dummy.matrix);

        _dummy.position.set(lx, ws.yFloor + 1.12, lz);
        _dummy.rotation.set(0, ws.ang, 0);
        _dummy.scale.set(0.92, 0.92, 0.92);
        _dummy.updateMatrix();
        lampShadesRef.current!.setMatrixAt(lampIdx, _dummy.matrix);
        lampIdx++;
      }
    });

    tableTopsRef.current.instanceMatrix.needsUpdate = true;
    tableLegsRef.current.instanceMatrix.needsUpdate = true;
    chairSeatsRef.current.instanceMatrix.needsUpdate = true;
    chairBacksRef.current.instanceMatrix.needsUpdate = true;
    lampShadesRef.current.count = lampIdx;
    lampStemsRef.current.count = lampIdx;
    lampShadesRef.current.instanceMatrix.needsUpdate = true;
    lampStemsRef.current.instanceMatrix.needsUpdate = true;
    winCounterSegsRef.current.instanceMatrix.needsUpdate = true;
    winChairSeatsRef.current.instanceMatrix.needsUpdate = true;
    winChairBacksRef.current.instanceMatrix.needsUpdate = true;
    winChairStemsRef.current.instanceMatrix.needsUpdate = true;

    tableTopsRef.current.computeBoundingBox();
    tableTopsRef.current.computeBoundingSphere();
    tableLegsRef.current.computeBoundingBox();
    tableLegsRef.current.computeBoundingSphere();
    chairSeatsRef.current.computeBoundingBox();
    chairSeatsRef.current.computeBoundingSphere();
    chairBacksRef.current.computeBoundingBox();
    chairBacksRef.current.computeBoundingSphere();
    lampShadesRef.current.computeBoundingBox();
    lampShadesRef.current.computeBoundingSphere();
    lampStemsRef.current.computeBoundingBox();
    lampStemsRef.current.computeBoundingSphere();
    winCounterSegsRef.current.computeBoundingBox();
    winCounterSegsRef.current.computeBoundingSphere();
    winChairSeatsRef.current.computeBoundingBox();
    winChairSeatsRef.current.computeBoundingSphere();
    winChairBacksRef.current.computeBoundingBox();
    winChairBacksRef.current.computeBoundingSphere();
    winChairStemsRef.current.computeBoundingBox();
    winChairStemsRef.current.computeBoundingSphere();
  }, [readingTables, windowSeats]);

  const maxBookInstances = Math.max(1, shelfSlots.length * 6);
  const totalLampCapacity = readingTables.length * 2 + windowSeats.length;
  const mgr = LIBRARY_C4_MANAGER_ROOM;
  const st = LIBRARY_C4_STAIR;

  return (
    <group name="library-c4-interior-near">
      {/* A. KỆ SÁCH XẾP VÒNG CUNG THEO TƯỜNG TRÒN */}
      <instancedMesh
        ref={shelfBacksRef}
        args={[UNIT_BOX, LIB_SHELF_WOOD, shelfSlots.length]}
        castShadow={castShad}
        receiveShadow={castShad}
      />
      <instancedMesh
        ref={shelfBoardsRef}
        args={[UNIT_BOX, LIB_SHELF_WOOD, shelfSlots.length * 6]}
        castShadow={castShad}
        receiveShadow={castShad}
      />
      <instancedMesh
        ref={bookRowsRef0}
        args={[UNIT_BOX, LIB_BOOK_PALETTE[0], maxBookInstances]}
      />
      <instancedMesh
        ref={bookRowsRef1}
        args={[UNIT_BOX, LIB_BOOK_PALETTE[1], maxBookInstances]}
      />
      <instancedMesh
        ref={bookRowsRef2}
        args={[UNIT_BOX, LIB_BOOK_PALETTE[2], maxBookInstances]}
      />
      <instancedMesh
        ref={bookRowsRef3}
        args={[UNIT_BOX, LIB_BOOK_PALETTE[3], maxBookInstances]}
      />

      {/* B. BÀN ĐỌC SÁCH RỘNG Ở SẢNH GIỮA (Tầng 2 & Tầng 3) */}
      <instancedMesh
        ref={tableTopsRef}
        args={[UNIT_BOX, LIB_READING_TOP, readingTables.length]}
        castShadow={castShad}
        receiveShadow={castShad}
      />
      <instancedMesh
        ref={tableLegsRef}
        args={[UNIT_BOX, LIB_LAMP_BRASS, readingTables.length * 2]}
        castShadow={castShad}
      />
      <instancedMesh
        ref={chairSeatsRef}
        args={[UNIT_BOX, LIB_CHAIR_FABRIC, readingTables.length * 4]}
        castShadow={castShad}
      />
      <instancedMesh
        ref={chairBacksRef}
        args={[UNIT_BOX, LIB_CHAIR_FABRIC, readingTables.length * 4]}
        castShadow={castShad}
      />
      <instancedMesh
        ref={lampStemsRef}
        args={[UNIT_CYL, LIB_LAMP_BRASS, totalLampCapacity]}
      />
      <instancedMesh
        ref={lampShadesRef}
        args={[LAMP_SHADE_GEO, LIB_LAMP_SHADE, totalLampCapacity]}
      />

      {/* B2. DÃY BÀN BAR GỖ & GHẾ ĐỌC SÁCH NGẮM CẢNH SÂN TRƯỜNG SÁT VÁCH KÍNH (Tầng 2 & Tầng 3) */}
      <instancedMesh
        ref={winCounterSegsRef}
        args={[UNIT_BOX, LIB_READING_TOP, windowSeats.length]}
        castShadow={castShad}
        receiveShadow={castShad}
      />
      <instancedMesh
        ref={winChairSeatsRef}
        args={[UNIT_BOX, LIB_LOUNGE_TEAL, windowSeats.length]}
        castShadow={castShad}
      />
      <instancedMesh
        ref={winChairBacksRef}
        args={[UNIT_BOX, LIB_LOUNGE_TEAL, windowSeats.length]}
        castShadow={castShad}
      />
      <instancedMesh
        ref={winChairStemsRef}
        args={[UNIT_CYL, LIB_LAMP_BRASS, windowSeats.length]}
      />

      {/* C. TẦNG 1: QUẦY TRỰC THỦ THƯ + NPC THỦ THƯ + 2 PHÒNG LAB + BIỂN CHỈ DẪN CẦU THANG */}
      <group position={[0, WORLD_PLINTH_H, 0]}>
        <group position={[1.6, 0, 0]}>
          <mesh position={[0, 0.56, 0]} material={LIB_DESK_WOOD} castShadow={castShad}>
            <cylinderGeometry args={[1.65, 1.65, 1.08, 18, 1, false, -Math.PI * 0.45, Math.PI * 0.9]} />
          </mesh>
          <mesh position={[1.69, 0.72, 0]} rotation={[0, Math.PI / 2, 0]} material={getSignMaterial(infoDeskTex)}>
            <planeGeometry args={[2.1, 0.46]} />
          </mesh>
          <mesh position={[0.35, 1.26, 0.25]} rotation={[0, -0.2, 0]} material={LIB_MONITOR}>
            <boxGeometry args={[0.05, 0.34, 0.48]} />
          </mesh>
          <mesh position={[0.42, 1.14, -0.4]} scale={[0.26, 0.09, 0.32]} geometry={UNIT_BOX} material={LIB_BOOK_PALETTE[0]} />
          <mesh position={[0.42, 1.21, -0.4]} scale={[0.24, 0.06, 0.28]} geometry={UNIT_BOX} material={LIB_BOOK_PALETTE[1]} />
        </group>

        <LibrarianNpc x={1.05} z={0} />

        {/* Biển hướng dẫn Lối lên Tầng Đọc 2 & 3 ngay miệng cầu thang rộng */}
        <mesh position={[(st.minX + st.midX) / 2, 2.95, st.maxZ + 0.06]} material={getSignMaterial(stairUpTex)}>
          <planeGeometry args={[1.65, 0.36]} />
        </mesh>

        {/* Lab 1 (Bắc) & Lab 2 (Nam) 3 dãy bàn máy tính gọn gàng */}
        {[-4.4, 4.4].map((lz, labIdx) => (
          <group key={`lab-${labIdx}`} position={[1.0, 0, lz]}>
            <mesh
              position={[1.8, 2.6, labIdx === 0 ? 1.1 : -1.1]}
              rotation={[0, labIdx === 0 ? 0 : Math.PI, 0]}
              material={getSignMaterial(labIdx === 0 ? lab1Tex : lab2Tex)}
            >
              <planeGeometry args={[2.4, 0.4]} />
            </mesh>
            {[-1.6, 0.2, 2.0].map((dx, di) => (
              <group key={`comp-row-${di}`} position={[dx, 0, 0]}>
                <mesh position={[0, 0.74, 0]} material={mats.stuccoWhite}>
                  <boxGeometry args={[1.36, 0.06, 0.68]} />
                </mesh>
                <mesh position={[0, 0.37, 0]} material={mats.metalDark}>
                  <boxGeometry args={[1.18, 0.74, 0.08]} />
                </mesh>
                {[-0.36, 0.36].map((mx, mi) => (
                  <mesh key={mi} position={[mx, 0.99, 0]} material={LIB_MONITOR}>
                    <boxGeometry args={[0.44, 0.32, 0.05]} />
                  </mesh>
                ))}
              </group>
            ))}
          </group>
        ))}
      </group>

      {/* D. PHÒNG NGƯỜI PHỤ TRÁCH & ĐỌC NHÓM (3.0m x 3.0m, TẦNG 1, 2, 3) */}
      {[0, 1, 2].map((fIdx) => (
        <group
          key={`mgr-furn-${fIdx}`}
          position={[mgr.cx, WORLD_PLINTH_H + fIdx * LIBRARY_C4_FLOOR_H, mgr.cz]}
        >
          {/* Biển tên phòng treo trên cửa rộng */}
          <mesh position={[mgr.width / 2 + 0.09, 2.85, 0]} rotation={[0, Math.PI / 2, 0]} material={getSignMaterial(managerTex)}>
            <planeGeometry args={[1.95, 0.36]} />
          </mesh>
          {/* Bàn làm việc cán bộ phụ trách + Màn hình máy tính */}
          <mesh position={[-0.7, 0.38, 0]} material={LIB_DESK_WOOD} castShadow={castShad}>
            <boxGeometry args={[0.76, 0.76, 1.4]} />
          </mesh>
          <mesh position={[-0.6, 0.96, -0.2]} rotation={[0, 0.15, 0]} material={LIB_MONITOR}>
            <boxGeometry args={[0.06, 0.34, 0.48]} />
          </mesh>
          {/* Ghế cán bộ & Ghế tiếp sinh viên */}
          <mesh position={[-1.18, 0.45, 0]} scale={[0.42, 0.06, 0.42]} geometry={UNIT_BOX} material={MAT_PANTS_DARK} />
          <mesh position={[-1.36, 0.74, 0]} scale={[0.06, 0.5, 0.4]} geometry={UNIT_BOX} material={MAT_PANTS_DARK} />
          <mesh position={[-0.08, 0.44, 0.3]} scale={[0.42, 0.06, 0.42]} geometry={UNIT_BOX} material={LIB_CHAIR_FABRIC} />
          <mesh position={[0.1, 0.68, 0.3]} scale={[0.06, 0.42, 0.4]} geometry={UNIT_BOX} material={LIB_CHAIR_FABRIC} />
          {/* Tủ hồ sơ & tài liệu tham khảo kê sát tường Bắc */}
          <mesh position={[-0.15, 1.05, -mgr.depth / 2 + 0.24]} material={LIB_SHELF_WOOD} castShadow={castShad}>
            <boxGeometry args={[1.8, 2.1, 0.38]} />
          </mesh>
        </group>
      ))}

      {/* E. ĐƯỜNG GỜ CHÂN BÀN BAR KÍNH TẦNG 2 & 3 */}
      {[1, 2].map((fIdx) => {
        const yF = WORLD_PLINTH_H + fIdx * LIBRARY_C4_FLOOR_H;
        return (
          <mesh
            key={`wbar-rail-${fIdx}`}
            position={[0, yF + 0.38, 0]}
            material={LIB_LAMP_BRASS}
          >
            <cylinderGeometry
              args={[R - 0.32, R - 0.32, 0.72, 24, 1, true, Math.PI * 0.18, Math.PI * 0.64]}
            />
          </mesh>
        );
      })}
    </group>
  );
}

export function WalkableLibraryC4({
  mats,
  lod,
  castShad,
  gamePhase,
  playerPosRef,
}: WalkableLibraryC4Props) {
  const isNear38m = useNearBuilding(LIBRARY_C4_CENTER, 38, gamePhase, playerPosRef);

  const cx = LIBRARY_C4_CENTER[0];
  const cz = LIBRARY_C4_CENTER[1];
  const R = LIBRARY_C4_RADIUS;
  const floorH = LIBRARY_C4_FLOOR_H;
  const wallH = 3 * floorH;
  const st = LIBRARY_C4_STAIR;
  const mgr = LIBRARY_C4_MANAGER_ROOM;

  const infoDeskTex = useMemo(
    () => getSignTexture('INFORMATION DESK', '#7c3f1d', '#ffffff', 'THƯ VIỆN TRUNG TÂM · NHÀ C4'),
    []
  );
  const lab1Tex = useMemo(
    () => getSignTexture('PHÒNG LAB 1 · TRA CỨU HỌC LIỆU', '#0284c7', '#ffffff'),
    []
  );
  const lab2Tex = useMemo(
    () => getSignTexture('PHÒNG LAB 2 · ĐA PHƯƠNG TIỆN', '#0284c7', '#ffffff'),
    []
  );
  const managerTex = useMemo(
    () => getSignTexture('PHÒNG PHỤ TRÁCH & ĐỌC NHÓM', '#0f766e', '#fef08a'),
    []
  );
  const stairUpTex = useMemo(
    () => getSignTexture('↑ LỐI LÊN TẦNG ĐỌC 2 & 3', '#1e3a8a', '#fef08a'),
    []
  );

  const upperSlabGeom = useMemo(() => {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, R - 0.12, 0, Math.PI * 2, false);
    // Cut wide 4.6m x 7.2m stairwell opening (shapeY = -z because rotateX(-PI/2) maps shapeY -> -worldZ)
    const hole = new THREE.Path();
    hole.moveTo(st.minX - 0.04, -(st.maxZ + 0.02));
    hole.lineTo(st.maxX + 0.04, -(st.maxZ + 0.02));
    hole.lineTo(st.maxX + 0.04, -(st.minZ - 0.04));
    hole.lineTo(st.minX - 0.04, -(st.minZ - 0.04));
    hole.closePath();
    shape.holes.push(hole);
    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: 0.14,
      bevelEnabled: false,
      curveSegments: 32,
    });
    geom.rotateX(-Math.PI / 2);
    return geom;
  }, [R, st.maxX, st.maxZ, st.minX, st.minZ]);

  useEffect(() => {
    return () => {
      upperSlabGeom.dispose();
    };
  }, [upperSlabGeom]);

  const showDetailed = lod !== 'low';
  const stairHalfH = floorH / 2;
  const stairRunLen = st.maxZ - st.turnZ; // 5.2m
  const stairSlopeAngle = Math.atan2(stairHalfH, stairRunLen);
  const stairHypot = Math.hypot(stairRunLen, stairHalfH);
  const laneWidth = (st.maxX - st.minX - 0.26) / 2; // ~2.17m per flight!
  const westLaneCx = (st.minX + st.midX - 0.11) / 2;
  const eastLaneCx = (st.midX + 0.11 + st.maxX) / 2;
  const rampMidZ = (st.turnZ + st.maxZ) / 2;
  const rootRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!rootRef.current) return;
    rootRef.current.visible = isCampusSphereVisible(cx, 6.5, cz, R + 3.8, 24);
  });

  return (
    <group ref={rootRef} name="walkable-library-c4" position={[cx, 0, cz]}>
      {/* Circular Plinth & Grand Open East Entry Step Apron */}
      <mesh position={[0, WORLD_PLINTH_H / 2, 0]} material={mats.concretePlinth} receiveShadow={castShad}>
        <cylinderGeometry args={[R + 0.65, R + 0.88, WORLD_PLINTH_H, 32]} />
      </mesh>
      <mesh position={[R + 0.55, WORLD_PLINTH_H * 0.35, 0]} material={mats.concretePlinth} receiveShadow={castShad}>
        <boxGeometry args={[1.5, WORLD_PLINTH_H * 0.7, 4.4]} />
      </mesh>

      {/* Open East Glass Double Doorway Header & Swung Open Doors (3.1m clear width) */}
      <mesh position={[R - 0.1, WORLD_PLINTH_H + floorH - 0.52, 0]} material={mats.stuccoWhite}>
        <boxGeometry args={[0.44, 1.04, 3.8]} />
      </mesh>
      {[-1.7, 1.7].map((dz, i) => (
        <mesh
          key={`door-${i}`}
          position={[R - 0.55, WORLD_PLINTH_H + 1.45, dz]}
          rotation={[0, i === 0 ? 0.34 : -0.34, 0]}
          material={LIB_CURVED_GLASS}
        >
          <boxGeometry args={[0.95, 2.9, 0.08]} />
        </mesh>
      ))}

      {/* Translucent Curved Curtain Wall Cylinder (with wide open East entrance cutout on Ground Floor) */}
      <mesh position={[0, WORLD_PLINTH_H + floorH / 2, 0]} material={LIB_CURVED_GLASS}>
        <cylinderGeometry
          args={[R, R, floorH, 32, 1, true, Math.PI / 2 + 0.23, Math.PI * 2 - 0.46]}
        />
      </mesh>
      <mesh
        position={[0, WORLD_PLINTH_H + floorH + floorH, 0]}
        material={LIB_CURVED_GLASS}
      >
        <cylinderGeometry args={[R, R, floorH * 2, 32, 1, true]} />
      </mesh>

      {/* White Horizontal Floor Spandrel Rings */}
      {[floorH, floorH * 2, floorH * 3].map((ry, idx) => (
        <mesh key={`ring-${idx}`} position={[0, WORLD_PLINTH_H + ry, 0]} material={mats.stuccoWhite}>
          <cylinderGeometry args={[R + 0.2, R + 0.2, 0.32, 32, 1, true]} />
        </mesh>
      ))}

      {/* Royal-Blue Accent Wing Wall on South-West / South flank (keeps East panoramic view 100% open!) */}
      <mesh position={[0, WORLD_PLINTH_H + wallH / 2, 0]} material={mats.royalBlue}>
        <cylinderGeometry
          args={[R + 0.17, R + 0.17, wallH - 0.15, 16, 1, true, -0.65, 0.72]}
        />
      </mesh>

      {/* Radial Vertical White Structural Mullion Fins around Curtain Facade */}
      {showDetailed &&
        Array.from({ length: 14 }).map((_, fIdx) => {
          const ang = (fIdx / 14) * Math.PI * 2;
          if (Math.sin(ang) > 0.94 && Math.abs(Math.cos(ang)) < 0.28) return null;
          const rx = Math.sin(ang) * (R + 0.15);
          const rz = Math.cos(ang) * (R + 0.15);
          return (
            <mesh
              key={`fin-${fIdx}`}
              position={[rx, WORLD_PLINTH_H + wallH / 2, rz]}
              rotation={[0, ang, 0]}
              material={mats.stuccoWhite}
              castShadow={castShad}
            >
              <boxGeometry args={[0.3, wallH + 0.22, 0.46]} />
            </mesh>
          );
        })}

      {/* 3 Spacious Walkable Floor Slabs (4.5m floor-to-floor!), Columns, Enlarged Manager Room & Wide Smooth Staircase */}
      {[0, 1, 2].map((fIdx) => {
        const yF = WORLD_PLINTH_H + fIdx * floorH;
        const cheekLen = (mgr.depth - mgr.doorHalfZ * 2) / 2;

        return (
          <group key={`lib-fl-${fIdx}`} position={[0, yF, 0]}>
            {fIdx === 0 ? (
              <mesh position={[0, -0.07, 0]} material={LIB_TILE_FLOOR} receiveShadow={castShad}>
                <cylinderGeometry args={[R - 0.12, R - 0.12, 0.14, 32]} />
              </mesh>
            ) : (
              <mesh
                position={[0, -0.14, 0]}
                geometry={upperSlabGeom}
                material={LIB_TILE_FLOOR}
                receiveShadow={castShad}
              />
            )}

            {/* Tall Airy White Interior Support Columns */}
            {showDetailed &&
              LIBRARY_C4_COLUMNS.map(([px, pz], pIdx) => (
                <mesh key={`col-${pIdx}`} position={[px, floorH / 2 - 0.07, pz]} material={mats.stuccoWhite}>
                  <cylinderGeometry args={[0.28, 0.28, floorH - 0.14, 14]} />
                </mesh>
              ))}

            {/* Spacious 4.0m x 4.0m x 3.7m Manager & Group Study Room (with upper glass band & wide 2.2m East doorway) */}
            <group position={[mgr.cx, 0, mgr.cz]}>
              {/* Lower wainscot walls (1.05m) + Upper glass windows + Top header */}
              <mesh position={[-mgr.width / 2, mgr.wallH / 2, 0]} material={LIB_ACCENT_BLUE}>
                <boxGeometry args={[0.14, mgr.wallH, mgr.depth]} />
              </mesh>
              <mesh position={[0, 0.55, -mgr.depth / 2]} material={LIB_ACCENT_BLUE}>
                <boxGeometry args={[mgr.width, 1.1, 0.14]} />
              </mesh>
              <mesh position={[0, 1.95, -mgr.depth / 2]} material={LIB_PARTITION_GLASS}>
                <boxGeometry args={[mgr.width - 0.2, 1.7, 0.08]} />
              </mesh>
              <mesh position={[0, 3.05, -mgr.depth / 2]} material={mats.stuccoWhite}>
                <boxGeometry args={[mgr.width, 0.5, 0.15]} />
              </mesh>

              <mesh position={[0, 0.55, mgr.depth / 2]} material={LIB_ACCENT_BLUE}>
                <boxGeometry args={[mgr.width, 1.1, 0.14]} />
              </mesh>
              <mesh position={[0, 1.95, mgr.depth / 2]} material={LIB_PARTITION_GLASS}>
                <boxGeometry args={[mgr.width - 0.2, 1.7, 0.08]} />
              </mesh>
              <mesh position={[0, 3.05, mgr.depth / 2]} material={mats.stuccoWhite}>
                <boxGeometry args={[mgr.width, 0.5, 0.15]} />
              </mesh>

              {/* East doorway cheeks */}
              {[-1, 1].map((side) => (
                <group
                  key={`mgr-cheek-${side}`}
                  position={[mgr.width / 2, 0, side * (mgr.doorHalfZ + cheekLen / 2)]}
                >
                  <mesh position={[0, 0.55, 0]} material={LIB_ACCENT_BLUE}>
                    <boxGeometry args={[0.14, 1.1, cheekLen]} />
                  </mesh>
                  <mesh position={[0, 1.95, 0]} material={LIB_PARTITION_GLASS}>
                    <boxGeometry args={[0.08, 1.7, cheekLen - 0.08]} />
                  </mesh>
                  <mesh position={[0, 3.05, 0]} material={mats.stuccoWhite}>
                    <boxGeometry args={[0.15, 0.5, cheekLen]} />
                  </mesh>
                </group>
              ))}
              <mesh position={[mgr.width / 2, 2.95, 0]} material={mats.stuccoWhite}>
                <boxGeometry args={[0.15, 0.7, mgr.doorHalfZ * 2]} />
              </mesh>
            </group>

            {/* Stairwell Perimeter Glass & Steel Balustrades (on Floors 1, 2, 3) */}
            <group name={`c4-stair-rails-${fIdx}`}>
              {/* West, North, East safety rails */}
              <mesh
                position={[st.minX - 0.08, 0.52, (st.minZ + st.maxZ) / 2]}
                material={LIB_PARTITION_GLASS}
              >
                <boxGeometry args={[0.06, 1.04, st.maxZ - st.minZ]} />
              </mesh>
              <mesh
                position={[st.minX - 0.08, 1.05, (st.minZ + st.maxZ) / 2]}
                material={LIB_RAIL_STEEL}
              >
                <boxGeometry args={[0.1, 0.06, st.maxZ - st.minZ + 0.1]} />
              </mesh>

              <mesh
                position={[(st.minX + st.maxX) / 2, 0.52, st.minZ - 0.08]}
                material={LIB_PARTITION_GLASS}
              >
                <boxGeometry args={[st.maxX - st.minX + 0.16, 1.04, 0.06]} />
              </mesh>
              <mesh
                position={[(st.minX + st.maxX) / 2, 1.05, st.minZ - 0.08]}
                material={LIB_RAIL_STEEL}
              >
                <boxGeometry args={[st.maxX - st.minX + 0.22, 0.06, 0.1]} />
              </mesh>

              <mesh
                position={[st.maxX + 0.08, 0.52, (st.minZ + st.maxZ) / 2]}
                material={LIB_PARTITION_GLASS}
              >
                <boxGeometry args={[0.06, 1.04, st.maxZ - st.minZ]} />
              </mesh>
              <mesh
                position={[st.maxX + 0.08, 1.05, (st.minZ + st.maxZ) / 2]}
                material={LIB_RAIL_STEEL}
              >
                <boxGeometry args={[0.1, 0.06, st.maxZ - st.minZ + 0.1]} />
              </mesh>

              {/* Floor 1 under-stair East mouth closure panel */}
              {fIdx === 0 && (
                <mesh
                  position={[(st.midX + st.maxX) / 2, 0.65, st.maxZ]}
                  material={LIB_DESK_WOOD}
                >
                  <boxGeometry args={[st.maxX - st.midX + 0.1, 1.3, 0.12]} />
                </mesh>
              )}

              {/* Floor 3 West drop-off safety balustrade */}
              {fIdx === 2 && (
                <group position={[(st.minX + st.midX) / 2, 0, st.maxZ]}>
                  <mesh position={[0, 0.52, 0]} material={LIB_PARTITION_GLASS}>
                    <boxGeometry args={[st.midX - st.minX + 0.12, 1.04, 0.06]} />
                  </mesh>
                  <mesh position={[0, 1.05, 0]} material={LIB_RAIL_STEEL}>
                    <boxGeometry args={[st.midX - st.minX + 0.16, 0.06, 0.1]} />
                  </mesh>
                </group>
              )}
            </group>

            {/* Grand Wide Switchback Staircase Flights (4.6m total width -> 2.17m per lane, 14 shallow steps + continuous ramp stringers!) */}
            {fIdx < 2 && (
              <group name={`c4-stair-flight-${fIdx}`}>
                {/* Spacious 4.6m x 2.0m Turn Landing */}
                <mesh
                  position={[(st.minX + st.maxX) / 2, stairHalfH - 0.09, (st.minZ + st.turnZ) / 2]}
                  material={LIB_TILE_FLOOR}
                  receiveShadow={castShad}
                >
                  <boxGeometry args={[st.maxX - st.minX, 0.18, st.turnZ - st.minZ]} />
                </mesh>

                {/* Continuous Structural Ramp Stringers under both flights */}
                <mesh
                  position={[westLaneCx, stairHalfH / 2 - 0.12, rampMidZ]}
                  rotation={[stairSlopeAngle, 0, 0]}
                  material={mats.stuccoWhite}
                >
                  <boxGeometry args={[laneWidth, 0.16, stairHypot]} />
                </mesh>
                <mesh
                  position={[eastLaneCx, stairHalfH + stairHalfH / 2 - 0.12, rampMidZ]}
                  rotation={[-stairSlopeAngle, 0, 0]}
                  material={mats.stuccoWhite}
                >
                  <boxGeometry args={[laneWidth, 0.16, stairHypot]} />
                </mesh>

                {/* Sloped Center Balustrade & Handrails dividing West UP and East UP/DOWN lanes */}
                <mesh
                  position={[st.midX, stairHalfH / 2 + 0.45, rampMidZ]}
                  rotation={[stairSlopeAngle, 0, 0]}
                  material={LIB_RAIL_STEEL}
                >
                  <boxGeometry args={[0.14, 0.92, stairHypot]} />
                </mesh>
                <mesh
                  position={[st.midX, stairHalfH + stairHalfH / 2 + 0.45, rampMidZ]}
                  rotation={[-stairSlopeAngle, 0, 0]}
                  material={LIB_RAIL_STEEL}
                >
                  <boxGeometry args={[0.14, 0.92, stairHypot]} />
                </mesh>

                {/* 14 Shallow Architectural Oak-Topped Steps per Half-Flight (~16cm riser!) */}
                {Array.from({ length: 14 }).map((_, sIdx) => {
                  const t1 = (sIdx + 0.5) / 14;
                  const stepZ1 = st.maxZ - t1 * stairRunLen;
                  const stepY1 = (sIdx + 1) * (stairHalfH / 14) - 0.07;
                  const stepZ2 = st.turnZ + t1 * stairRunLen;
                  const stepY2 = stairHalfH + (sIdx + 1) * (stairHalfH / 14) - 0.07;
                  const treadDepth = stairRunLen / 14 + 0.03;

                  return (
                    <group key={`c4step-${sIdx}`}>
                      <mesh position={[westLaneCx, stepY1, stepZ1]} material={LIB_READING_TOP}>
                        <boxGeometry args={[laneWidth, 0.14, treadDepth]} />
                      </mesh>
                      <mesh position={[eastLaneCx, stepY2, stepZ2]} material={LIB_READING_TOP}>
                        <boxGeometry args={[laneWidth, 0.14, treadDepth]} />
                      </mesh>
                    </group>
                  );
                })}
              </group>
            )}
          </group>
        );
      })}

      {/* Interior Furniture, Panoramic Sightseeing Seats & Librarian NPC */}
      {isNear38m && (
        <LibraryFurnishedInterior
          R={R}
          mats={mats}
          castShad={castShad}
          infoDeskTex={infoDeskTex}
          lab1Tex={lab1Tex}
          lab2Tex={lab2Tex}
          managerTex={managerTex}
          stairUpTex={stairUpTex}
        />
      )}

      {/* Roof & Radial White Structural Roof Ribs + Octagonal Cupola Lantern */}
      <mesh
        position={[0, WORLD_PLINTH_H + wallH + 1.0, 0]}
        material={mats.roofRedTile}
        castShadow={castShad}
      >
        <coneGeometry args={[R + 0.85, 2.05, 28]} />
      </mesh>
      {showDetailed &&
        Array.from({ length: 12 }).map((_, rIdx) => {
          const ang = (rIdx / 12) * Math.PI * 2;
          return (
            <mesh
              key={`roof-rib-${rIdx}`}
              position={[
                Math.sin(ang) * (R * 0.52),
                WORLD_PLINTH_H + wallH + 0.98,
                Math.cos(ang) * (R * 0.52),
              ]}
              rotation={[0.21, ang, 0]}
              material={mats.stuccoWhite}
            >
              <boxGeometry args={[0.22, 0.22, R + 0.7]} />
            </mesh>
          );
        })}
      <group position={[-0.9, WORLD_PLINTH_H + wallH + 1.4, -0.8]}>
        <mesh position={[0, 0.82, 0]} material={mats.stuccoWhite} castShadow={castShad}>
          <cylinderGeometry args={[2.02, 2.2, 1.65, 8]} />
        </mesh>
        <mesh position={[0, 0.82, 0]} material={LIB_CURVED_GLASS}>
          <cylinderGeometry args={[2.08, 2.08, 0.95, 8]} />
        </mesh>
        <mesh position={[0, 2.35, 0]} material={mats.roofRedTile} castShadow={castShad}>
          <coneGeometry args={[2.65, 1.4, 8]} />
        </mesh>
      </group>

      {/* Building Signage Plaques */}
      <BuildingSign
        code="C4"
        sublabel="THƯ VIỆN"
        position={[R + 0.38, 4.75, 0]}
        rotationY={Math.PI / 2}
      />
      <BuildingSign
        code="C4"
        sublabel="THƯ VIỆN"
        position={[-R - 0.38, 5.1, 0]}
        rotationY={-Math.PI / 2}
      />
    </group>
  );
}
