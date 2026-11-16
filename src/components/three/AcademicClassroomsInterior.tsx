import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  AcademicRoomPlan,
  getAcademicRoomPlan,
  isAcademicClassroomRoom,
} from '../../data/classroomLayout';
import { isLectureHallBuilding } from '../../data/cZoneLayout';
import {
  getBuildingLayout,
  WORLD_FLOOR_H,
  WORLD_PLINTH_H,
} from '../../data/inWorldBuildings';
import { WalkableBuildingDef } from '../../types/campus';
import { getWhiteboardTexture } from '../../utils/textures';
import { getTvChannelTexture } from '../../utils/tvTexture';
import { useTvChannel } from './TvStateContext';

interface AcademicClassroomsInteriorProps {
  def: WalkableBuildingDef;
  castShad: boolean;
}

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const UNIT_PLANE = new THREE.PlaneGeometry(1, 1);

const MAT_PODIUM_TILE = new THREE.MeshStandardMaterial({
  color: '#eaecef',
  roughness: 0.42,
  metalness: 0.06,
});
const MAT_PODIUM_EDGE = new THREE.MeshStandardMaterial({
  color: '#cbd5e1',
  roughness: 0.55,
});
const MAT_OAK_WOOD = new THREE.MeshStandardMaterial({
  color: '#c98e52',
  roughness: 0.52,
  metalness: 0.04,
});
const MAT_OAK_CUBBY = new THREE.MeshStandardMaterial({
  color: '#b4783e',
  roughness: 0.6,
});
const MAT_STEEL_FRAME = new THREE.MeshStandardMaterial({
  color: '#64748b',
  roughness: 0.42,
  metalness: 0.58,
});
const MAT_TEACHER_WOOD = new THREE.MeshStandardMaterial({
  color: '#6b3e21',
  roughness: 0.56,
});
const MAT_TV_FRAME = new THREE.MeshStandardMaterial({
  color: '#090d16',
  roughness: 0.25,
  metalness: 0.35,
});
const MAT_WB_FRAME = new THREE.MeshStandardMaterial({
  color: '#94a3b8',
  roughness: 0.36,
  metalness: 0.6,
});
const MAT_FAN_WHITE = new THREE.MeshStandardMaterial({
  color: '#f1f5f9',
  roughness: 0.38,
});
const MAT_TUBE_LIGHT = new THREE.MeshStandardMaterial({
  color: '#ffffff',
  emissive: '#fef9c3',
  emissiveIntensity: 0.65,
  roughness: 0.25,
});

const _dummy = new THREE.Object3D();

interface RoomInstance {
  floorY: number;
  plan: AcademicRoomPlan;
}

