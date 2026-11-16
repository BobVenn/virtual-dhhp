import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { MODEL_CLASSROOM_A1 } from '../../data/inWorldBuildings';
import { CampusMaterialPalette } from '../../utils/materials';
import { getTvChannelTexture } from '../../utils/tvTexture';
import { useTvChannel } from './TvStateContext';

interface ModelClassroomInteriorProps {
  mats: CampusMaterialPalette;
  chalkboardTex: THREE.CanvasTexture | null;
  castShad: boolean;
}

// =========================================================
// SHARED LOW-POLY GEOMETRIES & MATERIALS (VRAM OPTIMIZED)
// =========================================================
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

const MAT_STAGE_DECK = new THREE.MeshStandardMaterial({
  color: '#8b5732',
  roughness: 0.56,
  metalness: 0.05,
});
const MAT_STAGE_CARPET = new THREE.MeshStandardMaterial({
  color: '#991b1b',
  roughness: 0.84,
});
const MAT_VELVET_CURTAIN = new THREE.MeshStandardMaterial({
  color: '#7f1d1d',
  roughness: 0.88,
});
const MAT_GOLD_TRIM = new THREE.MeshStandardMaterial({
  color: '#eab308',
  roughness: 0.36,
  metalness: 0.55,
});
const MAT_TEACHER_WOOD = new THREE.MeshStandardMaterial({
  color: '#6d3b1c',
  roughness: 0.52,
  metalness: 0.05,
});
const MAT_STUDENT_WOOD = new THREE.MeshStandardMaterial({
  color: '#b97a45',
  roughness: 0.54,
  metalness: 0.04,
});
const MAT_SEAT_CUSHION = new THREE.MeshStandardMaterial({
  color: '#9f1239',
  roughness: 0.78,
});
const MAT_STEEL_LEG = new THREE.MeshStandardMaterial({
  color: '#334155',
  roughness: 0.45,
  metalness: 0.65,
});
const MAT_CHALKBOARD_FALLBACK = new THREE.MeshStandardMaterial({
  color: '#1b4d3e',
  roughness: 0.75,
});
const MAT_TV_BEZEL = new THREE.MeshStandardMaterial({
  color: '#0f172a',
  roughness: 0.35,
  metalness: 0.28,
});
const MAT_LAPTOP = new THREE.MeshStandardMaterial({
  color: '#475569',
  roughness: 0.35,
  metalness: 0.5,
});

const _dummy = new THREE.Object3D();

