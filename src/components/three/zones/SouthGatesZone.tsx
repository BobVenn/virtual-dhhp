import { MutableRefObject, useMemo } from 'react';
import * as THREE from 'three';
import { WALKABLE_BUILDINGS } from '../../../data/inWorldBuildings';
import { GamePhase, QualityPreset } from '../../../types/campus';
import { getCampusMaterials } from '../../../utils/materials';
import { getSignTexture } from '../../../utils/textures';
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
  'bld-a1',
  'bld-a2',
  'bld-a3',
  'bld-a4',
  'bld-a5',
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
        <meshStandardMaterial map={parkingSignTex} roughness={0.42} />
      </mesh>
      <mesh position={[0, 3.72, -0.18]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[signWidth, 0.56]} />
        <meshStandardMaterial map={parkingSignTex} roughness={0.42} />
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
  const guardSignTex = useMemo(
    () => getSignTexture('PHÒNG BẢO VỆ', '#0c54aa', '#ffffff', 'CỔNG CHÍNH · KHU ĐỂ XE'),
    []
  );
  const parkingSignTex = useMemo(
    () => getSignTexture('TRẠM LẤY VÉ XE · VÀO / RA', '#1d4ed8', '#fef08a', 'QUẸT THẺ THÔNG MINH'),
    []
  );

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
            <mesh
              position={[-5.4, 3.85, 0]}
              rotation={[0, 0, -0.84]}
              material={mats.stuccoWhite}
              castShadow={castShad}
              receiveShadow={castShad}
            >
              <boxGeometry args={[1.08, 13.6, 1.45]} />
            </mesh>
            <mesh
              position={[5.4, 3.85, 0]}
              rotation={[0, 0, 0.84]}
              material={mats.stuccoWhite}
              castShadow={castShad}
              receiveShadow={castShad}
            >
              <boxGeometry args={[1.08, 13.6, 1.45]} />
            </mesh>
            <mesh
              position={[0, 8.2, 0]}
              rotation={[0, 0, Math.PI / 4]}
              material={mats.stuccoWhite}
              castShadow={castShad}
            >
              <boxGeometry args={[1.18, 1.18, 1.48]} />
            </mesh>

            {lod !== 'low' &&
              [-2.2, -1.1, 0, 1.1, 2.2].map((tx, i) => {
                const h = 1.9 - Math.abs(tx) * 0.68;
                return (
                  <mesh key={i} position={[tx, 5.9 + h / 2, 0]} material={mats.metalSteel}>
                    <cylinderGeometry args={[0.045, 0.045, Math.max(0.4, h), 6]} />
                  </mesh>
                );
              })}

            <mesh position={[0, 5.25, 0]} material={mats.royalBlue} castShadow={castShad}>
              <boxGeometry args={[11.4, 1.25, 0.96]} />
            </mesh>
            <mesh position={[0, 5.25, 0.5]}>
              <planeGeometry args={[10.6, 1.0]} />
              <meshStandardMaterial map={congBSignTex} roughness={0.42} />
            </mesh>
            <mesh position={[0, 5.25, -0.5]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[10.6, 1.0]} />
              <meshStandardMaterial map={congBSignTex} roughness={0.42} />
            </mesh>

            <mesh position={[0, 6.45, 0]} material={mats.metalDark}>
              <boxGeometry args={[5.2, 0.82, 0.56]} />
            </mesh>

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
          <meshStandardMaterial map={guardSignTex} roughness={0.45} />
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

      {/* 3. CỔNG A (x = +51, z = 114) */}
      <group position={[51, 0, 114]}>
        {[-4.8, -3.5, 3.5, 4.8].map((px, i) => (
          <group key={i} position={[px, 0, 0]}>
            <mesh position={[0, 1.75, 0]} material={mats.brickRed} castShadow={castShad}>
              <boxGeometry args={[0.96, 3.5, 0.96]} />
            </mesh>
            <mesh position={[0, 3.6, 0]} material={mats.stuccoWhite} castShadow={castShad}>
              <boxGeometry args={[1.18, 0.22, 1.18]} />
            </mesh>
          </group>
        ))}
        <group position={[7.2, 0, -3.5]}>
          <mesh position={[0, 1.35, 0]} material={mats.stuccoWhite} castShadow={castShad} receiveShadow={castShad}>
            <boxGeometry args={[3.8, 2.7, 3.6]} />
          </mesh>
          <mesh position={[0, 3.25, 0]} rotation={[0, Math.PI / 4, 0]} material={mats.roofRedTile} castShadow={castShad}>
            <coneGeometry args={[3.35, 1.35, 4]} />
          </mesh>
          <mesh position={[-2.1, 1.9, 0.6]} rotation={[0, 0, 0.3]} material={mats.royalBlue}>
            <boxGeometry args={[1.3, 0.12, 2.6]} />
          </mesh>
        </group>
      </group>

      {/* Nhà xe góc Đông Nam */}
      <group position={[70, 0, 110.2]}>
        <mesh position={[0, 1.5, 0]} material={mats.stuccoWhite} castShadow={castShad} receiveShadow={castShad}>
          <boxGeometry args={[9.4, 3.0, 4.8]} />
        </mesh>
        <mesh position={[0, 3.15, 0]} material={mats.roofSlate} castShadow={castShad}>
          <boxGeometry args={[10.0, 0.35, 5.4]} />
        </mesh>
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
          </group>
        )}
      </BuildingLOD>

      {/* 5. CỤM KHU A: A1 (HIỆU BỘ) & A2–A9 (WALKABLE OPEN-CORRIDOR) */}
      <BuildingLOD
        center={[54.5, 92]}
        quality={quality}
        gamePhase={gamePhase}
        playerPosRef={playerPosRef}
      >
        {(lod) => (
          <group name="khu-a-complex">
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

            {/* Nhà xe Đông Bắc Khu A */}
            {lod !== 'low' && (
              <group position={[70.5, 0, 73.5]}>
                <mesh position={[0, 2.7, 0]} material={mats.roofSlate} castShadow={castShad}>
                  <boxGeometry args={[8.4, 0.22, 4.8]} />
                </mesh>
                {[-3, 3].map((px, i) => (
                  <mesh key={i} position={[px, 1.35, 0]} material={mats.metalDark}>
                    <cylinderGeometry args={[0.1, 0.1, 2.7, 8]} />
                  </mesh>
                ))}
              </group>
            )}
          </group>
        )}
      </BuildingLOD>
    </group>
  );
}
