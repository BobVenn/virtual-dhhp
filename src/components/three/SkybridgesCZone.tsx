import { useMemo } from 'react';
import * as THREE from 'three';
import {
  C_ZONE_COURTYARD_STAIR,
  C_ZONE_PARAPET_SEGMENTS,
  C_ZONE_SKYBRIDGE_DECKS,
  EW_PIER_SPECS,
  NS_PIER_ZS,
  SKYBRIDGE_Y,
} from '../../data/cZoneLayout';
import { CampusMaterialPalette } from '../../utils/materials';

interface SkybridgesCZoneProps {
  mats: CampusMaterialPalette;
  castShad: boolean;
}

const MAT_COPING_TERRACOTTA = new THREE.MeshStandardMaterial({
  color: '#b4786e',
  roughness: 0.62,
  metalness: 0.06,
});

const MAT_BRIDGE_TILE = new THREE.MeshStandardMaterial({
  color: '#e5dcd1',
  roughness: 0.68,
  metalness: 0.04,
});

function CutoutParapetSpan({
  x1,
  x2,
  z1,
  z2,
  yBase,
  mats,
  castShad,
}: {
  x1: number;
  x2: number;
  z1: number;
  z2: number;
  yBase: number;
  mats: CampusMaterialPalette;
  castShad: boolean;
}) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const length = Math.hypot(dx, dz);
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  const rotY = Math.atan2(-dz, dx);

  const pierCount = Math.max(2, Math.floor(length / 1.9) + 1);
  const piers = useMemo(() => {
    const arr: number[] = [];
    for (let i = 0; i < pierCount; i++) {
      arr.push(-length / 2 + 0.11 + ((length - 0.22) * i) / Math.max(1, pierCount - 1));
    }
    return arr;
  }, [length, pierCount]);

  return (
    <group position={[cx, yBase, cz]} rotation={[0, rotY, 0]}>
      {/* Lower solid concrete balustrade curb (0.44m high) */}
      <mesh position={[0, 0.22, 0]} material={mats.stuccoWhite} castShadow={castShad} receiveShadow={castShad}>
        <boxGeometry args={[length, 0.44, 0.16]} />
      </mesh>
      {/* Evenly spaced square balustrade piers creating rectangular cutout windows */}
      {piers.map((px, i) => (
        <mesh key={i} position={[px, 0.65, 0]} material={mats.stuccoWhite} castShadow={castShad}>
          <boxGeometry args={[0.2, 0.44, 0.17]} />
        </mesh>
      ))}
      {/* Terracotta-pink granite stone coping top rail (matching image_6abf3deb.png) */}
      <mesh position={[0, 0.91, 0]} material={MAT_COPING_TERRACOTTA} castShadow={castShad}>
        <boxGeometry args={[length + 0.04, 0.11, 0.21]} />
      </mesh>
    </group>
  );
}

