import { MutableRefObject, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WALKABLE_BUILDINGS } from '../../../data/inWorldBuildings';
import {
  NORTH_STAND_SEATS,
  SOUTH_STAND_SEATS,
  STADIUM_CENTER_X,
  STADIUM_CENTER_Z,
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
import { isCampusBoxVisible } from '../../../utils/campusCulling';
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
  const rootRef = useRef<THREE.Group>(null);
  const seatPanRef = useRef<THREE.InstancedMesh>(null);
  const seatBackRef = useRef<THREE.InstancedMesh>(null);
  const seatLegRef = useRef<THREE.InstancedMesh>(null);
  const stairStepsRef = useRef<THREE.InstancedMesh>(null);

  const standWorldZ =
    STADIUM_CENTER_Z + stand.frontLocalZ + stand.dirZ * (STAND_TOTAL_DEPTH * 0.5);
  useFrame(() => {
    if (!rootRef.current) return;
    rootRef.current.visible = isCampusBoxVisible(
      STADIUM_CENTER_X,
      3.4,
      standWorldZ,
      stand.halfW + 1.5,
      4.2,
      STAND_TOTAL_DEPTH * 0.5 + 1.5,
      0,
      `stadium-stand-${stand.id}`,
      24
    );
  });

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

    [seatPanRef, seatBackRef, seatLegRef].forEach((r) => {
      if (!r.current) return;
      r.current.instanceMatrix.needsUpdate = true;
      if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
      r.current.computeBoundingBox();
      r.current.computeBoundingSphere();
    });
  }, [seats, stand.dirZ]);

  useLayoutEffect(() => {
    if (!stairStepsRef.current) return;
    let idx = 0;
    const zStart = -0.25;
    const zEnd = STAND_FRONT_APRON + (STAND_TIERS - 1) * STAND_TIER_DEPTH + 0.25;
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
    stairStepsRef.current.computeBoundingBox();
    stairStepsRef.current.computeBoundingSphere();
  }, [stand.dirZ]);

  const showDetailed = lod !== 'low';
  const sideWingW = stand.halfW - STAND_TUNNEL_HALF_W;
  const wingCenterX = STAND_TUNNEL_HALF_W + sideWingW / 2;

  return (
    <group
      ref={rootRef}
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
        position={[0, (getTierFloorY(STAND_TIERS - 1) + STAND_TOP_PARAPET_Y) / 2, STAND_TOTAL_DEPTH - 0.08]}
        material={mats.stuccoWhite}
        castShadow={castShad}
      >
        <boxGeometry args={[stand.width, STAND_TOP_PARAPET_Y - getTierFloorY(STAND_TIERS - 1) + 0.2, 0.2]} />
      </mesh>
      {/* Left & Right Rear Exterior Facade Walls flanking Central Tunnel */}
      {[-wingCenterX, wingCenterX].map((wx, wi) => (
        <mesh
          key={`rear-ext-${wi}`}
          position={[wx, getTierFloorY(STAND_TIERS - 1) / 2, STAND_TOTAL_DEPTH - 0.08]}
          material={mats.stuccoCream}
          castShadow={castShad}
          receiveShadow={castShad}
        >
          <boxGeometry args={[sideWingW, getTierFloorY(STAND_TIERS - 1), 0.2]} />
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
      />
      {showDetailed &&
        STAND_STAIR_AISLES.map((ax, ai) => (
          <group key={`stair-trim-${ai}`} position={[ax * stand.dirZ, 0, 0]}>
            {[-STAND_STAIR_HALF_W - 0.04, STAND_STAIR_HALF_W + 0.04].map((ox, oi) => (
              <mesh
                key={oi}
                position={[ox, 2.24, 2.22]}
                rotation={[-0.708, 0, 0]}
                material={SVD_STAIR_BLUE_MAT}
              >
                <boxGeometry args={[0.08, 0.16, 6.5]} />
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
      />
      <instancedMesh
        ref={seatBackRef}
        args={[SVD_UNIT_BOX, SVD_SEAT_MAT, seats.length]}
        castShadow={castShad}
      />
      <instancedMesh
        ref={seatLegRef}
        args={[SVD_UNIT_BOX, SVD_SEAT_LEG_MAT, seats.length]}
      />

      {/* 7. TALL VAULTED CONCRETE CANOPY ARCHES & SUPPORT COLUMNS */}
      {stand.archXs.map((ax, i) => (
        <group key={`arch-${i}`} position={[ax, stand.roofY, STAND_TOTAL_DEPTH * 0.62]}>
          <mesh
            rotation={[Math.PI / 2, 0, 0]}
            scale={[1.0, 1.0, 0.46]}
            material={mats.roofSlate}
            castShadow={castShad}
          >
            <cylinderGeometry args={[2.15, 2.15, STAND_TOTAL_DEPTH - 0.45, 12, 1, false, -Math.PI / 2, Math.PI]} />
          </mesh>
          {showDetailed && (
            <mesh
              position={[0, -(stand.roofY - getTierFloorY(5)) / 2 - 0.1, STAND_TOTAL_DEPTH * 0.38 - 0.18]}
              material={mats.stuccoWhite}
            >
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
            STAND_TOTAL_DEPTH - 0.18,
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
  const trackGeom = useMemo(() => createOvalTrackGeometry(18.15, 10.15, 4.05, 80), []);
  const castShad = true;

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
            {/* SÂN VẬN ĐỘNG ĐHHP */}
            <group position={[STADIUM_CENTER_X, 0, STADIUM_CENTER_Z]}>
              <mesh position={[0, 0.032, 0]} geometry={trackGeom} receiveShadow={castShad}>
                <meshStandardMaterial map={trackTex} roughness={0.86} metalness={0.02} />
              </mesh>
              {lod !== 'low' && (
                <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.455, 0.805, 1]}>
                  <ringGeometry args={[12.42, 12.64, 56]} />
                  <meshStandardMaterial color="#e2e8f0" roughness={0.78} />
                </mesh>
              )}

              <mesh position={[0, 0.042, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={castShad}>
                <planeGeometry args={[33, 19.6]} />
                <meshStandardMaterial map={pitchTex} roughness={0.88} metalness={0.0} />
              </mesh>

              {/* South & North Tiered Walkable Grandstands placed cleanly outside the 6-lane Oval Track */}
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

              {/* Lối đi đá trắng nối ngoài đường hầm Bắc & góc Đông Nam đường chạy ra Quảng trường */}
              <mesh position={[0, 0.028, -20.6]} rotation={[-Math.PI / 2, 0, 0]} material={mats.pavingStone} receiveShadow={castShad}>
                <planeGeometry args={[3.4, 2.2]} />
              </mesh>
              <mesh position={[19.8, 0.028, 15.2]} rotation={[-Math.PI / 2, 0, -0.42]} material={mats.pavingStone} receiveShadow={castShad}>
                <planeGeometry args={[2.8, 7.6]} />
              </mesh>
            </group>

            {/* BỂ BƠI ĐHHP (x = -33, z = -43) — Có cổng chính phía Nam & cửa phụ phía Tây đi vào được */}
            <group position={[-33, 0, -43]} rotation={[0, -Math.PI / 2, 0]}>
              {/* Sàn đá khuôn viên bể bơi (topY = 0.50m) */}
              <mesh position={[0, 0.25, 0]} material={mats.pavingStone} receiveShadow={castShad}>
                <boxGeometry args={[14.8, 0.5, 11.4]} />
              </mesh>

              {/* Tường Tây (lz = +5.3, worldX = -38.3) tách làm 2 đoạn chừa Cửa Tây rộng 2.7m tại lx ∈ [2.20, 4.90] */}
              <mesh position={[-2.6, 1.35, 5.3]} material={mats.stuccoWarm} castShadow={castShad} receiveShadow={castShad}>
                <boxGeometry args={[9.6, 2.2, 0.7]} />
              </mesh>
              <mesh position={[6.15, 1.35, 5.3]} material={mats.stuccoWarm} castShadow={castShad} receiveShadow={castShad}>
                <boxGeometry args={[2.5, 2.2, 0.7]} />
              </mesh>

              {/* Cổng Phụ Phía Tây (lx = 3.55, lz = 5.3 -> worldX = -38.3, worldZ = -39.45) */}
              <group position={[3.55, 0, 5.3]}>
                {/* Hai trụ cửa trắng & lanh-tô mái vòm */}
                <mesh position={[-1.42, 1.48, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                  <boxGeometry args={[0.3, 2.96, 0.88]} />
                </mesh>
                <mesh position={[1.42, 1.48, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                  <boxGeometry args={[0.3, 2.96, 0.88]} />
                </mesh>
                <mesh position={[0, 2.8, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                  <boxGeometry args={[3.14, 0.34, 0.92]} />
                </mesh>
                <mesh position={[0, 3.02, 0.22]} material={mats.roofCobaltBlue} castShadow={castShad}>
                  <boxGeometry args={[3.36, 0.14, 1.38]} />
                </mesh>
                {/* Hai cánh cửa kính khung nhôm mở rộng vào trong */}
                {[
                  [-1.24, 1, 1.15],
                  [1.24, -1, -1.15],
                ].map(([hingeX, dir, rot], idx) => (
                  <group key={idx} position={[hingeX, 0.5, -0.18]} rotation={[0, rot, 0]}>
                    <mesh position={[dir * 0.56, 1.04, 0]} material={mats.metalDark}>
                      <boxGeometry args={[1.12, 2.08, 0.06]} />
                    </mesh>
                    <mesh position={[dir * 0.56, 1.04, 0]} material={mats.glassTeal}>
                      <boxGeometry args={[0.96, 1.88, 0.08]} />
                    </mesh>
                  </group>
                ))}
                {/* Bậc tam cấp đá ngoài cửa Tây (topY = 0.25m + thảm đá chân bậc) */}
                <mesh position={[0, 0.125, 0.78]} material={mats.pavingStone} receiveShadow={castShad}>
                  <boxGeometry args={[3.0, 0.25, 0.88]} />
                </mesh>
                <mesh position={[0, 0.02, 1.32]} material={mats.stuccoWhite} receiveShadow={castShad}>
                  <boxGeometry args={[3.24, 0.04, 1.15]} />
                </mesh>
                <BuildingSign code="CỬA BỂ BƠI" sublabel="LỐI VÀO" position={[0, 2.8, 0.48]} rotationY={0} width={2.1} />
              </group>

              {/* Tường Bắc (lx = -7.05, worldZ = -50.05) */}
              <mesh position={[-7.05, 1.35, 0]} material={mats.stuccoWarm} castShadow={castShad} receiveShadow={castShad}>
                <boxGeometry args={[0.7, 2.2, 11.3]} />
              </mesh>

              {/* Tường Nam (lx = +7.05, worldZ = -35.95) tách làm 2 đoạn chừa Cổng Chính rộng 2.8m tại lz ∈ [-0.20, 2.60] */}
              <mesh position={[7.05, 1.35, -2.9]} material={mats.stuccoWarm} castShadow={castShad} receiveShadow={castShad}>
                <boxGeometry args={[0.7, 2.2, 5.4]} />
              </mesh>
              <mesh position={[7.05, 1.35, 4.125]} material={mats.stuccoWarm} castShadow={castShad} receiveShadow={castShad}>
                <boxGeometry args={[0.7, 2.2, 3.05]} />
              </mesh>

              {/* Cổng Chính Phía Nam hướng ra trục đường nhựa (lx = 7.05, lz = 1.2 -> worldX = -34.2, worldZ = -35.95) */}
              <group position={[7.05, 0, 1.2]}>
                <mesh position={[0, 1.54, -1.52]} material={mats.stuccoWhite} castShadow={castShad}>
                  <boxGeometry args={[0.92, 3.08, 0.34]} />
                </mesh>
                <mesh position={[0, 1.54, 1.52]} material={mats.stuccoWhite} castShadow={castShad}>
                  <boxGeometry args={[0.92, 3.08, 0.34]} />
                </mesh>
                <mesh position={[0, 2.88, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                  <boxGeometry args={[0.96, 0.38, 3.38]} />
                </mesh>
                <mesh position={[0.24, 3.12, 0]} material={mats.roofCobaltBlue} castShadow={castShad}>
                  <boxGeometry args={[1.48, 0.15, 3.64]} />
                </mesh>
                {/* Hai cánh cửa kính khung nhôm mở đón khách */}
                {[
                  [-1.32, 1, -1.18],
                  [1.32, -1, 1.18],
                ].map(([hingeZ, dir, rot], idx) => (
                  <group key={idx} position={[-0.18, 0.5, hingeZ]} rotation={[0, rot, 0]}>
                    <mesh position={[0, 1.06, dir * 0.6]} material={mats.metalDark}>
                      <boxGeometry args={[0.06, 2.12, 1.2]} />
                    </mesh>
                    <mesh position={[0, 1.06, dir * 0.6]} material={mats.glassTeal}>
                      <boxGeometry args={[0.08, 1.92, 1.02]} />
                    </mesh>
                  </group>
                ))}
                {/* Bậc tam cấp đá & lối dẫn nối ra đường nhựa phía Nam */}
                <mesh position={[0.78, 0.125, 0]} material={mats.pavingStone} receiveShadow={castShad}>
                  <boxGeometry args={[0.88, 0.25, 3.16]} />
                </mesh>
                <mesh position={[1.42, 0.02, 0]} material={mats.stuccoWhite} receiveShadow={castShad}>
                  <boxGeometry args={[1.45, 0.04, 3.46]} />
                </mesh>
                <BuildingSign code="BỂ BƠI ĐHHP" sublabel="CỔNG CHÍNH" position={[0.5, 2.88, 0]} rotationY={Math.PI / 2} width={2.45} />
              </group>

              {/* Hai tháp kỹ thuật trắng (Tây & Bắc) */}
              {[
                [0, 5.35],
                [-7.05, 0],
              ].map(([sx, sz], idx) => (
                <mesh key={idx} position={[sx, 2.8, sz]} material={mats.stuccoWhite} castShadow={castShad}>
                  <boxGeometry args={[1.6, 4.2, 1.6]} />
                </mesh>
              ))}

              {/* Thành bể gạch men trắng & mặt nước xanh trong (chừa lối đi bộ lát đá rộng quanh 4 phía) */}
              <mesh position={[0, 0.515, 0.65]} material={mats.stuccoWhite} receiveShadow={castShad}>
                <boxGeometry args={[10.84, 0.05, 5.64]} />
              </mesh>
              <mesh position={[0, 0.535, 0.65]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[10.4, 5.2]} />
                <meshPhysicalMaterial
                  color="#0ea5d9"
                  roughness={0.06}
                  metalness={0.05}
                  clearcoat={1.0}
                  clearcoatRoughness={0.05}
                  envMapIntensity={1.6}
                />
              </mesh>
              {lod !== 'low' && (
                <>
                  {[-1.1, -0.22, 0.65, 1.52, 2.4].map((lz, i) => (
                    <mesh key={i} position={[0, 0.548, lz]} rotation={[-Math.PI / 2, 0, 0]}>
                      <planeGeometry args={[10.1, 0.07]} />
                      <meshStandardMaterial color={i % 2 === 0 ? '#f8fafc' : '#38bdf8'} roughness={0.35} />
                    </mesh>
                  ))}
                  {/* 4 bục xuất phát đầu bể phía Bắc */}
                  {[-0.66, 0.22, 1.1, 1.98].map((bz, bi) => (
                    <group key={bi} position={[-5.42, 0.52, bz]}>
                      <mesh position={[0, 0.18, 0]} material={mats.stuccoWhite} castShadow={castShad}>
                        <boxGeometry args={[0.42, 0.36, 0.44]} />
                      </mesh>
                      <mesh position={[0.04, 0.38, 0]} rotation={[0, 0, -0.14]} material={mats.poolSeatBlue}>
                        <boxGeometry args={[0.5, 0.05, 0.48]} />
                      </mesh>
                    </group>
                  ))}
                  {/* 2 thang inox lên xuống thành bể phía Tây */}
                  {[-2.6, 2.8].map((lxPos, li) => (
                    <group key={li} position={[lxPos, 0.52, 3.22]}>
                      {[-0.2, 0.2].map((dz, ri) => (
                        <mesh key={ri} position={[0, 0.34, dz]} material={mats.metalSteel}>
                          <cylinderGeometry args={[0.025, 0.025, 0.68, 8]} />
                        </mesh>
                      ))}
                      <mesh position={[0, 0.66, 0.1]} material={mats.metalSteel}>
                        <boxGeometry args={[0.05, 0.05, 0.46]} />
                      </mesh>
                    </group>
                  ))}
                </>
              )}

              {/* Khán đài mái che phía Đông bể bơi */}
              <group position={[0, 0, -4.1]}>
                <mesh position={[0, 1.2, 0]} material={mats.stuccoWarm} castShadow={castShad}>
                  <boxGeometry args={[14.4, 2.4, 2.6]} />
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
