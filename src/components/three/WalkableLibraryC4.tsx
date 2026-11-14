import { MutableRefObject, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  LIBRARY_C4_CENTER,
  LIBRARY_C4_RADIUS,
  WORLD_FLOOR_H,
  WORLD_PLINTH_H,
} from '../../data/inWorldBuildings';
import { GamePhase } from '../../types/campus';
import { CampusMaterialPalette } from '../../utils/materials';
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
  color: '#1b6572',
  roughness: 0.1,
  metalness: 0.14,
  transparent: true,
  opacity: 0.36,
  depthWrite: false,
  clearcoat: 0.85,
  side: THREE.DoubleSide,
});

const LIB_TILE_FLOOR = new THREE.MeshStandardMaterial({
  color: '#ece9e1',
  roughness: 0.56,
  metalness: 0.04,
});

const LIB_DESK_WOOD = new THREE.MeshStandardMaterial({
  color: '#8f4f28',
  roughness: 0.58,
});

const LIB_READING_TOP = new THREE.MeshStandardMaterial({
  color: '#d9b07e',
  roughness: 0.52,
  metalness: 0.03,
});

const LIB_ACCENT_BLUE = new THREE.MeshStandardMaterial({
  color: '#0284c7',
  roughness: 0.62,
});

const LIB_SHELF_WOOD = new THREE.MeshStandardMaterial({
  color: '#8c552b',
  roughness: 0.66,
});

const LIB_CHAIR_FABRIC = new THREE.MeshStandardMaterial({
  color: '#1e40af',
  roughness: 0.78,
});

const LIB_LAMP_BRASS = new THREE.MeshStandardMaterial({
  color: '#475569',
  roughness: 0.38,
  metalness: 0.65,
});

