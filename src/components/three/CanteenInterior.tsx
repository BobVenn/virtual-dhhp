import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getCanteenInteriorMetrics } from '../../data/inWorldBuildings';
import { WalkableBuildingDef } from '../../types/campus';
import { CampusMaterialPalette } from '../../utils/materials';
import { getTvChannelTexture } from '../../utils/tvTexture';
import { useTvChannel } from './TvStateContext';

interface CanteenInteriorProps {
  def: WalkableBuildingDef;
  floorIdx: number;
  mats: CampusMaterialPalette;
  castShad: boolean;
}

// =========================================================
// SHARED LOW-POLY GEOMETRIES & MATERIALS (ZERO VRAM BLOAT)
// =========================================================
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const UNIT_CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
const BREAD_LOAF_GEO = new THREE.CapsuleGeometry(0.036, 0.11, 3, 6);
const BOTTLE_BODY_GEO = new THREE.CylinderGeometry(0.03, 0.032, 0.17, 7);
const BOTTLE_NECK_GEO = new THREE.CylinderGeometry(0.014, 0.026, 0.045, 7);

// Shared Low-Poly Character Geometries for Vendor & Seated Students
const NPC_TORSO_GEO = new THREE.CapsuleGeometry(0.18, 0.32, 4, 8);
const NPC_HEAD_GEO = new THREE.SphereGeometry(0.155, 10, 8);
const NPC_HAIR_GEO = new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.58);
const NPC_LIMB_GEO = new THREE.CapsuleGeometry(0.058, 0.28, 3, 6);
const NPC_LEG_GEO = new THREE.CapsuleGeometry(0.072, 0.34, 3, 6);
const NPC_CAP_GEO = new THREE.CylinderGeometry(0.145, 0.16, 0.08, 10);

const MAT_TABLE_TOP = new THREE.MeshStandardMaterial({
  color: '#f5f0e6',
  roughness: 0.42,
  metalness: 0.05,
});
const MAT_BENCH_TOP = new THREE.MeshStandardMaterial({
  color: '#d97736',
  roughness: 0.58,
  metalness: 0.04,
});
const MAT_STEEL_FRAME = new THREE.MeshStandardMaterial({
  color: '#334155',
  roughness: 0.45,
  metalness: 0.65,
});
const MAT_COUNTER_BASE = new THREE.MeshStandardMaterial({
  color: '#f8fafc',
  roughness: 0.55,
  metalness: 0.05,
});
const MAT_COUNTER_WOOD = new THREE.MeshStandardMaterial({
  color: '#b47441',
  roughness: 0.6,
  metalness: 0.05,
});
const MAT_CASE_GLASS = new THREE.MeshPhysicalMaterial({
  color: '#d8f3f0',
  roughness: 0.08,
  metalness: 0.05,
  transparent: true,
  opacity: 0.34,
  depthWrite: false,
});
const MAT_ALUMINUM = new THREE.MeshStandardMaterial({
  color: '#cbd5e1',
  roughness: 0.32,
  metalness: 0.78,
});
const MAT_TRAY = new THREE.MeshStandardMaterial({
  color: '#e2e8f0',
  roughness: 0.35,
  metalness: 0.55,
});
const MAT_RICE = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 });
const MAT_MEAT = new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.75 });
const MAT_VEG = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.78 });
const MAT_BREAD = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.72 });
const MAT_CAP_WHITE = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });
const MAT_BOTTLE_PALETTE = [
  new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.25 }), // Red Cola
  new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.25 }), // Green Tea
  new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.25 }), // Orange Juice
  new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.22 }), // Mineral Water
  new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.25 }), // Lemon Tea
];

const MAT_POS_BODY = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45 });
const MAT_POS_SCREEN = new THREE.MeshStandardMaterial({
  color: '#38bdf8',
  emissive: '#0284c7',
  emissiveIntensity: 0.65,
  roughness: 0.2,
});
const MAT_QR_CARD = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 });
const MAT_TV_FRAME = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4 });
const MAT_TICKER_BAR = new THREE.MeshStandardMaterial({
  color: '#ef4444',
  emissive: '#dc2626',
  emissiveIntensity: 0.65,
});

