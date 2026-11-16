import { MutableRefObject, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  WALKABLE_BUILDINGS,
  WORLD_FLOOR_H,
  WORLD_PLINTH_H,
} from '../../../data/inWorldBuildings';
import { GamePhase, QualityPreset } from '../../../types/campus';
import { CampusMaterialPalette, getCampusMaterials } from '../../../utils/materials';
import {
  getGdqpBannerTexture,
  getGdqpPlaqueTexture,
  getSignTexture,
} from '../../../utils/textures';
import { BuildingLOD } from '../BuildingLOD';
import { OutdoorFitnessZone } from '../OutdoorFitnessZone';
import { WalkableCampusBuilding } from '../WalkableCampusBuilding';

interface ZoneProps {
  quality: QualityPreset;
  gamePhase: GamePhase;
  playerPosRef: MutableRefObject<THREE.Vector3>;
}

const ZONE_B_SOUTH_IDS = new Set(['bld-b4', 'bld-b5', 'bld-b3', 'bld-b7']);
const ZONE_B_NORTH_IDS = new Set([
  'bld-cangtin-b8',
  'bld-b8',
  'bld-b9',
  'bld-b10-n',
  'bld-b10-diag',
  'bld-b10-e',
]);
const GDQP_BUILDING_IDS = new Set([
  'bld-gdqp-gd',
  'bld-gdqp-gd-n',
  'bld-gdqp-gd-s',
  'bld-gdqp-g1',
  'bld-gdqp-g2',
  'bld-gdqp-hoitruong',
  'bld-gdqp-ktxb',
  'bld-gdqp-ktxa',
  'bld-gdqp-nhaan',
]);