const LIB_LAMP_SHADE = new THREE.MeshStandardMaterial({
  color: '#fef3c7',
  emissive: '#fde68a',
  emissiveIntensity: 0.78,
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

interface CurvedShelfSlot {
  x: number;
  y: number;
  z: number;
  yaw: number;
  floorIdx: number;
  slotIdx: number;
}

interface ReadingTableSpec {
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
      {/* Swivel Office Chair */}
      <mesh position={[0, 0.21, -0.06]} scale={[0.08, 0.42, 0.08]} geometry={UNIT_CYL} material={LIB_LAMP_BRASS} />
      <mesh position={[0, 0.42, -0.04]} scale={[0.42, 0.05, 0.42]} geometry={UNIT_BOX} material={MAT_PANTS_DARK} />
      <mesh position={[0, 0.72, -0.24]} scale={[0.38, 0.48, 0.05]} geometry={UNIT_BOX} material={MAT_PANTS_DARK} />

      {/* Seated Thighs & Lower Legs */}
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

      {/* Upper Body: Navy Blazer over White Blouse + Arms typing/sorting */}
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

        {/* Head + Hair Bun */}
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
}: {
  R: number;
  mats: CampusMaterialPalette;
  castShad: boolean;
  infoDeskTex: THREE.CanvasTexture;
  lab1Tex: THREE.CanvasTexture;
  lab2Tex: THREE.CanvasTexture;
  managerTex: THREE.CanvasTexture;
}) {
  // 1. Compute Curved Perimeter Bookshelf Slots across Floors 1, 2 & 3
  const shelfSlots = useMemo<CurvedShelfSlot[]>(() => {
    const slots: CurvedShelfSlot[] = [];
    const shelfR = R - 0.82; // 7.33m inner circular arc
    const totalPerFloor = 18;

    for (let fIdx = 0; fIdx < 3; fIdx++) {
      const yF = WORLD_PLINTH_H + fIdx * WORLD_FLOOR_H;
      for (let i = 0; i < totalPerFloor; i++) {
        const ang = (i / totalPerFloor) * Math.PI * 2;
        const rx = Math.sin(ang) * shelfR;
        const rz = Math.cos(ang) * shelfR;

        // Skip Ground Floor East Doorway (+X, z near 0)
        if (fIdx === 0 && rx > 5.0 && Math.abs(rz) < 2.8) continue;
        // Skip Manager Office on West-South bay (all floors)
        if (rx < -2.3 && rz > 0.6 && rz < 5.9) continue;
        // Skip Switchback Stairwell bay on West-North side (all floors)
        if (rx < -1.8 && rz > -5.4 && rz < 1.5) continue;

        slots.push({ x: rx, y: yF, z: rz, yaw: ang, floorIdx: fIdx, slotIdx: i });
      }
    }
    return slots;
  }, [R]);

  // 2. Central Reading Tables with Desk Lamps & 4 Chairs each on Reading Floors 2 & 3
  const readingTables = useMemo<ReadingTableSpec[]>(() => {
    const tables: ReadingTableSpec[] = [];
    [1, 2].forEach((fIdx) => {
      const yF = WORLD_PLINTH_H + fIdx * WORLD_FLOOR_H;
      // 4 spacious reading tables in central-east reading hall, clear of columns & stairwell
      tables.push({ x: 0.1, y: yF, z: 0.0, length: 2.3, width: 1.12, rotY: Math.PI / 2 });
      tables.push({ x: 3.8, y: yF, z: 0.0, length: 2.3, width: 1.12, rotY: Math.PI / 2 });
      tables.push({ x: 2.5, y: yF, z: -4.2, length: 2.1, width: 1.06, rotY: 0 });
      tables.push({ x: 2.5, y: yF, z: 4.2, length: 2.1, width: 1.06, rotY: 0 });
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

  // InstancedMesh refs for Reading Tables, Chairs & Desk Lamps
  const tableTopsRef = useRef<THREE.InstancedMesh>(null);
  const tableLegsRef = useRef<THREE.InstancedMesh>(null);
  const chairSeatsRef = useRef<THREE.InstancedMesh>(null);
  const chairBacksRef = useRef<THREE.InstancedMesh>(null);
  const lampShadesRef = useRef<THREE.InstancedMesh>(null);
  const lampStemsRef = useRef<THREE.InstancedMesh>(null);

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

      // Backboard (local z = +0.18 facing outward toward curved wall)
      _dummy.position.set(slot.x + sinY * 0.18, slot.y + 1.02, slot.z + cosY * 0.18);
      _dummy.rotation.set(0, slot.yaw, 0);
      _dummy.scale.set(1.66, 2.04, 0.06);
      _dummy.updateMatrix();
      shelfBacksRef.current!.setMatrixAt(si, _dummy.matrix);

      // 4 Horizontal shelves + left/right side cheeks packed into shelfBoardsRef (si * 6 + k)
      [0.12, 0.68, 1.24, 1.82].forEach((sy, bi) => {
        _dummy.position.set(slot.x, slot.y + sy, slot.z);
        _dummy.rotation.set(0, slot.yaw, 0);
        _dummy.scale.set(1.64, 0.045, 0.4);
        _dummy.updateMatrix();
        shelfBoardsRef.current!.setMatrixAt(si * 6 + bi, _dummy.matrix);
      });
      [-0.79, 0.79].forEach((sx, sideIdx) => {
        _dummy.position.set(slot.x + cosY * sx, slot.y + 1.02, slot.z - sinY * sx);
        _dummy.rotation.set(0, slot.yaw, 0);
        _dummy.scale.set(0.05, 2.04, 0.42);
        _dummy.updateMatrix();
        shelfBoardsRef.current!.setMatrixAt(si * 6 + 4 + sideIdx, _dummy.matrix);
      });

      // Multi-color book spine clusters on 3 shelf levels (pointing inward at local z = -0.02)
      [0.36, 0.92, 1.48].forEach((by, rowLevel) => {
        [-0.36, 0.36].forEach((bx, halfIdx) => {
          const paletteIdx = (slot.slotIdx + slot.floorIdx + rowLevel + halfIdx) % 4;
          const bRef = bookRefs[paletteIdx];
          const bIdx = counts[paletteIdx]++;
          _dummy.position.set(
            slot.x + cosY * bx - sinY * 0.02,
            slot.y + by,
            slot.z - sinY * bx - cosY * 0.02
          );
          _dummy.rotation.set(0, slot.yaw, 0);
          _dummy.scale.set(0.62, 0.34, 0.24);
          _dummy.updateMatrix();
          bRef.setMatrixAt(bIdx, _dummy.matrix);
        });
      });
    });

    shelfBacksRef.current.instanceMatrix.needsUpdate = true;
    shelfBoardsRef.current.instanceMatrix.needsUpdate = true;
    shelfBacksRef.current.computeBoundingSphere();
    shelfBoardsRef.current.computeBoundingSphere();

    bookRefs.forEach((bRef, idx) => {
      bRef.count = counts[idx];
      bRef.instanceMatrix.needsUpdate = true;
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
      !lampStemsRef.current
    ) {
      return;
    }

    readingTables.forEach((tbl, ti) => {
      const cosR = Math.cos(tbl.rotY);
      const sinR = Math.sin(tbl.rotY);

      // 1. Large Reading Tabletop
      _dummy.position.set(tbl.x, tbl.y + 0.74, tbl.z);
      _dummy.rotation.set(0, tbl.rotY, 0);
      _dummy.scale.set(tbl.length, 0.06, tbl.width);
      _dummy.updateMatrix();
      tableTopsRef.current!.setMatrixAt(ti, _dummy.matrix);

      // 2. Steel Support Legs (2 end frames)
      [-tbl.length * 0.41, tbl.length * 0.41].forEach((lx, li) => {
        _dummy.position.set(tbl.x + cosR * lx, tbl.y + 0.36, tbl.z - sinR * lx);
        _dummy.rotation.set(0, tbl.rotY, 0);
        _dummy.scale.set(0.06, 0.72, tbl.width * 0.84);
        _dummy.updateMatrix();
        tableLegsRef.current!.setMatrixAt(ti * 2 + li, _dummy.matrix);
      });

      // 3. 2 Glowing Desk Lamps on Table Centerline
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

      // 4. 4 Reading Chairs around each table (2 per long side)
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
          _dummy.scale.set(0.42, 0.045, 0.42);
          _dummy.updateMatrix();
          chairSeatsRef.current!.setMatrixAt(ti * 4 + cOffset, _dummy.matrix);

          _dummy.position.set(bx, tbl.y + 0.68, bz);
          _dummy.rotation.set(0, chairYaw, 0);
          _dummy.scale.set(0.4, 0.42, 0.045);
          _dummy.updateMatrix();
          chairBacksRef.current!.setMatrixAt(ti * 4 + cOffset, _dummy.matrix);

          cOffset++;
        });
      });
    });

    tableTopsRef.current.instanceMatrix.needsUpdate = true;
    tableLegsRef.current.instanceMatrix.needsUpdate = true;
    chairSeatsRef.current.instanceMatrix.needsUpdate = true;
    chairBacksRef.current.instanceMatrix.needsUpdate = true;
    lampShadesRef.current.instanceMatrix.needsUpdate = true;
    lampStemsRef.current.instanceMatrix.needsUpdate = true;
    tableTopsRef.current.computeBoundingSphere();
    tableLegsRef.current.computeBoundingSphere();
    chairSeatsRef.current.computeBoundingSphere();
    chairBacksRef.current.computeBoundingSphere();
    lampShadesRef.current.computeBoundingSphere();
    lampStemsRef.current.computeBoundingSphere();
  }, [readingTables]);

  const maxBookInstances = shelfSlots.length * 6;

  return (
    <group name="library-c4-interior-30m">
      {/* A. KỆ SÁCH XẾP VÒNG CUNG THEO TƯỜNG TRÒN (InstancedMesh trên cả 3 tầng) */}
      <instancedMesh
        ref={shelfBacksRef}
        args={[UNIT_BOX, LIB_SHELF_WOOD, shelfSlots.length]}
        castShadow={castShad}
        receiveShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={shelfBoardsRef}
        args={[UNIT_BOX, LIB_SHELF_WOOD, shelfSlots.length * 6]}
        castShadow={castShad}
        receiveShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={bookRowsRef0}
        args={[UNIT_BOX, LIB_BOOK_PALETTE[0], maxBookInstances]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={bookRowsRef1}
        args={[UNIT_BOX, LIB_BOOK_PALETTE[1], maxBookInstances]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={bookRowsRef2}
        args={[UNIT_BOX, LIB_BOOK_PALETTE[2], maxBookInstances]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={bookRowsRef3}
        args={[UNIT_BOX, LIB_BOOK_PALETTE[3], maxBookInstances]}
        frustumCulled={false}
      />

      {/* B. CÁC BÀN ĐỌC SÁCH LỚN Ở GIỮA CÓ ĐÈN BÀN VÀ GHẾ NGỒI (Tầng 2 & Tầng 3) */}
      <instancedMesh
        ref={tableTopsRef}
        args={[UNIT_BOX, LIB_READING_TOP, readingTables.length]}
        castShadow={castShad}
        receiveShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={tableLegsRef}
        args={[UNIT_BOX, LIB_LAMP_BRASS, readingTables.length * 2]}
        castShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={chairSeatsRef}
        args={[UNIT_BOX, LIB_CHAIR_FABRIC, readingTables.length * 4]}
        castShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={chairBacksRef}
        args={[UNIT_BOX, LIB_CHAIR_FABRIC, readingTables.length * 4]}
        castShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={lampStemsRef}
        args={[UNIT_CYL, LIB_LAMP_BRASS, readingTables.length * 2]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={lampShadesRef}
        args={[LAMP_SHADE_GEO, LIB_LAMP_SHADE, readingTables.length * 2]}
        frustumCulled={false}
      />

      {/* C. TẦNG 1: QUẦY TRỰC THỦ THƯ + NPC THỦ THƯ + PHÒNG LAB 1 & 2 */}
      <group position={[0, WORLD_PLINTH_H, 0]}>
        {/* Curving Information Desk + Librarian NPC + Desk Monitor */}
        <group position={[1.4, 0, 0]}>
          <mesh position={[0, 0.56, 0]} material={LIB_DESK_WOOD} castShadow={castShad}>
            <cylinderGeometry args={[2.1, 2.1, 1.05, 16, 1, false, -Math.PI * 0.45, Math.PI * 0.9]} />
          </mesh>
          <mesh position={[2.14, 0.7, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[2.6, 0.55]} />
            <meshStandardMaterial map={infoDeskTex} roughness={0.42} />
          </mesh>
          {/* Librarian Desk Computer & Stack of Returned Books on Countertop */}
          <mesh position={[0.45, 1.24, 0.28]} rotation={[0, -0.2, 0]} material={LIB_MONITOR}>
            <boxGeometry args={[0.05, 0.34, 0.48]} />
          </mesh>
          <mesh position={[0.52, 1.12, -0.45]} scale={[0.26, 0.09, 0.34]} geometry={UNIT_BOX} material={LIB_BOOK_PALETTE[0]} />
          <mesh position={[0.52, 1.19, -0.45]} scale={[0.24, 0.06, 0.3]} geometry={UNIT_BOX} material={LIB_BOOK_PALETTE[1]} />
        </group>

        {/* 1 NPC THỦ THƯ NGỒI Ở QUẦY TRỰC (tại tâm x = 0.85, quay mặt ra cửa +X) */}
        <LibrarianNpc x={0.85} z={0} />

        {/* Lab 1 (North) & Lab 2 (South) with Computer Desks */}
        {[-4.3, 4.3].map((lz, labIdx) => (
          <group key={`lab-${labIdx}`} position={[0.4, 0, lz]}>
            <mesh
              position={[2.4, 2.35, labIdx === 0 ? 1.2 : -1.2]}
              rotation={[0, labIdx === 0 ? 0 : Math.PI, 0]}
            >
              <planeGeometry args={[2.6, 0.42]} />
              <meshStandardMaterial map={labIdx === 0 ? lab1Tex : lab2Tex} roughness={0.45} />
            </mesh>
            {[-1.6, 0.8].map((dx, di) => (
              <group key={`comp-row-${di}`} position={[dx, 0, 0]}>
                <mesh position={[0, 0.72, 0]} material={mats.stuccoWhite}>
                  <boxGeometry args={[1.65, 0.06, 0.72]} />
                </mesh>
                <mesh position={[0, 0.36, 0]} material={mats.metalDark}>
                  <boxGeometry args={[1.4, 0.72, 0.08]} />
                </mesh>
                {[-0.45, 0.45].map((mx, mi) => (
                  <mesh key={mi} position={[mx, 0.96, 0]} material={LIB_MONITOR}>
                    <boxGeometry args={[0.48, 0.34, 0.05]} />
                  </mesh>
                ))}
              </group>
            ))}
          </group>
        ))}
      </group>

      {/* D. PHÒNG NGƯỜI PHỤ TRÁCH (TẦNG 1, 2, 3) */}
      {[0, 1, 2].map((fIdx) => (
        <group key={`mgr-furn-${fIdx}`} position={[-5.2, WORLD_PLINTH_H + fIdx * WORLD_FLOOR_H, 2.8]}>
          <mesh position={[1.15, 2.35, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[2.1, 0.36]} />
            <meshStandardMaterial map={managerTex} roughness={0.45} />
          </mesh>
          <mesh position={[-0.2, 0.4, 0]} material={LIB_DESK_WOOD}>
            <boxGeometry args={[0.85, 0.72, 1.35]} />
          </mesh>
        </group>
      ))}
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
  const isNear30m = useNearBuilding(LIBRARY_C4_CENTER, 30, gamePhase, playerPosRef);

  const cx = LIBRARY_C4_CENTER[0];
  const cz = LIBRARY_C4_CENTER[1];
  const R = LIBRARY_C4_RADIUS;
  const wallH = 3 * WORLD_FLOOR_H;

  const infoDeskTex = useMemo(
    () => getSignTexture('INFORMATION DESK', '#7c3f1d', '#ffffff', 'LIBRARY · NHÀ C4'),
    []
  );
  const lab1Tex = useMemo(
    () => getSignTexture('PHÒNG LAB 1 · TRA CỨU', '#0284c7', '#ffffff'),
    []
  );
  const lab2Tex = useMemo(
    () => getSignTexture('PHÒNG LAB 2 · ĐA PHƯƠNG TIỆN', '#0284c7', '#ffffff'),
    []
  );
  const managerTex = useMemo(
    () => getSignTexture('PHÒNG NGƯỜI PHỤ TRÁCH', '#0f766e', '#fef08a'),
    []
  );

  const upperSlabGeom = useMemo(() => {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, R - 0.12, 0, Math.PI * 2, false);
    // Cut stairwell opening (world/local x in [-5.22, -2.38], z in [-3.72, 1.02]; shapeY = -z)
    const hole = new THREE.Path();
    hole.moveTo(-5.22, -1.02);
    hole.lineTo(-2.38, -1.02);
    hole.lineTo(-2.38, 3.72);
    hole.lineTo(-5.22, 3.72);
    hole.closePath();
    shape.holes.push(hole);
    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: 0.12,
      bevelEnabled: false,
      curveSegments: 26,
    });
    geom.rotateX(-Math.PI / 2);
    return geom;
  }, [R]);

  useEffect(() => {
    return () => {
      upperSlabGeom.dispose();
    };
  }, [upperSlabGeom]);

  const showDetailed = lod !== 'low';

  return (
    <group name="walkable-library-c4" position={[cx, 0, cz]}>
      {/* Circular Plinth & Open East Entry Step Apron */}
      <mesh position={[0, WORLD_PLINTH_H / 2, 0]} material={mats.concretePlinth} receiveShadow={castShad}>
        <cylinderGeometry args={[R + 0.55, R + 0.75, WORLD_PLINTH_H, 28]} />
      </mesh>
      <mesh position={[R + 0.45, WORLD_PLINTH_H * 0.35, 0]} material={mats.concretePlinth} receiveShadow={castShad}>
        <boxGeometry args={[1.3, WORLD_PLINTH_H * 0.7, 3.6]} />
      </mesh>

      {/* Open East Glass Double Doorway Header & Swung Open Doors */}
      <mesh position={[R - 0.1, WORLD_PLINTH_H + WORLD_FLOOR_H - 0.45, 0]} material={mats.stuccoWhite}>
        <boxGeometry args={[0.45, 0.9, 3.3]} />
      </mesh>
      {[-1.58, 1.58].map((dz, i) => (
        <mesh
          key={`door-${i}`}
          position={[R - 0.55, WORLD_PLINTH_H + 1.28, dz]}
          rotation={[0, i === 0 ? 0.32 : -0.32, 0]}
          material={LIB_CURVED_GLASS}
        >
          <boxGeometry args={[0.92, 2.56, 0.08]} />
        </mesh>
      ))}

      {/* Translucent Curved Curtain Wall Cylinder (with open East entrance cutout) */}
      <mesh position={[0, WORLD_PLINTH_H + WORLD_FLOOR_H / 2, 0]} material={LIB_CURVED_GLASS}>
        <cylinderGeometry
          args={[R, R, WORLD_FLOOR_H, 28, 1, true, Math.PI / 2 + 0.22, Math.PI * 2 - 0.44]}
        />
      </mesh>
      <mesh
        position={[0, WORLD_PLINTH_H + WORLD_FLOOR_H + WORLD_FLOOR_H, 0]}
        material={LIB_CURVED_GLASS}
      >
        <cylinderGeometry args={[R, R, WORLD_FLOOR_H * 2, 28, 1, true]} />
      </mesh>

      {/* White Horizontal Floor Rings */}
      {[WORLD_FLOOR_H, WORLD_FLOOR_H * 2, WORLD_FLOOR_H * 3].map((ry, idx) => (
        <mesh key={`ring-${idx}`} position={[0, WORLD_PLINTH_H + ry, 0]} material={mats.stuccoWhite}>
          <cylinderGeometry args={[R + 0.18, R + 0.18, 0.28, 28, 1, true]} />
        </mesh>
      ))}

      {/* Royal-Blue Corner Wing Wall on South-East flank */}
      <mesh position={[0, WORLD_PLINTH_H + wallH / 2, 0]} material={mats.royalBlue}>
        <cylinderGeometry
          args={[R + 0.16, R + 0.16, wallH - 0.15, 16, 1, true, -0.35, 0.95]}
        />
      </mesh>

      {/* Radial Vertical White Structural Fins around Curtain Facade */}
      {showDetailed &&
        Array.from({ length: 12 }).map((_, fIdx) => {
          const ang = (fIdx / 12) * Math.PI * 2;
          if (Math.abs(Math.sin(ang) - 1) < 0.08 && Math.abs(Math.cos(ang)) < 0.36) return null;
          const rx = Math.sin(ang) * (R + 0.14);
          const rz = Math.cos(ang) * (R + 0.14);
          return (
            <mesh
              key={`fin-${fIdx}`}
              position={[rx, WORLD_PLINTH_H + wallH / 2, rz]}
              rotation={[0, ang, 0]}
              material={mats.stuccoWhite}
              castShadow={castShad}
            >
              <boxGeometry args={[0.32, wallH + 0.2, 0.46]} />
            </mesh>
          );
        })}

      {/* 3 Interior Walkable Floor Slabs, Columns, Manager Office Walls & Staircase */}
      {[0, 1, 2].map((fIdx) => {
        const yF = WORLD_PLINTH_H + fIdx * WORLD_FLOOR_H;

        return (
          <group key={`lib-fl-${fIdx}`} position={[0, yF, 0]}>
            {fIdx === 0 ? (
              <mesh position={[0, -0.06, 0]} material={LIB_TILE_FLOOR} receiveShadow={castShad}>
                <cylinderGeometry args={[R - 0.12, R - 0.12, 0.12, 26]} />
              </mesh>
            ) : (
              <mesh
                position={[0, -0.12, 0]}
                geometry={upperSlabGeom}
                material={LIB_TILE_FLOOR}
                receiveShadow={castShad}
              />
            )}

            {/* White Interior Support Columns */}
            {showDetailed &&
              [
                [1.8, -2.5],
                [1.8, 2.5],
                [-1.8, -3.5],
                [-1.8, 3.5],
              ].map(([px, pz], pIdx) => (
                <mesh key={`col-${pIdx}`} position={[px, WORLD_FLOOR_H / 2, pz]} material={mats.stuccoWhite}>
                  <cylinderGeometry args={[0.24, 0.24, WORLD_FLOOR_H - 0.1, 12]} />
                </mesh>
              ))}

            {/* Manager Office Open-East Partition Walls */}
            <group position={[-5.2, 0, 2.8]}>
              <mesh position={[-1.34, 1.35, 0]} material={LIB_ACCENT_BLUE}>
                <boxGeometry args={[0.14, 2.7, 2.6]} />
              </mesh>
              <mesh position={[0, 1.35, -1.23]} material={LIB_ACCENT_BLUE}>
                <boxGeometry args={[2.7, 2.7, 0.14]} />
              </mesh>
              <mesh position={[0, 1.35, 1.23]} material={LIB_ACCENT_BLUE}>
                <boxGeometry args={[2.7, 2.7, 0.14]} />
              </mesh>
            </group>

            {/* Back Switchback Staircase connecting Floors 1 -> 2 -> 3 */}
            {fIdx < 2 && (
              <group position={[-3.8, 0, -1.0]}>
                <mesh position={[0, WORLD_FLOOR_H / 2 - 0.08, -2.1]} material={LIB_TILE_FLOOR}>
                  <boxGeometry args={[2.7, 0.16, 1.2]} />
                </mesh>
                {Array.from({ length: 6 }).map((_, sIdx) => {
                  const t = (sIdx + 0.5) / 6;
                  const stepZ1 = 1.9 - t * 3.4;
                  const stepY1 = t * (WORLD_FLOOR_H / 2) - 0.08;
                  const stepZ2 = -1.5 + t * 3.4;
                  const stepY2 = WORLD_FLOOR_H / 2 + t * (WORLD_FLOOR_H / 2) - 0.08;
                  return (
                    <group key={`c4step-${sIdx}`}>
                      <mesh position={[-0.68, stepY1, stepZ1]} material={mats.concretePlinth}>
                        <boxGeometry args={[1.25, 0.16, 0.54]} />
                      </mesh>
                      <mesh position={[0.68, stepY2, stepZ2]} material={mats.concretePlinth}>
                        <boxGeometry args={[1.25, 0.16, 0.54]} />
                      </mesh>
                    </group>
                  );
                })}
              </group>
            )}
          </group>
        );
      })}

      {/* Interior Furniture & Librarian NPC (Rendered ONLY when player is < 30m away!) */}
      {isNear30m && (
        <LibraryFurnishedInterior
          R={R}
          mats={mats}
          castShad={castShad}
          infoDeskTex={infoDeskTex}
          lab1Tex={lab1Tex}
          lab2Tex={lab2Tex}
          managerTex={managerTex}
        />
      )}

      {/* Roof & Radial White Structural Roof Ribs + Octagonal Cupola Lantern */}
      <mesh
        position={[0, WORLD_PLINTH_H + wallH + 1.05, 0]}
        material={mats.roofRedTile}
        castShadow={castShad}
      >
        <coneGeometry args={[R + 0.85, 2.15, 24]} />
      </mesh>
      {showDetailed &&
        Array.from({ length: 12 }).map((_, rIdx) => {
          const ang = (rIdx / 12) * Math.PI * 2;
          return (
            <mesh
              key={`roof-rib-${rIdx}`}
              position={[
                Math.sin(ang) * (R * 0.52),
                WORLD_PLINTH_H + wallH + 1.02,
                Math.cos(ang) * (R * 0.52),
              ]}
              rotation={[0.24, ang, 0]}
              material={mats.stuccoWhite}
            >
              <boxGeometry args={[0.22, 0.22, R + 0.7]} />
            </mesh>
          );
        })}
      <group position={[-1.2, WORLD_PLINTH_H + wallH + 1.55, -1.0]}>
        <mesh position={[0, 1.0, 0]} material={mats.stuccoWhite} castShadow={castShad}>
          <cylinderGeometry args={[2.5, 2.7, 2.0, 8]} />
        </mesh>
        <mesh position={[0, 1.0, 0]} material={LIB_CURVED_GLASS}>
          <cylinderGeometry args={[2.58, 2.58, 1.1, 8]} />
        </mesh>
        <mesh position={[0, 2.75, 0]} material={mats.roofRedTile} castShadow={castShad}>
          <coneGeometry args={[3.2, 1.65, 8]} />
        </mesh>
      </group>

      {/* Building Signage Plaques */}
      <BuildingSign
        code="C4"
        sublabel="THƯ VIỆN"
        position={[R + 0.35, 4.8, 0]}
        rotationY={Math.PI / 2}
      />
      <BuildingSign
        code="C4"
        sublabel="THƯ VIỆN"
        position={[-R - 0.35, 5.2, 0]}
        rotationY={-Math.PI / 2}
      />
    </group>
  );
}