export function AcademicClassroomsInterior({
  def,
  castShad,
}: AcademicClassroomsInteriorProps) {
  const layout = useMemo(() => getBuildingLayout(def), [def]);
  const isC8C9 = isLectureHallBuilding(def.id);
  const tvChannel = useTvChannel(`${def.id}-tv`, isC8C9 ? 1 : 0);
  const tvTex = useMemo(() => getTvChannelTexture(tvChannel, def.code), [tvChannel, def.code]);
  const wbTex = useMemo(() => getWhiteboardTexture(), []);

  const roomInstances = useMemo<RoomInstance[]>(() => {
    const list: RoomInstance[] = [];
    for (let fIdx = 0; fIdx < def.floors; fIdx++) {
      const floorY = WORLD_PLINTH_H + fIdx * WORLD_FLOOR_H;
      for (let rIdx = 0; rIdx < layout.rooms.length; rIdx++) {
        if (!isAcademicClassroomRoom(def, fIdx, rIdx)) continue;
        const rm = layout.rooms[rIdx];
        list.push({
          floorY,
          plan: getAcademicRoomPlan(def, layout, rm),
        });
      }
    }
    return list;
  }, [def, layout]);

  const totalRooms = roomInstances.length;
  const totalDesks = useMemo(
    () => roomInstances.reduce((acc, r) => acc + r.plan.desks.length, 0),
    [roomInstances]
  );
  const totalFans = useMemo(
    () => roomInstances.reduce((acc, r) => acc + r.plan.fanCentersX.length, 0),
    [roomInstances]
  );

  const podiumRef = useRef<THREE.InstancedMesh>(null);
  const podiumTrimRef = useRef<THREE.InstancedMesh>(null);
  const teacherWoodRef = useRef<THREE.InstancedMesh>(null);
  const blackPartsRef = useRef<THREE.InstancedMesh>(null);
  const tvScreenRef = useRef<THREE.InstancedMesh>(null);
  const wbFrameRef = useRef<THREE.InstancedMesh>(null);
  const wbFaceRef = useRef<THREE.InstancedMesh>(null);
  const deskTopRef = useRef<THREE.InstancedMesh>(null);
  const deskCubbyRef = useRef<THREE.InstancedMesh>(null);
  const benchRef = useRef<THREE.InstancedMesh>(null);
  const steelFrameRef = useRef<THREE.InstancedMesh>(null);
  const fanPartsRef = useRef<THREE.InstancedMesh>(null);
  const lightRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    if (totalRooms === 0) return;
    if (
      !podiumRef.current ||
      !podiumTrimRef.current ||
      !teacherWoodRef.current ||
      !blackPartsRef.current ||
      !tvScreenRef.current ||
      !wbFrameRef.current ||
      !wbFaceRef.current ||
      !deskTopRef.current ||
      !deskCubbyRef.current ||
      !benchRef.current ||
      !steelFrameRef.current ||
      !fanPartsRef.current ||
      !lightRef.current
    ) {
      return;
    }

    let tWoodIdx = 0;
    let blkIdx = 0;
    let wbIdx = 0;
    let deskIdx = 0;
    let steelIdx = 0;
    let fanIdx = 0;
    let lightIdx = 0;

    const ceilY = WORLD_FLOOR_H - 0.17;

    roomInstances.forEach(({ floorY, plan }, rI) => {
      // 1. Podium (bục giảng)
      _dummy.position.set(plan.podiumCx, floorY + plan.podiumH / 2, plan.podiumCz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(plan.podiumW, plan.podiumH, plan.podiumL);
      _dummy.updateMatrix();
      podiumRef.current!.setMatrixAt(rI, _dummy.matrix);

      _dummy.position.set(
        plan.podiumCx + plan.podiumW / 2 + 0.02,
        floorY + plan.podiumH / 2,
        plan.podiumCz
      );
      _dummy.scale.set(0.04, plan.podiumH, plan.podiumL);
      _dummy.updateMatrix();
      podiumTrimRef.current!.setMatrixAt(rI, _dummy.matrix);

      // 2. Teacher Desk + Modesty Board + Podium Lectern (4 wood parts) + Chair + Monitor + TV Frame + 2 Speakers (6 black parts)
      const pTop = floorY + plan.podiumH;
      _dummy.position.set(plan.teacherX, pTop + 0.72, plan.teacherZ);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(0.56, 0.05, 1.04);
      _dummy.updateMatrix();
      teacherWoodRef.current!.setMatrixAt(tWoodIdx++, _dummy.matrix);

      _dummy.position.set(plan.teacherX + 0.24, pTop + 0.36, plan.teacherZ);
      _dummy.scale.set(0.04, 0.68, 0.96);
      _dummy.updateMatrix();
      teacherWoodRef.current!.setMatrixAt(tWoodIdx++, _dummy.matrix);

      // Podium Lectern (Bục phát biểu) on +Z side of podium
      _dummy.position.set(plan.lecternX, pTop + 0.52, plan.lecternZ);
      _dummy.scale.set(0.42, 1.04, 0.5);
      _dummy.updateMatrix();
      teacherWoodRef.current!.setMatrixAt(tWoodIdx++, _dummy.matrix);

      _dummy.position.set(plan.lecternX - 0.02, pTop + 1.06, plan.lecternZ);
      _dummy.rotation.set(0, 0, -0.18);
      _dummy.scale.set(0.48, 0.045, 0.56);
      _dummy.updateMatrix();
      teacherWoodRef.current!.setMatrixAt(tWoodIdx++, _dummy.matrix);
      _dummy.rotation.set(0, 0, 0);

      // Teacher black chair seat + backrest
      _dummy.position.set(plan.teacherX - 0.36, pTop + 0.43, plan.teacherZ);
      _dummy.scale.set(0.4, 0.05, 0.42);
      _dummy.updateMatrix();
      blackPartsRef.current!.setMatrixAt(blkIdx++, _dummy.matrix);

      _dummy.position.set(plan.teacherX - 0.54, pTop + 0.68, plan.teacherZ);
      _dummy.scale.set(0.05, 0.42, 0.4);
      _dummy.updateMatrix();
      blackPartsRef.current!.setMatrixAt(blkIdx++, _dummy.matrix);

      // Desktop monitor on teacher desk corner
      _dummy.position.set(plan.teacherX + 0.06, pTop + 0.94, plan.teacherZ - 0.28);
      _dummy.scale.set(0.04, 0.32, 0.48);
      _dummy.updateMatrix();
      blackPartsRef.current!.setMatrixAt(blkIdx++, _dummy.matrix);

      // Center Smart TV housing bezel on -X wall
      _dummy.position.set(plan.frontWallX + 0.04, floorY + 1.88, plan.tvZ);
      _dummy.scale.set(0.06, plan.tvH, plan.tvW);
      _dummy.updateMatrix();
      blackPartsRef.current!.setMatrixAt(blkIdx++, _dummy.matrix);

      // 2 Wall Speakers flanking front wall corners
      [plan.roomMidZ - plan.roomD * 0.42, plan.roomMidZ + plan.roomD * 0.42].forEach((sz) => {
        _dummy.position.set(plan.frontWallX + 0.11, floorY + 2.66, sz);
        _dummy.scale.set(0.16, 0.26, 0.18);
        _dummy.updateMatrix();
        blackPartsRef.current!.setMatrixAt(blkIdx++, _dummy.matrix);
      });

      // Center Smart TV Screen plane facing +X
      _dummy.position.set(plan.frontWallX + 0.075, floorY + 1.88, plan.tvZ);
      _dummy.rotation.set(0, Math.PI / 2, 0);
      _dummy.scale.set(plan.tvW - 0.08, plan.tvH - 0.08, 1);
      _dummy.updateMatrix();
      tvScreenRef.current!.setMatrixAt(rI, _dummy.matrix);

      // 3. Flanking Two Whiteboards (Frame + Dry-Erase Face)
      [plan.wbLeftZ, plan.wbRightZ].forEach((wz) => {
        _dummy.position.set(plan.frontWallX + 0.025, floorY + 1.86, wz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(0.035, plan.wbH + 0.06, plan.wbW + 0.06);
        _dummy.updateMatrix();
        wbFrameRef.current!.setMatrixAt(wbIdx, _dummy.matrix);

        _dummy.position.set(plan.frontWallX + 0.046, floorY + 1.86, wz);
        _dummy.rotation.set(0, Math.PI / 2, 0);
        _dummy.scale.set(plan.wbW, plan.wbH, 1);
        _dummy.updateMatrix();
        wbFaceRef.current!.setMatrixAt(wbIdx, _dummy.matrix);
        wbIdx++;
      });

      // 4. Student Desks, Under-Desk Book Cubbies, Attached Benches & Steel Sled Frames
      plan.desks.forEach((d) => {
        // Oak Desk Top
        _dummy.position.set(d.x - 0.13, floorY + 0.72, d.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(0.42, 0.042, d.length);
        _dummy.updateMatrix();
        deskTopRef.current!.setMatrixAt(deskIdx, _dummy.matrix);

        // Oak Under-desk Book Cubby Shelf & Backboard
        _dummy.position.set(d.x - 0.16, floorY + 0.57, d.z);
        _dummy.scale.set(0.3, 0.03, d.length - 0.08);
        _dummy.updateMatrix();
        deskCubbyRef.current!.setMatrixAt(deskIdx * 2, _dummy.matrix);

        _dummy.position.set(d.x - 0.31, floorY + 0.63, d.z);
        _dummy.scale.set(0.025, 0.15, d.length - 0.08);
        _dummy.updateMatrix();
        deskCubbyRef.current!.setMatrixAt(deskIdx * 2 + 1, _dummy.matrix);

        // Attached Wooden Student Bench Plank (no high wooden backrest, matches photos)
        _dummy.position.set(d.x + 0.22, floorY + 0.43, d.z);
        _dummy.scale.set(0.26, 0.04, d.length);
        _dummy.updateMatrix();
        benchRef.current!.setMatrixAt(deskIdx, _dummy.matrix);

        // Grey Steel Sled Frames on both ends of the twin unit (2 verticals + 1 bottom runner + 1 bench post = 4 bars x 2 ends)
        [-d.length * 0.43, d.length * 0.43].forEach((endOff) => {
          const lz = d.z + endOff;
          // Front desk upright
          _dummy.position.set(d.x - 0.28, floorY + 0.35, lz);
          _dummy.scale.set(0.035, 0.7, 0.035);
          _dummy.updateMatrix();
          steelFrameRef.current!.setMatrixAt(steelIdx++, _dummy.matrix);

          // Bench upright
          _dummy.position.set(d.x + 0.22, floorY + 0.21, lz);
          _dummy.scale.set(0.035, 0.42, 0.035);
          _dummy.updateMatrix();
          steelFrameRef.current!.setMatrixAt(steelIdx++, _dummy.matrix);

          // Bottom steel sled runner connecting desk + bench
          _dummy.position.set(d.x - 0.02, floorY + 0.02, lz);
          _dummy.scale.set(0.56, 0.032, 0.035);
          _dummy.updateMatrix();
          steelFrameRef.current!.setMatrixAt(steelIdx++, _dummy.matrix);
        });

        deskIdx++;
      });

      // 5. Ceiling Fans (2 white 3-blade fans per wide room) & Fluorescent Lights
      plan.fanCentersX.forEach((fx) => {
        // Downrod + hub
        _dummy.position.set(fx, floorY + ceilY - 0.2, plan.roomMidZ);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(0.08, 0.4, 0.08);
        _dummy.updateMatrix();
        fanPartsRef.current!.setMatrixAt(fanIdx++, _dummy.matrix);

        // 3 Fan Blades
        [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((ang) => {
          _dummy.position.set(
            fx + Math.cos(ang) * 0.28,
            floorY + ceilY - 0.38,
            plan.roomMidZ + Math.sin(ang) * 0.28
          );
          _dummy.rotation.set(0, -ang, 0);
          _dummy.scale.set(0.52, 0.02, 0.11);
          _dummy.updateMatrix();
          fanPartsRef.current!.setMatrixAt(fanIdx++, _dummy.matrix);
        });
      });

      // 2 Fluorescent tube lights + 1 AC unit box on back window wall
      [plan.roomMidZ - plan.roomD * 0.24, plan.roomMidZ + plan.roomD * 0.24].forEach((lz) => {
        _dummy.position.set(plan.podiumCx + plan.roomW * 0.36, floorY + ceilY - 0.03, lz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(Math.min(1.6, plan.roomW * 0.36), 0.05, 0.12);
        _dummy.updateMatrix();
        lightRef.current!.setMatrixAt(lightIdx++, _dummy.matrix);
      });
    });

    [
      podiumRef,
      podiumTrimRef,
      teacherWoodRef,
      blackPartsRef,
      tvScreenRef,
      wbFrameRef,
      wbFaceRef,
      deskTopRef,
      deskCubbyRef,
      benchRef,
      steelFrameRef,
      fanPartsRef,
      lightRef,
    ].forEach((ref) => {
      if (!ref.current) return;
      ref.current.instanceMatrix.needsUpdate = true;
      ref.current.computeBoundingSphere();
    });
  }, [roomInstances, totalRooms]);

  if (totalRooms === 0) return null;

  return (
    <group name={`academic-classrooms-${def.id}`}>
      {/* Raised Tiled Podiums */}
      <instancedMesh
        ref={podiumRef}
        args={[UNIT_BOX, MAT_PODIUM_TILE, totalRooms]}
        receiveShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={podiumTrimRef}
        args={[UNIT_BOX, MAT_PODIUM_EDGE, totalRooms]}
        frustumCulled={false}
      />

      {/* Teacher Desks & Podium Lecterns */}
      <instancedMesh
        ref={teacherWoodRef}
        args={[UNIT_BOX, MAT_TEACHER_WOOD, totalRooms * 4]}
        castShadow={castShad}
        frustumCulled={false}
      />

      {/* Black Teacher Chair, Monitor, Smart TV Bezel & Speakers */}
      <instancedMesh
        ref={blackPartsRef}
        args={[UNIT_BOX, MAT_TV_FRAME, totalRooms * 6]}
        castShadow={castShad}
        frustumCulled={false}
      />

      {/* Center Smart TV Screen */}
      <instancedMesh
        ref={tvScreenRef}
        args={[UNIT_PLANE, undefined, totalRooms]}
        frustumCulled={false}
      >
        <meshStandardMaterial
          map={tvTex}
          emissive={tvChannel === 0 ? '#000000' : '#ffffff'}
          emissiveMap={tvChannel === 0 ? null : tvTex}
          emissiveIntensity={tvChannel === 0 ? 0 : 0.42}
          roughness={tvChannel === 0 ? 0.18 : 0.24}
          metalness={tvChannel === 0 ? 0.25 : 0.05}
        />
      </instancedMesh>

      {/* Two Flanking Whiteboards */}
      <instancedMesh
        ref={wbFrameRef}
        args={[UNIT_BOX, MAT_WB_FRAME, totalRooms * 2]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={wbFaceRef}
        args={[UNIT_PLANE, undefined, totalRooms * 2]}
        frustumCulled={false}
      >
        <meshStandardMaterial map={wbTex} roughness={0.28} metalness={0.04} />
      </instancedMesh>

      {/* Light-Oak Student Desks, Book Cubbies, Attached Benches & Steel Sled Frames */}
      <instancedMesh
        ref={deskTopRef}
        args={[UNIT_BOX, MAT_OAK_WOOD, totalDesks]}
        castShadow={castShad}
        receiveShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={deskCubbyRef}
        args={[UNIT_BOX, MAT_OAK_CUBBY, totalDesks * 2]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={benchRef}
        args={[UNIT_BOX, MAT_OAK_WOOD, totalDesks]}
        castShadow={castShad}
        receiveShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={steelFrameRef}
        args={[UNIT_BOX, MAT_STEEL_FRAME, totalDesks * 6]}
        frustumCulled={false}
      />

      {/* White Ceiling Fans & Fluorescent Tube Lights */}
      <instancedMesh
        ref={fanPartsRef}
        args={[UNIT_BOX, MAT_FAN_WHITE, totalFans * 4]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={lightRef}
        args={[UNIT_BOX, MAT_TUBE_LIGHT, totalRooms * 2]}
        frustumCulled={false}
      />

      {/* Ceiling Projector on C8/C9 Floor 2 */}
      {isC8C9 &&
        roomInstances.map(({ floorY, plan }, idx) => (
          <group
            key={`c89-proj-${idx}`}
            position={[plan.frontWallX + 2.8, floorY + WORLD_FLOOR_H - 0.62, plan.tvZ]}
          >
            <mesh position={[0, 0.22, 0]} material={MAT_STEEL_FRAME}>
              <cylinderGeometry args={[0.03, 0.03, 0.44, 6]} />
            </mesh>
            <mesh material={MAT_FAN_WHITE}>
              <boxGeometry args={[0.36, 0.12, 0.32]} />
            </mesh>
            <mesh position={[-0.19, -0.01, 0]} material={MAT_TV_FRAME}>
              <boxGeometry args={[0.05, 0.06, 0.08]} />
            </mesh>
          </group>
        ))}
    </group>
  );
}