export function ModelClassroomInterior({
  mats,
  chalkboardTex,
  castShad,
}: ModelClassroomInteriorProps) {
  const tvChannel = useTvChannel('bld-a1-tv', 1);
  const slideTex = useMemo(() => getTvChannelTexture(tvChannel, 'HỘI TRƯỜNG A1'), [tvChannel]);

  const deskCount = MODEL_CLASSROOM_A1.rowZs.length * MODEL_CLASSROOM_A1.colXs.length; // 4 x 2 = 8
  const deskTopsRef = useRef<THREE.InstancedMesh>(null);
  const frontPanelsRef = useRef<THREE.InstancedMesh>(null);
  const benchesRef = useRef<THREE.InstancedMesh>(null);
  const steelLegsRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    if (
      !deskTopsRef.current ||
      !frontPanelsRef.current ||
      !benchesRef.current ||
      !steelLegsRef.current
    ) {
      return;
    }

    let idx = 0;
    const width = MODEL_CLASSROOM_A1.deskWidth - 0.06; // 3.30m wide auditorium row

    MODEL_CLASSROOM_A1.rowZs.forEach((rz) => {
      MODEL_CLASSROOM_A1.colXs.forEach((cx) => {
        // 1. Auditorium Long Desk Tabletop (-Z stage side of row)
        _dummy.position.set(cx, 0.74, rz - 0.13);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(width, 0.048, 0.42);
        _dummy.updateMatrix();
        deskTopsRef.current!.setMatrixAt(idx, _dummy.matrix);

        // 2. Front Modesty Panel (-Z side facing stage)
        _dummy.position.set(cx, 0.49, rz - 0.32);
        _dummy.scale.set(width - 0.06, 0.46, 0.028);
        _dummy.updateMatrix();
        frontPanelsRef.current!.setMatrixAt(idx, _dummy.matrix);

        // 3. Cushioned Red Auditorium Bench (seat + backrest on +Z side facing -Z stage)
        _dummy.position.set(cx, 0.44, rz + 0.24);
        _dummy.scale.set(width - 0.04, 0.065, 0.3);
        _dummy.updateMatrix();
        benchesRef.current!.setMatrixAt(idx * 2, _dummy.matrix);

        _dummy.position.set(cx, 0.74, rz + 0.37);
        _dummy.scale.set(width - 0.06, 0.24, 0.045);
        _dummy.updateMatrix();
        benchesRef.current!.setMatrixAt(idx * 2 + 1, _dummy.matrix);

        // 4. Four Steel Leg Frames per wide unit (2 under desk + 2 under bench)
        [-width * 0.43, width * 0.43].forEach((dx, li) => {
          _dummy.position.set(cx + dx, 0.36, rz - 0.13);
          _dummy.scale.set(0.05, 0.72, 0.38);
          _dummy.updateMatrix();
          steelLegsRef.current!.setMatrixAt(idx * 4 + li, _dummy.matrix);

          _dummy.position.set(cx + dx, 0.22, rz + 0.24);
          _dummy.scale.set(0.045, 0.44, 0.26);
          _dummy.updateMatrix();
          steelLegsRef.current!.setMatrixAt(idx * 4 + 2 + li, _dummy.matrix);
        });

        idx++;
      });
    });

    deskTopsRef.current.instanceMatrix.needsUpdate = true;
    frontPanelsRef.current.instanceMatrix.needsUpdate = true;
    benchesRef.current.instanceMatrix.needsUpdate = true;
    steelLegsRef.current.instanceMatrix.needsUpdate = true;
    deskTopsRef.current.computeBoundingSphere();
    frontPanelsRef.current.computeBoundingSphere();
    benchesRef.current.computeBoundingSphere();
    steelLegsRef.current.computeBoundingSphere();
  }, []);

  const podiumCx = (MODEL_CLASSROOM_A1.podiumMinX + MODEL_CLASSROOM_A1.podiumMaxX) / 2;
  const podiumCz = (MODEL_CLASSROOM_A1.podiumMinZ + MODEL_CLASSROOM_A1.podiumMaxZ) / 2;
  const podiumW = MODEL_CLASSROOM_A1.podiumMaxX - MODEL_CLASSROOM_A1.podiumMinX;
  const podiumD = MODEL_CLASSROOM_A1.podiumMaxZ - MODEL_CLASSROOM_A1.podiumMinZ;
  const [tdx, tdy, tdz] = MODEL_CLASSROOM_A1.teacherDeskCenter;
  const [tdW, tdD] = MODEL_CLASSROOM_A1.teacherDeskSize;

  return (
    <group name="a1-grand-auditorium-interior">
      {/* 1. THẢM ĐỎ LỐI ĐI CHÍNH GIỮA KHÁN PHÒNG (Center Red Carpet Aisle) */}
      <mesh
        position={[0, 0.012, 0.2]}
        scale={[1.86, 0.018, 13.6]}
        geometry={UNIT_BOX}
        material={MAT_STAGE_CARPET}
        receiveShadow={castShad}
      />
      <mesh
        position={[-0.96, 0.014, 0.2]}
        scale={[0.05, 0.02, 13.6]}
        geometry={UNIT_BOX}
        material={MAT_GOLD_TRIM}
      />
      <mesh
        position={[0.96, 0.014, 0.2]}
        scale={[0.05, 0.02, 13.6]}
        geometry={UNIT_BOX}
        material={MAT_GOLD_TRIM}
      />

      {/* 2. SÂN KHẤU HỘI TRƯỜNG A1 & PHÔNG NHUNG ĐỎ (-Z North Stage) */}
      <group>
        <mesh
          position={[podiumCx, MODEL_CLASSROOM_A1.podiumHeight / 2, podiumCz]}
          scale={[podiumW, MODEL_CLASSROOM_A1.podiumHeight, podiumD]}
          geometry={UNIT_BOX}
          material={MAT_STAGE_DECK}
          castShadow={castShad}
          receiveShadow={castShad}
        />
        {/* Stage crimson carpet top */}
        <mesh
          position={[podiumCx, MODEL_CLASSROOM_A1.podiumHeight + 0.008, podiumCz]}
          scale={[podiumW - 0.24, 0.016, podiumD - 0.2]}
          geometry={UNIT_BOX}
          material={MAT_STAGE_CARPET}
          receiveShadow={castShad}
        />
        {/* Center & side stage front steps */}
        {[-4.2, 0, 4.2].map((sx, si) => (
          <mesh
            key={`st-step-${si}`}
            position={[sx, MODEL_CLASSROOM_A1.podiumHeight * 0.28, MODEL_CLASSROOM_A1.podiumMaxZ + 0.16]}
            scale={[1.65, MODEL_CLASSROOM_A1.podiumHeight * 0.56, 0.32]}
            geometry={UNIT_BOX}
            material={MAT_STAGE_DECK}
            receiveShadow={castShad}
          />
        ))}
        {/* Tall pleated crimson velvet backdrop curtain & gold valance along -Z wall */}
        <mesh
          position={[0, 2.55, -9.38]}
          scale={[11.6, 4.45, 0.08]}
          geometry={UNIT_BOX}
          material={MAT_VELVET_CURTAIN}
        />
        <mesh
          position={[0, 4.72, -9.32]}
          scale={[11.8, 0.22, 0.14]}
          geometry={UNIT_BOX}
          material={MAT_GOLD_TRIM}
        />
        {[-5.5, -4.4, 4.4, 5.5].map((vx, vi) => (
          <mesh
            key={`curt-wing-${vi}`}
            position={[vx, 2.52, -9.28]}
            scale={[0.55, 4.4, 0.14]}
            geometry={UNIT_BOX}
            material={MAT_VELVET_CURTAIN}
          />
        ))}
      </group>

      {/* 3. BỤC PHÁT BIỂU & BÀN CHỦ TỌA TRÊN SÂN KHẤU (Facing +Z South Audience) */}
      <group position={[tdx, tdy, tdz]}>
        {/* Ceremonial Wooden Speaker Lectern / Desk */}
        <mesh
          position={[0, 0.56, 0]}
          scale={[tdW, 1.12, tdD]}
          geometry={UNIT_BOX}
          material={MAT_TEACHER_WOOD}
          castShadow={castShad}
          receiveShadow={castShad}
        />
        <mesh
          position={[0, 1.14, 0]}
          scale={[tdW + 0.1, 0.06, tdD + 0.08]}
          geometry={UNIT_BOX}
          material={MAT_TEACHER_WOOD}
        />
        {/* Gold crest strip on front of lectern (+Z facing audience) */}
        <mesh
          position={[0, 0.86, tdD / 2 + 0.015]}
          scale={[0.32, 0.32, 0.025]}
          geometry={UNIT_BOX}
          material={MAT_GOLD_TRIM}
        />
        {/* Open Laptop & Gooseneck Mic on Lectern */}
        <mesh
          position={[0, 1.18, -0.05]}
          scale={[0.34, 0.025, 0.24]}
          geometry={UNIT_BOX}
          material={MAT_LAPTOP}
        />
        <mesh
          position={[0.22, 1.28, 0.12]}
          rotation={[0.35, 0, 0]}
          scale={[0.02, 0.26, 0.02]}
          geometry={UNIT_BOX}
          material={MAT_STEEL_LEG}
        />
      </group>

      {/* 4. BẢNG LỊCH SỬ / CHUYÊN ĐỀ ĐHHP (Stage-Left on -Z wall facing +Z South) */}
      <group position={[-3.65, 2.18, -9.28]}>
        <mesh
          position={[0, 0, -0.02]}
          scale={[2.96, 1.38, 0.05]}
          geometry={UNIT_BOX}
          material={MAT_TEACHER_WOOD}
          castShadow={castShad}
        />
        <mesh position={[0, 0, 0.012]} material={chalkboardTex ? undefined : MAT_CHALKBOARD_FALLBACK}>
          <planeGeometry args={[2.8, 1.22]} />
          {chalkboardTex && <meshStandardMaterial map={chalkboardTex} roughness={0.62} />}
        </mesh>
        <mesh
          position={[0, -0.66, 0.05]}
          scale={[2.88, 0.05, 0.1]}
          geometry={UNIT_BOX}
          material={MAT_GOLD_TRIM}
        />
      </group>

      {/* 5. MÀN HÌNH LED LỚN TRUNG TÂM HỘI TRƯỜNG A1 (Center Stage on -Z wall facing +Z South) */}
      <group position={[0.25, 2.38, -9.26]}>
        <mesh
          scale={[3.56, 2.04, 0.07]}
          geometry={UNIT_BOX}
          material={MAT_TV_BEZEL}
          castShadow={castShad}
        />
        <mesh position={[0, 0, 0.042]}>
          <planeGeometry args={[3.38, 1.88]} />
          <meshStandardMaterial
            map={slideTex}
            emissive={tvChannel === 0 ? '#000000' : '#ffffff'}
            emissiveMap={tvChannel === 0 ? null : slideTex}
            emissiveIntensity={tvChannel === 0 ? 0 : 0.45}
            roughness={tvChannel === 0 ? 0.55 : 0.22}
          />
        </mesh>
      </group>

      {/* 6. 4 DÃY BÀN GHẾ ĐẠI BIỂU / SINH VIÊN HỘI TRƯỜNG A1 (4 Rows x 2 Banks via InstancedMesh) */}
      <instancedMesh
        ref={deskTopsRef}
        args={[UNIT_BOX, MAT_STUDENT_WOOD, deskCount]}
        castShadow={castShad}
        receiveShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={frontPanelsRef}
        args={[UNIT_BOX, MAT_STUDENT_WOOD, deskCount]}
        castShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={benchesRef}
        args={[UNIT_BOX, MAT_SEAT_CUSHION, deskCount * 2]}
        castShadow={castShad}
        receiveShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={steelLegsRef}
        args={[UNIT_BOX, MAT_STEEL_LEG, deskCount * 4]}
        castShadow={castShad}
        frustumCulled={false}
      />
    </group>
  );
}