export function SkybridgesCZone({ mats, castShad }: SkybridgesCZoneProps) {
  const st = C_ZONE_COURTYARD_STAIR;
  const stairSpanX = st.bottomX - st.topX;
  const stairW = st.maxZ - st.minZ;
  const stairCz = (st.minZ + st.maxZ) / 2;
  const stairSteps = 16;
  const stepDx = stairSpanX / stairSteps;
  const stepDy = SKYBRIDGE_Y / stairSteps;
  const rampLen = Math.hypot(stairSpanX, SKYBRIDGE_Y);
  const rampAngle = Math.atan2(SKYBRIDGE_Y, stairSpanX);

  return (
    <group name="c-zone-2nd-floor-skybridges">
      {/* 1. Elevated Tiled Floor Decks (Floor 2 elevation Y = 3.84m, underside Y = 3.62m) */}
      {C_ZONE_SKYBRIDGE_DECKS.map((d) => {
        const w = d.maxX - d.minX;
        const depth = d.maxZ - d.minZ;
        return (
          <group key={d.id} position={[(d.minX + d.maxX) / 2, SKYBRIDGE_Y - 0.11, (d.minZ + d.maxZ) / 2]}>
            <mesh material={mats.stuccoWhite} castShadow={castShad} receiveShadow={castShad}>
              <boxGeometry args={[w, 0.22, depth]} />
            </mesh>
            <mesh position={[0, 0.112, 0]} material={MAT_BRIDGE_TILE} receiveShadow={castShad}>
              <boxGeometry args={[w - 0.08, 0.02, depth - 0.08]} />
            </mesh>
          </group>
        );
      })}

      {/* 2. East-West Skybridge Parapets (C5 <-> C9 <-> C8 <-> C6) */}
      {C_ZONE_PARAPET_SEGMENTS.ewNorth.map(([x1, x2], idx) => (
        <CutoutParapetSpan
          key={`ew-n-${idx}`}
          x1={x1}
          x2={x2}
          z1={5.04}
          z2={5.04}
          yBase={SKYBRIDGE_Y}
          mats={mats}
          castShad={castShad}
        />
      ))}
      {C_ZONE_PARAPET_SEGMENTS.ewSouth.map(([x1, x2], idx) => (
        <CutoutParapetSpan
          key={`ew-s-${idx}`}
          x1={x1}
          x2={x2}
          z1={7.36}
          z2={7.36}
          yBase={SKYBRIDGE_Y}
          mats={mats}
          castShad={castShad}
        />
      ))}

      {/* 3. North-South Skybridge Parapets (C3 <-> C5) */}
      <CutoutParapetSpan
        x1={-57.66}
        x2={-57.66}
        z1={C_ZONE_PARAPET_SEGMENTS.nsMinZ}
        z2={C_ZONE_PARAPET_SEGMENTS.nsMaxZ}
        yBase={SKYBRIDGE_Y}
        mats={mats}
        castShad={castShad}
      />
      <CutoutParapetSpan
        x1={-55.34}
        x2={-55.34}
        z1={C_ZONE_PARAPET_SEGMENTS.nsMinZ}
        z2={C_ZONE_PARAPET_SEGMENTS.nsMaxZ}
        yBase={SKYBRIDGE_Y}
        mats={mats}
        castShad={castShad}
      />

      {/* 4. Support Columns under the Skybridges (open walk-through underneath) */}
      {EW_PIER_SPECS.map((p, idx) =>
        (p.northPier ? [5.08, 7.32] : [7.32]).map((pz, si) => (
          <mesh
            key={`ew-pier-${idx}-${si}`}
            position={[p.x, SKYBRIDGE_Y / 2 - 0.1, pz]}
            material={mats.stuccoWhite}
            castShadow={castShad}
          >
            <boxGeometry args={[0.24, SKYBRIDGE_Y - 0.2, 0.24]} />
          </mesh>
        ))
      )}
      {NS_PIER_ZS.map((pz, idx) =>
        [-57.62, -55.38].map((px, si) => (
          <mesh
            key={`ns-pier-${idx}-${si}`}
            position={[px, SKYBRIDGE_Y / 2 - 0.1, pz]}
            material={mats.stuccoWhite}
            castShadow={castShad}
          >
            <boxGeometry args={[0.24, SKYBRIDGE_Y - 0.2, 0.24]} />
          </mesh>
        ))
      )}

      {/* 5. Courtyard Access Staircase (Walk from C9-C8 plaza straight onto 2nd-floor Skybridge) */}
      <group name="c-zone-skybridge-courtyard-stair">
        {/* Top stair landing joining skybridge gap */}
        <mesh
          position={[(st.minX + st.topX) / 2, SKYBRIDGE_Y - 0.11, stairCz]}
          material={MAT_BRIDGE_TILE}
          castShadow={castShad}
          receiveShadow={castShad}
        >
          <boxGeometry args={[st.topX - st.minX + 0.1, 0.22, stairW]} />
        </mesh>
        <CutoutParapetSpan
          x1={st.minX}
          x2={st.minX}
          z1={st.minZ}
          z2={st.maxZ}
          yBase={SKYBRIDGE_Y}
          mats={mats}
          castShad={castShad}
        />
        <CutoutParapetSpan
          x1={st.minX}
          x2={st.topX}
          z1={st.maxZ - 0.08}
          z2={st.maxZ - 0.08}
          yBase={SKYBRIDGE_Y}
          mats={mats}
          castShad={castShad}
        />

        {/* Concrete & Tiled Stair Steps descending East toward ground courtyard */}
        {Array.from({ length: stairSteps }).map((_, si) => {
          const sx = st.topX + (si + 0.5) * stepDx;
          const sy = SKYBRIDGE_Y - (si + 0.5) * stepDy;
          return (
            <mesh
              key={`c-st-${si}`}
              position={[sx, sy - 0.08, stairCz]}
              material={MAT_BRIDGE_TILE}
              castShadow={castShad}
              receiveShadow={castShad}
            >
              <boxGeometry args={[stepDx + 0.06, 0.18, stairW - 0.14]} />
            </mesh>
          );
        })}

        {/* Inclined stringer & terracotta-capped outer stair rail */}
        <mesh
          position={[(st.topX + st.bottomX) / 2, SKYBRIDGE_Y / 2 - 0.18, stairCz]}
          rotation={[0, 0, -rampAngle]}
          material={mats.stuccoWhite}
          castShadow={castShad}
        >
          <boxGeometry args={[rampLen, 0.2, stairW]} />
        </mesh>
        <mesh
          position={[(st.topX + st.bottomX) / 2, SKYBRIDGE_Y / 2 + 0.36, st.maxZ - 0.08]}
          rotation={[0, 0, -rampAngle]}
          material={mats.stuccoWhite}
          castShadow={castShad}
        >
          <boxGeometry args={[rampLen, 0.72, 0.14]} />
        </mesh>
        <mesh
          position={[(st.topX + st.bottomX) / 2, SKYBRIDGE_Y / 2 + 0.76, st.maxZ - 0.08]}
          rotation={[0, 0, -rampAngle]}
          material={MAT_COPING_TERRACOTTA}
          castShadow={castShad}
        >
          <boxGeometry args={[rampLen + 0.08, 0.1, 0.19]} />
        </mesh>
      </group>
    </group>
  );
}
