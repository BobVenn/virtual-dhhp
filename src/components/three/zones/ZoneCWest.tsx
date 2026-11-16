import { MutableRefObject, useMemo } from 'react';
import * as THREE from 'three';
import {
  LIBRARY_C4_CENTER,
  WALKABLE_BUILDINGS,
  WORLD_FLOOR_H,
  WORLD_PLINTH_H,
} from '../../../data/inWorldBuildings';
import { GamePhase, QualityPreset } from '../../../types/campus';
import { getCampusMaterials } from '../../../utils/materials';
import { getSignTexture } from '../../../utils/textures';
import { BuildingLOD } from '../BuildingLOD';
import { BuildingSign } from '../BuildingSign';
import { SkybridgesCZone } from '../SkybridgesCZone';
import { WalkableCampusBuilding } from '../WalkableCampusBuilding';
import { WalkableLibraryC4 } from '../WalkableLibraryC4';

interface ZoneProps {
  quality: QualityPreset;
  gamePhase: GamePhase;
  playerPosRef: MutableRefObject<THREE.Vector3>;
}

const ZONE_C_MID_IDS = new Set(['bld-c3', 'bld-cangtin-c']);
const ZONE_C_NORTH_IDS = new Set([
  'bld-c5',
  'bld-c9',
  'bld-c8',
  'bld-c6',
  'bld-c7-n',
  'bld-c7-w',
]);

