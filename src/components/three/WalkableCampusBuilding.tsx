import { MutableRefObject, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getBuildingLayout,
  WORLD_CORRIDOR_DEPTH,
  WORLD_FLOOR_H,
  WORLD_PLINTH_H,
} from '../../data/inWorldBuildings';
import { GamePhase, WalkableBuildingDef } from '../../types/campus';
import { isCampusBoxVisible } from '../../utils/campusCulling';
import { CampusMaterialPalette, getSignMaterial } from '../../utils/materials';
import {
  getChalkboardTexture,
  getDoanTnHeaderTexture,
  getDoanTnSloganTexture,
  getSignTexture,
} from '../../utils/textures';
import { DetailLevel, useNearBuilding } from './BuildingLOD';
import { BuildingSign } from './BuildingSign';
import { AcademicClassroomsInterior } from './AcademicClassroomsInterior';
import { AdminOfficesInterior } from './AdminOfficesInterior';
import { CanteenInterior } from './CanteenInterior';
import { ModelClassroomInterior } from './ModelClassroomInterior';
import { TieredLectureHallInterior } from './TieredLectureHallInterior';
import {
  getAdminDoorSignShort,
  isAdminOfficeBuilding,
} from '../../data/adminOfficeLayout';
import { isAcademicClassroomRoom } from '../../data/classroomLayout';
import {
  getSkybridgeBalconyGaps,
  isInsideSkybridgeBalconyGap,
  isLectureHallBuilding,
} from '../../data/cZoneLayout';

interface WalkableCampusBuildingProps {
  def: WalkableBuildingDef;
  mats: CampusMaterialPalette;
  lod: DetailLevel;
  castShad: boolean;
  gamePhase: GamePhase;
  playerPosRef: MutableRefObject<THREE.Vector3>;
}

const SHARED_GDQP_DARK_GREEN = new THREE.MeshStandardMaterial({
  color: '#1b4d3e',
  roughness: 0.56,
  metalness: 0.08,
});
const SHARED_WOOD = new THREE.MeshStandardMaterial({
  color: '#7c4d2b',
  roughness: 0.68,
});
const SHARED_WOOD_LIGHT = new THREE.MeshStandardMaterial({
  color: '#c49664',
  roughness: 0.64,
});
const SHARED_TILE_FLOOR = new THREE.MeshStandardMaterial({
  color: '#dcd7cc',
  roughness: 0.72,
  metalness: 0.04,
});
const SHARED_GLASS_CLEAR = new THREE.MeshPhysicalMaterial({
  color: '#1e6e68',
  roughness: 0.1,
  metalness: 0.15,
  transparent: true,
  opacity: 0.42,
  depthWrite: false,
  clearcoat: 0.8,
});
const SHARED_WINDOW_PANE = new THREE.MeshStandardMaterial({
  color: '#234a54',
  roughness: 0.18,
  metalness: 0.15,
  transparent: true,
  opacity: 0.48,
});
const SHARED_BED_SHEET = new THREE.MeshStandardMaterial({
  color: '#f1f5f9',
  roughness: 0.85,
});
const SHARED_ARMY_BLANKET = new THREE.MeshStandardMaterial({
  color: '#345e37',
  roughness: 0.84,
});
const SHARED_CEILING_LIGHT = new THREE.MeshStandardMaterial({
  color: '#fefce8',
  emissive: '#fef3c7',
  emissiveIntensity: 0.55,
  roughness: 0.3,
});
const SHARED_B5_NAVY_CLAD = new THREE.MeshStandardMaterial({
  color: '#1e3448',
  roughness: 0.45,
  metalness: 0.14,
});
const SHARED_B5_DARK_GLASS = new THREE.MeshStandardMaterial({
  color: '#103752',
  roughness: 0.14,
  metalness: 0.28,
  transparent: true,
  opacity: 0.88,
});
const SHARED_GRANITE_DARK = new THREE.MeshStandardMaterial({
  color: '#1e2530',
  roughness: 0.72,
});
const BUILDING_UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const _bldDummy = new THREE.Object3D();