const MAT_SKIN = new THREE.MeshStandardMaterial({ color: '#ecc09e', roughness: 0.65 });
const MAT_HAIR_DARK = new THREE.MeshStandardMaterial({ color: '#1c1612', roughness: 0.85 });
const MAT_HAIR_BROWN = new THREE.MeshStandardMaterial({ color: '#3b251a', roughness: 0.85 });
const MAT_APRON = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.8 });
const MAT_VENDOR_SHIRT = new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.75 });
const MAT_PANTS_DARK = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
const MAT_STUDENT_SHIRTS = [
  new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.76 }),
  new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.76 }),
  new THREE.MeshStandardMaterial({ color: '#0d9488', roughness: 0.76 }),
  new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.76 }),
];

const _dummy = new THREE.Object3D();

function CanteenVendorNpc({ x, z }: { x: number; z: number }) {
  const rootRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (rootRef.current) {
      rootRef.current.position.y = Math.sin(t * 2.1) * 0.015;
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = -0.35 + Math.sin(t * 2.6) * 0.14;
    }
  });

  return (
    <group ref={rootRef} position={[x, 0, z]} rotation={[0, Math.PI / 2, 0]}>
      {/* Legs */}
      <mesh position={[-0.1, 0.36, 0]} geometry={NPC_LEG_GEO} material={MAT_PANTS_DARK} />
      <mesh position={[0.1, 0.36, 0]} geometry={NPC_LEG_GEO} material={MAT_PANTS_DARK} />
      {/* Torso + White Apron */}
      <mesh
        position={[0, 1.0, 0]}
        scale={[1.1, 1.0, 0.72]}
        geometry={NPC_TORSO_GEO}
        material={MAT_VENDOR_SHIRT}
      />
      <mesh position={[0, 0.88, 0.13]} scale={[0.32, 0.56, 0.04]} geometry={UNIT_BOX} material={MAT_APRON} />
      {/* Arms */}
      <group position={[-0.25, 1.2, 0]} rotation={[-0.25, 0, 0.08]}>
        <mesh position={[0, -0.18, 0]} geometry={NPC_LIMB_GEO} material={MAT_VENDOR_SHIRT} />
      </group>
      <group ref={rightArmRef} position={[0.25, 1.2, 0]} rotation={[-0.35, 0, -0.08]}>
        <mesh position={[0, -0.18, 0]} geometry={NPC_LIMB_GEO} material={MAT_VENDOR_SHIRT} />
      </group>
      {/* Head + Service Cap */}
      <group position={[0, 1.5, 0]}>
        <mesh geometry={NPC_HEAD_GEO} material={MAT_SKIN} />
        <mesh position={[0, 0.04, -0.01]} geometry={NPC_HAIR_GEO} material={MAT_HAIR_DARK} />
        <mesh position={[0, 0.14, 0]} geometry={NPC_CAP_GEO} material={MAT_CAP_WHITE} />
      </group>
    </group>
  );
}