export function ZoneCWest({ quality, gamePhase, playerPosRef }: ZoneProps) {
  const mats = useMemo(() => getCampusMaterials(quality), [quality]);
  const castShad = quality !== 'low';

  const fitSignTex = useMemo(
    () => getSignTexture('I ♥ FIT', '#0f766e', '#ffffff', 'KHOA CNTT · ĐHHP'),
    []
  );

  const midBuildings = useMemo(
    () => WALKABLE_BUILDINGS.filter((b) => ZONE_C_MID_IDS.has(b.id)),
    []
  );
  const northBuildings = useMemo(
    () => WALKABLE_BUILDINGS.filter((b) => ZONE_C_NORTH_IDS.has(b.id)),
    []
  );

  return (
    <group name="zone-c-west">
      {/* 1. NHÀ C3 & CĂNG TIN KHU C + THƯ VIỆN C4 (3 TẦNG CÓ NỘI THẤT ĐI BỘ VÀO ĐƯỢC) */}
      <BuildingLOD
        center={[-55, 44]}
        quality={quality}
        gamePhase={gamePhase}
        playerPosRef={playerPosRef}
      >
        {(lod) => (
          <group>
            {midBuildings.map((def) => (
              <WalkableCampusBuilding
                key={def.id}
                def={def}
                mats={mats}
                lod={lod}
                castShad={castShad}
                gamePhase={gamePhase}
                playerPosRef={playerPosRef}
              />
            ))}

            {/* Biểu tượng "I ♥ FIT" trước Nhà C3 */}
            <group position={[-51.5, 0, 54.0]}>
              <mesh position={[0, 0.22, 0]} material={mats.glassTeal} castShadow={castShad}>
                <boxGeometry args={[1.0, 0.44, 3.6]} />
              </mesh>
              <mesh position={[0, 1.05, 0]} material={mats.glassTeal} castShadow={castShad}>
                <boxGeometry args={[0.28, 1.25, 3.1]} />
              </mesh>
              <mesh position={[0.16, 1.05, 0]} rotation={[0, Math.PI / 2, 0]}>
                <planeGeometry args={[3.0, 1.15]} />
                <meshBasicMaterial map={fitSignTex} toneMapped={false} />
              </mesh>
              <mesh position={[-0.16, 1.05, 0]} rotation={[0, -Math.PI / 2, 0]}>
                <planeGeometry args={[3.0, 1.15]} />
                <meshBasicMaterial map={fitSignTex} toneMapped={false} />
              </mesh>
            </group>

            {/* Hành lang cột trắng nối thông giữa Tòa C1 (z=79.4) và Tòa C3 (z=64.8) */}
            <group name="c1-c3-white-corridor" position={[-56.2, 0, 72.1]}>
              {/* Nền lát gạch nối thẳng giữa hành lang C3 và C1 (tránh chênh đường nhựa z=66.5) */}
              <mesh position={[0, 0.045, 1.8]} material={mats.pavingStone} receiveShadow={castShad}>
                <boxGeometry args={[3.1, 0.09, 11.4]} />
              </mesh>
              {/* Mái bằng trắng liên hoàn nối liền mái hiên C1 và C3 */}
              <mesh position={[0, WORLD_PLINTH_H + WORLD_FLOOR_H - 0.1, 0]} material={mats.stuccoWhite} castShadow={castShad} receiveShadow={castShad}>
                <boxGeometry args={[3.45, 0.28, 14.8]} />
              </mesh>
              <mesh position={[0, WORLD_PLINTH_H + WORLD_FLOOR_H + 0.12, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                <boxGeometry args={[3.55, 0.16, 14.8]} />
              </mesh>
              {/* Hàng cột trắng đôi dọc hành lang (khoảng hở rộng tại z=65.1..69.2 cho đường ngang z=66.5 đi qua thoải mái) */}
              {[-7.0, -2.9, 1.1, 4.4, 7.2].map((cz, ci) => (
                <group key={`c13-col-${ci}`} position={[0, 0, cz]}>
                  <mesh position={[-1.35, (WORLD_PLINTH_H + WORLD_FLOOR_H - 0.14) / 2, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                    <boxGeometry args={[0.28, WORLD_PLINTH_H + WORLD_FLOOR_H - 0.14, 0.28]} />
                  </mesh>
                  <mesh position={[1.35, (WORLD_PLINTH_H + WORLD_FLOOR_H - 0.14) / 2, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                    <boxGeometry args={[0.28, WORLD_PLINTH_H + WORLD_FLOOR_H - 0.14, 0.28]} />
                  </mesh>
                </group>
              ))}
            </group>

            {/* Outdoor student cafe umbrellas outside Căng tin Khu C */}
            {lod !== 'low' &&
              [-2.8, 2.8].map((tz, i) => (
                <group key={`ctc-tbl-${i}`} position={[-52.5, 0.04, 31.8 + tz]}>
                  <mesh position={[0, 0.38, 0]} material={mats.stuccoCream} castShadow={castShad}>
                    <cylinderGeometry args={[0.62, 0.62, 0.08, 12]} />
                  </mesh>
                  <mesh position={[0, 0.19, 0]} material={mats.metalDark}>
                    <cylinderGeometry args={[0.08, 0.14, 0.38, 8]} />
                  </mesh>
                  <mesh position={[0, 1.15, 0]} material={mats.metalSteel}>
                    <cylinderGeometry args={[0.03, 0.03, 1.85, 6]} />
                  </mesh>
                  <mesh
                    position={[0, 2.08, 0]}
                    material={i === 0 ? mats.royalBlue : mats.crimsonRed}
                    castShadow={castShad}
                  >
                    <coneGeometry args={[1.18, 0.45, 10]} />
                  </mesh>
                </group>
              ))}
          </group>
        )}
      </BuildingLOD>

      {/* 2. THƯ VIỆN NHÀ C4 MỞ RỘNG (3 TẦNG CAO RỘNG, DÃY GHẾ NGẮM CẢNH TẦNG 2-3 & CẦU THANG RỘNG MƯỢT) */}
      <BuildingLOD
        center={LIBRARY_C4_CENTER}
        quality={quality}
        gamePhase={gamePhase}
        playerPosRef={playerPosRef}
      >
        {(lod) => (
          <WalkableLibraryC4
            mats={mats}
            lod={lod}
            castShad={castShad}
            gamePhase={gamePhase}
            playerPosRef={playerPosRef}
          />
        )}
      </BuildingLOD>

      {/* 3. NHÀ C5, C9, C8, C6 & C7 */}
      <BuildingLOD
        center={[-44, -2]}
        quality={quality}
        gamePhase={gamePhase}
        playerPosRef={playerPosRef}
      >
        {(lod) => (
          <group>
            {northBuildings.map((def) => (
              <WalkableCampusBuilding
                key={def.id}
                def={def}
                mats={mats}
                lod={lod}
                castShad={castShad}
                gamePhase={gamePhase}
                playerPosRef={playerPosRef}
              />
            ))}

            {/* Nhà xe phía Tây cạnh C5 */}
            <group position={[-70.6, 0, 7.0]}>
              <mesh position={[0, 2.7, 0]} material={mats.roofSlate} castShadow={castShad}>
                <boxGeometry args={[3.8, 0.22, 20.0]} />
              </mesh>
              {[-7, 0, 7].map((pz, i) => (
                <mesh key={i} position={[0, 1.35, pz]} material={mats.metalDark}>
                  <cylinderGeometry args={[0.1, 0.1, 2.7, 8]} />
                </mesh>
              ))}
            </group>

            {/* C6 Semicircular East Bay & Gazebo */}
            <group position={[-22.1, 0, 3.0]}>
              <mesh position={[0, WORLD_FLOOR_H * 2, 0]} material={mats.stuccoCream} castShadow={castShad}>
                <cylinderGeometry args={[2.3, 2.4, WORLD_FLOOR_H * 4, 16, 1, false, 0, Math.PI]} />
              </mesh>
              <mesh position={[0, WORLD_FLOOR_H * 4 + 0.35, 0]} material={mats.roofBurgundyTile} castShadow={castShad}>
                <cylinderGeometry args={[2.7, 2.7, 0.7, 16, 1, false, 0, Math.PI]} />
              </mesh>
              <BuildingSign code="C6" position={[2.52, WORLD_FLOOR_H * 2 + 0.4, 0]} rotationY={Math.PI / 2} />
            </group>

            {/* Hệ thống hành lang cầu tầng 2 lát gạch nối thông C5 ↔ C9 ↔ C8 ↔ C6 và C3 ↔ C5 */}
            <SkybridgesCZone mats={mats} castShad={castShad} />

            {/* Nhà tròn / Giếng tròn phía Tây Nhà C6 */}
            <group position={[-33.5, 0, -9.5]}>
              <mesh position={[0, 1.6, 0]} material={mats.stuccoCream} castShadow={castShad} receiveShadow={castShad}>
                <cylinderGeometry args={[1.95, 2.05, 3.2, 16]} />
              </mesh>
              <mesh position={[0, 3.65, 0]} material={mats.roofBurgundyTile} castShadow={castShad}>
                <coneGeometry args={[2.35, 1.2, 16]} />
              </mesh>
            </group>
          </group>
        )}
      </BuildingLOD>
    </group>
  );
}
