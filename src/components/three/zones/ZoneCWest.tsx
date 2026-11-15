import { MutableRefObject, useMemo } from 'react';
import * as THREE from 'three';
import { WALKABLE_BUILDINGS } from '../../../data/inWorldBuildings';
import { GamePhase, QualityPreset } from '../../../types/campus';
import { getCampusMaterials } from '../../../utils/materials';
import { getSignTexture } from '../../../utils/textures';
import { BuildingLOD } from '../BuildingLOD';
import { BuildingSign } from '../BuildingSign';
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
            <group position={[-50.5, 0, 54.0]}>
              <mesh position={[0, 0.22, 0]} material={mats.glassTeal} castShadow={castShad}>
                <boxGeometry args={[1.0, 0.44, 3.6]} />
              </mesh>
              <mesh position={[0, 1.05, 0]} material={mats.glassTeal} castShadow={castShad}>
                <boxGeometry args={[0.28, 1.25, 3.1]} />
              </mesh>
              <mesh position={[0.16, 1.05, 0]} rotation={[0, Math.PI / 2, 0]}>
                <planeGeometry args={[3.0, 1.15]} />
                <meshStandardMaterial map={fitSignTex} roughness={0.45} />
              </mesh>
              <mesh position={[-0.16, 1.05, 0]} rotation={[0, -Math.PI / 2, 0]}>
                <planeGeometry args={[3.0, 1.15]} />
                <meshStandardMaterial map={fitSignTex} roughness={0.45} />
              </mesh>
            </group>

            {/* Hành lang cột trắng nối thông giữa Tòa C1 (z=81.75) và Tòa C3 (z=65.0) (per photo image_6a6f7f39.png) */}
            <group name="c1-c3-white-corridor" position={[-54.5, 0, 73.4]}>
              {/* Nền lát gạch nối thẳng giữa hành lang C3 và C1 (tránh chênh đường nhựa z=66.5) */}
              <mesh position={[0, 0.045, 1.9]} material={mats.pavingStone} receiveShadow={castShad}>
                <boxGeometry args={[3.1, 0.09, 13.0]} />
              </mesh>
              {/* Mái bằng trắng liên hoàn nối liền mái hiên C1 và C3 */}
              <mesh position={[0, 3.74, 0]} material={mats.stuccoWhite} castShadow={castShad} receiveShadow={castShad}>
                <boxGeometry args={[3.45, 0.28, 17.0]} />
              </mesh>
              <mesh position={[0, 3.96, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                <boxGeometry args={[3.55, 0.16, 17.0]} />
              </mesh>
              {/* Hàng cột trắng đôi dọc hành lang (khoảng hở rộng tại z=65..69.2 cho đường ngang z=66.5 đi qua thoải mái) */}
              {[-8.2, -4.2, -0.2, 4.0, 8.1].map((cz, ci) => (
                <group key={`c13-col-${ci}`} position={[0, 0, cz]}>
                  <mesh position={[-1.35, 1.85, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                    <boxGeometry args={[0.28, 3.7, 0.28]} />
                  </mesh>
                  <mesh position={[1.35, 1.85, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                    <boxGeometry args={[0.28, 3.7, 0.28]} />
                  </mesh>
                </group>
              ))}
            </group>

            {/* Outdoor student cafe umbrellas outside Căng tin Khu C */}
            {lod !== 'low' &&
              [-2.8, 2.8].map((tz, i) => (
                <group key={`ctc-tbl-${i}`} position={[-48.6, 0.04, 32.5 + tz]}>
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

      {/* 2. THƯ VIỆN NHÀ C4 (3 TẦNG, CỬA ĐÔNG MỞ, 2 PHÒNG LAB TẦNG 1 + TẦNG ĐỌC 2,3 + PHÒNG QUẢN LÝ) */}
      <BuildingLOD
        center={[-34, 31]}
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
            <group position={[-70.5, 0, 7.0]}>
              <mesh position={[0, 2.7, 0]} material={mats.roofSlate} castShadow={castShad}>
                <boxGeometry args={[4.8, 0.22, 20.0]} />
              </mesh>
              {[-7, 0, 7].map((pz, i) => (
                <mesh key={i} position={[0, 1.35, pz]} material={mats.metalDark}>
                  <cylinderGeometry args={[0.1, 0.1, 2.7, 8]} />
                </mesh>
              ))}
            </group>

            {/* C6 Semicircular East Bay & Gazebo */}
            <group position={[-22.4, 0, 3.0]}>
              <mesh position={[0, 5.2, 0]} material={mats.stuccoCream} castShadow={castShad}>
                <cylinderGeometry args={[2.7, 2.8, 10.4, 16, 1, false, 0, Math.PI]} />
              </mesh>
              <mesh position={[0, 10.75, 0]} material={mats.roofBurgundyTile} castShadow={castShad}>
                <cylinderGeometry args={[3.1, 3.1, 0.7, 16, 1, false, 0, Math.PI]} />
              </mesh>
              <BuildingSign code="C6" position={[2.82, 6.6, 0]} rotationY={Math.PI / 2} />
            </group>

            {/* Hành lang có mái ngói đỏ nối C5 ↔ C9 ↔ C8 ↔ C6 (ảnh drone image_3a0c0210.png) */}
            {[-52.3, -41.7, -31.6].map((wx, idx) => {
              const span = idx === 0 ? 4.2 : idx === 1 ? 3.6 : 3.8;
              return (
                <group key={`c-bridge-${idx}`} position={[wx, 0, 2.0]}>
                  {[-span * 0.36, span * 0.36].map((px, pi) => (
                    <group key={`cbp-${pi}`} position={[px, 0, 0]}>
                      <mesh position={[0, 1.4, -1.0]} material={mats.stuccoWhite} castShadow={castShad}>
                        <boxGeometry args={[0.2, 2.8, 0.2]} />
                      </mesh>
                      <mesh position={[0, 1.4, 1.0]} material={mats.stuccoWhite} castShadow={castShad}>
                        <boxGeometry args={[0.2, 2.8, 0.2]} />
                      </mesh>
                    </group>
                  ))}
                  <mesh position={[0, 2.9, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                    <boxGeometry args={[span, 0.2, 2.3]} />
                  </mesh>
                  <mesh position={[0, 3.28, 0]} material={mats.roofRedTile} castShadow={castShad}>
                    <boxGeometry args={[span + 0.25, 0.56, 2.45]} />
                  </mesh>
                </group>
              );
            })}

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