function SeatedStudentNpc({
  x,
  z,
  facingYaw,
  shirtIdx,
  seed,
}: {
  x: number;
  z: number;
  facingYaw: number;
  shirtIdx: number;
  seed: number;
}) {
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const shirtMat = MAT_STUDENT_SHIRTS[shirtIdx % MAT_STUDENT_SHIRTS.length];
  const hairMat = seed % 2 === 0 ? MAT_HAIR_DARK : MAT_HAIR_BROWN;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() + seed * 1.7;
    if (torsoRef.current) {
      torsoRef.current.rotation.x = 0.06 + Math.sin(t * 1.8) * 0.035;
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 1.1) * 0.16;
      headRef.current.rotation.x = Math.sin(t * 2.2) * 0.05;
    }
  });

  return (
    <group position={[x, 0, z]} rotation={[0, facingYaw, 0]}>
      {/* Seated Thighs extending forward onto bench */}
      <mesh
        position={[-0.095, 0.44, 0.14]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={NPC_LEG_GEO}
        material={MAT_PANTS_DARK}
      />
      <mesh
        position={[0.095, 0.44, 0.14]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={NPC_LEG_GEO}
        material={MAT_PANTS_DARK}
      />
      {/* Lower Legs resting down to floor */}
      <mesh position={[-0.095, 0.22, 0.27]} geometry={NPC_LEG_GEO} material={MAT_PANTS_DARK} />
      <mesh position={[0.095, 0.22, 0.27]} geometry={NPC_LEG_GEO} material={MAT_PANTS_DARK} />

      {/* Upper Body & Arms resting toward dining table */}
      <group ref={torsoRef} position={[0, 0.5, 0]}>
        <mesh
          position={[0, 0.34, 0]}
          scale={[1.08, 0.96, 0.7]}
          geometry={NPC_TORSO_GEO}
          material={shirtMat}
        />
        <mesh
          position={[-0.22, 0.34, 0.12]}
          rotation={[-0.78, 0, 0.12]}
          geometry={NPC_LIMB_GEO}
          material={shirtMat}
        />
        <mesh
          position={[0.22, 0.34, 0.12]}
          rotation={[-0.78, 0, -0.12]}
          geometry={NPC_LIMB_GEO}
          material={shirtMat}
        />
        <group ref={headRef} position={[0, 0.78, 0]}>
          <mesh geometry={NPC_HEAD_GEO} material={MAT_SKIN} />
          <mesh position={[0, 0.04, -0.01]} geometry={NPC_HAIR_GEO} material={hairMat} />
        </group>
      </group>
    </group>
  );
}

export function CanteenInterior({
  def,
  floorIdx,
  mats,
  castShad,
}: CanteenInteriorProps) {
  const metrics = useMemo(() => getCanteenInteriorMetrics(def), [def]);
  const tvChannel = useTvChannel(`${def.id}-tv`, 1);
  const tvTex = useMemo(() => getTvChannelTexture(tvChannel, 'ĐH HẢI PHÒNG'), [tvChannel]);

  const tableTopRef = useRef<THREE.InstancedMesh>(null);
  const benchRef = useRef<THREE.InstancedMesh>(null);
  const legRef = useRef<THREE.InstancedMesh>(null);
  const tickerRef = useRef<THREE.Mesh>(null);

  // 8 dining sets = 8 tabletops, 16 benches, 16 leg struts (instanced)
  useLayoutEffect(() => {
    if (!tableTopRef.current || !benchRef.current || !legRef.current) return;

    metrics.tables.forEach((tbl, i) => {
      // Tabletop
      _dummy.position.set(tbl.x, 0.72, tbl.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(tbl.length, 0.06, 0.48);
      _dummy.updateMatrix();
      tableTopRef.current!.setMatrixAt(i, _dummy.matrix);

      // Front & Back benches
      [-0.35, 0.35].forEach((bz, bi) => {
        _dummy.position.set(tbl.x, 0.42, tbl.z + bz);
        _dummy.scale.set(tbl.length - 0.06, 0.055, 0.22);
        _dummy.updateMatrix();
        benchRef.current!.setMatrixAt(i * 2 + bi, _dummy.matrix);
      });

      // Left & Right metal leg frames
      [-tbl.length * 0.38, tbl.length * 0.38].forEach((lx, li) => {
        _dummy.position.set(tbl.x + lx, 0.35, tbl.z);
        _dummy.scale.set(0.06, 0.7, 0.74);
        _dummy.updateMatrix();
        legRef.current!.setMatrixAt(i * 2 + li, _dummy.matrix);
      });
    });

    tableTopRef.current.instanceMatrix.needsUpdate = true;
    benchRef.current.instanceMatrix.needsUpdate = true;
    legRef.current.instanceMatrix.needsUpdate = true;
    tableTopRef.current.computeBoundingSphere();
    benchRef.current.computeBoundingSphere();
    legRef.current.computeBoundingSphere();
  }, [metrics]);

  // Subtle live news pulse bar at bottom of TV screen
  useFrame(({ clock }) => {
    if (!tickerRef.current) return;
    const t = clock.getElapsedTime();
    tickerRef.current.position.x = Math.sin(t * 0.9) * 0.42;
  });

  // Dispose only nothing shared; keep module-level geometries/materials intact
  useEffect(() => () => {}, []);

  // Seated student positions on 4 of the 8 dining tables
  const seatedStudents = useMemo(() => {
    const t0 = metrics.tables[0];
    const t3 = metrics.tables[3];
    const t4 = metrics.tables[4];
    const t7 = metrics.tables[7];
    return [
      { x: t0.x - 0.28, z: t0.z + 0.35, yaw: Math.PI, shirtIdx: 0, table: t0 },
      { x: t3.x + 0.22, z: t3.z - 0.35, yaw: 0, shirtIdx: 1, table: t3 },
      { x: t4.x - 0.18, z: t4.z - 0.35, yaw: 0, shirtIdx: 2, table: t4 },
      { x: t7.x + 0.24, z: t7.z + 0.35, yaw: Math.PI, shirtIdx: 3, table: t7 },
    ];
  }, [metrics]);

  const caseLength = Math.min(1.95, metrics.counterLength * 0.56);
  const caseZ = metrics.counterZ - metrics.counterLength * 0.19;
  const cashierZ = metrics.counterZ + metrics.counterLength * 0.31;

  return (
    <group name={`canteen-interior-${def.id}-f${floorIdx}`}>
      {/* 1. 8 BỘ BÀN GHẾ DÀI XẾP THẲNG HÀNG (InstancedMesh) */}
      <instancedMesh
        ref={tableTopRef}
        args={[UNIT_BOX, MAT_TABLE_TOP, metrics.tables.length]}
        castShadow={castShad}
        receiveShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={benchRef}
        args={[UNIT_BOX, MAT_BENCH_TOP, metrics.tables.length * 2]}
        castShadow={castShad}
        receiveShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={legRef}
        args={[UNIT_BOX, MAT_STEEL_FRAME, metrics.tables.length * 2]}
        castShadow={castShad}
        frustumCulled={false}
      />

      {/* Food Trays & Bottles placed on tables where students are dining */}
      {seatedStudents.map((st, idx) => (
        <group key={`tbl-food-${idx}`} position={[st.x, 0.76, st.table.z]}>
          {/* Rice tray */}
          <mesh position={[0, 0.015, 0]} scale={[0.28, 0.025, 0.2]} geometry={UNIT_BOX} material={MAT_TRAY} />
          <mesh position={[-0.06, 0.032, 0]} scale={[0.1, 0.03, 0.1]} geometry={UNIT_BOX} material={MAT_RICE} />
          <mesh position={[0.06, 0.03, -0.04]} scale={[0.09, 0.025, 0.07]} geometry={UNIT_BOX} material={MAT_MEAT} />
          <mesh position={[0.06, 0.028, 0.05]} scale={[0.08, 0.02, 0.06]} geometry={UNIT_BOX} material={MAT_VEG} />
          {/* Drink bottle */}
          <group position={[0.19, 0.085, 0]}>
            <mesh geometry={BOTTLE_BODY_GEO} material={MAT_BOTTLE_PALETTE[(idx + 1) % MAT_BOTTLE_PALETTE.length]} />
            <mesh position={[0, 0.105, 0]} geometry={BOTTLE_NECK_GEO} material={MAT_CAP_WHITE} />
          </group>
        </group>
      ))}

      {/* 2. QUẦY PHỤC VỤ, TỦ KÍNH ĐỒ ĂN & QUẦY THU NGÂN (Floor 1) */}
      {floorIdx === 0 && (
        <group>
          {/* Main Serving Counter Body & Wood Countertop */}
          <mesh
            position={[metrics.counterX, 0.45, metrics.counterZ]}
            scale={[metrics.counterDepth, 0.9, metrics.counterLength]}
            geometry={UNIT_BOX}
            material={MAT_COUNTER_BASE}
            castShadow={castShad}
            receiveShadow={castShad}
          />
          <mesh
            position={[metrics.counterX, 0.92, metrics.counterZ]}
            scale={[metrics.counterDepth + 0.08, 0.06, metrics.counterLength + 0.08]}
            geometry={UNIT_BOX}
            material={MAT_COUNTER_WOOD}
            castShadow={castShad}
          />
          {/* Front decorative counter panel stripe */}
          <mesh
            position={[metrics.counterX + metrics.counterDepth / 2 + 0.01, 0.46, metrics.counterZ]}
            scale={[0.02, 0.62, metrics.counterLength - 0.16]}
            geometry={UNIT_BOX}
            material={mats.royalBlue}
          />

          {/* TỦ KÍNH TRƯNG BÀY ĐỒ ĂN (Khay cơm, Bánh mì, Chai nước nhiều màu sắc) */}
          <group position={[metrics.counterX + 0.04, 0.95, caseZ]}>
            {/* Aluminum frame posts & shelves */}
            <mesh position={[0, 0.02, 0]} scale={[0.52, 0.04, caseLength]} geometry={UNIT_BOX} material={MAT_ALUMINUM} />
            <mesh position={[0, 0.34, 0]} scale={[0.48, 0.025, caseLength - 0.06]} geometry={UNIT_BOX} material={MAT_ALUMINUM} />
            <mesh position={[0, 0.66, 0]} scale={[0.52, 0.035, caseLength]} geometry={UNIT_BOX} material={MAT_ALUMINUM} />
            {[-caseLength / 2 + 0.03, caseLength / 2 - 0.03].map((pz, pi) =>
              [-0.23, 0.23].map((px, xi) => (
                <mesh
                  key={`gc-post-${pi}-${xi}`}
                  position={[px, 0.34, pz]}
                  scale={[0.03, 0.64, 0.03]}
                  geometry={UNIT_BOX}
                  material={MAT_ALUMINUM}
                />
              ))
            )}
            {/* Translucent glass enclosure */}
            <mesh position={[0, 0.34, 0]} scale={[0.5, 0.6, caseLength - 0.04]} geometry={UNIT_BOX} material={MAT_CASE_GLASS} />

            {/* Lower Shelf: Khay cơm & Bánh mì */}
            {[-0.36, 0.02].map((fz, fi) => (
              <group key={`case-rice-${fi}`} position={[0.02, 0.055, fz]}>
                <mesh scale={[0.28, 0.022, 0.22]} geometry={UNIT_BOX} material={MAT_TRAY} />
                <mesh position={[-0.06, 0.022, 0]} scale={[0.1, 0.028, 0.1]} geometry={UNIT_BOX} material={MAT_RICE} />
                <mesh position={[0.06, 0.022, -0.04]} scale={[0.09, 0.024, 0.07]} geometry={UNIT_BOX} material={MAT_MEAT} />
                <mesh position={[0.06, 0.02, 0.05]} scale={[0.08, 0.02, 0.06]} geometry={UNIT_BOX} material={MAT_VEG} />
              </group>
            ))}
            {/* Bánh mì basket on lower shelf */}
            <group position={[0.02, 0.055, 0.44]}>
              <mesh scale={[0.3, 0.03, 0.34]} geometry={UNIT_BOX} material={MAT_COUNTER_WOOD} />
              {[-0.08, 0, 0.08].map((bx, bi) => (
                <mesh
                  key={`banhmi-${bi}`}
                  position={[bx, 0.045, 0]}
                  rotation={[Math.PI / 2, 0, 0.15 * (bi - 1)]}
                  geometry={BREAD_LOAF_GEO}
                  material={MAT_BREAD}
                />
              ))}
            </group>

            {/* Upper Shelf: Chai nước nhiều màu sắc */}
            {[-0.64, -0.32, 0, 0.32, 0.64].map((bz, bi) => (
              <group key={`bottle-row-${bi}`} position={[0, 0.44, bz]}>
                <mesh position={[-0.09, 0, 0]} geometry={BOTTLE_BODY_GEO} material={MAT_BOTTLE_PALETTE[bi % MAT_BOTTLE_PALETTE.length]} />
                <mesh position={[-0.09, 0.105, 0]} geometry={BOTTLE_NECK_GEO} material={MAT_CAP_WHITE} />
                <mesh position={[0.09, 0, 0]} geometry={BOTTLE_BODY_GEO} material={MAT_BOTTLE_PALETTE[(bi + 2) % MAT_BOTTLE_PALETTE.length]} />
                <mesh position={[0.09, 0.105, 0]} geometry={BOTTLE_NECK_GEO} material={MAT_CAP_WHITE} />
              </group>
            ))}
          </group>

          {/* QUẦY THU NGÂN (Cash Register / POS Terminal + QR Standee + Cups) */}
          <group position={[metrics.counterX + 0.02, 0.95, cashierZ]}>
            {/* Cash Drawer */}
            <mesh position={[0, 0.05, 0]} scale={[0.38, 0.1, 0.42]} geometry={UNIT_BOX} material={MAT_POS_BODY} />
            {/* POS Stand & Tilted Glowing Screen */}
            <mesh position={[-0.04, 0.16, 0]} scale={[0.08, 0.14, 0.08]} geometry={UNIT_BOX} material={MAT_POS_BODY} />
            <mesh
              position={[0.02, 0.27, 0]}
              rotation={[0, 0, -0.35]}
              scale={[0.04, 0.24, 0.32]}
              geometry={UNIT_BOX}
              material={MAT_POS_BODY}
            />
            <mesh
              position={[0.036, 0.275, 0]}
              rotation={[0, 0, -0.35]}
              scale={[0.015, 0.2, 0.28]}
              geometry={UNIT_BOX}
              material={MAT_POS_SCREEN}
            />
            {/* QR Payment Standee */}
            <mesh position={[0.14, 0.11, 0.3]} rotation={[0, -0.25, 0]} scale={[0.02, 0.2, 0.13]} geometry={UNIT_BOX} material={MAT_QR_CARD} />
            {/* Stacked Paper Cups */}
            <mesh position={[0.06, 0.09, -0.32]} scale={[0.09, 0.18, 0.09]} geometry={UNIT_CYL} material={MAT_CAP_WHITE} />
          </group>

          {/* 3. NPC NGƯỜI BÁN HÀNG ĐỨNG SAU QUẦY */}
          <CanteenVendorNpc x={metrics.vendorX} z={metrics.vendorZ} />
        </group>
      )}

      {/* TIVI TREO TƯỜNG ĐANG PHÁT TIN TỨC & THỰC ĐƠN */}
      <group position={[metrics.tvX, 2.22, metrics.tvZ]} rotation={[0.08, 0, 0]}>
        <mesh position={[0, 0, -0.05]} scale={[0.34, 0.18, 0.08]} geometry={UNIT_BOX} material={MAT_STEEL_FRAME} />
        <mesh scale={[1.76, 0.96, 0.06]} geometry={UNIT_BOX} material={MAT_TV_FRAME} />
        <mesh position={[0, 0, 0.034]}>
          <planeGeometry args={[1.64, 0.84]} />
          <meshStandardMaterial
            map={tvTex}
            emissive={tvChannel === 0 ? '#000000' : '#ffffff'}
            emissiveMap={tvChannel === 0 ? null : tvTex}
            emissiveIntensity={tvChannel === 0 ? 0 : 0.45}
            roughness={tvChannel === 0 ? 0.55 : 0.22}
          />
        </mesh>
        {/* Subtle live animated news-ticker indicator bar */}
        {tvChannel > 0 && (
          <mesh ref={tickerRef} position={[0, -0.39, 0.038]} scale={[0.34, 0.028, 0.01]} geometry={UNIT_BOX} material={MAT_TICKER_BAR} />
        )}
      </group>

      {/* 4. 4 NPC SINH VIÊN ĐANG NGỒI Ở BÀN ĂN */}
      {(floorIdx === 0 ? seatedStudents : seatedStudents.slice(0, 3)).map((st, idx) => (
        <SeatedStudentNpc
          key={`seated-sv-${idx}`}
          x={st.x}
          z={st.z}
          facingYaw={st.yaw}
          shirtIdx={st.shirtIdx}
          seed={idx + floorIdx * 3}
        />
      ))}
    </group>
  );
}
