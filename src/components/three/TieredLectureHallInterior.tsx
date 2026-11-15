import { useMemo } from 'react';
import * as THREE from 'three';
import {
  LECTURE_HALL_SPEC,
  getLectureHallOffsetX,
  isTieredLectureHall,
} from '../../data/cZoneLayout';
import { WORLD_FLOOR_H, WORLD_PLINTH_H } from '../../data/inWorldBuildings';
import { WalkableBuildingDef } from '../../types/campus';
import { getWhiteboardTexture } from '../../utils/textures';
import { getTvChannelTexture } from '../../utils/tvTexture';
import { useTvChannel } from './TvStateContext';

interface TieredLectureHallInteriorProps {
  def: WalkableBuildingDef;
  castShad: boolean;
}

const MAT_TILE_WHITE = new THREE.MeshStandardMaterial({
  color: '#eceae4',
  roughness: 0.44,
  metalness: 0.04,
});
const MAT_TILE_RISER = new THREE.MeshStandardMaterial({
  color: '#d8d2c6',
  roughness: 0.52,
});
const MAT_OAK_WOOD = new THREE.MeshStandardMaterial({
  color: '#c98e52',
  roughness: 0.5,
  metalness: 0.04,
});
const MAT_OAK_MODESTY = new THREE.MeshStandardMaterial({
  color: '#bc8146',
  roughness: 0.56,
});
const MAT_STEEL_LEG = new THREE.MeshStandardMaterial({
  color: '#64748b',
  roughness: 0.4,
  metalness: 0.58,
});
const MAT_TEACHER_WOOD = new THREE.MeshStandardMaterial({
  color: '#8c5a32',
  roughness: 0.54,
});
const MAT_DARK_BODY = new THREE.MeshStandardMaterial({
  color: '#111827',
  roughness: 0.3,
  metalness: 0.35,
});
const MAT_PROJECTOR_WHITE = new THREE.MeshStandardMaterial({
  color: '#f8fafc',
  roughness: 0.32,
  metalness: 0.15,
});
const MAT_FAN_MINT = new THREE.MeshStandardMaterial({
  color: '#bfe3dc',
  roughness: 0.36,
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
const MAT_MULLION_WHITE = new THREE.MeshStandardMaterial({
  color: '#e2e8f0',
  roughness: 0.5,
});
const MAT_BEAM_SOFT = new THREE.MeshBasicMaterial({
  color: '#e0f2fe',
  transparent: true,
  opacity: 0.08,
  depthWrite: false,
});

export function TieredLectureHallInterior({
  def,
  castShad,
}: TieredLectureHallInteriorProps) {
  const isHall = isTieredLectureHall(def.id, 0);
  const projChannel = useTvChannel(`${def.id}-tv`, 1);
  const screenTex = useMemo(
    () => getTvChannelTexture(projChannel, def.code),
    [projChannel, def.code]
  );
  const wbTex = useMemo(() => getWhiteboardTexture(), []);

  if (!isHall) return null;

  const s = LECTURE_HALL_SPEC;
  const y0 = WORLD_PLINTH_H;
  const ceilY = WORLD_FLOOR_H - 0.18;

  const podiumW = s.podiumMaxX - s.podiumMinX;
  const podiumL = s.podiumMaxZ - s.podiumMinZ;
  const podiumCx = (s.podiumMinX + s.podiumMaxX) / 2;
  const podiumCz = (s.podiumMinZ + s.podiumMaxZ) / 2;
  const podiumTopY = y0 + s.podiumHeight;

  const deskLen = s.deskMaxZ - s.deskMinZ;
  const deskCz = (s.deskMinZ + s.deskMaxZ) / 2;

  const totalTiersSpan = s.tiersEndX - s.tiersStartX;
  const stairW = s.stairAisleMaxZ - s.stairAisleMinZ;
  const stairCz = (s.stairAisleMinZ + s.stairAisleMaxZ) / 2;
  const subStepCount = 10;
  const subStepD = totalTiersSpan / subStepCount;

  const hallOffsetX = getLectureHallOffsetX(def.id);

  return (
    <group name={`tiered-lecture-hall-${def.id}`} position={[hallOffsetX, y0, 0]}>
      {/* 1. Raised White-Tiled Podium (Bục giảng) */}
      <mesh
        position={[podiumCx, s.podiumHeight / 2, podiumCz]}
        material={MAT_TILE_WHITE}
        receiveShadow={castShad}
      >
        <boxGeometry args={[podiumW, s.podiumHeight, podiumL]} />
      </mesh>

      {/* 2. Teacher Desk, Monitor, Lectern & Black Chair on Podium */}
      <group position={[s.teacherDeskX, s.podiumHeight, s.teacherDeskZ]}>
        {/* Desk Top */}
        <mesh position={[0, 0.72, 0]} material={MAT_TEACHER_WOOD} castShadow={castShad}>
          <boxGeometry args={[0.62, 0.05, 1.32]} />
        </mesh>
        {/* Front & Side Modesty Panels */}
        <mesh position={[0.28, 0.36, 0]} material={MAT_TEACHER_WOOD}>
          <boxGeometry args={[0.04, 0.7, 1.24]} />
        </mesh>
        <mesh position={[0, 0.36, -0.62]} material={MAT_TEACHER_WOOD}>
          <boxGeometry args={[0.58, 0.7, 0.04]} />
        </mesh>
        <mesh position={[0, 0.36, 0.62]} material={MAT_TEACHER_WOOD}>
          <boxGeometry args={[0.58, 0.7, 0.04]} />
        </mesh>
        {/* Desktop Monitor */}
        <mesh position={[0.08, 0.94, -0.25]} material={MAT_DARK_BODY}>
          <boxGeometry args={[0.04, 0.34, 0.52]} />
        </mesh>
        {/* Teacher Black Chair */}
        <mesh position={[-0.48, 0.44, 0]} material={MAT_DARK_BODY}>
          <boxGeometry args={[0.42, 0.05, 0.44]} />
        </mesh>
        <mesh position={[-0.66, 0.7, 0]} material={MAT_DARK_BODY}>
          <boxGeometry args={[0.05, 0.46, 0.42]} />
        </mesh>
      </group>

      {/* 3. Large Front Projection Screen (Màn chiếu) + Flanking Whiteboard on -X Wall */}
      <mesh position={[s.screenX + 0.04, s.screenY, s.screenZ]} material={MAT_DARK_BODY}>
        <boxGeometry args={[0.05, s.screenH + 0.1, s.screenW + 0.1]} />
      </mesh>
      <mesh position={[s.screenX + 0.075, s.screenY, s.screenZ]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[s.screenW, s.screenH]} />
        <meshStandardMaterial
          map={screenTex}
          emissive={projChannel === 0 ? '#000000' : '#ffffff'}
          emissiveMap={projChannel === 0 ? null : screenTex}
          emissiveIntensity={projChannel === 0 ? 0 : 0.48}
          roughness={0.28}
        />
      </mesh>
      {/* Whiteboard beside the projection screen */}
      <mesh position={[s.screenX + 0.03, 1.85, s.whiteboardZ]} material={MAT_STEEL_LEG}>
        <boxGeometry args={[0.035, s.whiteboardH + 0.06, s.whiteboardW + 0.06]} />
      </mesh>
      <mesh position={[s.screenX + 0.055, 1.85, s.whiteboardZ]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[s.whiteboardW, s.whiteboardH]} />
        <meshStandardMaterial map={wbTex} roughness={0.3} />
      </mesh>

      {/* 4. Ceiling-Mounted Projector (Máy chiếu) + Subtle Projection Cone when ON */}
      <group position={[s.projectorX, s.projectorY, s.projectorZ]}>
        {/* Ceiling mount rod */}
        <mesh position={[0, (ceilY - s.projectorY) / 2, 0]} material={MAT_STEEL_LEG}>
          <cylinderGeometry args={[0.035, 0.035, Math.max(0.25, ceilY - s.projectorY), 8]} />
        </mesh>
        {/* Projector body */}
        <mesh material={MAT_PROJECTOR_WHITE} castShadow={castShad}>
          <boxGeometry args={[0.38, 0.13, 0.34]} />
        </mesh>
        {/* Projector lens facing -X screen */}
        <mesh position={[-0.2, -0.01, 0]} rotation={[0, 0, Math.PI / 2]} material={MAT_DARK_BODY}>
          <cylinderGeometry args={[0.045, 0.055, 0.06, 12]} />
        </mesh>
        {projChannel !== 0 && (
          <mesh
            position={[-1.6, -0.46, 0]}
            rotation={[0, 0, Math.PI / 2 + 0.28]}
            material={MAT_BEAM_SOFT}
          >
            <coneGeometry args={[0.85, 3.2, 16, 1, true]} />
          </mesh>
        )}
      </group>

      {/* 5. 5 Stepped Concrete/Tiled Tiers & Continuous Tiered Desks/Benches (matching image_98cca1c4.png) */}
      {s.tiers.map((t) => {
        const tierW = t.maxX - t.minX;
        return (
          <group key={`tier-${t.tierIdx}`}>
            {/* Solid Tiled Tier Riser Block */}
            <mesh
              position={[t.centerX, t.rise / 2, -0.65]}
              material={MAT_TILE_RISER}
              receiveShadow={castShad}
            >
              <boxGeometry args={[tierW, t.rise, 6.8]} />
            </mesh>
            {/* Light-Oak Desk Top */}
            <mesh
              position={[t.deskX, t.rise + 0.72, deskCz]}
              material={MAT_OAK_WOOD}
              castShadow={castShad}
              receiveShadow={castShad}
            >
              <boxGeometry args={[0.42, 0.045, deskLen]} />
            </mesh>
            {/* Front Oak Modesty Panel (matching photo image_98cca1c4.png) */}
            <mesh
              position={[t.deskX - 0.19, t.rise + 0.42, deskCz]}
              material={MAT_OAK_MODESTY}
            >
              <boxGeometry args={[0.032, 0.56, deskLen - 0.04]} />
            </mesh>
            {/* Under-desk Book Cubby Shelf */}
            <mesh
              position={[t.deskX - 0.02, t.rise + 0.56, deskCz]}
              material={MAT_OAK_MODESTY}
            >
              <boxGeometry args={[0.3, 0.028, deskLen - 0.08]} />
            </mesh>
            {/* Attached Wooden Student Bench Seat + Backrest Rail */}
            <mesh
              position={[t.seatX, t.rise + 0.43, deskCz]}
              material={MAT_OAK_WOOD}
              castShadow={castShad}
            >
              <boxGeometry args={[0.28, 0.04, deskLen]} />
            </mesh>
            <mesh
              position={[t.seatX + 0.13, t.rise + 0.68, deskCz]}
              material={MAT_OAK_MODESTY}
            >
              <boxGeometry args={[0.032, 0.34, deskLen - 0.04]} />
            </mesh>
            {/* Steel Frame Legs along the long row */}
            {[-2.15, -0.7, 0.7, 2.15].map((lzOff, li) => (
              <mesh
                key={`leg-${t.tierIdx}-${li}`}
                position={[t.centerX + 0.02, t.rise + 0.21, deskCz + lzOff]}
                material={MAT_STEEL_LEG}
              >
                <boxGeometry args={[0.72, 0.42, 0.04]} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* 6. 10-Step Side Tiled Stair Aisle (+Z side, climbing smoothly up all 5 tiers) */}
      {Array.from({ length: subStepCount }).map((_, si) => {
        const sx = s.tiersStartX + (si + 0.5) * subStepD;
        const sh = ((si + 1) / subStepCount) * (s.tierCount * s.tierRiseStep);
        return (
          <mesh
            key={`aisle-step-${si}`}
            position={[sx, sh / 2, stairCz]}
            material={MAT_TILE_WHITE}
            receiveShadow={castShad}
          >
            <boxGeometry args={[subStepD + 0.02, sh, stairW]} />
          </mesh>
        );
      })}

      {/* 7. 6 Ceiling Fans (2 columns x 3 rows) & Fluorescent Lights */}
      {[-1.5, 0.85, 3.1].map((fx, fi) =>
        [-2.35, -0.35].map((fz, ci) => {
          const fanMat = (fi + ci) % 2 === 0 ? MAT_FAN_WHITE : MAT_FAN_MINT;
          return (
            <group key={`fan-${fi}-${ci}`} position={[fx, ceilY - 0.28, fz]}>
              <mesh position={[0, 0.14, 0]} material={fanMat}>
                <cylinderGeometry args={[0.04, 0.04, 0.28, 6]} />
              </mesh>
              {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, bi) => (
                <mesh
                  key={bi}
                  position={[Math.cos(ang) * 0.26, 0, Math.sin(ang) * 0.26]}
                  rotation={[0, -ang, 0]}
                  material={fanMat}
                >
                  <boxGeometry args={[0.48, 0.02, 0.1]} />
                </mesh>
              ))}
            </group>
          );
        })
      )}
      {[-2.4, -0.3].map((lz, li) => (
        <mesh
          key={`light-${li}`}
          position={[0.8, ceilY - 0.03, lz]}
          material={MAT_TUBE_LIGHT}
        >
          <boxGeometry args={[5.4, 0.05, 0.14]} />
        </mesh>
      ))}

      {/* 8. White Square-Pane Window Grid Mullions along -Z Exterior Wall (matching image_98cca1c4.png) */}
      {[-3.0, -1.6, -0.2, 1.2, 2.6].map((wx, wi) => (
        <mesh
          key={`wm-${wi}`}
          position={[wx, 1.72, -def.depth / 2 + 0.09]}
          material={MAT_MULLION_WHITE}
        >
          <boxGeometry args={[0.08, 1.56, 0.08]} />
        </mesh>
      ))}
      <mesh
        position={[0, 1.98, -def.depth / 2 + 0.09]}
        material={MAT_MULLION_WHITE}
      >
        <boxGeometry args={[def.width - 0.4, 0.1, 0.09]} />
      </mesh>

      {/* Reference podium top marker so TypeScript doesn't flag unused helper */}
      <group position={[0, podiumTopY - y0, 0]} visible={false} />
    </group>
  );
}