function PitchedHippedRoof({
  width,
  depth,
  height = 1.45,
  yBase,
  material,
  trimMaterial,
  castShad,
}: {
  width: number;
  depth: number;
  height?: number;
  yBase: number;
  material: THREE.Material;
  trimMaterial: THREE.Material;
  castShad: boolean;
}) {
  const geom = useMemo(() => {
    const hw = width / 2 + 0.45;
    const hd = depth / 2 + 0.45;
    const ridgeW = Math.max(0, hw - hd * 0.85);
    const ridgeD = Math.max(0, hd - hw * 0.85);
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
        <boxGeometry args={[width + 0.85, 0.28, depth + 0.85]} />
      </mesh>
      <mesh position={[0, 0.28, 0]} geometry={geom} material={material} castShadow={castShad} />
    </group>
  );
}

function GdqpFenceRun({
  x,
  z,
  length,
  axis,
  mats,
  castShad,
  detailed,
}: {
  x: number;
  z: number;
  length: number;
  axis: 'x' | 'z';
  mats: CampusMaterialPalette;
  castShad: boolean;
  detailed: boolean;
}) {
  const postCount = Math.max(2, Math.round(length / 4.2) + 1);
  const barCount = detailed ? Math.max(4, Math.floor(length / 0.58)) : 0;

  return (
    <group position={[x, 0, z]} rotation={[0, axis === 'z' ? Math.PI / 2 : 0, 0]}>
      <mesh position={[0, 0.48, 0]} material={mats.stuccoWarm} castShadow={castShad} receiveShadow={castShad}>
        <boxGeometry args={[length, 0.96, 0.34]} />
      </mesh>
      <mesh position={[0, 0.99, 0]} material={mats.concretePlinth}>
        <boxGeometry args={[length + 0.06, 0.08, 0.42]} />
      </mesh>
      <mesh position={[0, 1.88, 0]} material={mats.greenIron}>
        <boxGeometry args={[length, 0.06, 0.08]} />
      </mesh>
      <mesh position={[0, 1.15, 0]} material={mats.greenIron}>
        <boxGeometry args={[length, 0.05, 0.08]} />
      </mesh>
      {detailed &&
        Array.from({ length: barCount }).map((_, bIdx) => {
          const bx = -length / 2 + ((bIdx + 0.5) / barCount) * length;
          return (
            <mesh key={`bar-${bIdx}`} position={[bx, 1.5, 0]} material={mats.greenIron}>
              <boxGeometry args={[0.04, 0.92, 0.04]} />
            </mesh>
          );
        })}
      {Array.from({ length: postCount }).map((_, pIdx) => {
        const px = -length / 2 + (pIdx / Math.max(1, postCount - 1)) * length;
        return (
          <group key={`post-${pIdx}`} position={[px, 0, 0]}>
            <mesh position={[0, 1.05, 0]} material={mats.stuccoCream} castShadow={castShad}>
              <boxGeometry args={[0.38, 2.1, 0.4]} />
            </mesh>
            <mesh position={[0, 2.14, 0]} material={mats.concretePlinth}>
              <boxGeometry args={[0.46, 0.1, 0.48]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function GdqpCompound({
  quality,
  gamePhase,
  playerPosRef,
  mats,
  castShad,
}: {
  quality: QualityPreset;
  gamePhase: GamePhase;
  playerPosRef: MutableRefObject<THREE.Vector3>;
  mats: CampusMaterialPalette;
  castShad: boolean;
}) {
  const plaqueTex = useMemo(() => getGdqpPlaqueTexture(), []);
  const bannerTex = useMemo(() => getGdqpBannerTexture(), []);
  const sideGateTex = useMemo(
    () => getSignTexture('CỔNG PHỤ · NHÀ ĂN GDQP', '#14532d', '#fef08a', 'LỐI VÀO NHÀ ĂN 2 TẦNG'),
    []
  );
  const rackBannerTex = useMemo(
    () => getSignTexture('RÈN LUYỆN KỶ CƯƠNG · TÁC PHONG QUÂN ĐỘI', '#b91c1c', '#fef08a'),
    []
  );

  const gdqpBuildings = useMemo(
    () => WALKABLE_BUILDINGS.filter((b) => GDQP_BUILDING_IDS.has(b.id)),
    []
  );

  const lawnStripMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#4e8a3e',
        roughness: 0.92,
      }),
    []
  );
  const uniformMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#345e37',
        roughness: 0.82,
      }),
    []
  );
  const greenCorrugatedMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#1b5e38',
        roughness: 0.56,
        metalness: 0.18,
      }),
    []
  );
  const matStrawMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#d9c087',
        roughness: 0.92,
      }),
    []
  );

  const terracottaYardMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#a86250',
        roughness: 0.9,
      }),
    []
  );

  useEffect(() => {
    return () => {
      lawnStripMat.dispose();
      uniformMat.dispose();
      greenCorrugatedMat.dispose();
      matStrawMat.dispose();
      terracottaYardMat.dispose();
    };
  }, [lawnStripMat, uniformMat, greenCorrugatedMat, matStrawMat, terracottaYardMat]);

  return (
    <BuildingLOD
      center={[56, -44]}
      quality={quality}
      gamePhase={gamePhase}
      playerPosRef={playerPosRef}
    >
      {(lod) => {
        const detailed = lod !== 'low';
        return (
          <group name="trung-tam-gdqp">
            {/* =====================================================
                1. HÀNG RÀO BAO QUANH KHU GDQP (x=33.5..78.0, z=-84.0..-4.0)
                Chừa: Cổng Chính Tây (z=-37..-30), Cổng Phụ Nhà ăn (z=-77.5..-72.5)
            ===================================================== */}
            <GdqpFenceRun x={33.5} z={-80.75} length={6.5} axis="z" mats={mats} castShad={castShad} detailed={detailed} />
            <GdqpFenceRun x={33.5} z={-54.75} length={35.5} axis="z" mats={mats} castShad={castShad} detailed={detailed} />
            <GdqpFenceRun x={33.5} z={-16.75} length={25.5} axis="z" mats={mats} castShad={castShad} detailed={detailed} />
            <GdqpFenceRun x={78.0} z={-44.0} length={80.0} axis="z" mats={mats} castShad={castShad} detailed={detailed} />
            <GdqpFenceRun x={38.0} z={-4.0} length={9.0} axis="x" mats={mats} castShad={castShad} detailed={detailed} />
            <GdqpFenceRun x={63.75} z={-4.0} length={28.5} axis="x" mats={mats} castShad={castShad} detailed={detailed} />
            <GdqpFenceRun x={36.0} z={-84.0} length={5.0} axis="x" mats={mats} castShad={castShad} detailed={detailed} />
            <GdqpFenceRun x={60.75} z={-84.0} length={34.5} axis="x" mats={mats} castShad={castShad} detailed={detailed} />

            {/* =====================================================
                2. CỔNG CHÍNH GDQP-AN (x=33.5, z=-34) & CỔNG PHỤ NHÀ ĂN (x=33.5, z=-75)
            ===================================================== */}
            <group name="gdqp-main-gate">
              <mesh position={[33.5, 1.35, -40.5]} material={mats.stuccoCream} castShadow={castShad} receiveShadow={castShad}>
                <boxGeometry args={[0.45, 2.7, 5.0]} />
              </mesh>
              <mesh position={[33.24, 1.48, -40.5]} rotation={[0, -Math.PI / 2, 0]}>
                <planeGeometry args={[4.4, 2.15]} />
                <meshBasicMaterial map={plaqueTex} toneMapped={false} />
              </mesh>
              {[-38.0, -31.8, -29.2].map((gz, i) => (
                <mesh key={`gcol-${i}`} position={[33.5, 1.9, gz]} material={mats.stuccoCream} castShadow={castShad}>
                  <boxGeometry args={[0.58, 3.8, 0.58]} />
                </mesh>
              ))}
              <mesh position={[33.5, 3.58, -33.6]} material={mats.stuccoCream} castShadow={castShad}>
                <boxGeometry args={[0.66, 0.92, 9.8]} />
              </mesh>
              <mesh position={[33.14, 3.56, -33.6]} rotation={[0, -Math.PI / 2, 0]}>
                <planeGeometry args={[9.0, 0.88]} />
                <meshBasicMaterial map={bannerTex} toneMapped={false} />
              </mesh>
              <mesh position={[33.86, 3.56, -33.6]} rotation={[0, Math.PI / 2, 0]}>
                <planeGeometry args={[9.0, 0.88]} />
                <meshBasicMaterial map={bannerTex} toneMapped={false} />
              </mesh>
              <PitchedHippedRoof
                width={3.4}
                depth={10.4}
                height={1.35}
                yBase={4.04}
                material={mats.roofRedTile}
                trimMaterial={mats.stuccoWhite}
                castShad={castShad}
              />
              <mesh position={[33.5, 1.05, -36.9]} material={mats.greenIron} castShadow={castShad}>
                <boxGeometry args={[0.12, 1.9, 2.2]} />
              </mesh>
              <mesh position={[34.2, 1.05, -29.45]} rotation={[0, 0.25, 0]} material={mats.greenIron}>
                <boxGeometry args={[1.45, 1.85, 0.08]} />
              </mesh>
            </group>

            <group name="gdqp-side-gate" position={[33.5, 0, -75.0]}>
              {[-2.4, 2.4].map((gz, i) => (
                <group key={`sgcol-${i}`} position={[0, 0, gz]}>
                  <mesh position={[0, 1.65, 0]} material={mats.stuccoCream} castShadow={castShad}>
                    <boxGeometry args={[0.56, 3.3, 0.56]} />
                  </mesh>
                  <mesh position={[0, 3.4, 0]} material={mats.roofRedTile} castShadow={castShad}>
                    <boxGeometry args={[0.78, 0.22, 0.78]} />
                  </mesh>
                </group>
              ))}
              <mesh position={[0, 3.55, 0]} material={mats.stuccoCream} castShadow={castShad}>
                <boxGeometry args={[0.48, 0.76, 5.4]} />
              </mesh>
              <mesh position={[-0.26, 3.55, 0]} rotation={[0, -Math.PI / 2, 0]}>
                <planeGeometry args={[4.8, 0.68]} />
                <meshBasicMaterial map={sideGateTex} toneMapped={false} />
              </mesh>
              <mesh position={[0.26, 3.55, 0]} rotation={[0, Math.PI / 2, 0]}>
                <planeGeometry args={[4.8, 0.68]} />
                <meshBasicMaterial map={sideGateTex} toneMapped={false} />
              </mesh>
              <mesh position={[0.9, 0.95, 2.1]} rotation={[0, 1.35, 0]} material={mats.greenIron} castShadow={castShad}>
                <boxGeometry args={[0.1, 1.85, 1.8]} />
              </mesh>
            </group>

            {/* =====================================================
                3. VƯỜN CỎ HÌNH CHỮ NHẬT DỌC HÀNG RÀO TÂY + GIÀN PHƠI XÀ ĐƠN
            ===================================================== */}
            <group position={[37.7, 0, -17.25]}>
              <mesh position={[0, 0.07, 0]} material={mats.concretePlinth} receiveShadow={castShad}>
                <boxGeometry args={[5.6, 0.14, 21.5]} />
              </mesh>
              <mesh position={[0, 0.145, 0]} rotation={[-Math.PI / 2, 0, 0]} material={lawnStripMat} receiveShadow={castShad}>
                <planeGeometry args={[5.0, 20.8]} />
              </mesh>
            </group>

            <group position={[37.7, 0, -58.5]}>
              <mesh position={[0, 0.07, 0]} material={mats.concretePlinth} receiveShadow={castShad}>
                <boxGeometry args={[5.6, 0.14, 24.0]} />
              </mesh>
              <mesh position={[0, 0.145, 0]} rotation={[-Math.PI / 2, 0, 0]} material={lawnStripMat} receiveShadow={castShad}>
                <planeGeometry args={[5.0, 23.2]} />
              </mesh>
            </group>

            {detailed && (
              <group position={[41.8, 0, -56.0]}>
                <mesh position={[0, 0.08, 0]} material={mats.concretePlinth} receiveShadow={castShad}>
                  <boxGeometry args={[1.6, 0.16, 12.6]} />
                </mesh>
                {[-5.6, 0, 5.6].map((pz, i) => (
                  <mesh key={`rk-post-${i}`} position={[0, 1.35, pz]} material={mats.metalSteel} castShadow={castShad}>
                    <cylinderGeometry args={[0.055, 0.06, 2.6, 8]} />
                  </mesh>
                ))}
                <mesh
                  position={[0, 2.7, 0]}
                  rotation={[0, 0, 0.12]}
                  material={greenCorrugatedMat}
                  castShadow={castShad}
                >
                  <boxGeometry args={[1.85, 0.12, 13.0]} />
                </mesh>
                <mesh position={[0.48, 2.42, 0]} rotation={[0, Math.PI / 2, 0]}>
                  <planeGeometry args={[3.4, 0.48]} />
                  <meshBasicMaterial map={rackBannerTex} toneMapped={false} />
                </mesh>
                {[-4.4, -3.3, -2.2, -1.1, 1.1, 2.2, 3.3, 4.4].map((uz, ui) => (
                  <mesh key={`u-${ui}`} position={[0, 2.08, uz]} material={uniformMat} castShadow={castShad}>
                    <boxGeometry args={[0.24, 0.72, 0.44]} />
                  </mesh>
                ))}
                {[-2.4, 2.4].map((bz, bi) => (
                  <mesh key={`pu-${bi}`} position={[-1.4, 1.25, bz]} material={mats.greenIron}>
                    <cylinderGeometry args={[0.045, 0.05, 2.5, 8]} />
                  </mesh>
                ))}
                <mesh position={[-1.4, 2.45, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.metalSteel}>
                  <cylinderGeometry args={[0.03, 0.03, 4.8, 8]} />
                </mesh>
              </group>
            )}

            {/* =====================================================
                4. HÀNH LANG CÓ MÁI CHE ĐỎ NỐI KTX B ↔ CỔNG NỘI BỘ ↔ HỘI TRƯỜNG ↔ G1
                   & SÂN ĐIỀU LỆNH GẠCH ĐỎ GIỮA G1–G2–GIẢNG ĐƯỜNG VÒNG CUNG (image_72bc5600)
            ===================================================== */}
            <group name="gdqp-covered-walkways">
              {/* Hành lang nối từ đầu Nam KTX B (z=-54.5) sang cổng nội bộ & Hội trường */}
              <group position={[45.2, 0, -52.2]}>
                <mesh position={[-0.78, 1.45, 0]} material={mats.stuccoCream} castShadow={castShad}>
                  <boxGeometry args={[0.22, 2.9, 0.22]} />
                </mesh>
                <mesh position={[0.78, 1.45, 0]} material={mats.stuccoCream} castShadow={castShad}>
                  <boxGeometry args={[0.22, 2.9, 0.22]} />
                </mesh>
                <PitchedHippedRoof
                  width={2.1}
                  depth={3.8}
                  height={0.72}
                  yBase={2.9}
                  material={mats.roofRedTile}
                  trimMaterial={mats.stuccoCream}
                  castShad={castShad}
                />
              </group>

              {/* Cổng nội bộ mái ngói đỏ (image_2a5507e2 & image_72bc5600) */}
              <group position={[45.2, 0, -48.2]}>
                {[-1.75, 1.75].map((px) =>
                  [-2.0, 2.0].map((pz, i) => (
                    <mesh key={`gpv-${px}-${i}`} position={[px, 1.75, pz]} material={mats.stuccoCream} castShadow={castShad}>
                      <boxGeometry args={[0.38, 3.5, 0.38]} />
                    </mesh>
                  ))
                )}
                <PitchedHippedRoof
                  width={4.3}
                  depth={4.8}
                  height={1.25}
                  yBase={3.5}
                  material={mats.roofRedTile}
                  trimMaterial={mats.stuccoCream}
                  castShad={castShad}
                />
              </group>

              {/* Nhánh nối từ Cổng nội bộ sang Hội trường & G1 */}
              <group position={[48.6, 0, -48.2]}>
                <mesh position={[0, 1.45, -0.75]} material={mats.stuccoCream} castShadow={castShad}>
                  <boxGeometry args={[0.22, 2.9, 0.22]} />
                </mesh>
                <mesh position={[0, 1.45, 0.75]} material={mats.stuccoCream} castShadow={castShad}>
                  <boxGeometry args={[0.22, 2.9, 0.22]} />
                </mesh>
                <PitchedHippedRoof
                  width={3.4}
                  depth={1.9}
                  height={0.72}
                  yBase={2.9}
                  material={mats.roofRedTile}
                  trimMaterial={mats.stuccoCream}
                  castShad={castShad}
                />
              </group>
            </group>

            {/* Nền Sân Điều Lệnh giữa G1 (z=-39.0), G2 (z=-8.5) & Giảng đường vòng cung */}
            <mesh position={[54.2, 0.032, -23.5]} rotation={[-Math.PI / 2, 0, 0]} material={terracottaYardMat} receiveShadow={castShad}>
              <planeGeometry args={[18.8, 22.0]} />
            </mesh>

            {/* =====================================================
                5. CÁC TÒA NHÀ GDQP ĐI BỘ VÀO TRỰC TIẾP
            ===================================================== */}
            {gdqpBuildings.map((def) => (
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

            {/* Nhà tập gấp nội vụ (đặt gọn góc Đông Nam sau Hội trường) */}
            <group position={[70.5, 0, -48.5]}>
              <mesh position={[0, 0.1, 0]} material={mats.concretePlinth} receiveShadow={castShad}>
                <boxGeometry args={[6.4, 0.2, 6.4]} />
              </mesh>
              {[-2.6, 2.6].map((px) =>
                [-2.6, 2.6].map((pz, idx) => (
                  <mesh key={`pav-p-${px}-${idx}`} position={[px, 2.05, pz]} material={mats.stuccoWhite} castShadow={castShad}>
                    <cylinderGeometry args={[0.2, 0.22, 3.9, 12]} />
                  </mesh>
                ))
              )}
              <PitchedHippedRoof
                width={6.2}
                depth={6.2}
                height={1.45}
                yBase={3.95}
                material={mats.roofRedTile}
                trimMaterial={mats.stuccoWhite}
                castShad={castShad}
              />
              {detailed &&
                [-1.4, 0, 1.4].map((mx, mi) =>
                  [-1.2, 1.2].map((mz, mzi) => (
                    <group key={`mat-${mi}-${mzi}`} position={[mx, 0.21, mz]}>
                      <mesh material={matStrawMat}>
                        <boxGeometry args={[1.15, 0.03, 1.7]} />
                      </mesh>
                      <mesh position={[0, 0.12, 0]} material={uniformMat} castShadow={castShad}>
                        <boxGeometry args={[0.46, 0.16, 0.36]} />
                      </mesh>
                    </group>
                  ))
                )}
            </group>

            {/* =====================================================
                6. KỲ ĐÀI THẢM ĐỎ TRƯỚC GIẢNG ĐƯỜNG, ĐỘI HÌNH SV & HÀNG CAU VUA
            ===================================================== */}
            {detailed &&
              [-44.5, -27.5, -20.5, -13.5].map((pz, pIdx) => (
                <group key={`gdqp-palm-${pIdx}`} position={[42.2, 0, pz]}>
                  <mesh position={[0, 0.24, 0]} material={mats.brickRed} castShadow={castShad} receiveShadow={castShad}>
                    <boxGeometry args={[1.3, 0.48, 1.3]} />
                  </mesh>
                  <mesh position={[0, 4.1, 0]} material={mats.concretePlinth} castShadow={castShad}>
                    <cylinderGeometry args={[0.14, 0.24, 7.6, 8]} />
                  </mesh>
                  <mesh position={[0, 7.9, 0]}>
                    <dodecahedronGeometry args={[1.3, 0]} />
                    <meshStandardMaterial color="#2d6a36" roughness={0.86} />
                  </mesh>
                </group>
              ))}

            {detailed && (
              <group position={[54.5, 0, -23.5]}>
                {[-1.35, -0.45, 0.45, 1.35].map((sx, xi) =>
                  [-1.5, -0.5, 0.5, 1.5].map((sz, zi) => (
                    <group key={`sv-${xi}-${zi}`} position={[sx, 0, sz]}>
                      <mesh position={[0, 0.72, 0]} material={uniformMat} castShadow={castShad}>
                        <capsuleGeometry args={[0.14, 0.65, 4, 8]} />
                      </mesh>
                      <mesh position={[0, 1.28, 0]}>
                        <sphereGeometry args={[0.12, 8, 8]} />
                        <meshStandardMaterial color="#ecc09e" roughness={0.65} />
                      </mesh>
                      <mesh position={[0, 1.38, 0]} material={uniformMat}>
                        <cylinderGeometry args={[0.15, 0.17, 0.08, 8]} />
                      </mesh>
                    </group>
                  ))
                )}
              </group>
            )}

            {detailed && (
              <group position={[63.8, 0, -23.5]}>
                <mesh position={[0, 0.28, 0]} material={mats.concretePlinth} castShadow={castShad} receiveShadow={castShad}>
                  <boxGeometry args={[2.6, 0.56, 4.2]} />
                </mesh>
                <mesh position={[0, 0.57, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.crimsonRed}>
                  <planeGeometry args={[2.35, 3.9]} />
                </mesh>
                <mesh position={[0.4, 4.8, 0]} material={mats.metalSteel} castShadow={castShad}>
                  <cylinderGeometry args={[0.07, 0.09, 9.0, 10]} />
                </mesh>
                <mesh position={[-0.35, 8.6, 0]} material={mats.crimsonRed}>
                  <boxGeometry args={[1.45, 0.92, 0.04]} />
                </mesh>
                <mesh position={[-0.35, 8.6, 0.03]} material={mats.goldMetal}>
                  <circleGeometry args={[0.2, 5]} />
                </mesh>
              </group>
            )}
          </group>
        );
      }}
    </BuildingLOD>
  );
}

export function ZoneBEast({ quality, gamePhase, playerPosRef }: ZoneProps) {
  const mats = useMemo(() => getCampusMaterials(quality), [quality]);
  const castShad = quality !== 'low';

  const southBuildings = useMemo(
    () => WALKABLE_BUILDINGS.filter((b) => ZONE_B_SOUTH_IDS.has(b.id)),
    []
  );
  const northBuildings = useMemo(
    () => WALKABLE_BUILDINGS.filter((b) => ZONE_B_NORTH_IDS.has(b.id)),
    []
  );

  return (
    <group name="zone-b-east">
      {/* 1. CỤM NHÀ B3, B4, B5, B7 */}
      <BuildingLOD
        center={[7, 92]}
        quality={quality}
        gamePhase={gamePhase}
        playerPosRef={playerPosRef}
      >
        {(lod) => (
          <group name="cum-b3-b7">
            <mesh
              position={[4.5, 0.03, 105.0]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={mats.pavingStone}
              receiveShadow={castShad}
            >
              <planeGeometry args={[24.0, 12.2]} />
            </mesh>
            <mesh
              position={[4.5, 0.028, 86.8]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={mats.pavingStone}
              receiveShadow={castShad}
            >
              <planeGeometry args={[24.5, 10.8]} />
            </mesh>

            {southBuildings.map((def) => (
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

            {/* Bụi cây cắt tỉa bo tròn & 2 bồn cây gạch đỏ hình tròn trước Nhà B5 (theo ảnh thực tế B5) */}
            {lod !== 'low' && (
              <group name="b5-front-landscaping">
                {[-2.4, 0.4, 10.6, 13.4].map((sx, idx) => (
                  <group key={`b5-shrub-${idx}`} position={[sx, 0, 100.3]}>
                    <mesh position={[0, 0.12, 0]} material={mats.brickRed}>
                      <cylinderGeometry args={[0.88, 0.94, 0.24, 12]} />
                    </mesh>
                    <mesh
                      position={[0, 1.18, 0]}
                      scale={[1.0, 1.42, 1.0]}
                      castShadow={castShad}
                    >
                      <sphereGeometry args={[0.88, 12, 10]} />
                      <meshStandardMaterial color="#1f4d24" roughness={0.88} />
                    </mesh>
                  </group>
                ))}
                {[-1.2, 12.2].map((lx, idx) => (
                  <group key={`b5-planter-${idx}`} position={[lx, 0, 105.6]}>
                    <mesh position={[0, 0.18, 0]} material={mats.brickRed} receiveShadow={castShad}>
                      <cylinderGeometry args={[1.95, 2.02, 0.36, 20]} />
                    </mesh>
                    <mesh position={[0, 0.37, 0]} receiveShadow={castShad}>
                      <cylinderGeometry args={[1.76, 1.8, 0.06, 20]} />
                      <meshStandardMaterial color="#3f7a32" roughness={0.92} />
                    </mesh>
                  </group>
                ))}
              </group>
            )}
          </group>
        )}
      </BuildingLOD>

      {/* 2. CĂNG TIN B8 & CỤM B8, B9, B10 */}
      <BuildingLOD
        center={[6, 44]}
        quality={quality}
        gamePhase={gamePhase}
        playerPosRef={playerPosRef}
      >
        {(lod) => (
          <group name="cum-b8-b10">
            <mesh
              position={[6.5, 0.03, 42.5]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={mats.pavingStone}
              receiveShadow={castShad}
            >
              <planeGeometry args={[36.0, 39.0]} />
            </mesh>
            {/* Outdoor Patio Paving in front of Căng tin B8 */}
            <mesh
              position={[-10.2, 0.032, 43.0]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={mats.pavingStone}
              receiveShadow={castShad}
            >
              <planeGeometry args={[6.4, 14.5]} />
            </mesh>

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

            {/* Khối mái ngói đỏ nối liền các góc cong của B10 & ban công cong đầu cánh Đông (ảnh thực tế B10) */}
            <group name="b10-continuous-roof-joints">
              <group position={[18.2, 0, 27.2]} rotation={[0, -0.39, 0]}>
                <PitchedHippedRoof
                  width={7.8}
                  depth={7.8}
                  height={1.85}
                  yBase={WORLD_PLINTH_H + WORLD_FLOOR_H * 4}
                  material={mats.roofRedTile}
                  trimMaterial={mats.stuccoWhite}
                  castShad={castShad}
                />
              </group>
              <group position={[22.7, 0, 35.8]} rotation={[0, -1.18, 0]}>
                <PitchedHippedRoof
                  width={7.8}
                  depth={7.8}
                  height={1.85}
                  yBase={WORLD_PLINTH_H + WORLD_FLOOR_H * 4}
                  material={mats.roofRedTile}
                  trimMaterial={mats.stuccoWhite}
                  castShad={castShad}
                />
              </group>
              {/* Ban công bán nguyệt & lam che cầu thang đầu Nam cánh Đông B10 */}
              {lod !== 'low' && (
                <group position={[23.6, 0, 57.7]}>
                  {[1, 2, 3].map((f, bi) => {
                    const by = WORLD_PLINTH_H + f * WORLD_FLOOR_H;
                    return (
                      <mesh
                        key={`b10-balc-${bi}`}
                        position={[0, by + 0.42, 0]}
                        material={mats.stuccoCream}
                        castShadow={castShad}
                      >
                        <cylinderGeometry args={[1.55, 1.55, 0.85, 14, 1, false, -Math.PI / 2, Math.PI]} />
                      </mesh>
                    );
                  })}
                  <mesh position={[0, 0.14, 0.35]} material={mats.concretePlinth} receiveShadow={castShad}>
                    <boxGeometry args={[6.8, 0.28, 1.4]} />
                  </mesh>
                </group>
              )}
            </group>

            {/* Combo Dụng cụ Thể thao Ngoài trời trên khoảng sân lát gạch trước B8 */}
            <OutdoorFitnessZone mats={mats} lod={lod} castShad={castShad} />
          </group>
        )}
      </BuildingLOD>

      {/* 3. TRUNG TÂM GDQP - AN NINH */}
      <GdqpCompound
        quality={quality}
        gamePhase={gamePhase}
        playerPosRef={playerPosRef}
        mats={mats}
        castShad={castShad}
      />
    </group>
  );
}
