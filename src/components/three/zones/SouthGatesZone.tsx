import { MutableRefObject, useMemo } from 'react';
import * as THREE from 'three';
import {
  WALKABLE_BUILDINGS,
  WORLD_FLOOR_H,
  WORLD_PLINTH_H,
} from '../../../data/inWorldBuildings';
import { GamePhase, QualityPreset } from '../../../types/campus';
import { getCampusMaterials } from '../../../utils/materials';
import {
  getA8WoodWallTexture,
  getSignTexture,
} from '../../../utils/textures';
import { AuditoriumA1Building } from '../AuditoriumA1Building';
import { BuildingLOD } from '../BuildingLOD';
import { BuildingSign } from '../BuildingSign';
import { WalkableCampusBuilding } from '../WalkableCampusBuilding';

interface ZoneProps {
  quality: QualityPreset;
  gamePhase: GamePhase;
  playerPosRef: MutableRefObject<THREE.Vector3>;
}

const C1_C2_IDS = new Set(['bld-c1', 'bld-c2']);
const KHU_A_IDS = new Set([
  'bld-a2',
  'bld-a3',
  'bld-a5',
  'bld-a6',
  'bld-a7',
  'bld-a8',
  'bld-a9',
]);

interface SmartTicketGateProps {
  position: [number, number, number];
  rotationY?: number;
  gantryWidth?: number;
  laneOffset?: number;
  armLength?: number;
  mats: ReturnType<typeof getCampusMaterials>;
  parkingSignTex: THREE.CanvasTexture;
  castShad: boolean;
}

