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

const MAT_PODIUM_TOP = new THREE.MeshStandardMaterial({
  color: '#9c6236',
  roughness: 0.62,
  metalness: 0.04,
});
const MAT_PODIUM_TRIM = new THREE.MeshStandardMaterial({
  color: '#5c381e',
  roughness: 0.72,
});
const MAT_TEACHER_WOOD = new THREE.MeshStandardMaterial({
  color: '#7c4521',
  roughness: 0.56,
  metalness: 0.04,
});
const MAT_STUDENT_WOOD = new THREE.MeshStandardMaterial({
  color: '#d4a36a',
  roughness: 0.58,
  metalness: 0.03,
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
  roughness: 0.38,
  metalness: 0.25,
});
const MAT_PROJECTOR_CASE = new THREE.MeshStandardMaterial({
  color: '#e2e8f0',
  roughness: 0.4,
  metalness: 0.2,
});
const MAT_LAPTOP = new THREE.MeshStandardMaterial({
  color: '#475569',
  roughness: 0.35,
  metalness: 0.5,
});
const MAT_NOTEBOOK = new THREE.MeshStandardMaterial({
  color: '#2563eb',
  roughness: 0.65,
});

const _dummy = new THREE.Object3D();

export function ModelClassroomInterior({
  mats,
  chalkboardTex,
  castShad,
}: ModelClassroomInteriorProps) {
  const tvChannel = useTvChannel('bld-a1-tv', 1);
  const slideTex = useMemo(() => getTvChannelTexture(tvChannel, 'A1.101'), [tvChannel]);

  const deskCount = MODEL_CLASSROOM_A1.rowXs.length * MODEL_CLASSROOM_A1.colZs.length; // 4 x 2 = 8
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
    MODEL_CLASSROOM_A1.rowXs.forEach((rx) => {
      MODEL_CLASSROOM_A1.colZs.forEach((cz) => {
        const len = MODEL_CLASSROOM_A1.deskLength - 0.04; // 1.52m

        // 1. Student Desk Tabletop (student sits at +X facing -X toward podium)
        _dummy.position.set(rx - 0.12, 0.72, cz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(0.44, 0.045, len);
        _dummy.updateMatrix();
        deskTopsRef.current!.setMatrixAt(idx, _dummy.matrix);

        // 2. Front Modesty Panel (-X side of desk)
        _dummy.position.set(rx - 0.32, 0.49, cz);
        _dummy.scale.set(0.025, 0.42, len - 0.06);
        _dummy.updateMatrix();
        frontPanelsRef.current!.setMatrixAt(idx, _dummy.matrix);

        // 3. Long Student Bench (seat + backrest rail)
        _dummy.position.set(rx + 0.25, 0.43, cz);
        _dummy.scale.set(0.28, 0.04, len - 0.02);
        _dummy.updateMatrix();
        benchesRef.current!.setMatrixAt(idx * 2, _dummy.matrix);

        _dummy.position.set(rx + 0.37, 0.72, cz);
        _dummy.scale.set(0.03, 0.2, len - 0.04);
        _dummy.updateMatrix();
        benchesRef.current!.setMatrixAt(idx * 2 + 1, _dummy.matrix);

        // 4. Four Steel Leg Frames per set (2 under desk + 2 under bench)
        [-len * 0.42, len * 0.42].forEach((dz, li) => {
          _dummy.position.set(rx - 0.12, 0.35, cz + dz);
          _dummy.scale.set(0.4, 0.7, 0.045);
          _dummy.updateMatrix();
          steelLegsRef.current!.setMatrixAt(idx * 4 + li, _dummy.matrix);

          _dummy.position.set(rx + 0.25, 0.215, cz + dz);
          _dummy.scale.set(0.26, 0.43, 0.04);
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
  const podiumL = MODEL_CLASSROOM_A1.podiumMaxZ - MODEL_CLASSROOM_A1.podiumMinZ;
  const [tdx, tdy, tdz] = MODEL_CLASSROOM_A1.teacherDeskCenter;
  const [tdW, tdL] = MODEL_CLASSROOM_A1.teacherDeskSize;

  return (
    <group name="a1-model-classroom-interior">
      {/* 1. BỤC GIẢNG (Raised Wooden Lecture Podium along -X front wall) */}
      <group>
        <mesh
          position={[podiumCx, MODEL_CLASSROOM_A1.podiumHeight / 2, podiumCz]}
          scale={[podiumW, MODEL_CLASSROOM_A1.podiumHeight, podiumL]}
          geometry={UNIT_BOX}
          material={MAT_PODIUM_TOP}
          castShadow={castShad}
          receiveShadow={castShad}
        />
        <mesh
          position={[MODEL_CLASSROOM_A1.podiumMaxX + 0.09, 0.045, podiumCz]}
          scale={[0.18, 0.09, podiumL - 0.16]}
          geometry={UNIT_BOX}
          material={MAT_PODIUM_TRIM}
          receiveShadow={castShad}
        />
      </group>

      {/* 2. BÀN GIÁO VIÊN & GHẾ ĐỨNG LỚP (Mounted on Podium facing +X) */}
      <group position={[tdx, tdy, tdz]}>
        {/* Desk Tabletop */}
        <mesh
          position={[0, 0.72, 0]}
          scale={[tdW, 0.055, tdL]}
          geometry={UNIT_BOX}
          material={MAT_TEACHER_WOOD}
          castShadow={castShad}
          receiveShadow={castShad}
        />
        {/* Front Modesty Board (+X facing students) */}
        <mesh
          position={[tdW / 2 - 0.04, 0.36, 0]}
          scale={[0.04, 0.68, tdL - 0.08]}
          geometry={UNIT_BOX}
          material={MAT_TEACHER_WOOD}
          castShadow={castShad}
        />
        {/* Side Legs */}
        {[-tdL / 2 + 0.05, tdL / 2 - 0.05].map((lz, i) => (
          <mesh
            key={`td-leg-${i}`}
            position={[0, 0.35, lz]}
            scale={[tdW - 0.06, 0.7, 0.05]}
            geometry={UNIT_BOX}
            material={MAT_TEACHER_WOOD}
          />
        ))}
        {/* Open Laptop & Textbook on Teacher Desk */}
        <group position={[-0.04, 0.75, -0.18]}>
          <mesh position={[0, 0.012, 0]} scale={[0.24, 0.02, 0.32]} geometry={UNIT_BOX} material={MAT_LAPTOP} />
          <mesh
            position={[-0.12, 0.11, 0]}
            rotation={[0, 0, -0.26]}
            scale={[0.02, 0.21, 0.32]}
            geometry={UNIT_BOX}
            material={MAT_LAPTOP}
          />
          <mesh position={[-0.1, 0.11, 0]} rotation={[0, 0, -0.26]} scale={[0.01, 0.18, 0.28]} geometry={UNIT_BOX} material={mats.stuccoWhite} />
        </group>
        <mesh position={[0.05, 0.765, 0.36]} rotation={[0, 0.14, 0]} scale={[0.22, 0.035, 0.28]} geometry={UNIT_BOX} material={MAT_NOTEBOOK} />

        {/* Teacher Wooden Chair behind desk (-X side) */}
        <group position={[-0.52, 0, 0]}>
          <mesh position={[0, 0.44, 0]} scale={[0.42, 0.045, 0.44]} geometry={UNIT_BOX} material={MAT_TEACHER_WOOD} />
          <mesh position={[-0.19, 0.68, 0]} scale={[0.04, 0.44, 0.42]} geometry={UNIT_BOX} material={MAT_TEACHER_WOOD} />
          {[-0.17, 0.17].map((cx) =>
            [-0.18, 0.18].map((cz, ci) => (
              <mesh
                key={`tc-leg-${cx}-${ci}`}
                position={[cx, 0.22, cz]}
                scale={[0.04, 0.44, 0.04]}
                geometry={UNIT_BOX}
                material={MAT_STEEL_LEG}
              />
            ))
          )}
        </group>
      </group>

      {/* 3. BẢNG XANH TREO TƯỜNG (-X wall facing +X) */}
      <group position={[-8.78, 1.68, -1.72]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0, -0.02]} scale={[2.86, 1.2, 0.04]} geometry={UNIT_BOX} material={MAT_TEACHER_WOOD} castShadow={castShad} />
        <mesh position={[0, 0, 0.008]} material={chalkboardTex ? undefined : MAT_CHALKBOARD_FALLBACK}>
          <planeGeometry args={[2.7, 1.06]} />
          {chalkboardTex && <meshStandardMaterial map={chalkboardTex} roughness={0.62} />}
        </mesh>
        {/* Chalk tray ledge & chalk sticks */}
        <mesh position={[0, -0.57, 0.05]} scale={[2.78, 0.045, 0.1]} geometry={UNIT_BOX} material={MAT_TEACHER_WOOD} />
        <mesh position={[-0.4, -0.53, 0.06]} scale={[0.14, 0.035, 0.05]} geometry={UNIT_BOX} material={MAT_LAPTOP} />
        <mesh position={[0.2, -0.535, 0.06]} scale={[0.08, 0.02, 0.02]} geometry={UNIT_BOX} material={mats.stuccoWhite} />
      </group>

      {/* 4. 1 TIVI / MÀN CHIẾU TREO TƯỜNG (-X wall facing +X beside chalkboard) */}
      <group position={[-8.78, 1.74, 0.56]} rotation={[0, Math.PI / 2, 0]}>
        {/* Rolled Motorized Projection Screen Housing above TV */}
        <mesh position={[0, 0.58, 0.04]} scale={[1.64, 0.1, 0.1]} geometry={UNIT_BOX} material={MAT_PROJECTOR_CASE} />
        {/* TV Mount & Frame */}
        <mesh position={[0, 0, -0.02]} scale={[0.3, 0.16, 0.05]} geometry={UNIT_BOX} material={MAT_STEEL_LEG} />
        <mesh scale={[1.48, 0.86, 0.05]} geometry={UNIT_BOX} material={MAT_TV_BEZEL} castShadow={castShad} />
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[1.38, 0.76]} />
          <meshStandardMaterial
            map={slideTex}
            emissive={tvChannel === 0 ? '#000000' : '#ffffff'}
            emissiveMap={tvChannel === 0 ? null : slideTex}
            emissiveIntensity={tvChannel === 0 ? 0 : 0.4}
            roughness={tvChannel === 0 ? 0.55 : 0.22}
          />
        </mesh>
      </group>

      {/* 5. 4 DÃY BÀN GHẾ SINH VIÊN (4 Rows x 2 Columns = 8 Twin Sets via InstancedMesh) */}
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
        args={[UNIT_BOX, MAT_STUDENT_WOOD, deskCount * 2]}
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
