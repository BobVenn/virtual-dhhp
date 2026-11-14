import { MutableRefObject, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { WALKABLE_BUILDINGS } from '../../../data/inWorldBuildings';
import {
  NORTH_STAND_SEATS,
  SOUTH_STAND_SEATS,
  STADIUM_STANDS,
  STAND_FIRST_TIER_Y,
  STAND_FRONT_APRON,
  STAND_STAIR_AISLES,
  STAND_STAIR_HALF_W,
  STAND_TIER_DEPTH,
  STAND_TIERS,
  STAND_TOP_PARAPET_Y,
  STAND_TOTAL_DEPTH,
  STAND_TUNNEL_CEILING_Y,
  STAND_TUNNEL_HALF_W,
  StadiumSeatPlacement,
  StadiumStandSpec,
  getStairRampY,
  getTierFloorY,
} from '../../../data/stadium';
import { GamePhase, QualityPreset } from '../../../types/campus';
import { CampusMaterialPalette, getCampusMaterials } from '../../../utils/materials';
import { getPitchTexture, getTrackTexture } from '../../../utils/textures';
import { BuildingLOD } from '../BuildingLOD';
import { BuildingSign } from '../BuildingSign';
import { WalkableCampusBuilding } from '../WalkableCampusBuilding';

interface ZoneProps {
  quality: QualityPreset;
  gamePhase: GamePhase;
  playerPosRef: MutableRefObject<THREE.Vector3>;
}

const TT_THKT_IDS = new Set(['bld-tt-thkt', 'bld-tt-thkt-w']);

const KTX_IDS = new Set([
  'bld-k3',
  'bld-k2',
  'bld-k1',
  'bld-nhaan-sv1',
  'bld-nhaan-sv2',
  'bld-k4',
]);

function createOvalTrackGeometry(
  rxInner: number,
  rzInner: number,
  trackWidth: number,
  segments = 72
): THREE.BufferGeometry {
  const rxOuter = rxInner + trackWidth;
  const rzOuter = rzInner + trackWidth;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = t * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    positions.push(cos * rxInner, 0, sin * rzInner);
    normals.push(0, 1, 0);
    uvs.push(t, 0);

    positions.push(cos * rxOuter, 0, sin * rzOuter);
    normals.push(0, 1, 0);
    uvs.push(t, 1);

    if (i < segments) {
      const base = i * 2;
      indices.push(base, base + 2, base + 1);
      indices.push(base + 1, base + 2, base + 3);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  return geom;
}

const SVD_UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const SVD_SEAT_MAT = new THREE.MeshStandardMaterial({
  color: '#ffffff',
  roughness: 0.42,
  metalness: 0.08,
});
const SVD_SEAT_LEG_MAT = new THREE.MeshStandardMaterial({
  color: '#334155',
  roughness: 0.55,
  metalness: 0.5,
});
const SVD_STAIR_BLUE_MAT = new THREE.MeshStandardMaterial({
  color: '#1d4ed8',
  roughness: 0.65,
});
const SVD_RAIL_MAT = new THREE.MeshStandardMaterial({
  color: '#cbd5e1',
  roughness: 0.35,
  metalness: 0.65,
});
const SVD_TUNNEL_TRIM_MAT = new THREE.MeshStandardMaterial({
  color: '#1e3a5f',
  roughness: 0.55,
});
const SVD_COLOR_PALETTE = [
  new THREE.Color('#1d4ed8'),
  new THREE.Color('#2563eb'),
  new THREE.Color('#dc2626'),
];
const _svdDummy = new THREE.Object3D();

const FRONT_APRON_SPANS: [number, number][] = (() => {
  const spans: [number, number][] = [];
  const half = 18.0;
  const cuts: [number, number][] = [
    [-11.0 - STAND_STAIR_HALF_W, -11.0 + STAND_STAIR_HALF_W],
    [-2.75 - STAND_STAIR_HALF_W, -2.75 + STAND_STAIR_HALF_W],
    [-STAND_TUNNEL_HALF_W, STAND_TUNNEL_HALF_W],
    [2.75 - STAND_STAIR_HALF_W, 2.75 + STAND_STAIR_HALF_W],
    [11.0 - STAND_STAIR_HALF_W, 11.0 + STAND_STAIR_HALF_W],
  ];
  let cur = -half;
  for (const [c0, c1] of cuts) {
    if (c0 - cur > 0.1) spans.push([cur, c0]);
    cur = Math.max(cur, c1);
  }
  if (half - cur > 0.1) spans.push([cur, half]);
  return spans;
})();

const STAIR_STEP_COUNT = 16;

function StadiumGrandstand({
  stand,
  seats,
  mats,
  lod,
  castShad,
}: {
  stand: StadiumStandSpec;
  seats: StadiumSeatPlacement[];
  mats: CampusMaterialPalette;
  lod: 'high' | 'medium' | 'low';
  castShad: boolean;
}) {
  const seatPanRef = useRef<THREE.InstancedMesh>(null);
  const seatBackRef = useRef<THREE.InstancedMesh>(null);
  const seatLegRef = useRef<THREE.InstancedMesh>(null);
  const stairStepsRef = useRef<THREE.InstancedMesh>(null);

  const apronSpans = useMemo(
    () =>
      FRONT_APRON_SPANS.map(([a, b]) => [
        Math.max(-stand.halfW, a),
        Math.min(stand.halfW, b),
      ]).filter(([a, b]) => b - a > 0.12),
    [stand.halfW]
  );

  useLayoutEffect(() => {
    if (!seatPanRef.current || !seatBackRef.current || !seatLegRef.current) return;

    seats.forEach((s, i) => {
      const lx = s.localX * stand.dirZ;
      const col = SVD_COLOR_PALETTE[s.colorGroup];

      // Seat pan
      _svdDummy.position.set(lx, s.tierY + 0.36, s.localD - 0.05);
      _svdDummy.rotation.set(0, 0, 0);
      _svdDummy.scale.set(0.42, 0.065, 0.38);
      _svdDummy.updateMatrix();
      seatPanRef.current!.setMatrixAt(i, _svdDummy.matrix);
      seatPanRef.current!.setColorAt(i, col);

      // Seat backrest (leaning slightly back)
      _svdDummy.position.set(lx, s.tierY + 0.56, s.localD + 0.13);
      _svdDummy.rotation.set(-0.12, 0, 0);
      _svdDummy.scale.set(0.42, 0.35, 0.055);
      _svdDummy.updateMatrix();
      seatBackRef.current!.setMatrixAt(i, _svdDummy.matrix);
      seatBackRef.current!.setColorAt(i, col);

      // Seat support pedestal
      _svdDummy.position.set(lx, s.tierY + 0.18, s.localD - 0.02);
      _svdDummy.rotation.set(0, 0, 0);
      _svdDummy.scale.set(0.13, 0.36, 0.13);
      _svdDummy.updateMatrix();
      seatLegRef.current!.setMatrixAt(i, _svdDummy.matrix);
    });

    seatPanRef.current.instanceMatrix.needsUpdate = true;
    seatBackRef.current.instanceMatrix.needsUpdate = true;
    seatLegRef.current.instanceMatrix.needsUpdate = true;
    if (seatPanRef.current.instanceColor) seatPanRef.current.instanceColor.needsUpdate = true;
    if (seatBackRef.current.instanceColor) seatBackRef.current.instanceColor.needsUpdate = true;
    seatPanRef.current.computeBoundingSphere();
    seatBackRef.current.computeBoundingSphere();
    seatLegRef.current.computeBoundingSphere();
  }, [seats, stand.dirZ]);

  useLayoutEffect(() => {
    if (!stairStepsRef.current) return;
    let idx = 0;
    const zStart = -0.35;
    const zEnd = STAND_FRONT_APRON + (STAND_TIERS - 1) * STAND_TIER_DEPTH + 0.3;
    const stepD = (zEnd - zStart) / STAIR_STEP_COUNT;

    STAND_STAIR_AISLES.forEach((ax) => {
      for (let si = 0; si < STAIR_STEP_COUNT; si++) {
        const z = zStart + (si + 0.5) * stepD;
        const topY = getStairRampY(z);
        const stepH = Math.max(0.24, topY);
        _svdDummy.position.set(ax * stand.dirZ, stepH / 2, z);
        _svdDummy.rotation.set(0, 0, 0);
        _svdDummy.scale.set(STAND_STAIR_HALF_W * 2 - 0.08, stepH, stepD + 0.04);
        _svdDummy.updateMatrix();
        stairStepsRef.current!.setMatrixAt(idx++, _svdDummy.matrix);
      }
    });

    stairStepsRef.current.instanceMatrix.needsUpdate = true;
    stairStepsRef.current.computeBoundingSphere();
  }, [stand.dirZ]);

  const showDetailed = lod !== 'low';
  const sideWingW = stand.halfW - STAND_TUNNEL_HALF_W;
  const wingCenterX = STAND_TUNNEL_HALF_W + sideWingW / 2;

  return (
    <group
      position={[0, 0, stand.frontLocalZ]}
      rotation={[0, stand.dirZ === 1 ? 0 : Math.PI, 0]}
    >
      {/* 1. CENTRAL WALK-THROUGH TUNNEL (x in [-1.85, +1.85], open straight onto stadium track) */}
      <mesh position={[0, 0.025, STAND_TOTAL_DEPTH / 2]} material={mats.pavingStone} receiveShadow={castShad}>
        <boxGeometry args={[STAND_TUNNEL_HALF_W * 2, 0.05, STAND_TOTAL_DEPTH + 0.6]} />
      </mesh>
      {/* Tunnel Side Walls */}
      {[-STAND_TUNNEL_HALF_W - 0.09, STAND_TUNNEL_HALF_W + 0.09].map((tx, ti) => (
        <mesh
          key={`tun-w-${ti}`}
          position={[tx, STAND_TUNNEL_CEILING_Y / 2, STAND_TOTAL_DEPTH / 2]}
          material={mats.stuccoCream}
          castShadow={castShad}
          receiveShadow={castShad}
        >
          <boxGeometry args={[0.18, STAND_TUNNEL_CEILING_Y, STAND_TOTAL_DEPTH]} />
        </mesh>
      ))}
      {/* Tunnel Ceiling Slab supporting Tiers 4–6 overhead */}
      <mesh
        position={[0, STAND_TUNNEL_CEILING_Y - 0.08, STAND_TOTAL_DEPTH / 2]}
        material={mats.concretePlinth}
        receiveShadow={castShad}
      >
        <boxGeometry args={[STAND_TUNNEL_HALF_W * 2 + 0.36, 0.16, STAND_TOTAL_DEPTH]} />
      </mesh>

      {/* Outer Plaza Portal Frame & Low Brick Welcome Apron */}
      <mesh
        position={[0, 0.04, STAND_TOTAL_DEPTH + 0.62]}
        material={mats.brickRed}
        receiveShadow={castShad}
      >
        <boxGeometry args={[STAND_TUNNEL_HALF_W * 2 + 1.4, 0.08, 1.3]} />
      </mesh>
      {stand.id === 'south' && (
        <mesh
          position={[0, 0.025, STAND_TOTAL_DEPTH + 0.3]}
          material={mats.concretePlinth}
          receiveShadow={castShad}
        >
          <cylinderGeometry args={[3.4, 3.5, 0.05, 20, 1, false, -Math.PI / 2, Math.PI]} />
        </mesh>
      )}
      {[-STAND_TUNNEL_HALF_W - 0.14, STAND_TUNNEL_HALF_W + 0.14].map((px, pi) => (
        <mesh
          key={`port-p-${pi}`}
          position={[px, STAND_TUNNEL_CEILING_Y / 2, STAND_TOTAL_DEPTH + 0.04]}
          material={SVD_TUNNEL_TRIM_MAT}
        >
          <boxGeometry args={[0.24, STAND_TUNNEL_CEILING_Y, 0.22]} />
        </mesh>
      ))}
      <mesh
        position={[0, STAND_TUNNEL_CEILING_Y + 0.1, STAND_TOTAL_DEPTH + 0.04]}
        material={SVD_TUNNEL_TRIM_MAT}
      >
        <boxGeometry args={[STAND_TUNNEL_HALF_W * 2 + 0.56, 0.28, 0.22]} />
      </mesh>

      {/* 2. FRONT CONCOURSE APRON BLOCKS & SAFETY GUARDRAIL (open at Tunnel & 4 Stairways) */}
      {apronSpans.map(([a, b], si) => {
        const w = b - a;
        const cx = (a + b) / 2;
        return (
          <group key={`apron-${si}`}>
            <mesh
              position={[cx, STAND_FIRST_TIER_Y / 2, STAND_FRONT_APRON / 2]}
              material={mats.stuccoCream}
              castShadow={castShad}
              receiveShadow={castShad}
            >
              <boxGeometry args={[w, STAND_FIRST_TIER_Y, STAND_FRONT_APRON]} />
            </mesh>
            {/* Front Trackside Metal Safety Guardrail */}
            <mesh position={[cx, STAND_FIRST_TIER_Y + 0.78, 0.08]} material={SVD_RAIL_MAT}>
              <boxGeometry args={[w, 0.05, 0.05]} />
            </mesh>
            <mesh position={[cx, STAND_FIRST_TIER_Y + 0.42, 0.08]} material={SVD_RAIL_MAT}>
              <boxGeometry args={[w, 0.04, 0.04]} />
            </mesh>
          </group>
        );
      })}

      {/* 3. 6 STEPPED CONCRETE BLEACHER TIERS (Tiers 0..2 split around Tunnel; Tiers 3..5 span full width) */}
      {Array.from({ length: STAND_TIERS }).map((_, t) => {
        const tierY = getTierFloorY(t);
        const zCenter = STAND_FRONT_APRON + t * STAND_TIER_DEPTH + STAND_TIER_DEPTH / 2;

        if (t < 3) {
          return (
            <group key={`tier-${t}`}>
              <mesh
                position={[-wingCenterX, tierY / 2, zCenter]}
                material={mats.concretePlinth}
                castShadow={castShad}
                receiveShadow={castShad}
              >
                <boxGeometry args={[sideWingW, tierY, STAND_TIER_DEPTH]} />
              </mesh>
              <mesh
                position={[wingCenterX, tierY / 2, zCenter]}
                material={mats.concretePlinth}
                castShadow={castShad}
                receiveShadow={castShad}
              >
                <boxGeometry args={[sideWingW, tierY, STAND_TIER_DEPTH]} />
              </mesh>
            </group>
          );
        }

        // Upper tiers (3, 4, 5): solid concrete supports outside tunnel + bridge slab over central tunnel
        const upperSlabH = tierY - STAND_TUNNEL_CEILING_Y;
        return (
          <group key={`tier-${t}`}>
            <mesh
              position={[-wingCenterX, tierY / 2, zCenter]}
              material={mats.concretePlinth}
              castShadow={castShad}
              receiveShadow={castShad}
            >
              <boxGeometry args={[sideWingW, tierY, STAND_TIER_DEPTH]} />
            </mesh>
            <mesh
              position={[wingCenterX, tierY / 2, zCenter]}
              material={mats.concretePlinth}
              castShadow={castShad}
              receiveShadow={castShad}
            >
              <boxGeometry args={[sideWingW, tierY, STAND_TIER_DEPTH]} />
            </mesh>
            <mesh
              position={[0, STAND_TUNNEL_CEILING_Y + upperSlabH / 2, zCenter]}
              material={mats.concretePlinth}
              castShadow={castShad}
              receiveShadow={castShad}
            >
              <boxGeometry args={[STAND_TUNNEL_HALF_W * 2, upperSlabH, STAND_TIER_DEPTH]} />
            </mesh>
          </group>
        );
      })}

      {/* 4. REAR PARAPET WALLS & END CHEEK WALLS */}
      {/* Upper Rear Wall behind Tier 6 */}
      <mesh
        position={[0, (getTierFloorY(STAND_TIERS - 1) + STAND_TOP_PARAPET_Y) / 2, STAND_TOTAL_DEPTH - 0.12]}
        material={mats.stuccoWhite}
        castShadow={castShad}
      >
        <boxGeometry args={[stand.width, STAND_TOP_PARAPET_Y - getTierFloorY(STAND_TIERS - 1) + 0.2, 0.24]} />
      </mesh>
      {/* Left & Right Rear Exterior Facade Walls flanking Central Tunnel */}
      {[-wingCenterX, wingCenterX].map((wx, wi) => (
        <mesh
          key={`rear-ext-${wi}`}
          position={[wx, getTierFloorY(STAND_TIERS - 1) / 2, STAND_TOTAL_DEPTH - 0.12]}
          material={mats.stuccoCream}
          castShadow={castShad}
          receiveShadow={castShad}
        >
          <boxGeometry args={[sideWingW, getTierFloorY(STAND_TIERS - 1), 0.24]} />
        </mesh>
      ))}
      {/* Side End Cheek Walls */}
      {[-stand.halfW + 0.12, stand.halfW - 0.12].map((sx, si) => (
        <mesh
          key={`side-ext-${si}`}
          position={[sx, STAND_TOP_PARAPET_Y / 2 - 0.2, STAND_TOTAL_DEPTH / 2]}
          material={mats.stuccoCream}
          castShadow={castShad}
        >
          <boxGeometry args={[0.24, STAND_TOP_PARAPET_Y - 0.4, STAND_TOTAL_DEPTH]} />
        </mesh>
      ))}

      {/* 5. 4 WALKABLE STAIRWAY AISLES WITH BLUE SIDE ACCENT STRIPS (InstancedMesh) */}
      <instancedMesh
        ref={stairStepsRef}
        args={[SVD_UNIT_BOX, mats.concretePlinth, STAND_STAIR_AISLES.length * STAIR_STEP_COUNT]}
        castShadow={castShad}
        receiveShadow={castShad}
        frustumCulled={false}
      />
      {showDetailed &&
        STAND_STAIR_AISLES.map((ax, ai) => (
          <group key={`stair-trim-${ai}`} position={[ax * stand.dirZ, 0, 0]}>
            {[-STAND_STAIR_HALF_W - 0.04, STAND_STAIR_HALF_W + 0.04].map((ox, oi) => (
              <mesh
                key={oi}
                position={[ox, 2.25, 2.5]}
                rotation={[-0.63, 0, 0]}
                material={SVD_STAIR_BLUE_MAT}
              >
                <boxGeometry args={[0.08, 0.16, 6.7]} />
              </mesh>
            ))}
          </group>
        ))}

      {/* 6. STADIUM SEATS ON ALL 6 TIERS (InstancedMesh: Pan + Backrest + Pedestal) */}
      <instancedMesh
        ref={seatPanRef}
        args={[SVD_UNIT_BOX, SVD_SEAT_MAT, seats.length]}
        castShadow={castShad}
        receiveShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={seatBackRef}
        args={[SVD_UNIT_BOX, SVD_SEAT_MAT, seats.length]}
        castShadow={castShad}
        frustumCulled={false}
      />
      <instancedMesh
        ref={seatLegRef}
        args={[SVD_UNIT_BOX, SVD_SEAT_LEG_MAT, seats.length]}
        frustumCulled={false}
      />

      {/* 7. TALL VAULTED CONCRETE CANOPY ARCHES & SUPPORT COLUMNS */}
      {stand.archXs.map((ax, i) => (
        <group key={`arch-${i}`} position={[ax, stand.roofY, 4.15]}>
          <mesh
            rotation={[Math.PI / 2, 0, 0]}
            scale={[1.0, 1.0, 0.46]}
            material={mats.roofSlate}
            castShadow={castShad}
          >
            <cylinderGeometry args={[2.15, 2.15, 5.4, 12, 1, false, -Math.PI / 2, Math.PI]} />
          </mesh>
          {showDetailed && (
            <mesh position={[0, -(stand.roofY - getTierFloorY(5)) / 2 - 0.1, 1.78]} material={mats.stuccoWhite}>
              <boxGeometry args={[0.36, stand.roofY - getTierFloorY(5) + 0.4, 0.36]} />
            </mesh>
          )}
        </group>
      ))}
      {showDetailed && (
        <mesh
          position={[
            stand.id === 'south' ? stand.halfW : stand.archXs[stand.archXs.length - 1] + 2.15,
            stand.roofY - (stand.roofY - getTierFloorY(5)) / 2 - 0.1,
            5.93,
          ]}
          material={mats.stuccoWhite}
        >
          <boxGeometry args={[0.36, stand.roofY - getTierFloorY(5) + 0.4, 0.36]} />
        </mesh>
      )}

      {/* 8. ENTRANCE SIGNAGE ABOVE CENTRAL TUNNEL */}
      <BuildingSign
        code={stand.id === 'south' ? 'SÂN VẬN ĐỘNG' : 'LỐI VÀO SVĐ'}
        sublabel={stand.id === 'south' ? 'ĐHHP' : 'KHÁN ĐÀI BẮC'}
        position={[0, 3.72, STAND_TOTAL_DEPTH + 0.18]}
        rotationY={0}
        width={stand.id === 'south' ? 3.9 : 3.5}
      />
    </group>
  );
}

export function NorthSportsZone({ quality, gamePhase, playerPosRef }: ZoneProps) {
  const mats = useMemo(() => getCampusMaterials(quality), [quality]);
  const pitchTex = useMemo(() => getPitchTexture(quality), [quality]);
  const trackTex = useMemo(() => getTrackTexture(quality), [quality]);
  const trackGeom = useMemo(() => createOvalTrackGeometry(19.0, 11.4, 5.8, 72), []);
  const castShad = quality !== 'low';

  useEffect(() => {
    return () => {
      trackGeom.dispose();
    };
  }, [trackGeom]);

  const ttThktBuildings = useMemo(
    () => WALKABLE_BUILDINGS.filter((b) => TT_THKT_IDS.has(b.id)),
    []
  );
  const ktxBuildings = useMemo(
    () => WALKABLE_BUILDINGS.filter((b) => KTX_IDS.has(b.id)),
    []
  );

  return (
    <group name="zone-north-sports">
      {/* 1. SÂN VẬN ĐỘNG, BỂ BƠI, NHÀ THI ĐẤU ĐA NĂNG, TENNIS, TT.THKT */}
      <BuildingLOD
        center={[-20, -64]}
        quality={quality}
        gamePhase={gamePhase}
        playerPosRef={playerPosRef}
      >
        {(lod) => (
          <group>
            {/* SÂN VẬN ĐỘNG ĐHHP (x = -22, z = -69) */}
            <group position={[-22, 0, -69]}>
              <mesh position={[0, 0.032, 0]} geometry={trackGeom} receiveShadow={castShad}>
                <meshStandardMaterial map={trackTex} roughness={0.86} metalness={0.02} />
              </mesh>
              {lod !== 'low' && (
                <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.46, 0.88, 1]}>
                  <ringGeometry args={[12.8, 13.1, 48]} />
                  <meshStandardMaterial color="#e2e8f0" roughness={0.78} />
                </mesh>
              )}

              <mesh position={[0, 0.042, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={castShad}>
                <planeGeometry args={[33, 21]} />
                <meshStandardMaterial map={pitchTex} roughness={0.88} metalness={0.0} />
              </mesh>

              {/* South & North Tiered Walkable Grandstands with Central Tunnels, Stairs & Interactive Seats */}
              <StadiumGrandstand
                stand={STADIUM_STANDS[0]}
                seats={SOUTH_STAND_SEATS}
                mats={mats}
                lod={lod}
                castShad={castShad}
              />
              <StadiumGrandstand
                stand={STADIUM_STANDS[1]}
                seats={NORTH_STAND_SEATS}
                mats={mats}
                lod={lod}
                castShad={castShad}
              />

              {/* Lối đi đá trắng nối đầu Bắc & Đông Nam đường chạy (image_cb974a24.png) */}
              <mesh position={[0, 0.028, -19.2]} rotation={[-Math.PI / 2, 0, 0]} material={mats.pavingStone} receiveShadow={castShad}>
                <planeGeometry args={[3.2, 6.4]} />
              </mesh>
              <mesh position={[19.5, 0.028, 12.6]} rotation={[-Math.PI / 2, 0, -0.45]} material={mats.pavingStone} receiveShadow={castShad}>
                <planeGeometry args={[2.8, 7.6]} />
              </mesh>

              {lod !== 'low' &&
                [-15.2, 15.2].map((gx, i) => (
                  <group key={i} position={[gx, 0, 0]}>
                    <mesh position={[0, 1.1, -2.2]} material={mats.stuccoWhite}>
                      <cylinderGeometry args={[0.06, 0.06, 2.2, 8]} />
                    </mesh>
                    <mesh position={[0, 1.1, 2.2]} material={mats.stuccoWhite}>
                      <cylinderGeometry args={[0.06, 0.06, 2.2, 8]} />
                    </mesh>
                    <mesh position={[0, 2.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.stuccoWhite}>
                      <cylinderGeometry args={[0.06, 0.06, 4.4, 8]} />
                    </mesh>
                  </group>
                ))}
            </group>

            {/* BỂ BƠI ĐHHP (x = -33, z = -43) */}
            <group position={[-33, 0, -43]} rotation={[0, -Math.PI / 2, 0]}>
              <mesh position={[0, 0.25, 0]} material={mats.pavingStone} receiveShadow={castShad}>
                <boxGeometry args={[14.8, 0.5, 11.4]} />
              </mesh>
              <mesh position={[0, 1.35, 5.3]} material={mats.stuccoWarm} castShadow={castShad}>
                <boxGeometry args={[14.8, 2.2, 0.7]} />
              </mesh>
              <mesh position={[-7.05, 1.35, 0]} material={mats.stuccoWarm} castShadow={castShad}>
                <boxGeometry args={[0.7, 2.2, 11.2]} />
              </mesh>
              <mesh position={[7.05, 1.35, 0]} material={mats.stuccoWarm} castShadow={castShad}>
                <boxGeometry args={[0.7, 2.2, 11.2]} />
              </mesh>
              {[
                [0, 5.35],
                [-7.05, 0],
              ].map(([sx, sz], idx) => (
                <mesh key={idx} position={[sx, 2.8, sz]} material={mats.stuccoWhite} castShadow={castShad}>
                  <boxGeometry args={[1.6, 4.2, 1.6]} />
                </mesh>
              ))}
              <mesh position={[0, 0.52, 0.55]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[12.2, 6.6]} />
                <meshPhysicalMaterial
                  color="#0ea5d9"
                  roughness={0.06}
                  metalness={0.05}
                  clearcoat={1.0}
                  clearcoatRoughness={0.05}
                  envMapIntensity={1.6}
                />
              </mesh>
              {lod !== 'low' &&
                [-1.7, -0.5, 0.7, 1.9, 3.1].map((lz, i) => (
                  <mesh key={i} position={[0, 0.535, lz]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[11.6, 0.08]} />
                    <meshStandardMaterial color="#f8fafc" roughness={0.4} />
                  </mesh>
                ))}
              <group position={[0, 0, -4.1]}>
                <mesh position={[0, 1.2, 0]} material={mats.stuccoWarm} castShadow={castShad}>
                  <boxGeometry args={[13.6, 2.4, 2.6]} />
                </mesh>
                <mesh position={[0, 2.1, 0.3]} material={mats.poolSeatBlue} castShadow={castShad}>
                  <boxGeometry args={[12.0, 1.2, 1.7]} />
                </mesh>
                {[-3.9, 0, 3.9].map((cx, i) => (
                  <mesh key={i} position={[cx, 3.55, 0.1]} rotation={[0.18, 0, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                    <boxGeometry args={[3.5, 0.22, 2.5]} />
                  </mesh>
                ))}
                <BuildingSign code="BỂ BƠI" sublabel="ĐHHP" position={[0, 1.65, -1.38]} rotationY={Math.PI} width={2.9} />
              </group>
            </group>

            {/* TT. THKT (HÌNH CHỮ L WALKABLE OPEN-CORRIDOR) */}
            {ttThktBuildings.map((def) => (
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

            {/* NHÀ THI ĐẤU ĐA NĂNG (x = 12, z = -44) */}
            <group position={[12, 0, -44]} rotation={[0, -Math.PI / 2, 0]}>
              <mesh position={[0, 0.45, 0]} material={mats.terracottaBand} castShadow={castShad} receiveShadow={castShad}>
                <boxGeometry args={[13.6, 0.9, 13.0]} />
              </mesh>
              <mesh position={[0, 4.1, 0]} material={mats.stuccoWarm} castShadow={castShad} receiveShadow={castShad}>
                <boxGeometry args={[13.0, 6.4, 12.2]} />
              </mesh>
              {lod !== 'low' && (
                <mesh position={[0, 5.5, 0]} material={mats.glassCurtain}>
                  <boxGeometry args={[13.15, 0.95, 12.35]} />
                </mesh>
              )}
              <mesh
                position={[0, 7.35, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={[1.0, 1.0, 0.34]}
                material={mats.roofCobaltBlue}
                castShadow={castShad}
              >
                <cylinderGeometry args={[6.9, 6.9, 13.2, 24, 1, false, -Math.PI / 2, Math.PI]} />
              </mesh>
              {[-6.2, 6.2].map((tx, idx) => (
                <group key={idx} position={[tx, 0, 5.6]}>
                  <mesh position={[0, 0.45, 0]} material={mats.terracottaBand} castShadow={castShad}>
                    <cylinderGeometry args={[2.35, 2.45, 0.9, 18]} />
                  </mesh>
                  <mesh position={[0, 4.1, 0]} material={mats.stuccoWarm} castShadow={castShad}>
                    <cylinderGeometry args={[2.2, 2.25, 6.4, 18]} />
                  </mesh>
                  {lod !== 'low' &&
                    [2.4, 4.1, 5.6].map((wy, wIdx) => (
                      <mesh key={wIdx} position={[0, wy, 0]} material={mats.glassCurtain}>
                        <cylinderGeometry args={[2.26, 2.26, 0.65, 18]} />
                      </mesh>
                    ))}
                  <mesh position={[0, 7.55, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                    <cylinderGeometry args={[2.35, 2.35, 0.55, 18]} />
                  </mesh>
                </group>
              ))}
              <mesh position={[0, 0.35, 6.7]} material={mats.concretePlinth} receiveShadow={castShad}>
                <boxGeometry args={[8.4, 0.7, 1.5]} />
              </mesh>
              <mesh position={[0, 2.0, 6.15]} material={mats.glassCurtain}>
                <boxGeometry args={[5.6, 2.6, 0.14]} />
              </mesh>
              <BuildingSign code="NHÀ THI ĐẤU" sublabel="ĐA NĂNG" position={[0, 5.2, 6.26]} rotationY={0} width={3.8} />
            </group>

            {/* KHU SÂN TENNIS MỚI: 1 SÂN XANH DƯƠNG NGOÀI TRỜI + NHÀ SÂN TENNIS 3 MÁI TÔN XÁM SÁNG (image_1a73160e.png & image_72bc5600.png) */}
            <group position={[15, 0, -73]}>
              {/* Sân Tennis / Pickleball mặt xanh dương ngoài trời (bên Tây/Bắc) */}
              <group position={[-5.2, 0, 0]}>
                <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={castShad}>
                  <planeGeometry args={[6.8, 12.6]} />
                  <meshStandardMaterial color="#2f6a4f" roughness={0.86} />
                </mesh>
                <mesh position={[0, 0.032, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={castShad}>
                  <planeGeometry args={[5.0, 10.6]} />
                  <meshStandardMaterial color="#3a5b88" roughness={0.84} />
                </mesh>
                {lod !== 'low' && (
                  <group>
                    {[-5.25, -2.5, 2.5, 5.25].map((lz, li) => (
                      <mesh key={`btl-${li}`} position={[0, 0.036, lz]} rotation={[-Math.PI / 2, 0, 0]}>
                        <planeGeometry args={[4.95, 0.08]} />
                        <meshStandardMaterial color="#f8fafc" roughness={0.7} />
                      </mesh>
                    ))}
                    {[-2.45, 2.45].map((lx, lxi) => (
                      <mesh key={`bts-${lxi}`} position={[lx, 0.036, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                        <planeGeometry args={[0.07, 10.55]} />
                        <meshStandardMaterial color="#f8fafc" roughness={0.7} />
                      </mesh>
                    ))}
                    <mesh position={[0, 0.036, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                      <planeGeometry args={[0.07, 5.0]} />
                      <meshStandardMaterial color="#f8fafc" roughness={0.7} />
                    </mesh>
                    <mesh position={[0, 0.44, 0]} material={mats.stuccoWhite}>
                      <boxGeometry args={[5.2, 0.86, 0.07]} />
                    </mesh>
                  </group>
                )}
              </group>

              {/* Nhà sân Tennis có mái che 3 nhịp tôn xám sáng (open walkable interior) */}
              <group position={[3.2, 0, 0]}>
                <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.concretePlinth} receiveShadow={castShad}>
                  <planeGeometry args={[9.2, 13.0]} />
                </mesh>
                {[-3.0, 0, 3.0].map((bx, bi) => (
                  <group key={`tcov-${bi}`} position={[bx, 0, 0]}>
                    <mesh position={[0, 0.032, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={castShad}>
                      <planeGeometry args={[2.55, 11.4]} />
                      <meshStandardMaterial color="#2f6a4f" roughness={0.85} />
                    </mesh>
                    {/* Light grey ribbed corrugated roof barrel */}
                    <mesh
                      position={[0, 4.35, 0]}
                      rotation={[Math.PI / 2, 0, 0]}
                      scale={[1.0, 1.0, 0.36]}
                      castShadow={castShad}
                    >
                      <cylinderGeometry args={[1.52, 1.52, 12.8, 12, 1, false, -Math.PI / 2, Math.PI]} />
                      <meshStandardMaterial color="#cbd5e1" roughness={0.46} metalness={0.28} />
                    </mesh>
                  </group>
                ))}
                {/* Steel perimeter columns */}
                {[-4.4, -1.5, 1.5, 4.4].map((cx) =>
                  [-6.1, 0, 6.1].map((cz, ci) => (
                    <mesh key={`tcp-${cx}-${ci}`} position={[cx, 2.2, cz]} material={mats.metalSteel}>
                      <cylinderGeometry args={[0.07, 0.08, 4.4, 8]} />
                    </mesh>
                  ))
                )}
              </group>
            </group>
          </group>
        )}
      </BuildingLOD>

      {/* 2. KHU KÍ TÚC XÁ SINH VIÊN K1–K4 & NHÀ ĂN SV (WALKABLE OPEN-CORRIDOR) */}
      <BuildingLOD
        center={[-22, -106]}
        quality={quality}
        gamePhase={gamePhase}
        playerPosRef={playerPosRef}
      >
        {(lod) => (
          <group name="khu-ktx-sinh-vien">
            {ktxBuildings.map((def) => (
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
          </group>
        )}
      </BuildingLOD>
    </group>
  );
}