function SmartParkingTicketGate({
  position,
  rotationY = 0,
  gantryWidth = 8.3,
  laneOffset = 1.35,
  armLength = 2.5,
  mats,
  parkingSignTex,
  castShad,
}: SmartTicketGateProps) {
  const postOffset = gantryWidth / 2 - 0.2;
  const signWidth = Math.max(4.6, gantryWidth - 0.7);
  const barrierOffset = Math.max(0.45, laneOffset - 0.35);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.1, 0]} material={mats.concretePlinth} receiveShadow={castShad}>
        <boxGeometry args={[1.35, 0.2, 4.4]} />
      </mesh>
      <mesh position={[0, 1.38, 0]} material={mats.stuccoWhite} castShadow={castShad}>
        <boxGeometry args={[1.15, 2.36, 2.4]} />
      </mesh>
      <mesh position={[0, 1.58, 0]} material={mats.glassTeal}>
        <boxGeometry args={[1.2, 1.15, 2.0]} />
      </mesh>
      <mesh position={[0, 2.66, 0]} material={mats.royalBlue} castShadow={castShad}>
        <boxGeometry args={[1.55, 0.2, 3.0]} />
      </mesh>

      {[-laneOffset, laneOffset].map((lx, idx) => {
        const dir = idx === 0 ? -1 : 1;
        return (
          <group key={`lane-gate-${idx}`} position={[lx, 0, 0.9]}>
            <mesh position={[0, 0.65, 0]} material={mats.royalBlue} castShadow={castShad}>
              <boxGeometry args={[0.38, 1.3, 0.42]} />
            </mesh>
            <mesh position={[0, 0.92, 0.22]}>
              <boxGeometry args={[0.24, 0.34, 0.04]} />
              <meshStandardMaterial
                color={idx === 0 ? '#22c55e' : '#eab308'}
                emissive={idx === 0 ? '#16a34a' : '#ca8a04'}
                emissiveIntensity={0.65}
              />
            </mesh>
            <mesh position={[0, 0.92, -0.22]}>
              <boxGeometry args={[0.24, 0.34, 0.04]} />
              <meshStandardMaterial
                color={idx === 0 ? '#22c55e' : '#eab308'}
                emissive={idx === 0 ? '#16a34a' : '#ca8a04'}
                emissiveIntensity={0.65}
              />
            </mesh>
            <mesh position={[dir * 0.32, 0.55, -0.35]} material={mats.goldMetal} castShadow={castShad}>
              <boxGeometry args={[0.32, 1.1, 0.34]} />
            </mesh>
            <group
              position={[dir * 0.32, 0.95, -0.35]}
              rotation={[0, 0, idx === 0 ? -0.52 : 0.08]}
            >
              <mesh position={[dir * (armLength / 2), 0, 0]} material={mats.crimsonRed}>
                <boxGeometry args={[armLength, 0.09, 0.07]} />
              </mesh>
              {[0.25, 0.52, 0.78].map((frac, sIdx) => (
                <mesh
                  key={sIdx}
                  position={[dir * (armLength * frac), 0, 0]}
                  material={mats.stuccoWhite}
                >
                  <boxGeometry args={[0.3, 0.1, 0.08]} />
                </mesh>
              ))}
            </group>
            <mesh position={[dir * barrierOffset * 0.1, 0.05, -0.35]} material={mats.concretePlinth}>
              <boxGeometry args={[0.45, 0.1, 0.45]} />
            </mesh>
          </group>
        );
      })}

      {[-postOffset, postOffset].map((px, i) => (
        <mesh key={`gantry-post-${i}`} position={[px, 1.9, 0]} material={mats.metalSteel} castShadow={castShad}>
          <cylinderGeometry args={[0.1, 0.12, 3.8, 8]} />
        </mesh>
      ))}
      <mesh position={[0, 3.72, 0]} material={mats.royalBlue} castShadow={castShad}>
        <boxGeometry args={[gantryWidth, 0.68, 0.32]} />
      </mesh>
      <mesh position={[0, 3.72, 0.18]}>
        <planeGeometry args={[signWidth, 0.56]} />
        <meshBasicMaterial map={parkingSignTex} toneMapped={false} />
      </mesh>
      <mesh position={[0, 3.72, -0.18]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[signWidth, 0.56]} />
        <meshBasicMaterial map={parkingSignTex} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function SouthGatesZone({ quality, gamePhase, playerPosRef }: ZoneProps) {
  const mats = useMemo(() => getCampusMaterials(quality), [quality]);
  const castShad = quality !== 'low';

  const congBSignTex = useMemo(
    () => getSignTexture('TRƯỜNG ĐẠI HỌC HẢI PHÒNG', '#0c54aa', '#ffd644'),
    []
  );
  const congBCrestTex = useMemo(
    () => getSignTexture('ĐH HẢI PHÒNG', '#0284c7', '#ffffff', '1959'),
    []
  );
  const boulevardBannerTex = useMemo(
    () =>
      getSignTexture(
        'KIẾN TẠO TRI THỨC - KHÁT VỌNG VƯƠN KHƠI',
        '#0369a1',
        '#ffffff',
        'TRƯỜNG ĐẠI HỌC HẢI PHÒNG · 171 PHAN ĐĂNG LƯU'
      ),
    []
  );
  const guardSignTex = useMemo(
    () => getSignTexture('PHÒNG BẢO VỆ', '#0c54aa', '#ffffff', 'CỔNG CHÍNH · KHU ĐỂ XE'),
    []
  );
  const parkingSignTex = useMemo(
    () => getSignTexture('TRẠM LẤY VÉ XE · VÀO / RA', '#1d4ed8', '#fef08a', 'QUẸT THẺ THÔNG MINH'),
    []
  );
  const a8WoodWallTex = useMemo(() => getA8WoodWallTexture(), []);

  const c1c2Buildings = useMemo(
    () => WALKABLE_BUILDINGS.filter((b) => C1_C2_IDS.has(b.id)),
    []
  );
  const khuABuildings = useMemo(
    () => WALKABLE_BUILDINGS.filter((b) => KHU_A_IDS.has(b.id)),
    []
  );

  return (
    <group name="zone-south-gates">
      {/* 1. CỔNG CHÍNH / CỔNG B (x = -18, z = 114) */}
      <BuildingLOD
        center={[-18, 114]}
        quality={quality}
        gamePhase={gamePhase}
        playerPosRef={playerPosRef}
      >
        {(lod) => (
          <group position={[-18, 0, 114]}>
            {/* Left & Right A-frame diagonal legs: bright sky-blue outer cladding with white border */}
            <mesh
              position={[-5.4, 3.85, 0]}
              rotation={[0, 0, -0.84]}
              material={mats.royalBlue}
              castShadow={castShad}
              receiveShadow={castShad}
            >
              <boxGeometry args={[1.08, 13.6, 1.42]} />
            </mesh>
            <mesh
              position={[-5.4, 3.85, 0]}
              rotation={[0, 0, -0.84]}
              material={mats.stuccoWhite}
            >
              <boxGeometry args={[1.22, 13.4, 1.12]} />
            </mesh>
            <mesh
              position={[5.4, 3.85, 0]}
              rotation={[0, 0, 0.84]}
              material={mats.royalBlue}
              castShadow={castShad}
              receiveShadow={castShad}
            >
              <boxGeometry args={[1.08, 13.6, 1.42]} />
            </mesh>
            <mesh
              position={[5.4, 3.85, 0]}
              rotation={[0, 0, 0.84]}
              material={mats.stuccoWhite}
            >
              <boxGeometry args={[1.22, 13.4, 1.12]} />
            </mesh>
            <mesh
              position={[0, 8.2, 0]}
              rotation={[0, 0, Math.PI / 4]}
              material={mats.royalBlue}
              castShadow={castShad}
            >
              <boxGeometry args={[1.22, 1.22, 1.48]} />
            </mesh>

            {/* Open triangular steel cross-bracing inside apex (per photo image_ce75f0f9) */}
            {lod !== 'low' && (
              <>
                {[-2.2, -1.1, 0, 1.1, 2.2].map((tx, i) => {
                  const h = 2.05 - Math.abs(tx) * 0.72;
                  return (
                    <mesh key={i} position={[tx, 5.9 + h / 2, 0]} material={mats.metalSteel}>
                      <cylinderGeometry args={[0.045, 0.045, Math.max(0.45, h), 6]} />
                    </mesh>
                  );
                })}
                <mesh position={[-1.2, 6.75, 0]} rotation={[0, 0, 0.62]} material={mats.metalSteel}>
                  <cylinderGeometry args={[0.04, 0.04, 2.4, 6]} />
                </mesh>
                <mesh position={[1.2, 6.75, 0]} rotation={[0, 0, -0.62]} material={mats.metalSteel}>
                  <cylinderGeometry args={[0.04, 0.04, 2.4, 6]} />
                </mesh>
              </>
            )}

            <mesh position={[0, 5.25, 0]} material={mats.royalBlue} castShadow={castShad}>
              <boxGeometry args={[11.4, 1.25, 0.96]} />
            </mesh>
            <mesh position={[0, 5.25, 0.5]}>
              <planeGeometry args={[10.6, 1.0]} />
              <meshBasicMaterial map={congBSignTex} toneMapped={false} />
            </mesh>
            <mesh position={[0, 5.25, -0.5]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[10.6, 1.0]} />
              <meshBasicMaterial map={congBSignTex} toneMapped={false} />
            </mesh>

            {/* Circular HPUni Logo Medallion crowning the A-frame apex */}
            <group position={[0, 8.45, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                <cylinderGeometry args={[0.88, 0.88, 0.36, 20]} />
              </mesh>
              <mesh position={[0, 0, 0.19]}>
                <circleGeometry args={[0.78, 20]} />
                <meshBasicMaterial map={congBCrestTex} toneMapped={false} />
              </mesh>
              <mesh position={[0, 0, -0.19]} rotation={[0, Math.PI, 0]}>
                <circleGeometry args={[0.78, 20]} />
                <meshBasicMaterial map={congBCrestTex} toneMapped={false} />
              </mesh>
            </group>

            {[-9.0, 9.0].map((wx, idx) => (
              <group key={idx} position={[wx, 0, 0]}>
                <mesh
                  position={[0, 1.5, 0]}
                  material={mats.stuccoWhite}
                  castShadow={castShad}
                  receiveShadow={castShad}
                >
                  <boxGeometry args={[5.5, 3.0, 2.9]} />
                </mesh>
                <mesh position={[0, 1.85, 0]} material={mats.royalBlue}>
                  <boxGeometry args={[5.56, 1.15, 2.94]} />
                </mesh>
                <mesh position={[0, 1.85, 1.49]} material={mats.glassCurtain}>
                  <boxGeometry args={[3.0, 0.85, 0.06]} />
                </mesh>
                {lod === 'high' &&
                  [-1.8, 0, 1.8].map((fx, fIdx) => (
                    <group key={fIdx} position={[fx, 3.0, 1.25]}>
                      <mesh position={[0, 0.65, 0]} material={mats.metalSteel}>
                        <cylinderGeometry args={[0.025, 0.025, 1.3, 6]} />
                      </mesh>
                      <mesh position={[0.24, 1.08, 0]} material={mats.crimsonRed}>
                        <boxGeometry args={[0.45, 0.3, 0.03]} />
                      </mesh>
                    </group>
                  ))}
              </group>
            ))}

            {lod !== 'low' &&
              [-4.8, 4.8].map((gx, i) => (
                <mesh
                  key={i}
                  position={[gx, 0.95, -0.6]}
                  material={mats.metalSteel}
                  castShadow={castShad}
                >
                  <boxGeometry args={[3.2, 1.85, 0.14]} />
                </mesh>
              ))}

            <group position={[0, 0, -2.8]}>
              <mesh position={[0, 0.16, 0]} material={mats.concretePlinth} receiveShadow={castShad}>
                <cylinderGeometry args={[1.65, 1.75, 0.32, 20]} />
              </mesh>
              <mesh position={[0, 0.35, 0]} receiveShadow={castShad}>
                <cylinderGeometry args={[1.4, 1.4, 0.1, 20]} />
                <meshStandardMaterial color="#467338" roughness={0.92} />
              </mesh>
              <mesh position={[0, 1.32, 0]} material={mats.royalBlue} castShadow={castShad}>
                <sphereGeometry args={[0.92, 20, 16]} />
              </mesh>
            </group>

            {/* Dải chân tường xanh & Panô "KIẾN TẠO TRI THỨC - KHÁT VỌNG VƯƠN KHƠI" dọc lề Đông trục cổng chính */}
            {lod !== 'low' && (
              <group position={[5.42, 0, -16.5]}>
                <mesh position={[0, 0.42, 0]} material={mats.royalBlue}>
                  <boxGeometry args={[0.12, 0.84, 19.2]} />
                </mesh>
                {[-5.8, 0, 5.8].map((bz, bi) => (
                  <mesh key={`bd-banner-${bi}`} position={[-0.08, 1.52, bz]} rotation={[0, -Math.PI / 2, 0]}>
                    <planeGeometry args={[4.8, 1.85]} />
                    <meshBasicMaterial map={boulevardBannerTex} toneMapped={false} />
                  </mesh>
                ))}
              </group>
            )}

            {/* Thanh chắn vạch vàng-đen dọc vỉa hè Tây trục cổng chính (per photo image_e8875b9c) */}
            {lod !== 'low' && (
              <group position={[-7.35, 0, -30.5]}>
                <mesh position={[0, 0.48, 0]} material={mats.goldMetal}>
                  <boxGeometry args={[0.08, 0.1, 21.0]} />
                </mesh>
                {Array.from({ length: 10 }).map((_, hi) => (
                  <mesh key={`hz-${hi}`} position={[-0.01, 0.48, -9.5 + hi * 2.1]} material={mats.metalDark}>
                    <boxGeometry args={[0.09, 0.11, 0.85]} />
                  </mesh>
                ))}
                {[-10.2, -5.1, 0, 5.1, 10.2].map((pz, pi) => (
                  <mesh key={`hp-${pi}`} position={[0, 0.28, pz]} material={mats.metalDark}>
                    <boxGeometry args={[0.09, 0.56, 0.09]} />
                  </mesh>
                ))}
              </group>
            )}
          </group>
        )}
      </BuildingLOD>

      {/* 2. CỔNG C (x = -63.5, z = 114 — căn thẳng trục lối đi vào Khu để xe C1) */}
      <group position={[-63.5, 0, 114]}>
        {[-4.0, 4.0].map((px, i) => (
          <group key={i} position={[px, 0, 0]}>
            <mesh position={[0, 1.65, 0]} material={mats.brickRed} castShadow={castShad}>
              <boxGeometry args={[1.1, 3.3, 1.1]} />
            </mesh>
            <mesh position={[0, 3.4, 0]} material={mats.stuccoWhite} castShadow={castShad}>
              <boxGeometry args={[1.32, 0.24, 1.32]} />
            </mesh>
          </group>
        ))}
        {[-3.25, 3.25].map((gx, i) => (
          <mesh
            key={i}
            position={[gx, 1.15, -1.0]}
            rotation={[0, Math.PI / 2, 0]}
            material={mats.greenIron}
            castShadow={castShad}
          >
            <boxGeometry args={[1.8, 2.1, 0.1]} />
          </mesh>
        ))}
        <group position={[-5.5, 0, -3.2]}>
          <mesh
            position={[0, 1.3, 0]}
            material={mats.stuccoCream}
            castShadow={castShad}
            receiveShadow={castShad}
          >
            <boxGeometry args={[3.0, 2.6, 3.0]} />
          </mesh>
          <mesh
            position={[0, 3.15, 0]}
            rotation={[0, Math.PI / 4, 0]}
            material={mats.roofRedTile}
            castShadow={castShad}
          >
            <coneGeometry args={[2.7, 1.35, 4]} />
          </mesh>
        </group>
      </group>

      {/* TRẠM LẤY VÉ XE THÔNG MINH CỔNG C (x = -63.5, z = 106.8 — ngay trước khu để xe C1) */}
      <SmartParkingTicketGate
        position={[-63.5, 0, 106.8]}
        rotationY={0}
        gantryWidth={6.3}
        laneOffset={0.95}
        armLength={1.85}
        mats={mats}
        parkingSignTex={parkingSignTex}
        castShad={castShad}
      />

      {/* PHÒNG BẢO VỆ CỔNG CHÍNH (x = -33.6, z = 110.2) */}
      <group position={[-33.6, 0, 110.2]}>
        <mesh position={[0, 0.12, 0]} material={mats.concretePlinth} receiveShadow={castShad}>
          <boxGeometry args={[6.8, 0.24, 4.2]} />
        </mesh>
        <mesh
          position={[0, 1.65, 0]}
          material={mats.stuccoWhite}
          castShadow={castShad}
          receiveShadow={castShad}
        >
          <boxGeometry args={[6.2, 2.9, 3.6]} />
        </mesh>
        <mesh position={[0, 1.85, -1.84]} material={mats.glassCurtain}>
          <boxGeometry args={[3.6, 1.1, 0.08]} />
        </mesh>
        <mesh position={[3.14, 1.85, 0]} material={mats.glassCurtain}>
          <boxGeometry args={[0.08, 1.1, 1.8]} />
        </mesh>
        <mesh
          position={[0, 3.65, 0]}
          rotation={[0, Math.PI / 4, 0]}
          material={mats.roofRedTile}
          castShadow={castShad}
        >
          <coneGeometry args={[4.8, 1.35, 4]} />
        </mesh>
        <mesh
          position={[-4.8, 2.55, 0]}
          rotation={[0, 0, 0.14]}
          material={mats.roofCobaltBlue}
          castShadow={castShad}
        >
          <boxGeometry args={[4.0, 0.18, 3.8]} />
        </mesh>
        {[-6.4, -3.4].map((px, i) =>
          [-1.5, 1.5].map((pz, j) => (
            <mesh key={`guard-p-${i}-${j}`} position={[px, 1.25, pz]} material={mats.metalSteel}>
              <cylinderGeometry args={[0.06, 0.06, 2.5, 6]} />
            </mesh>
          ))
        )}
        <mesh position={[0, 2.75, -1.86]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[4.6, 0.62]} />
          <meshBasicMaterial map={guardSignTex} toneMapped={false} />
        </mesh>
        <BuildingSign code="BẢO VỆ" position={[3.16, 2.66, 0]} rotationY={Math.PI / 2} width={2.1} height={0.72} />
        <BuildingSign code="BẢO VỆ" position={[0, 2.1, 1.86]} rotationY={0} width={2.4} height={0.82} />
      </group>

      {/* TRẠM LẤY VÉ XE THÔNG MINH (KIỂU AEON MALL) & BÃI XE KHÔNG MÁI CHE KHU C */}
      <BuildingLOD
        center={[-36.5, 90]}
        quality={quality}
        gamePhase={gamePhase}
        playerPosRef={playerPosRef}
      >
        {(lod) => (
          <group name="khu-de-xe-khu-c">
            <SmartParkingTicketGate
              position={[-28.2, 0, 101.5]}
              rotationY={Math.PI / 2}
              gantryWidth={8.3}
              laneOffset={1.35}
              armLength={2.35}
              mats={mats}
              parkingSignTex={parkingSignTex}
              castShad={castShad}
            />

            {/* Hàng rào chắn đơn sơ không bê tông quanh Bãi đỗ xe nửa Phải (x = -34.5..-23.9, z = 73.2..94.0), cao ngang gối để bước qua được */}
            <group name="khu-c-parking-fence">
              {[
                { x: -29.2, z: 73.2, len: 10.6, rot: 0 },
                { x: -34.5, z: 83.6, len: 20.8, rot: Math.PI / 2 },
                { x: -23.9, z: 83.6, len: 20.8, rot: Math.PI / 2 },
                { x: -31.85, z: 94.0, len: 5.3, rot: 0 },
              ].map((seg, sIdx) => {
                const postCount = Math.max(2, Math.round(seg.len / 2.2) + 1);
                return (
                  <group key={`pkf-${sIdx}`} position={[seg.x, 0, seg.z]} rotation={[0, seg.rot, 0]}>
                    {/* Thanh chắn ngang trên & thanh phụ mảnh (không bệ bê tông, cao ~0.54m) */}
                    <mesh position={[0, 0.52, 0]} material={mats.metalSteel} castShadow={castShad}>
                      <boxGeometry args={[seg.len, 0.04, 0.04]} />
                    </mesh>
                    <mesh position={[0, 0.26, 0]} material={mats.metalDark}>
                      <boxGeometry args={[seg.len, 0.025, 0.025]} />
                    </mesh>
                    {Array.from({ length: postCount }).map((_, pIdx) => (
                      <mesh
                        key={`pkfp-${pIdx}`}
                        position={[-seg.len / 2 + (pIdx / (postCount - 1)) * seg.len, 0.28, 0]}
                        material={mats.metalDark}
                        castShadow={castShad}
                      >
                        <cylinderGeometry args={[0.032, 0.032, 0.56, 8]} />
                      </mesh>
                    ))}
                  </group>
                );
              })}
            </group>

            {[81.2, 86.2, 90.8].map((rz, rIdx) => (
              <group key={`open-bike-row-${rIdx}`} position={[-30.4, 0, rz]}>
                <mesh position={[0, 0.05, 0]} material={mats.metalDark} receiveShadow={castShad}>
                  <boxGeometry args={[6.6, 0.1, 0.22]} />
                </mesh>
                {lod !== 'low' &&
                  [-2.4, -0.8, 0.8, 2.4].map((bx, bIdx) => (
                    <group key={`bike-open-${bIdx}`}>
                      {[
                        { z: -0.75, rot: 0.08 },
                        { z: 0.75, rot: Math.PI - 0.08 },
                      ].map((side, sIdx) => (
                        <group key={sIdx} position={[bx, 0.03, side.z]} rotation={[0, side.rot, 0]}>
                          <mesh
                            position={[0, 0.42, 0]}
                            material={
                              (bIdx + sIdx + rIdx) % 3 === 0
                                ? mats.crimsonRed
                                : (bIdx + sIdx + rIdx) % 3 === 1
                                ? mats.royalBlue
                                : mats.metalDark
                            }
                            castShadow={castShad}
                          >
                            <boxGeometry args={[0.38, 0.44, 1.35]} />
                          </mesh>
                          <mesh position={[0, 0.22, 0.5]} rotation={[0, Math.PI / 2, 0]} material={mats.metalDark}>
                            <cylinderGeometry args={[0.2, 0.2, 0.12, 10]} />
                          </mesh>
                          <mesh position={[0, 0.22, -0.5]} rotation={[0, Math.PI / 2, 0]} material={mats.metalDark}>
                            <cylinderGeometry args={[0.2, 0.2, 0.12, 10]} />
                          </mesh>
                          <mesh position={[0, 0.78, 0.38]} material={mats.metalSteel}>
                            <boxGeometry args={[0.54, 0.06, 0.1]} />
                          </mesh>
                        </group>
                      ))}
                    </group>
                  ))}
              </group>
            ))}

            {lod !== 'low' &&
              [
                { x: -30.5, z: 76.0, rotY: Math.PI / 2, mat: mats.stuccoWhite },
                { x: -42.5, z: 98.5, rotY: Math.PI / 2, mat: mats.metalDark },
              ].map((car, cIdx) => (
                <group key={`car-${cIdx}`} position={[car.x, 0, car.z]} rotation={[0, car.rotY, 0]}>
                  <mesh position={[0, 0.52, 0]} material={car.mat} castShadow={castShad}>
                    <boxGeometry args={[1.75, 0.62, 3.8]} />
                  </mesh>
                  <mesh position={[0, 1.02, -0.2]} material={car.mat} castShadow={castShad}>
                    <boxGeometry args={[1.48, 0.52, 2.0]} />
                  </mesh>
                  <mesh position={[0, 1.0, -0.2]} material={mats.glassCurtain}>
                    <boxGeometry args={[1.52, 0.38, 1.85]} />
                  </mesh>
                  {[-0.85, 0.85].map((wx) =>
                    [-1.25, 1.25].map((wz, wIdx) => (
                      <mesh
                        key={`w-${wx}-${wIdx}`}
                        position={[wx, 0.28, wz]}
                        rotation={[0, 0, Math.PI / 2]}
                        material={mats.metalDark}
                      >
                        <cylinderGeometry args={[0.28, 0.28, 0.18, 10]} />
                      </mesh>
                    ))
                  )}
                </group>
              ))}
          </group>
        )}
      </BuildingLOD>

      {/* 3. CỔNG A (x = 56.0, z = 114) -> BÊN PHẢI LÀ NHÀ BẢO VỆ (x = 63.2) -> XONG ĐẾN HÀNG RÀO ĐỂ XE & NHÀ XE MÁI XANH (x = 65.4..78.2) */}
      <group position={[56.0, 0, 114]}>
        {/* Two crisp white gate pillars with crimson base trim */}
        {[-4.2, 4.2].map((px, i) => (
          <group key={`ga-pil-${i}`} position={[px, 0, 0]}>
            <mesh position={[0, 1.72, 0]} material={mats.stuccoWhite} castShadow={castShad}>
              <boxGeometry args={[1.04, 3.44, 1.04]} />
            </mesh>
            <mesh position={[0, 0.28, 0]} material={mats.brickRed}>
              <boxGeometry args={[1.1, 0.56, 1.1]} />
            </mesh>
            <mesh position={[0, 3.55, 0]} material={mats.roofRedTile} castShadow={castShad}>
              <boxGeometry args={[1.26, 0.22, 1.26]} />
            </mesh>
          </group>
        ))}
        {/* Retracted crimson metal gate leaves on sides */}
        {[-3.45, 3.45].map((gx, gi) => (
          <mesh key={`ga-leaf-${gi}`} position={[gx, 0.92, -0.35]} material={mats.crimsonRed} castShadow={castShad}>
            <boxGeometry args={[1.35, 1.75, 0.1]} />
          </mesh>
        ))}
      </group>

      {/* Phòng Bảo vệ Cổng A: Nhà vuông 1 tầng sơn trắng mái ngói đỏ 4 mái — nằm ngay BÊN PHẢI Cổng A (x = 63.2, z = 109.8) */}
      <group position={[63.2, 0, 109.8]}>
        <mesh position={[0, 0.12, 0]} material={mats.concretePlinth} receiveShadow={castShad}>
          <boxGeometry args={[4.4, 0.24, 4.4]} />
        </mesh>
        <mesh
          position={[0, 1.54, 0]}
          material={mats.stuccoWhite}
          castShadow={castShad}
          receiveShadow={castShad}
        >
          <boxGeometry args={[4.0, 2.62, 4.0]} />
        </mesh>
        {/* Observation windows on South (street), West (facing Cổng A) & North (courtyard) */}
        <mesh position={[0, 1.66, 2.02]} material={mats.glassCurtain}>
          <boxGeometry args={[2.1, 1.05, 0.06]} />
        </mesh>
        <mesh position={[-2.02, 1.66, 0]} material={mats.glassCurtain}>
          <boxGeometry args={[0.06, 1.05, 2.1]} />
        </mesh>
        <mesh position={[0, 1.66, -2.02]} material={mats.glassCurtain}>
          <boxGeometry args={[1.8, 1.05, 0.06]} />
        </mesh>
        <mesh
          position={[0, 3.52, 0]}
          rotation={[0, Math.PI / 4, 0]}
          material={mats.roofRedTile}
          castShadow={castShad}
        >
          <coneGeometry args={[3.45, 1.38, 4]} />
        </mesh>
        <BuildingSign code="BẢO VỆ" position={[0, 2.48, 2.05]} rotationY={0} width={1.85} height={0.62} />
        <BuildingSign code="BẢO VỆ" position={[-2.05, 2.48, 0]} rotationY={-Math.PI / 2} width={1.85} height={0.62} />
      </group>

      {/* Hàng rào để xe & Nhà xe Đông Nam mái tôn xanh dương nằm tiếp bên phải Nhà bảo vệ (x = 65.4..78.2, z = 105.8..113.6) */}
      <group name="khu-a-se-fenced-parking">
        {/* Hàng rào sắt đen thấp quây bãi để xe (đúng ảnh thực tế image_2364ae17, chừa lối vào rộng cạnh Nhà bảo vệ x = 65.4..67.5) */}
        {[
          { x: 72.85, z: 105.8, len: 10.7, rot: 0 },
          { x: 78.2, z: 109.6, len: 7.6, rot: Math.PI / 2 },
        ].map((seg, sIdx) => {
          const postCount = Math.max(2, Math.round(seg.len / 1.9) + 1);
          return (
            <group key={`ka-pkf-${sIdx}`} position={[seg.x, 0, seg.z]} rotation={[0, seg.rot, 0]}>
              <mesh position={[0, 0.62, 0]} material={mats.metalDark} castShadow={castShad}>
                <boxGeometry args={[seg.len, 0.05, 0.05]} />
              </mesh>
              <mesh position={[0, 0.32, 0]} material={mats.metalDark}>
                <boxGeometry args={[seg.len, 0.035, 0.035]} />
              </mesh>
              {Array.from({ length: postCount }).map((_, pIdx) => (
                <mesh
                  key={`ka-pkfp-${pIdx}`}
                  position={[-seg.len / 2 + (pIdx / (postCount - 1)) * seg.len, 0.33, 0]}
                  material={mats.metalDark}
                  castShadow={castShad}
                >
                  <boxGeometry args={[0.05, 0.66, 0.05]} />
                </mesh>
              ))}
            </group>
          );
        })}

        {/* Dãy xe máy đỗ bên trong hàng rào để xe (giữa Nhà bảo vệ & Nhà xe mái xanh, x = 66.8..71.6) */}
        {quality !== 'low' &&
          [108.3, 111.5].map((rz, rIdx) => (
            <group key={`ka-se-bikerow-${rIdx}`} position={[69.2, 0, rz]}>
              <mesh position={[0, 0.04, 0]} material={mats.metalDark}>
                <boxGeometry args={[4.6, 0.08, 0.18]} />
              </mesh>
              {[-1.7, -0.55, 0.55, 1.7].map((bx, bIdx) => (
                <group key={`ka-se-bike-${bIdx}`} position={[bx, 0.03, 0]} rotation={[0, 0.08, 0]}>
                  <mesh
                    position={[0, 0.42, 0]}
                    material={
                      (bIdx + rIdx) % 3 === 0
                        ? mats.royalBlue
                        : (bIdx + rIdx) % 3 === 1
                        ? mats.crimsonRed
                        : mats.metalDark
                    }
                    castShadow={castShad}
                  >
                    <boxGeometry args={[0.36, 0.42, 1.32]} />
                  </mesh>
                  <mesh position={[0, 0.2, 0.48]} rotation={[0, Math.PI / 2, 0]} material={mats.metalDark}>
                    <cylinderGeometry args={[0.19, 0.19, 0.12, 8]} />
                  </mesh>
                  <mesh position={[0, 0.2, -0.48]} rotation={[0, Math.PI / 2, 0]} material={mats.metalDark}>
                    <cylinderGeometry args={[0.19, 0.19, 0.12, 8]} />
                  </mesh>
                  <mesh position={[0, 0.76, 0.36]} material={mats.metalSteel}>
                    <boxGeometry args={[0.52, 0.05, 0.09]} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}

        {/* Nhà xe Đông Nam mái tôn xanh dương + xe SUV trắng đỗ trước A5 (x = 75.2, z = 109.6) */}
        <group position={[75.2, 0, 109.6]}>
          <mesh position={[0, 2.95, 0]} material={mats.roofCobaltBlue} castShadow={castShad}>
            <boxGeometry args={[5.8, 0.2, 7.6]} />
          </mesh>
          {[-2.5, 2.5].map((px, xi) =>
            [-3.4, 0, 3.4].map((pz, zi) => (
              <mesh key={`se-pk-${xi}-${zi}`} position={[px, 1.48, pz]} material={mats.metalSteel}>
                <cylinderGeometry args={[0.08, 0.08, 2.95, 8]} />
              </mesh>
            ))
          )}
          {/* White SUV parked under front bay of SE carport */}
          <group position={[-0.35, 0, -1.6]} rotation={[0, -Math.PI / 2, 0]}>
            <mesh position={[0, 0.56, 0]} material={mats.stuccoWhite} castShadow={castShad}>
              <boxGeometry args={[1.82, 0.68, 4.1]} />
            </mesh>
            <mesh position={[0, 1.1, -0.22]} material={mats.stuccoWhite} castShadow={castShad}>
              <boxGeometry args={[1.58, 0.58, 2.45]} />
            </mesh>
            <mesh position={[0, 1.08, -0.22]} material={mats.glassCurtain}>
              <boxGeometry args={[1.62, 0.42, 2.28]} />
            </mesh>
            {[-0.88, 0.88].map((wx) =>
              [-1.32, 1.32].map((wz, wIdx) => (
                <mesh
                  key={`suv-w-${wx}-${wIdx}`}
                  position={[wx, 0.3, wz]}
                  rotation={[0, 0, Math.PI / 2]}
                  material={mats.metalDark}
                >
                  <cylinderGeometry args={[0.3, 0.3, 0.2, 10]} />
                </mesh>
              ))
            )}
          </group>
        </group>
      </group>

      {/* 4. NHÀ C1 & C2 (WALKABLE OPEN-CORRIDOR) */}
      <BuildingLOD
        center={[-53.5, 94]}
        quality={quality}
        gamePhase={gamePhase}
        playerPosRef={playerPosRef}
      >
        {(lod) => (
          <group>
            {c1c2Buildings.map((def) => (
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

            {/* Khu để xe có mái che C1 (ngay sau trạm lấy vé xe Cổng C) */}
            <group position={[-70.5, 0, 95]}>
              <mesh position={[0, 2.7, 0]} material={mats.roofSlate} castShadow={castShad}>
                <boxGeometry args={[4.8, 0.22, 19.0]} />
              </mesh>
              {[-7, 0, 7].map((pz, i) => (
                <mesh key={i} position={[0, 1.35, pz]} material={mats.metalDark}>
                  <cylinderGeometry args={[0.1, 0.1, 2.7, 8]} />
                </mesh>
              ))}
              <mesh position={[-1.4, 0.06, 0]} material={mats.concretePlinth} receiveShadow={castShad}>
                <boxGeometry args={[0.24, 0.12, 16.5]} />
              </mesh>
              {lod !== 'low' &&
                [-7.2, -5.6, -4.0, -2.4, -0.8, 0.8, 2.4, 4.0, 5.6, 7.2].map((bz, bIdx) => (
                  <group key={`c1-bike-${bIdx}`} position={[0.15, 0.03, bz]} rotation={[0, -Math.PI / 2 + 0.06, 0]}>
                    <mesh
                      position={[0, 0.42, 0]}
                      material={
                        bIdx % 3 === 0
                          ? mats.crimsonRed
                          : bIdx % 3 === 1
                          ? mats.royalBlue
                          : mats.metalDark
                      }
                      castShadow={castShad}
                    >
                      <boxGeometry args={[0.38, 0.44, 1.38]} />
                    </mesh>
                    <mesh position={[0, 0.22, 0.5]} rotation={[0, Math.PI / 2, 0]} material={mats.metalDark}>
                      <cylinderGeometry args={[0.2, 0.2, 0.13, 8]} />
                    </mesh>
                    <mesh position={[0, 0.22, -0.5]} rotation={[0, Math.PI / 2, 0]} material={mats.metalDark}>
                      <cylinderGeometry args={[0.2, 0.2, 0.13, 8]} />
                    </mesh>
                    <mesh position={[0, 0.78, 0.38]} material={mats.metalSteel}>
                      <boxGeometry args={[0.54, 0.06, 0.1]} />
                    </mesh>
                  </group>
                ))}
            </group>
            {/* Sân vườn bàn ghế gỗ có mái kính xanh giữa Nhà C1 & Nhà C2 (per photo image_9195b10a & image_58fc4275) */}
            {lod !== 'low' && (
              <group name="c1-c2-glass-pergolas" position={[-41.5, 0, 0]}>
                {[86.0, 89.5, 93.0].map((gz, gi) => (
                  <group key={`c2-perg-${gi}`} position={[0, 0, gz]}>
                    {/* 4 dark steel vertical posts */}
                    {[-1.45, 1.45].map((px, pi) =>
                      [-0.95, 0.95].map((pz, pzi) => (
                        <mesh
                          key={`pp-${pi}-${pzi}`}
                          position={[px, 1.25, pz]}
                          material={mats.metalDark}
                          castShadow={castShad}
                        >
                          <boxGeometry args={[0.1, 2.5, 0.1]} />
                        </mesh>
                      ))
                    )}
                    {/* Steel roof support beams */}
                    {[-0.95, 0.95].map((pz, pzi) => (
                      <mesh key={`pb-${pzi}`} position={[0, 2.52, pz]} material={mats.metalDark}>
                        <boxGeometry args={[3.35, 0.1, 0.1]} />
                      </mesh>
                    ))}
                    {/* Translucent teal-blue tempered glass canopy */}
                    <mesh position={[0, 2.66, 0]} material={mats.glassTeal} castShadow={castShad}>
                      <boxGeometry args={[3.6, 0.07, 2.6]} />
                    </mesh>
                    {/* Long timber table & twin student benches underneath */}
                    <mesh position={[0, 0.72, 0]} material={mats.metalDark} castShadow={castShad}>
                      <boxGeometry args={[2.3, 0.08, 0.72]} />
                    </mesh>
                    <mesh position={[0, 0.42, -0.62]} material={mats.metalDark}>
                      <boxGeometry args={[2.3, 0.07, 0.34]} />
                    </mesh>
                    <mesh position={[0, 0.42, 0.62]} material={mats.metalDark}>
                      <boxGeometry args={[2.3, 0.07, 0.34]} />
                    </mesh>
                    {[-0.85, 0.85].map((lx, li) => (
                      <mesh key={`tl-${li}`} position={[lx, 0.36, 0]} material={mats.metalDark}>
                        <boxGeometry args={[0.08, 0.72, 1.38]} />
                      </mesh>
                    ))}
                  </group>
                ))}
              </group>
            )}
          </group>
        )}
      </BuildingLOD>

      {/* 5. CỤM KHU A: HỘI TRƯỜNG 1 TẦNG A1 & CÁC DÃY A2, A3, A5, A6, A7, A8, A9 (ĐỒNG BỘ BẢN ĐỒ VỆ TINH & 11 ẢNH THỰC TẾ) */}
      <BuildingLOD
        center={[55.5, 88]}
        quality={quality}
        gamePhase={gamePhase}
        playerPosRef={playerPosRef}
      >
        {(lod) => (
          <group name="khu-a-complex">
            {/* Hội trường Lớn A1 — Chỉ 1 tầng cao bề thế ở trung tâm sân Khu A */}
            <AuditoriumA1Building
              mats={mats}
              lod={lod}
              castShad={castShad}
              gamePhase={gamePhase}
              playerPosRef={playerPosRef}
            />

            {/* Các tòa A2, A3, A5, A6, A7 (4 tầng), A8, A9 */}
            {khuABuildings.map((def) => (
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

            {/* MẶT TIỀN ĐẶC TRƯNG NHÀ A8: VÁCH GỖ LAM ĐỨNG LOGO & CHỮ VÀNG ĐH HẢI PHÒNG + BỒN HOA RỰC RỠ (ảnh cuối image_d4e92cb8 & image_b1fba5b6) */}
            <group name="a8-bespoke-wood-portal" position={[39.6, 0, 66.0]}>
              {/* 5 black granite front entrance steps (z = 5.4 .. 7.1) */}
              {[0, 1, 2, 3].map((si) => {
                const sh = (0.24 * (4 - si)) / 4;
                const sd = 0.42 + si * 0.42;
                return (
                  <mesh key={`a8-st-${si}`} position={[-0.15, sh / 2, 5.4 + sd / 2]} receiveShadow={castShad}>
                    <boxGeometry args={[5.6, sh, sd]} />
                    <meshStandardMaterial color="#1f2937" roughness={0.65} />
                  </mesh>
                );
              })}
              {/* Flanking white portal piers (matching colliders [-3.25..-2.65] & [2.35..2.95]) */}
              {[-2.95, 2.65].map((px, pi) => (
                <mesh
                  key={`a8-pier-${pi}`}
                  position={[px, (WORLD_PLINTH_H + WORLD_FLOOR_H * 2 + 0.04) / 2, 5.85]}
                  material={mats.stuccoWhite}
                  castShadow={castShad}
                >
                  <boxGeometry args={[0.58, WORLD_PLINTH_H + WORLD_FLOOR_H * 2 + 0.04, 0.62]} />
                </mesh>
              ))}
              {/* Projecting white mid-level canopy soffit & top portal crown beam */}
              <mesh position={[-0.15, WORLD_PLINTH_H + WORLD_FLOOR_H + 0.08, 5.86]} material={mats.stuccoWhite} castShadow={castShad}>
                <boxGeometry args={[6.18, 0.28, 0.96]} />
              </mesh>
              <mesh position={[-0.15, WORLD_PLINTH_H + WORLD_FLOOR_H * 2 - 0.08, 5.86]} material={mats.stuccoWhite} castShadow={castShad}>
                <boxGeometry args={[6.22, 0.32, 0.96]} />
              </mesh>
              {/* Upper Floor-2 vertical white-silver architectural louver screen */}
              {lod !== 'low' &&
                Array.from({ length: 15 }).map((_, li) => {
                  const lx = -2.45 + li * 0.33;
                  return (
                    <mesh
                      key={`a8-louv-${li}`}
                      position={[lx, WORLD_PLINTH_H + WORLD_FLOOR_H * 1.5, 6.08]}
                      material={mats.stuccoWhite}
                    >
                      <boxGeometry args={[0.1, WORLD_FLOOR_H - 0.44, 0.18]} />
                    </mesh>
                  );
                })}
              {/* Warm vertical teak wood-slat HPUni crest & gold-lettered feature wall (right bay x = -1.15 .. +2.15) */}
              <group position={[0.5, WORLD_PLINTH_H + WORLD_FLOOR_H / 2 - 0.02, 5.44]}>
                <mesh castShadow={castShad}>
                  <boxGeometry args={[3.32, WORLD_FLOOR_H - 0.06, 0.16]} />
                  <meshStandardMaterial color="#6d3b1c" roughness={0.62} />
                </mesh>
                <mesh position={[0, 0, 0.09]}>
                  <planeGeometry args={[3.26, WORLD_FLOOR_H - 0.12]} />
                  <meshStandardMaterial map={a8WoodWallTex} roughness={0.48} metalness={0.08} />
                </mesh>
              </group>
              {/* Dark-framed glass entrance doorframe on left side (x = -2.55, leaving open passage into A8) */}
              <group position={[-2.1, WORLD_PLINTH_H + WORLD_FLOOR_H / 2 - 0.02, 5.42]}>
                <mesh position={[-0.56, WORLD_FLOOR_H / 2 - 0.24, 0]} material={mats.metalDark}>
                  <boxGeometry args={[1.56, 0.44, 0.1]} />
                </mesh>
                <mesh position={[0.78, 0, 0]} material={mats.metalDark}>
                  <boxGeometry args={[0.12, WORLD_FLOOR_H - 0.08, 0.12]} />
                </mesh>
              </group>
              {/* Two raised white planter boxes with lush green bushes & red/orange/yellow blossoms */}
              {[-4.32, 4.02].map((bx, bi) => (
                <group key={`a8-planter-${bi}`} position={[bx, 0, 5.88]}>
                  <mesh position={[0, 0.29, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                    <boxGeometry args={[2.1, 0.58, 0.92]} />
                  </mesh>
                  <mesh position={[0, 0.59, 0]}>
                    <boxGeometry args={[1.92, 0.05, 0.74]} />
                    <meshStandardMaterial color="#365314" roughness={0.94} />
                  </mesh>
                  {[-0.62, 0, 0.62].map((sx, si) => (
                    <group key={`flw-${si}`} position={[sx, 0.82, 0]}>
                      <mesh castShadow={castShad}>
                        <sphereGeometry args={[0.38, 10, 8]} />
                        <meshStandardMaterial color="#2c6e31" roughness={0.85} />
                      </mesh>
                      {lod !== 'low' && (
                        <mesh position={[0.08, 0.24, 0.18]}>
                          <sphereGeometry args={[0.12, 8, 6]} />
                          <meshStandardMaterial
                            color={si === 0 ? '#ef4444' : si === 1 ? '#facc15' : '#f97316'}
                            roughness={0.6}
                          />
                        </mesh>
                      )}
                    </group>
                  ))}
                </group>
              ))}
            </group>

            {/* CHI TIẾT ĐẶC TRƯNG NHÀ A5: CỬA CUỐN MÀU KEM TẦNG 1 & DIỀM NGÓI ĐỎ GIỮA TẦNG */}
            {lod !== 'low' && (
              <group name="a5-facade-accents" position={[72.2, 0, 100.0]}>
                <mesh position={[0, WORLD_PLINTH_H + WORLD_FLOOR_H + 0.04, 0]} material={mats.roofRedTile}>
                  <boxGeometry args={[8.5, 0.22, 9.7]} />
                </mesh>
                {[-1.8, 1.8].map((rx, ri) => (
                  <mesh key={`a5-roll-${ri}`} position={[rx, 1.42, 4.64]}>
                    <boxGeometry args={[2.35, 2.36, 0.08]} />
                    <meshStandardMaterial color="#d6cfc2" roughness={0.58} metalness={0.18} />
                  </mesh>
                ))}
              </group>
            )}

            {/* CHI TIẾT ĐẶC TRƯNG NHÀ A6: TRÁN TƯỜNG VÒM VIỀN ĐỎ GIỮA MÁI */}
            {lod !== 'low' && (
              <group
                name="a6-arched-pediment"
                position={[70.12, WORLD_PLINTH_H + WORLD_FLOOR_H * 2 + 0.08, 84.4]}
                rotation={[0, -Math.PI / 2, 0]}
              >
                <mesh material={mats.crimsonRed} castShadow={castShad}>
                  <cylinderGeometry args={[2.35, 2.35, 0.22, 20, 1, false, 0, Math.PI]} />
                </mesh>
                <mesh position={[0, -0.05, 0.03]} material={mats.stuccoCream}>
                  <cylinderGeometry args={[1.95, 1.95, 0.24, 20, 1, false, 0, Math.PI]} />
                </mesh>
              </group>
            )}

            {/* NHÀ XE ĐÔNG BẮC KHU A MÁI ĐỎ (bắc A6, đông A7/A9 — đúng sơ đồ & vệ tinh image_d1b7e544) */}
            <group position={[73.2, 0, 67.2]}>
              <mesh position={[0, 2.85, 0]} material={mats.roofRedTile} castShadow={castShad}>
                <boxGeometry args={[7.2, 0.24, 10.2]} />
              </mesh>
              {[-3.1, 3.1].map((px, xi) =>
                [-4.4, 0, 4.4].map((pz, zi) => (
                  <mesh key={`ne-pk-${xi}-${zi}`} position={[px, 1.42, pz]} material={mats.metalDark}>
                    <cylinderGeometry args={[0.09, 0.09, 2.85, 8]} />
                  </mesh>
                ))
              )}
              {lod !== 'low' &&
                [-3.2, -1.6, 0, 1.6, 3.2].map((bz, bi) => (
                  <group key={`ne-bike-${bi}`} position={[-0.6, 0.03, bz]} rotation={[0, Math.PI / 2, 0]}>
                    <mesh
                      position={[0, 0.42, 0]}
                      material={bi % 2 === 0 ? mats.royalBlue : mats.crimsonRed}
                    >
                      <boxGeometry args={[0.36, 0.42, 1.32]} />
                    </mesh>
                    <mesh position={[0, 0.2, 0.48]} rotation={[0, Math.PI / 2, 0]} material={mats.metalDark}>
                      <cylinderGeometry args={[0.19, 0.19, 0.12, 8]} />
                    </mesh>
                    <mesh position={[0, 0.2, -0.48]} rotation={[0, Math.PI / 2, 0]} material={mats.metalDark}>
                      <cylinderGeometry args={[0.19, 0.19, 0.12, 8]} />
                    </mesh>
                  </group>
                ))}
            </group>

            {/* BỒN CÂY GẠCH ĐỎ QUANH HỘI TRƯỜNG A1 & DẢI TẬP THỂ DỤC NGOÀI TRỜI TRƯỚC NHÀ A3 (image_08603465, image_ec4a4022, image_cd20f65a) */}
            <group name="khu-a-courtyard-planters">
              {/* Two red-brick palm planters flanking West & East sides of Auditorium A1 */}
              {[46.6, 64.4].map((px, pi) => (
                <group key={`a1-side-planter-${pi}`} position={[px, 0, 90.5]}>
                  <mesh position={[0, 0.14, 0]} material={mats.brickRed} receiveShadow={castShad}>
                    <boxGeometry args={[2.1, 0.28, 11.6]} />
                  </mesh>
                  <mesh position={[0, 0.285, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[1.82, 11.3]} />
                    <meshStandardMaterial color="#3f7334" roughness={0.94} />
                  </mesh>
                  {[-4.2, 0, 4.2].map((pz, pzi) => (
                    <group key={`palm-${pzi}`} position={[0, 0.28, pz]}>
                      <mesh position={[0, 1.85, 0]} castShadow={castShad}>
                        <cylinderGeometry args={[0.14, 0.2, 3.7, 8]} />
                        <meshStandardMaterial color="#8b7e6a" roughness={0.86} />
                      </mesh>
                      <mesh position={[0, 3.85, 0]} castShadow={castShad}>
                        <dodecahedronGeometry args={[1.05, 0]} />
                        <meshStandardMaterial color="#2d6a32" roughness={0.84} />
                      </mesh>
                    </group>
                  ))}
                </group>
              ))}

              {/* Red-brick median planter in front of A3 with outdoor yellow/blue exercise machines (image_08603465 & image_ec4a4022) */}
              <group position={[42.6, 0, 90.2]}>
                <mesh position={[0, 0.13, 0]} material={mats.brickRed} receiveShadow={castShad}>
                  <boxGeometry args={[2.0, 0.26, 15.6]} />
                </mesh>
                <mesh position={[0, 0.265, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[1.74, 15.3]} />
                  <meshStandardMaterial color="#467c39" roughness={0.94} />
                </mesh>
                {lod !== 'low' &&
                  [-5.2, -1.6, 2.0, 5.4].map((fz, fi) => (
                    <group key={`a3-fit-${fi}`} position={[0.1, 0.26, fz]}>
                      <mesh position={[0, 0.55, 0]} material={mats.royalBlue}>
                        <cylinderGeometry args={[0.06, 0.07, 1.1, 8]} />
                      </mesh>
                      <mesh position={[0, 1.05, 0]} material={mats.goldMetal}>
                        <boxGeometry args={[0.48, 0.07, 0.58]} />
                      </mesh>
                      <mesh position={[0.18, 0.34, 0]} material={mats.goldMetal}>
                        <cylinderGeometry args={[0.22, 0.22, 0.05, 10]} />
                      </mesh>
                    </group>
                  ))}
              </group>

              {/* Red-brick planter island in front of A7 left wing (image_cd20f65a) */}
              <group position={[50.8, 0, 78.6]}>
                <mesh position={[0, 0.14, 0]} material={mats.brickRed} receiveShadow={castShad}>
                  <boxGeometry args={[4.6, 0.28, 3.0]} />
                </mesh>
                <mesh position={[0, 0.285, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[4.3, 2.7]} />
                  <meshStandardMaterial color="#3f7334" roughness={0.94} />
                </mesh>
                {[-1.5, 1.5].map((sx, si) => (
                  <mesh key={`a7-sh-${si}`} position={[sx, 1.15, 0]} castShadow={castShad}>
                    <coneGeometry args={[0.72, 1.85, 10]} />
                    <meshStandardMaterial color="#285e2e" roughness={0.86} />
                  </mesh>
                ))}
              </group>
            </group>
          </group>
        )}
      </BuildingLOD>
    </group>
  );
}