function PitchedHippedRoof({
  width,
  depth,
  height,
  yBase,
  material,
  trimMaterial,
  castShad,
}: {
  width: number;
  depth: number;
  height: number;
  yBase: number;
  material: THREE.Material;
  trimMaterial: THREE.Material;
  castShad: boolean;
}) {
  const geom = useMemo(() => {
    const hw = width / 2 + 0.48;
    const hd = depth / 2 + 0.48;
    const ridgeW = Math.max(0, hw - hd * 0.82);
    const ridgeD = Math.max(0, hd - hw * 0.82);
    const rx = width >= depth ? ridgeW : 0;
    const rz = depth > width ? ridgeD : 0;

    const vertices = new Float32Array([
      -hw, 0, hd, hw, 0, hd, rx, height, rz,
      -hw, 0, hd, rx, height, rz, -rx, height, -rz,
      hw, 0, hd, hw, 0, -hd, rx, height, -rz,
      hw, 0, hd, rx, height, -rz, rx, height, rz,
      hw, 0, -hd, -hw, 0, -hd, -rx, height, -rz,
      hw, 0, -hd, -rx, height, -rz, rx, height, -rz,
      -hw, 0, -hd, -hw, 0, hd, -rx, height, rz,
      -hw, 0, -hd, -rx, height, rz, -rx, height, -rz,
    ]);

    const uvs = new Float32Array(24 * 2);
    for (let i = 0; i < 24; i++) {
      uvs[i * 2] = (vertices[i * 3] + vertices[i * 3 + 2]) * 0.12;
      uvs[i * 2 + 1] = vertices[i * 3 + 1] * 0.35;
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    return g;
  }, [width, depth, height]);

  useEffect(() => {
    return () => {
      geom.dispose();
    };
  }, [geom]);

  return (
    <group position={[0, yBase, 0]}>
      <mesh position={[0, 0.14, 0]} material={trimMaterial} castShadow={castShad}>
        <boxGeometry args={[width + 0.88, 0.28, depth + 0.88]} />
      </mesh>
      <mesh position={[0, 0.28, 0]} geometry={geom} material={material} castShadow={castShad} />
    </group>
  );
}

export function WalkableCampusBuilding({
  def,
  mats,
  lod,
  castShad,
  gamePhase,
  playerPosRef,
}: WalkableCampusBuildingProps) {
  const isNear30m = useNearBuilding(def.center, 30, gamePhase, playerPosRef);
  const layout = useMemo(() => getBuildingLayout(def), [def]);
  const { halfW, halfD, corridorZMin, stairMinX, stairMaxX, stairMidX, stairTurnZ, rooms } =
    layout;
  const totalHeight = def.floors * WORLD_FLOOR_H;
  const hasStairs = def.stairSide !== 'none' && def.floors > 1;
  const stairW = stairMaxX - stairMinX;

  const wallMat =
    def.style === 'gdqp_gold'
      ? mats.stuccoGold
      : def.style === 'white_modern' || def.style === 'c5_foreign'
      ? mats.stuccoWhite
      : def.style === 'warm_terracotta'
      ? mats.stuccoWarm
      : mats.stuccoCream;

  const roofMat =
    def.style === 'warm_terracotta' || def.style === 'cream_terracotta'
      ? mats.roofBurgundyTile
      : mats.roofRedTile;

  const railMat =
    def.style === 'c5_foreign'
      ? mats.metalDark
      : def.style === 'c3_pink'
      ? mats.pinkTerracotta
      : def.style === 'b_red_band'
      ? mats.crimsonRed
      : def.style === 'gdqp_gold'
      ? mats.stuccoGold
      : def.style === 'warm_terracotta'
      ? mats.terracottaBand
      : mats.stuccoWhite;

  const winFrameMat =
    def.style === 'gdqp_gold' ||
    isLectureHallBuilding(def.id) ||
    def.id === 'bld-b8'
      ? SHARED_GDQP_DARK_GREEN
      : def.style === 'c5_foreign' || def.id === 'bld-b5'
      ? SHARED_WOOD
      : def.style === 'b_red_band'
      ? mats.crimsonRed
      : mats.stuccoWhite;

  const colCount = Math.max(3, Math.floor(def.width / 4.2) + 1);
  const colXs = useMemo(() => {
    const arr: number[] = [];
    for (let i = 0; i < colCount; i++) {
      arr.push(-halfW + 0.22 + ((def.width - 0.44) * i) / Math.max(1, colCount - 1));
    }
    return arr;
  }, [colCount, def.width, halfW]);

  const chalkboardTex = useMemo(
    () => (isNear30m ? getChalkboardTexture(def.boardSubject, def.boardLines) : null),
    [def.boardLines, def.boardSubject, isNear30m]
  );

  const emblemTex = useMemo(
    () =>
      def.hasGdqpEmblem
        ? getSignTexture('ĐH HẢI PHÒNG', '#0c54aa', '#fde68a', 'GDQP - AN NINH')
        : def.id === 'bld-c5'
        ? getSignTexture('TRƯỜNG ĐẠI HỌC HẢI PHÒNG', '#1f2937', '#f8fafc', 'KHOA NGOẠI NGỮ · NHÀ C5')
        : def.id === 'bld-a1'
        ? getSignTexture('TRƯỜNG ĐẠI HỌC HẢI PHÒNG', '#a61c1c', '#fef08a')
        : def.id === 'bld-c2'
        ? getSignTexture('XÂY DỰNG TRƯỜNG ĐH HẢI PHÒNG', '#1d56b0', '#ffffff', 'KHOA TOÁN & KHTN · C1–C2')
        : def.id === 'bld-b5'
        ? getSignTexture('TRƯỜNG ĐẠI HỌC HẢI PHÒNG', '#253c52', '#ffffff')
        : null,
    [def.hasGdqpEmblem, def.id]
  );

  const bannerBlueTex = useMemo(
    () =>
      def.hasBanners
        ? getSignTexture('THI ĐUA DẠY TỐT - HỌC TỐT', '#0d56ad', '#ffffff')
        : null,
    [def.hasBanners]
  );
  const bannerRedTex = useMemo(
    () =>
      def.hasBanners
        ? getSignTexture('KỶ LUẬT LÀ SỨC MẠNH QUÂN ĐỘI', '#a82222', '#fef08a')
        : null,
    [def.hasBanners]
  );

  const doanTnHeaderTex = useMemo(
    () => (def.id === 'bld-b8' ? getDoanTnHeaderTexture() : null),
    [def.id]
  );
  const doanTnSloganTex = useMemo(
    () => (def.id === 'bld-b8' ? getDoanTnSloganTexture() : null),
    [def.id]
  );

  const signY = Math.min(WORLD_PLINTH_H + totalHeight - 0.7, Math.max(3.6, totalHeight * 0.54));
  const sides = def.signSides ?? ['front', 'back'];

  const showDetailed = lod !== 'low';
  const showFurniture = isNear30m;
  const rootRef = useRef<THREE.Group>(null);
  const stairInstRef = useRef<THREE.InstancedMesh>(null);
  const colInstRef = useRef<THREE.InstancedMesh>(null);
  const winPaneInstRef = useRef<THREE.InstancedMesh>(null);
  const winFrameInstRef = useRef<THREE.InstancedMesh>(null);
  const pergolaFinInstRef = useRef<THREE.InstancedMesh>(null);

  useFrame(() => {
    if (!rootRef.current) return;
    rootRef.current.visible = isCampusBoxVisible(
      def.center[0],
      WORLD_PLINTH_H + totalHeight * 0.5,
      def.center[1],
      halfW + 1.2,
      totalHeight * 0.5 + 2.5,
      halfD + 1.4,
      def.rotationY,
      def.id,
      24
    );
  });

  const stairStepCount = hasStairs ? (def.floors - 1) * 16 : 0;
  const windowWingCount = useMemo(() => {
    let n = 0;
    for (let i = 0; i < rooms.length; i++) {
      const r = rooms[i];
      if (Math.max(0.1, r.doorMinX - r.minX) > 0.75) n++;
      if (Math.max(0.1, r.maxX - r.doorMaxX) > 0.75) n++;
    }
    return n * def.floors;
  }, [def.floors, rooms]);

  useLayoutEffect(() => {
    if (stairInstRef.current && stairStepCount > 0) {
      const spanZ = Math.max(1.2, corridorZMin - stairTurnZ);
      const laneW = stairW * 0.44;
      const stepD = spanZ / 7.5;
      let idx = 0;
      for (let fIdx = 0; fIdx < def.floors - 1; fIdx++) {
        const yFloor = WORLD_PLINTH_H + fIdx * WORLD_FLOOR_H;
        for (let sIdx = 0; sIdx < 8; sIdx++) {
          const t = (sIdx + 0.5) / 8;
          const stepZ1 = corridorZMin - t * spanZ;
          const stepY1 = yFloor + t * (WORLD_FLOOR_H / 2) - 0.09;
          const stepZ2 = stairTurnZ + t * spanZ;
          const stepY2 = yFloor + WORLD_FLOOR_H / 2 + t * (WORLD_FLOOR_H / 2) - 0.09;

          _bldDummy.position.set(stairMinX + stairW * 0.25, stepY1, stepZ1);
          _bldDummy.rotation.set(0, 0, 0);
          _bldDummy.scale.set(laneW, 0.18, stepD);
          _bldDummy.updateMatrix();
          stairInstRef.current.setMatrixAt(idx++, _bldDummy.matrix);

          _bldDummy.position.set(stairMaxX - stairW * 0.25, stepY2, stepZ2);
          _bldDummy.scale.set(laneW, 0.18, stepD);
          _bldDummy.updateMatrix();
          stairInstRef.current.setMatrixAt(idx++, _bldDummy.matrix);
        }
      }
      stairInstRef.current.instanceMatrix.needsUpdate = true;
      stairInstRef.current.computeBoundingBox();
      stairInstRef.current.computeBoundingSphere();
    }

    if (colInstRef.current && colXs.length > 0) {
      for (let i = 0; i < colXs.length; i++) {
        const cx = colXs[i];
        const truncateForSkybridge = isInsideSkybridgeBalconyGap(def.id, cx, 0.35);
        const colH = truncateForSkybridge ? WORLD_FLOOR_H : totalHeight;
        _bldDummy.position.set(cx, WORLD_PLINTH_H + colH / 2, halfD - 0.15);
        _bldDummy.rotation.set(0, 0, 0);
        _bldDummy.scale.set(0.32, colH, 0.3);
        _bldDummy.updateMatrix();
        colInstRef.current.setMatrixAt(i, _bldDummy.matrix);
      }
      colInstRef.current.instanceMatrix.needsUpdate = true;
      colInstRef.current.computeBoundingBox();
      colInstRef.current.computeBoundingSphere();
    }

    if (showDetailed && winPaneInstRef.current && winFrameInstRef.current && windowWingCount > 0) {
      const wallH = WORLD_FLOOR_H - 0.16;
      const paneH = wallH - 1.92;
      let pIdx = 0;
      let fIdxCount = 0;
      for (let fIdx = 0; fIdx < def.floors; fIdx++) {
        const yFloor = WORLD_PLINTH_H + fIdx * WORLD_FLOOR_H;
        const winY = yFloor + 1.72;
        for (let rIdx = 0; rIdx < rooms.length; rIdx++) {
          const r = rooms[rIdx];
          const leftSegW = Math.max(0.1, r.doorMinX - r.minX);
          const rightSegW = Math.max(0.1, r.maxX - r.doorMaxX);
          if (leftSegW > 0.75) {
            const wx = r.minX + leftSegW / 2;
            _bldDummy.position.set(wx, winY, corridorZMin);
            _bldDummy.rotation.set(0, 0, 0);
            _bldDummy.scale.set(leftSegW - 0.32, paneH, 0.05);
            _bldDummy.updateMatrix();
            winPaneInstRef.current.setMatrixAt(pIdx++, _bldDummy.matrix);

            _bldDummy.position.set(wx, winY + paneH / 2, corridorZMin);
            _bldDummy.scale.set(leftSegW - 0.24, 0.08, 0.12);
            _bldDummy.updateMatrix();
            winFrameInstRef.current.setMatrixAt(fIdxCount++, _bldDummy.matrix);

            _bldDummy.position.set(wx, winY - paneH / 2, corridorZMin);
            _bldDummy.scale.set(leftSegW - 0.24, 0.08, 0.12);
            _bldDummy.updateMatrix();
            winFrameInstRef.current.setMatrixAt(fIdxCount++, _bldDummy.matrix);
          }
          if (rightSegW > 0.75) {
            const wx = r.maxX - rightSegW / 2;
            _bldDummy.position.set(wx, winY, corridorZMin);
            _bldDummy.rotation.set(0, 0, 0);
            _bldDummy.scale.set(rightSegW - 0.32, paneH, 0.05);
            _bldDummy.updateMatrix();
            winPaneInstRef.current.setMatrixAt(pIdx++, _bldDummy.matrix);

            _bldDummy.position.set(wx, winY + paneH / 2, corridorZMin);
            _bldDummy.scale.set(rightSegW - 0.24, 0.08, 0.12);
            _bldDummy.updateMatrix();
            winFrameInstRef.current.setMatrixAt(fIdxCount++, _bldDummy.matrix);

            _bldDummy.position.set(wx, winY - paneH / 2, corridorZMin);
            _bldDummy.scale.set(rightSegW - 0.24, 0.08, 0.12);
            _bldDummy.updateMatrix();
            winFrameInstRef.current.setMatrixAt(fIdxCount++, _bldDummy.matrix);
          }
        }
      }
      winPaneInstRef.current.instanceMatrix.needsUpdate = true;
      winFrameInstRef.current.instanceMatrix.needsUpdate = true;
      winPaneInstRef.current.computeBoundingBox();
      winPaneInstRef.current.computeBoundingSphere();
      winFrameInstRef.current.computeBoundingBox();
      winFrameInstRef.current.computeBoundingSphere();
    }

    if (showDetailed && def.roofType === 'flat_pergola' && pergolaFinInstRef.current && colXs.length > 0) {
      for (let i = 0; i < colXs.length; i++) {
        _bldDummy.position.set(colXs[i], 0.65, halfD - 0.92);
        _bldDummy.rotation.set(0, 0, 0);
        _bldDummy.scale.set(0.16, 0.62, 1.65);
        _bldDummy.updateMatrix();
        pergolaFinInstRef.current.setMatrixAt(i, _bldDummy.matrix);
      }
      pergolaFinInstRef.current.instanceMatrix.needsUpdate = true;
      pergolaFinInstRef.current.computeBoundingBox();
      pergolaFinInstRef.current.computeBoundingSphere();
    }
  }, [
    colXs,
    corridorZMin,
    def.floors,
    def.id,
    def.roofType,
    halfD,
    rooms,
    showDetailed,
    stairMaxX,
    stairMinX,
    stairStepCount,
    stairTurnZ,
    stairW,
    totalHeight,
    windowWingCount,
  ]);

  return (
    <group
      ref={rootRef}
      name={`walkable-${def.id}`}
      position={[def.center[0], 0, def.center[1]]}
      rotation={[0, def.rotationY, 0]}
    >
      {/* 1. Concrete Plinth & Open Front Walk-Up Steps (bậc tam cấp toàn mặt tiền) */}
      <mesh
        position={[0, WORLD_PLINTH_H / 2, 0]}
        material={mats.concretePlinth}
        castShadow={castShad}
        receiveShadow={castShad}
      >
        <boxGeometry args={[def.width + 0.3, WORLD_PLINTH_H, def.depth + 0.3]} />
      </mesh>
      <mesh
        position={[0, WORLD_PLINTH_H * 0.32, halfD + 0.45]}
        material={mats.concretePlinth}
        receiveShadow={castShad}
      >
        <boxGeometry args={[def.width + 0.2, WORLD_PLINTH_H * 0.64, 0.85]} />
      </mesh>

      {/* 2. Per-Floor Open Corridors, Rooms, Columns, Railings & Staircase */}
      {Array.from({ length: def.floors }).map((_, fIdx) => {
        const yFloor = WORLD_PLINTH_H + fIdx * WORLD_FLOOR_H;
        const wallH = WORLD_FLOOR_H - 0.16;

        return (
          <group key={`fl-${fIdx}`} position={[0, yFloor, 0]}>
            {/* Tiled Floor Slab (Ground Floor solid; Upper Floors cut open over stairwell bay!) */}
            {fIdx === 0 || !hasStairs ? (
              <mesh
                position={[0, -0.08, 0]}
                material={SHARED_TILE_FLOOR}
                receiveShadow={castShad}
              >
                <boxGeometry args={[def.width, 0.16, def.depth]} />
              </mesh>
            ) : (
              <group>
                {/* Front open corridor slab */}
                <mesh
                  position={[0, -0.08, (corridorZMin + halfD) / 2]}
                  material={SHARED_TILE_FLOOR}
                  receiveShadow={castShad}
                >
                  <boxGeometry args={[def.width, 0.16, halfD - corridorZMin]} />
                </mesh>
                {/* Left room wing slab */}
                {stairMinX - -halfW > 0.05 && (
                  <mesh
                    position={[(-halfW + stairMinX) / 2, -0.08, (-halfD + corridorZMin) / 2]}
                    material={SHARED_TILE_FLOOR}
                    receiveShadow={castShad}
                  >
                    <boxGeometry
                      args={[stairMinX - -halfW, 0.16, corridorZMin - -halfD]}
                    />
                  </mesh>
                )}
                {/* Right room wing slab */}
                {halfW - stairMaxX > 0.05 && (
                  <mesh
                    position={[(stairMaxX + halfW) / 2, -0.08, (-halfD + corridorZMin) / 2]}
                    material={SHARED_TILE_FLOOR}
                    receiveShadow={castShad}
                  >
                    <boxGeometry
                      args={[halfW - stairMaxX, 0.16, corridorZMin - -halfD]}
                    />
                  </mesh>
                )}
                {/* Top floor safety rail across closed up-lane [stairMinX, stairMidX] */}
                {fIdx === def.floors - 1 && (
                  <group position={[(stairMinX + stairMidX) / 2, 0, corridorZMin]}>
                    <mesh position={[0, 0.92, 0]} material={mats.metalDark}>
                      <boxGeometry args={[stairW / 2 - 0.16, 0.06, 0.08]} />
                    </mesh>
                    <mesh position={[0, 0.5, 0]} material={mats.metalDark}>
                      <boxGeometry args={[stairW / 2 - 0.16, 0.04, 0.05]} />
                    </mesh>
                  </group>
                )}
              </group>
            )}

            {/* Open Front Corridor Ceiling Lights & Floor Trim */}
            {showFurniture && (
              <mesh
                position={[0, WORLD_FLOOR_H - 0.19, halfD - WORLD_CORRIDOR_DEPTH / 2]}
                material={SHARED_CEILING_LIGHT}
              >
                <boxGeometry args={[def.width * 0.72, 0.05, 0.18]} />
              </mesh>
            )}

            {/* Open Front Balcony Railing / Parapet on Upper Floors (Floors 2+, split around skybridge connections) */}
            {fIdx > 0 && (() => {
              const gaps = fIdx === 1 ? getSkybridgeBalconyGaps(def.id) : [];
              const spans: [number, number][] = [];
              let cursor = -halfW;
              gaps.forEach((g) => {
                if (g.minX - cursor > 0.15) spans.push([cursor, g.minX]);
                cursor = Math.max(cursor, g.maxX);
              });
              if (halfW - cursor > 0.15) spans.push([cursor, halfW]);

              const isC8C9Rail = isLectureHallBuilding(def.id);
              const isModernRail = isC8C9Rail || def.style === 'c5_foreign' || def.style === 'white_modern';
              const barMat = isC8C9Rail ? mats.stuccoWhite : mats.metalDark;

              return (
                <group position={[0, 0, halfD - 0.1]}>
                  {spans.map(([sx1, sx2], sIdx) => {
                    const segW = sx2 - sx1;
                    const segCx = (sx1 + sx2) / 2;
                    return (
                      <group key={`rail-seg-${sIdx}`} position={[segCx, 0, 0]}>
                        {isModernRail ? (
                          <>
                            {/* Horizontal slatted railings matching C5 & C9 photos */}
                            <mesh position={[0, 0.92, 0]} material={barMat}>
                              <boxGeometry args={[segW, 0.06, 0.08]} />
                            </mesh>
                            <mesh position={[0, 0.7, 0]} material={barMat}>
                              <boxGeometry args={[segW, 0.04, 0.05]} />
                            </mesh>
                            <mesh position={[0, 0.48, 0]} material={barMat}>
                              <boxGeometry args={[segW, 0.04, 0.05]} />
                            </mesh>
                            <mesh position={[0, 0.24, 0]} material={barMat}>
                              <boxGeometry args={[segW, 0.04, 0.05]} />
                            </mesh>
                            {showDetailed &&
                              Array.from({ length: Math.max(2, Math.min(4, Math.floor(segW / 3.2) + 1)) }).map(
                                (_, bi, arr) => {
                                  const bx =
                                    -segW / 2 + 0.18 + ((segW - 0.36) * bi) / Math.max(1, arr.length - 1);
                                  return (
                                    <mesh key={bi} position={[bx, 0.46, 0]} material={barMat}>
                                      <boxGeometry args={[0.045, 0.9, 0.045]} />
                                    </mesh>
                                  );
                                }
                              )}
                          </>
                        ) : (
                          <>
                            <mesh position={[0, 0.34, 0]} material={railMat} castShadow={castShad}>
                              <boxGeometry args={[segW, 0.68, 0.14]} />
                            </mesh>
                            <mesh position={[0, 0.94, 0]} material={mats.stuccoWhite}>
                              <boxGeometry args={[segW, 0.07, 0.16]} />
                            </mesh>
                          </>
                        )}
                      </group>
                    );
                  })}
                </group>
              );
            })()}

            {/* Crimson horizontal fascia trim strips for B3 & C1–C2 buildings */}
            {def.style === 'b_red_band' && (
              <mesh position={[0, WORLD_FLOOR_H - 0.14, halfD + 0.06]} material={mats.crimsonRed}>
                <boxGeometry args={[def.width + 0.2, 0.28, 0.18]} />
              </mesh>
            )}

            {/* Back Wall (-halfD) with Recessed Classroom Window Open Strip */}
            <mesh
              position={[0, 0.48, -halfD + 0.08]}
              material={wallMat}
              castShadow={castShad}
              receiveShadow={castShad}
            >
              <boxGeometry args={[def.width, 0.96, 0.16]} />
            </mesh>
            <mesh
              position={[0, wallH - 0.47, -halfD + 0.08]}
              material={wallMat}
              castShadow={castShad}
            >
              <boxGeometry args={[def.width, 0.94, 0.16]} />
            </mesh>
            {showDetailed && (
              <mesh position={[0, 1.73, -halfD + 0.08]} material={SHARED_WINDOW_PANE}>
                <boxGeometry args={[def.width - 0.6, wallH - 1.9, 0.06]} />
              </mesh>
            )}

            {/* Left & Right Exterior End Walls */}
            <mesh
              position={[-halfW + 0.09, wallH / 2, -WORLD_CORRIDOR_DEPTH / 2]}
              material={wallMat}
              castShadow={castShad}
              receiveShadow={castShad}
            >
              <boxGeometry args={[0.18, wallH, def.depth - WORLD_CORRIDOR_DEPTH]} />
            </mesh>
            <mesh
              position={[halfW - 0.09, wallH / 2, -WORLD_CORRIDOR_DEPTH / 2]}
              material={wallMat}
              castShadow={castShad}
              receiveShadow={castShad}
            >
              <boxGeometry args={[0.18, wallH, def.depth - WORLD_CORRIDOR_DEPTH]} />
            </mesh>

            {/* Front Corridor Classroom Wall (lz = corridorZMin): OPEN DOORWAYS + FRAMED WINDOWS */}
            {rooms.map((r, rIdx) => {
              const roomW = r.maxX - r.minX;
              const leftSegW = Math.max(0.1, r.doorMinX - r.minX);
              const rightSegW = Math.max(0.1, r.maxX - r.doorMaxX);
              const doorW = r.doorMaxX - r.doorMinX;

              return (
                <group key={`rm-${fIdx}-${rIdx}`}>
                  {/* Partition divider wall between adjacent rooms */}
                  {rIdx > 0 && Math.abs(r.minX - rooms[rIdx - 1].maxX) < 0.05 && (
                    <mesh
                      position={[r.minX, wallH / 2, (-halfD + corridorZMin) / 2]}
                      material={wallMat}
                      receiveShadow={castShad}
                    >
                      <boxGeometry args={[0.14, wallH, def.depth - WORLD_CORRIDOR_DEPTH]} />
                    </mesh>
                  )}

                  {/* Left wall wing beside open doorway: lower knee wall + top lintel */}
                  <mesh position={[r.minX + leftSegW / 2, 0.48, corridorZMin]} material={wallMat}>
                    <boxGeometry args={[leftSegW, 0.96, 0.14]} />
                  </mesh>
                  <mesh
                    position={[r.minX + leftSegW / 2, wallH - 0.48, corridorZMin]}
                    material={wallMat}
                  >
                    <boxGeometry args={[leftSegW, 0.96, 0.14]} />
                  </mesh>

                  {/* Right wall wing beside open doorway */}
                  <mesh position={[r.maxX - rightSegW / 2, 0.48, corridorZMin]} material={wallMat}>
                    <boxGeometry args={[rightSegW, 0.96, 0.14]} />
                  </mesh>
                  <mesh
                    position={[r.maxX - rightSegW / 2, wallH - 0.48, corridorZMin]}
                    material={wallMat}
                  >
                    <boxGeometry args={[rightSegW, 0.96, 0.14]} />
                  </mesh>

                  {/* Open Doorway Header + Office Door Plaque + Swung-Open Door Leaves */}
                  <mesh position={[r.centerX, 2.48 + (wallH - 2.48) / 2, corridorZMin]} material={wallMat}>
                    <boxGeometry args={[doorW + 0.12, wallH - 2.48, 0.14]} />
                  </mesh>
                  {showFurniture && isAdminOfficeBuilding(def) && (
                    <BuildingSign
                      code={`${def.roomPrefix}.${fIdx + 1}0${rIdx + 1}`}
                      sublabel={getAdminDoorSignShort(def.id, fIdx, rIdx)}
                      position={[r.centerX, 2.74, corridorZMin + 0.09]}
                      rotationY={0}
                      width={Math.min(1.82, doorW + 0.28)}
                      height={0.42}
                    />
                  )}
                  {showDetailed &&
                    (def.interiorType === 'canteen' ? (
                      <>
                        <mesh
                          position={[r.doorMinX + 0.05, 1.23, corridorZMin - 0.48]}
                          rotation={[0, -0.14, 0]}
                          material={SHARED_GLASS_CLEAR}
                        >
                          <boxGeometry args={[0.05, 2.44, 0.92]} />
                        </mesh>
                        <mesh
                          position={[r.doorMaxX - 0.05, 1.23, corridorZMin - 0.48]}
                          rotation={[0, 0.14, 0]}
                          material={SHARED_GLASS_CLEAR}
                        >
                          <boxGeometry args={[0.05, 2.44, 0.92]} />
                        </mesh>
                      </>
                    ) : isAdminOfficeBuilding(def) ? (
                      <mesh
                        position={[r.doorMinX + 0.06, 1.23, corridorZMin - 0.38]}
                        rotation={[0, -0.2, 0]}
                        material={SHARED_GLASS_CLEAR}
                      >
                        <boxGeometry args={[0.05, 2.42, 0.78]} />
                      </mesh>
                    ) : def.id === 'bld-a1' && fIdx === 0 && rIdx === 0 ? (
                      <>
                        {/* Cửa đôi mở rộng vào Phòng học mẫu Tầng 1 Nhà A1 */}
                        <mesh
                          position={[r.doorMinX + 0.05, 1.23, corridorZMin - 0.46]}
                          rotation={[0, -0.16, 0]}
                          material={SHARED_WOOD}
                        >
                          <boxGeometry args={[0.06, 2.44, 0.88]} />
                        </mesh>
                        <mesh
                          position={[r.doorMaxX - 0.05, 1.23, corridorZMin - 0.46]}
                          rotation={[0, 0.16, 0]}
                          material={SHARED_WOOD}
                        >
                          <boxGeometry args={[0.06, 2.44, 0.88]} />
                        </mesh>
                      </>
                    ) : (
                      <mesh
                        position={[r.doorMinX + 0.06, 1.23, corridorZMin - 0.36]}
                        rotation={[0, -0.22, 0]}
                        material={SHARED_WOOD}
                      >
                        <boxGeometry args={[0.06, 2.44, 0.72]} />
                      </mesh>
                    ))}

                  {/* Interior Furniture (< 30m distance culling) */}
                  {def.interiorType === 'canteen' ? (
                    showFurniture && (
                      <CanteenInterior
                        def={def}
                        floorIdx={fIdx}
                        mats={mats}
                        castShad={castShad}
                      />
                    )
                  ) : def.id === 'bld-a1' && fIdx === 0 && rIdx === 0 ? (
                    showFurniture && (
                      <ModelClassroomInterior
                        mats={mats}
                        chalkboardTex={chalkboardTex}
                        castShad={castShad}
                      />
                    )
                  ) : isAdminOfficeBuilding(def) ? (
                    showFurniture &&
                    chalkboardTex &&
                    rIdx === 0 &&
                    fIdx === 0 && (
                      <mesh
                        position={[r.minX + 0.16, 1.56, (-halfD + corridorZMin) / 2]}
                        rotation={[0, Math.PI / 2, 0]}
                      >
                        <planeGeometry args={[2.1, 1.0]} />
                        <meshStandardMaterial map={chalkboardTex} roughness={0.52} />
                      </mesh>
                    )
                  ) : isAcademicClassroomRoom(def, fIdx, rIdx) ? null : (
                    showFurniture && (
                      <group position={[r.centerX, 0, (-halfD + corridorZMin) / 2]}>
                        {def.interiorType === 'dorm' ? (
                          // Bunk beds + neatly folded green military blankets (GDQP / KTX)
                          [-roomW * 0.26, roomW * 0.26].map((bx, bIdx) => (
                            <group key={`bunk-${bIdx}`} position={[bx, 0, -0.35]}>
                              <mesh position={[0, 0.42, 0]} material={mats.metalDark}>
                                <boxGeometry args={[1.05, 0.08, 1.95]} />
                              </mesh>
                              <mesh position={[0, 0.5, 0]} material={SHARED_BED_SHEET}>
                                <boxGeometry args={[0.96, 0.1, 1.85]} />
                              </mesh>
                              <mesh position={[0, 0.62, -0.58]} material={SHARED_ARMY_BLANKET}>
                                <boxGeometry args={[0.56, 0.16, 0.42]} />
                              </mesh>
                              <mesh position={[0, 1.48, 0]} material={mats.metalDark}>
                                <boxGeometry args={[1.05, 0.08, 1.95]} />
                              </mesh>
                              <mesh position={[0, 1.56, 0]} material={SHARED_BED_SHEET}>
                                <boxGeometry args={[0.96, 0.1, 1.85]} />
                              </mesh>
                              <mesh position={[0, 1.68, -0.58]} material={SHARED_ARMY_BLANKET}>
                                <boxGeometry args={[0.56, 0.16, 0.42]} />
                              </mesh>
                            </group>
                          ))
                        ) : (
                          // GDQP & Hall rooms retain classic board + desks untouched
                          <>
                            {chalkboardTex && rIdx === 0 && fIdx === 0 && (
                              <mesh position={[-roomW * 0.36, 1.45, 0]} rotation={[0, Math.PI / 2, 0]}>
                                <planeGeometry args={[2.2, 1.05]} />
                                <meshStandardMaterial map={chalkboardTex} roughness={0.55} />
                              </mesh>
                            )}
                            {[-0.9, 0.7].map((dz, di) => (
                              <group key={`desk-${di}`} position={[0.2, 0, dz]}>
                                <mesh position={[0, 0.7, 0]} material={SHARED_WOOD_LIGHT}>
                                  <boxGeometry args={[Math.min(2.8, roomW * 0.56), 0.07, 0.58]} />
                                </mesh>
                                <mesh position={[0, 0.35, 0]} material={mats.metalDark}>
                                  <boxGeometry args={[Math.min(2.4, roomW * 0.5), 0.7, 0.08]} />
                                </mesh>
                              </group>
                            ))}
                          </>
                        )}
                      </group>
                    )
                  )}
                </group>
              );
            })}

            {/* Stairwell Bay Walls & Physical 3D Switchback Staircase */}
            {hasStairs && (
              <group>
                {/* Left & Right Stairwell Partition Walls */}
                <mesh
                  position={[stairMinX, wallH / 2, (-halfD + corridorZMin) / 2]}
                  material={wallMat}
                >
                  <boxGeometry args={[0.14, wallH, def.depth - WORLD_CORRIDOR_DEPTH]} />
                </mesh>
                <mesh
                  position={[stairMaxX, wallH / 2, (-halfD + corridorZMin) / 2]}
                  material={wallMat}
                >
                  <boxGeometry args={[0.14, wallH, def.depth - WORLD_CORRIDOR_DEPTH]} />
                </mesh>

                {/* Central Stair Handrail Divider (open sleek rail so landing turns & camera stay unobstructed) */}
                <mesh
                  position={[stairMidX, 0.88, (stairTurnZ + 0.32 + corridorZMin - 0.22) / 2]}
                  material={mats.metalDark}
                >
                  <boxGeometry args={[0.07, 0.08, Math.max(0.45, corridorZMin - 0.22 - (stairTurnZ + 0.32))]} />
                </mesh>
                <mesh
                  position={[stairMidX, 0.46, stairTurnZ + 0.35]}
                  material={mats.metalDark}
                >
                  <boxGeometry args={[0.06, 0.92, 0.06]} />
                </mesh>
                <mesh
                  position={[stairMidX, 0.46, corridorZMin - 0.24]}
                  material={mats.metalDark}
                >
                  <boxGeometry args={[0.06, 0.92, 0.06]} />
                </mesh>

                {/* Mid-landing at back (-Z) leading to Next Floor */}
                {fIdx < def.floors - 1 && (
                  <mesh
                    position={[
                      stairMidX,
                      WORLD_FLOOR_H / 2 - 0.08,
                      (-halfD + stairTurnZ) / 2 + 0.1,
                    ]}
                    material={SHARED_TILE_FLOOR}
                    receiveShadow={castShad}
                  >
                    <boxGeometry
                      args={[stairW - 0.18, 0.16, Math.max(1.1, stairTurnZ - -halfD)]}
                    />
                  </mesh>
                )}
              </group>
            )}
          </group>
        );
      })}

      {/* Batched Staircase Steps & Corridor Windows (InstancedMesh) */}
      {stairStepCount > 0 && (
        <instancedMesh
          ref={stairInstRef}
          args={[BUILDING_UNIT_BOX, mats.concretePlinth, stairStepCount]}
          receiveShadow={castShad}
        />
      )}
      {showDetailed && windowWingCount > 0 && (
        <>
          <instancedMesh
            ref={winPaneInstRef}
            args={[BUILDING_UNIT_BOX, SHARED_WINDOW_PANE, windowWingCount]}
          />
          <instancedMesh
            ref={winFrameInstRef}
            args={[BUILDING_UNIT_BOX, winFrameMat, windowWingCount * 2]}
          />
        </>
      )}

      {/* Batched Academic Classrooms & Administrative Offices Furniture (< 30m LOD) */}
      {showFurniture && <AcademicClassroomsInterior def={def} castShad={castShad} />}
      {showFurniture && <AdminOfficesInterior def={def} castShad={castShad} />}
      {showFurniture && <TieredLectureHallInterior def={def} castShad={castShad} />}

      {/* 3. Continuous Vertical Colonnade Pillars along Open Front Corridor (InstancedMesh) */}
      {colXs.length > 0 && (
        <instancedMesh
          ref={colInstRef}
          args={[
            BUILDING_UNIT_BOX,
            def.style === 'gdqp_gold' ? mats.stuccoGold : mats.stuccoWhite,
            colXs.length,
          ]}
          castShadow={castShad}
        />
      )}

      {/* 4. Top Ceiling Slab */}
      <mesh
        position={[0, WORLD_PLINTH_H + totalHeight - 0.08, 0]}
        material={mats.stuccoWhite}
        castShadow={castShad}
      >
        <boxGeometry args={[def.width + 0.3, 0.18, def.depth + 0.3]} />
      </mesh>

      {/* 5. Translucent Teal-Blue Glass Curtain Bay on Central Stairwell / C5 / A1 / GDQP */}
      {def.stairSide === 'center' && def.floors > 1 && (
        <group position={[0, 0, 0]}>
          {/* Back stairwell exterior glass panel */}
          <mesh
            position={[0, WORLD_PLINTH_H + totalHeight / 2, -halfD - 0.02]}
            material={SHARED_GLASS_CLEAR}
          >
            <boxGeometry args={[stairW + 0.2, totalHeight - 0.2, 0.08]} />
          </mesh>

          {/* Iconic Front Upper Glass Stairwell Bay on Floors 2..N (image_165538ca, image_b440ebfa & image_8974c1b7 B5) */}
          {(def.hasGdqpEmblem || def.style === 'c5_foreign' || def.style === 'white_modern') &&
            def.floors >= 2 && (
              <group position={[0, 0, halfD + 0.06]}>
                {def.id === 'bld-b5' ? (
                  <>
                    {/* Dark navy-slate vertical flanking piers around central glass tower (per B5 photo) */}
                    {[-stairW / 2 - 0.32, stairW / 2 + 0.32].map((fx, fi) => (
                      <mesh
                        key={fi}
                        position={[fx, WORLD_PLINTH_H + totalHeight / 2 + 0.16, 0.04]}
                        material={SHARED_B5_NAVY_CLAD}
                        castShadow={castShad}
                      >
                        <boxGeometry args={[0.62, totalHeight + 0.45, 0.28]} />
                      </mesh>
                    ))}
                    {/* Deep navy-teal reflective curtain glass spanning floors 2–4 */}
                    <mesh
                      position={[
                        0,
                        WORLD_PLINTH_H + WORLD_FLOOR_H + (totalHeight - WORLD_FLOOR_H) / 2,
                        0.03,
                      ]}
                      material={SHARED_B5_DARK_GLASS}
                    >
                      <boxGeometry args={[stairW + 0.14, totalHeight - WORLD_FLOOR_H - 0.05, 0.08]} />
                    </mesh>
                    {/* Crisp horizontal curtain-wall mullions */}
                    {Array.from({ length: def.floors }).map((_, mi) => (
                      <mesh
                        key={`b5-mul-${mi}`}
                        position={[0, WORLD_PLINTH_H + WORLD_FLOOR_H + mi * (WORLD_FLOOR_H * 0.96), 0.09]}
                        material={SHARED_B5_NAVY_CLAD}
                      >
                        <boxGeometry args={[stairW + 0.2, 0.08, 0.06]} />
                      </mesh>
                    ))}
                  </>
                ) : (() => {
                  const hasF2SkybridgePortal = getSkybridgeBalconyGaps(def.id).some(
                    (g) => g.minX < stairW / 2 + 0.25 && g.maxX > -stairW / 2 - 0.25
                  );
                  const glassMinY = hasF2SkybridgePortal
                    ? WORLD_PLINTH_H + WORLD_FLOOR_H * 2
                    : WORLD_PLINTH_H + WORLD_FLOOR_H;
                  const glassH = WORLD_PLINTH_H + totalHeight - glassMinY - 0.16;
                  const pillarMat =
                    def.style === 'c5_foreign' ? mats.metalDark : mats.stuccoWhite;

                  return (
                    <>
                      {/* Sleek framing pillars flanking stairwell glass (split cleanly around Floor 2 skybridge mouth if overlapping) */}
                      {[-stairW / 2 - 0.16, stairW / 2 + 0.16].map((fx, fi) => {
                        const inBridgeMouth = isInsideSkybridgeBalconyGap(def.id, fx, 0.25);
                        if (inBridgeMouth) {
                          const lowTopY = WORLD_PLINTH_H + WORLD_FLOOR_H;
                          const highMinY = WORLD_PLINTH_H + WORLD_FLOOR_H * 2;
                          const highTopY = WORLD_PLINTH_H + totalHeight + 0.2;
                          const highH = Math.max(0, highTopY - highMinY);
                          return (
                            <group key={fi}>
                              <mesh
                                position={[fx, lowTopY / 2, 0]}
                                material={pillarMat}
                                castShadow={castShad}
                              >
                                <boxGeometry args={[0.34, lowTopY, 0.34]} />
                              </mesh>
                              {highH > 0.1 && (
                                <mesh
                                  position={[fx, highMinY + highH / 2, 0]}
                                  material={pillarMat}
                                  castShadow={castShad}
                                >
                                  <boxGeometry args={[0.34, highH, 0.34]} />
                                </mesh>
                              )}
                            </group>
                          );
                        }
                        return (
                          <mesh
                            key={fi}
                            position={[fx, WORLD_PLINTH_H + totalHeight / 2, 0]}
                            material={pillarMat}
                            castShadow={castShad}
                          >
                            <boxGeometry args={[0.34, totalHeight + 0.4, 0.34]} />
                          </mesh>
                        );
                      })}
                      {/* Clean horizontal portal header beam at Floor 3 when Floor 2 opens onto Skybridge */}
                      {hasF2SkybridgePortal && glassH > 0.2 && (
                        <mesh
                          position={[0, glassMinY + 0.06, 0]}
                          material={pillarMat}
                        >
                          <boxGeometry args={[stairW + 0.36, 0.14, 0.22]} />
                        </mesh>
                      )}
                      {/* Upper semi-transparent teal glass curtain (starts at Floor 3 on C5 so Floor 2 Skybridge passage is wide open) */}
                      {glassH > 0.2 && (
                        <mesh
                          position={[0, glassMinY + glassH / 2 + 0.08, 0]}
                          material={SHARED_GLASS_CLEAR}
                        >
                          <boxGeometry args={[stairW, glassH, 0.08]} />
                        </mesh>
                      )}
                    </>
                  );
                })()}
              </group>
            )}
        </group>
      )}

      {/* 6. Front Entrance Portico Canopy (Mái sảnh đón tầng 1) */}
      {def.hasFrontPortico && (
        <group position={[0, 0, halfD + 1.15]}>
          {def.id === 'bld-b8' ? (
            <group>
              {/* Nền tam cấp sảnh đón Đoàn TN */}
              <mesh position={[0, 0.12, 0.1]} material={mats.concretePlinth} receiveShadow={castShad}>
                <boxGeometry args={[9.4, 0.24, 2.2]} />
              </mesh>
              {/* 2 Cột gạch đỏ đặc trưng hai bên cổng Đoàn Thanh niên (ảnh thực tế) */}
              {[-4.85, 4.85].map((bx, bi) => {
                const pierH = WORLD_PLINTH_H + WORLD_FLOOR_H + 0.66;
                return (
                  <group key={`b8-brick-${bi}`} position={[bx, 0, 0.38]}>
                    <mesh position={[0, pierH / 2, 0]} material={mats.brickRed} castShadow={castShad}>
                      <boxGeometry args={[0.72, pierH, 0.72]} />
                    </mesh>
                    <mesh position={[0, pierH + 0.08, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                      <boxGeometry args={[0.88, 0.22, 0.88]} />
                    </mesh>
                  </group>
                );
              })}
              {/* Dầm khẩu hiệu xanh dương "TUỔI TRẺ TRƯỜNG ĐHHP ĐOÀN KẾT - TIÊN PHONG..." */}
              <mesh position={[0, WORLD_PLINTH_H + WORLD_FLOOR_H - 0.14, 0.2]} material={mats.stuccoWhite} castShadow={castShad}>
                <boxGeometry args={[9.2, 0.68, 0.42]} />
              </mesh>
              {doanTnSloganTex && (
                <mesh position={[0, WORLD_PLINTH_H + WORLD_FLOOR_H - 0.14, 0.43]} material={getSignMaterial(doanTnSloganTex)}>
                  <planeGeometry args={[9.05, 0.62]} />
                </mesh>
              )}
              {/* Mái sảnh che phẳng nối từ thân tòa nhà ra dầm khẩu hiệu */}
              <mesh position={[0, WORLD_PLINTH_H + WORLD_FLOOR_H + 0.16, -0.45]} material={mats.stuccoWhite} castShadow={castShad}>
                <boxGeometry args={[9.2, 0.18, 1.85]} />
              </mesh>
              {/* Trán tường trắng & đỉnh tam giác "ĐOÀN THANH NIÊN - HỘI SINH VIÊN / TRƯỜNG ĐẠI HỌC HẢI PHÒNG" */}
              <mesh position={[0, WORLD_PLINTH_H + WORLD_FLOOR_H + 0.92, 0.2]} material={mats.stuccoWhite} castShadow={castShad}>
                <boxGeometry args={[6.4, 1.48, 0.34]} />
              </mesh>
              <mesh
                position={[0, WORLD_PLINTH_H + WORLD_FLOOR_H + 2.02, 0.2]}
                rotation={[0, Math.PI / 4, 0]}
                scale={[1.45, 0.56, 0.22]}
                material={mats.stuccoWhite}
                castShadow={castShad}
              >
                <coneGeometry args={[3.2, 1.4, 4]} />
              </mesh>
              {doanTnHeaderTex && (
                <mesh position={[0, WORLD_PLINTH_H + WORLD_FLOOR_H + 0.96, 0.39]} material={getSignMaterial(doanTnHeaderTex)}>
                  <planeGeometry args={[6.15, 1.38]} />
                </mesh>
              )}
            </group>
          ) : def.roofType === 'canteen_pitched' ? (
            <mesh
              position={[0, WORLD_PLINTH_H + WORLD_FLOOR_H - 0.25, -0.15]}
              rotation={[0.14, 0, 0]}
              material={mats.roofCobaltBlue}
              castShadow={castShad}
            >
              <boxGeometry args={[def.width + 0.4, 0.14, 2.5]} />
            </mesh>
          ) : def.style === 'gdqp_gold' || def.style === 'b_red_band' ? (
            <PitchedHippedRoof
              width={def.style === 'b_red_band' ? 5.8 : 5.6}
              depth={def.style === 'b_red_band' ? 2.5 : 2.2}
              height={1.15}
              yBase={WORLD_PLINTH_H + WORLD_FLOOR_H}
              material={mats.roofRedTile}
              trimMaterial={mats.stuccoWhite}
              castShad={castShad}
            />
          ) : (
            <group>
              <mesh
                position={[
                  0,
                  def.id === 'bld-c5'
                    ? WORLD_PLINTH_H + WORLD_FLOOR_H - 0.115
                    : WORLD_PLINTH_H + WORLD_FLOOR_H + 0.14,
                  -0.22,
                ]}
                material={mats.stuccoWhite}
                castShadow={castShad}
              >
                <boxGeometry
                  args={[
                    def.id === 'bld-b5' ? 6.2 : 5.4,
                    def.id === 'bld-b5' ? 0.42 : def.id === 'bld-c5' ? 0.21 : 0.36,
                    2.45,
                  ]}
                />
              </mesh>
              {def.id === 'bld-b5' && (
                <>
                  {/* Granite front steps leading into B5 portico */}
                  <mesh position={[0, 0.12, 0.65]} material={SHARED_GRANITE_DARK} receiveShadow={castShad}>
                    <boxGeometry args={[5.4, 0.24, 1.35]} />
                  </mesh>
                  <mesh position={[0, 0.26, 0.22]} material={SHARED_GRANITE_DARK} receiveShadow={castShad}>
                    <boxGeometry args={[5.1, 0.16, 0.65]} />
                  </mesh>
                </>
              )}
              {def.id === 'bld-b9' &&
                [-halfW + 0.45, halfW - 0.45].map((bx, bi) => {
                  const pierH = WORLD_PLINTH_H + WORLD_FLOOR_H + 0.36;
                  return (
                    <group key={`b9-brick-${bi}`} position={[bx, 0, 0.35]}>
                      <mesh position={[0, pierH / 2, 0]} material={mats.brickRed} castShadow={castShad}>
                        <boxGeometry args={[0.62, pierH, 0.62]} />
                      </mesh>
                      <mesh position={[0, pierH + 0.08, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                        <boxGeometry args={[0.76, 0.18, 0.76]} />
                      </mesh>
                    </group>
                  );
                })}
            </group>
          )}
          {[-2.2, 2.2].map((px, i) => (
            <mesh
              key={`port-p-${i}`}
              position={[px, WORLD_PLINTH_H + WORLD_FLOOR_H / 2, def.id === 'bld-b8' ? 0.22 : 0.65]}
              material={def.style === 'gdqp_gold' ? mats.stuccoGold : mats.stuccoWhite}
              castShadow={castShad}
            >
              <boxGeometry args={[0.34, WORLD_FLOOR_H, 0.34]} />
            </mesh>
          ))}
        </group>
      )}

      {/* 7. GDQP / B5 Crown Sign + Slogan Banners */}
      {emblemTex && (
        <group>
          <mesh
            position={[
              0,
              def.hasGdqpEmblem
                ? WORLD_PLINTH_H + totalHeight - 2.1
                : def.id === 'bld-b5'
                ? WORLD_PLINTH_H + totalHeight + 0.56
                : WORLD_PLINTH_H + totalHeight + 0.42,
              def.id === 'bld-b5' ? halfD + 0.38 : halfD + 0.28,
            ]}
            material={getSignMaterial(emblemTex)}
          >
            <planeGeometry
              args={[
                def.hasGdqpEmblem ? 3.2 : def.id === 'bld-b5' ? 5.6 : 5.4,
                def.hasGdqpEmblem ? 1.5 : 0.86,
              ]}
            />
          </mesh>
          {def.id === 'bld-b5' && (
            <>
              {/* Dark slate fascia backing behind B5 roof sign */}
              <mesh
                position={[0, WORLD_PLINTH_H + totalHeight + 0.56, halfD + 0.25]}
                material={SHARED_B5_NAVY_CLAD}
              >
                <boxGeometry args={[5.8, 0.94, 0.24]} />
              </mesh>
              {/* 6 slender white rooftop finials/flagpole rods per B5 photo */}
              {[-2.25, -1.35, -0.45, 0.45, 1.35, 2.25].map((rx, ri) => (
                <mesh
                  key={`b5-rod-${ri}`}
                  position={[rx, WORLD_PLINTH_H + totalHeight + 1.36, halfD + 0.16]}
                  material={mats.stuccoWhite}
                >
                  <boxGeometry args={[0.06, 0.72, 0.06]} />
                </mesh>
              ))}
            </>
          )}
        </group>
      )}

      {def.hasBanners && bannerBlueTex && bannerRedTex && def.floors >= 3 && (
        <>
          <mesh
            position={[-def.width * 0.28, WORLD_PLINTH_H + WORLD_FLOOR_H * 2 + 0.42, halfD + 0.04]}
            material={getSignMaterial(bannerBlueTex)}
          >
            <planeGeometry args={[def.width * 0.32, 0.56]} />
          </mesh>
          <mesh
            position={[def.width * 0.28, WORLD_PLINTH_H + WORLD_FLOOR_H * 2 + 0.42, halfD + 0.04]}
            material={getSignMaterial(bannerRedTex)}
          >
            <planeGeometry args={[def.width * 0.32, 0.56]} />
          </mesh>
        </>
      )}

      {/* 8. Roof Architecture */}
      {def.roofType === 'flat_pergola' ? (
        <group position={[0, WORLD_PLINTH_H + totalHeight, 0]}>
          <mesh position={[0, 0.22, 0]} material={mats.stuccoWhite} castShadow={castShad}>
            <boxGeometry args={[def.width + 0.7, 0.42, def.depth + 0.7]} />
          </mesh>
          <mesh
            position={[0, 0.95, halfD - 0.18]}
            material={def.id === 'bld-b5' ? mats.stuccoWhite : mats.metalDark}
            castShadow={castShad}
          >
            <boxGeometry args={[def.width + 0.3, 0.16, 0.16]} />
          </mesh>
          <mesh
            position={[0, 0.95, halfD - 1.65]}
            material={def.id === 'bld-b5' ? mats.stuccoWhite : mats.metalDark}
            castShadow={castShad}
          >
            <boxGeometry args={[def.width + 0.1, 0.16, 0.16]} />
          </mesh>
          {showDetailed && colXs.length > 0 && (
            <instancedMesh
              ref={pergolaFinInstRef}
              args={[
                BUILDING_UNIT_BOX,
                def.id === 'bld-b5' ? mats.stuccoWhite : mats.metalDark,
                colXs.length,
              ]}
            />
          )}
          {/* Outer corner architectural side-stair framing fins on B5 */}
          {def.id === 'bld-b5' &&
            showDetailed &&
            [-halfW - 0.14, halfW + 0.14].map((ex, ei) => (
              <mesh
                key={`b5-fin-${ei}`}
                position={[ex, -totalHeight * 0.5 + 0.1, halfD - 0.45]}
                material={mats.stuccoWhite}
                castShadow={castShad}
              >
                <boxGeometry args={[0.24, totalHeight + 0.85, 0.44]} />
              </mesh>
            ))}
        </group>
      ) : def.roofType === 'flat_slate' ? (
        <group position={[0, WORLD_PLINTH_H + totalHeight, 0]}>
          <mesh position={[0, 0.22, 0]} material={mats.stuccoWhite}>
            <boxGeometry args={[def.width + 0.6, 0.36, def.depth + 0.6]} />
          </mesh>
          <mesh position={[0, 0.58, 0]} material={mats.roofSlate} castShadow={castShad}>
            <boxGeometry args={[def.width + 0.3, 0.42, def.depth + 0.3]} />
          </mesh>
        </group>
      ) : (
        <PitchedHippedRoof
          width={def.width}
          depth={def.depth}
          height={Math.min(2.15, Math.min(def.width, def.depth) * 0.26)}
          yBase={WORLD_PLINTH_H + totalHeight}
          material={roofMat}
          trimMaterial={mats.stuccoWhite}
          castShad={castShad}
        />
      )}

      {/* Optional Central Rooftop Pavilion Cupola (per C1-C2 image_3ab47fce & B3 image_c22f1ebe) */}
      {def.hasRooftopCupola && (
        <group position={[0, WORLD_PLINTH_H + totalHeight + 0.35, 0]}>
          <mesh position={[0, 0.9, 0]} material={wallMat} castShadow={castShad}>
            <boxGeometry args={[3.6, 1.8, 3.6]} />
          </mesh>
          <PitchedHippedRoof
            width={3.8}
            depth={3.8}
            height={1.25}
            yBase={1.8}
            material={mats.roofRedTile}
            trimMaterial={mats.stuccoWhite}
            castShad={castShad}
          />
        </group>
      )}

      {/* 9. Building Code Plaques (placed cleanly on exterior corners/pillars) */}
      {sides.map((side) => {
        if (side === 'front') {
          const isC8C9 = isLectureHallBuilding(def.id);
          const isB8Sign = def.id === 'bld-b8';
          return (
            <BuildingSign
              key={side}
              code={def.code}
              sublabel={def.sublabel}
              position={[
                isC8C9
                  ? -halfW + 1.35
                  : isB8Sign
                  ? halfW - 1.2
                  : def.stairSide === 'center'
                  ? def.width * 0.28
                  : 0,
                isC8C9 && def.floors >= 2
                  ? WORLD_PLINTH_H + WORLD_FLOOR_H + 0.56
                  : isB8Sign
                  ? 3.12
                  : signY,
                halfD + 0.24,
              ]}
              rotationY={0}
            />
          );
        }
        if (side === 'back') {
          return (
            <BuildingSign
              key={side}
              code={def.code}
              sublabel={def.sublabel}
              position={[0, signY, -halfD - 0.18]}
              rotationY={Math.PI}
            />
          );
        }
        if (side === 'right') {
          return (
            <BuildingSign
              key={side}
              code={def.code}
              sublabel={def.sublabel}
              position={[halfW + 0.18, signY, 0]}
              rotationY={Math.PI / 2}
            />
          );
        }
        return (
          <BuildingSign
            key={side}
            code={def.code}
            sublabel={def.sublabel}
            position={[-halfW - 0.18, signY, 0]}
            rotationY={-Math.PI / 2}
          />
        );
      })}
    </group>
  );
}
