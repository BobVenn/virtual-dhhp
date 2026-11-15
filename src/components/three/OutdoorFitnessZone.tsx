import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  OUTDOOR_FITNESS_STATIONS,
  OutdoorFitnessStationDef,
  WORKOUT_RUNTIME,
} from '../../data/fitnessEquipment';
import { CampusMaterialPalette } from '../../utils/materials';
import { getSignTexture } from '../../utils/textures';

interface OutdoorFitnessZoneProps {
  mats: CampusMaterialPalette;
  lod: 'low' | 'medium' | 'high';
  castShad: boolean;
}

interface FitnessMaterials {
  yellowSteel: THREE.MeshStandardMaterial;
  blueSteel: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  darkRubber: THREE.MeshStandardMaterial;
  padMat: THREE.MeshStandardMaterial;
  padBorder: THREE.MeshStandardMaterial;
}

function AirWalkerModel({
  station,
  fMats,
  castShad,
}: {
  station: OutdoorFitnessStationDef;
  fMats: FitnessMaterials;
  castShad: boolean;
}) {
  const leftSwingRef = useRef<THREE.Group>(null);
  const rightSwingRef = useRef<THREE.Group>(null);

  useFrame((_, dt) => {
    if (!leftSwingRef.current || !rightSwingRef.current) return;
    const isLocal = WORKOUT_RUNTIME.activeId === station.id;
    const isRemote = !isLocal && WORKOUT_RUNTIME.remoteActiveIds.has(station.id);
    const phase = isLocal ? WORKOUT_RUNTIME.phase : performance.now() * 0.0044;
    const isActive = isLocal || isRemote;
    const targetL = isActive ? Math.sin(phase) * 0.44 : 0;
    const targetR = isActive ? -Math.sin(phase) * 0.44 : 0;
    leftSwingRef.current.rotation.x = THREE.MathUtils.damp(
      leftSwingRef.current.rotation.x,
      targetL,
      14,
      dt
    );
    rightSwingRef.current.rotation.x = THREE.MathUtils.damp(
      rightSwingRef.current.rotation.x,
      targetR,
      14,
      dt
    );
  });

  return (
    <group position={[station.x, 0, station.z]} rotation={[0, station.rotationY, 0]}>
      {/* Anchored Floor Base Plate & Sleds */}
      <mesh position={[0, 0.08, 0]} material={fMats.blueSteel} castShadow={castShad} receiveShadow={castShad}>
        <boxGeometry args={[1.06, 0.04, 1.18]} />
      </mesh>
      {[-0.4, 0.4].map((sx, idx) => (
        <group key={`aw-post-${idx}`} position={[sx, 0.08, 0.16]}>
          {/* Main Curved Arch Upright */}
          <mesh position={[0, 0.72, 0]} material={fMats.yellowSteel} castShadow={castShad}>
            <cylinderGeometry args={[0.048, 0.056, 1.44, 10]} />
          </mesh>
          {/* Rear Diagonal Stabilizer Strut */}
          <mesh
            position={[0, 0.42, -0.3]}
            rotation={[0.56, 0, 0]}
            material={fMats.yellowSteel}
            castShadow={castShad}
          >
            <cylinderGeometry args={[0.036, 0.04, 0.96, 8]} />
          </mesh>
          {/* Pivot Bearing Cap */}
          <mesh position={[0, 1.44, 0]} rotation={[0, 0, Math.PI / 2]} material={fMats.blueSteel}>
            <cylinderGeometry args={[0.075, 0.075, 0.12, 12]} />
          </mesh>
        </group>
      ))}

      {/* Top Crossbar + Small Info Header */}
      <mesh
        position={[0, 1.52, 0.16]}
        rotation={[0, 0, Math.PI / 2]}
        material={fMats.blueSteel}
        castShadow={castShad}
      >
        <cylinderGeometry args={[0.045, 0.045, 0.96, 10]} />
      </mesh>
      <mesh position={[0, 1.68, 0.16]} material={fMats.yellowSteel} castShadow={castShad}>
        <boxGeometry args={[0.48, 0.18, 0.05]} />
      </mesh>

      {/* Left & Right Swinging Pendulums (Foot Pedals + Linked Hand Grips) */}
      {[
        { ref: leftSwingRef, side: -0.24, gripSide: -0.3 },
        { ref: rightSwingRef, side: 0.24, gripSide: 0.3 },
      ].map((arm, idx) => (
        <group
          key={`aw-swing-${idx}`}
          ref={arm.ref}
          position={[arm.side, 1.44, 0.16]}
        >
          {/* Chrome Lower Pedal Arm */}
          <mesh position={[0, -0.62, -0.06]} rotation={[0.1, 0, 0]} material={fMats.chrome} castShadow={castShad}>
            <cylinderGeometry args={[0.026, 0.026, 1.24, 8]} />
          </mesh>
          {/* Non-slip Footplate */}
          <mesh position={[0, -1.22, -0.14]} material={fMats.darkRubber} castShadow={castShad}>
            <boxGeometry args={[0.17, 0.045, 0.34]} />
          </mesh>
          {/* Upper Linked Handle Bar */}
          <mesh
            position={[arm.gripSide - arm.side, -0.16, 0.14]}
            rotation={[-0.78, 0, 0]}
            material={fMats.blueSteel}
            castShadow={castShad}
          >
            <cylinderGeometry args={[0.024, 0.024, 0.44, 8]} />
          </mesh>
          {/* Foam Hand Grip */}
          <mesh
            position={[arm.gripSide - arm.side, -0.28, 0.25]}
            rotation={[0, 0, Math.PI / 2]}
            material={fMats.darkRubber}
          >
            <cylinderGeometry args={[0.032, 0.032, 0.16, 8]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ExerciseBikeModel({
  station,
  fMats,
  castShad,
}: {
  station: OutdoorFitnessStationDef;
  fMats: FitnessMaterials;
  castShad: boolean;
}) {
  const crankRef = useRef<THREE.Group>(null);
  const leftPedalRef = useRef<THREE.Mesh>(null);
  const rightPedalRef = useRef<THREE.Mesh>(null);
  const flywheelRef = useRef<THREE.Mesh>(null);

  useFrame((_, dt) => {
    const isLocal = WORKOUT_RUNTIME.activeId === station.id;
    const isRemote = !isLocal && WORKOUT_RUNTIME.remoteActiveIds.has(station.id);
    const isActive = isLocal || isRemote;
    const phase = isLocal ? WORKOUT_RUNTIME.phase : performance.now() * 0.0052;
    if (!crankRef.current || !leftPedalRef.current || !rightPedalRef.current) return;

    if (isActive) {
      crankRef.current.rotation.x = -phase;
      leftPedalRef.current.rotation.x = phase;
      rightPedalRef.current.rotation.x = phase;
      if (flywheelRef.current) {
        flywheelRef.current.rotation.z -= dt * 9.5;
      }
    } else {
      crankRef.current.rotation.x = THREE.MathUtils.damp(crankRef.current.rotation.x, 0, 8, dt);
      leftPedalRef.current.rotation.x = THREE.MathUtils.damp(leftPedalRef.current.rotation.x, 0, 8, dt);
      rightPedalRef.current.rotation.x = THREE.MathUtils.damp(rightPedalRef.current.rotation.x, 0, 8, dt);
    }
  });

  return (
    <group position={[station.x, 0, station.z]} rotation={[0, station.rotationY, 0]}>
      {/* Base Anchor Sleds */}
      <mesh position={[0, 0.08, 0.04]} material={fMats.blueSteel} castShadow={castShad} receiveShadow={castShad}>
        <boxGeometry args={[0.54, 0.04, 1.18]} />
      </mesh>

      {/* Main Diagonal Yellow Frame Tube */}
      <mesh position={[0, 0.5, -0.02]} rotation={[0.45, 0, 0]} material={fMats.yellowSteel} castShadow={castShad}>
        <cylinderGeometry args={[0.05, 0.058, 0.96, 10]} />
      </mesh>
      {/* Front Stem Tube */}
      <mesh position={[0, 0.62, 0.28]} rotation={[-0.22, 0, 0]} material={fMats.yellowSteel} castShadow={castShad}>
        <cylinderGeometry args={[0.044, 0.052, 0.96, 10]} />
      </mesh>

      {/* Flywheel Shroud & Spinning Flywheel */}
      <mesh
        ref={flywheelRef}
        position={[0, 0.36, 0.16]}
        rotation={[0, 0, Math.PI / 2]}
        material={fMats.blueSteel}
        castShadow={castShad}
      >
        <cylinderGeometry args={[0.21, 0.21, 0.09, 16]} />
      </mesh>

      {/* Saddle Seatpost & Ergonomic Dark Seat */}
      <mesh position={[0, 0.72, -0.22]} material={fMats.chrome} castShadow={castShad}>
        <cylinderGeometry args={[0.032, 0.036, 0.34, 8]} />
      </mesh>
      <mesh position={[0, 0.88, -0.22]} material={fMats.darkRubber} castShadow={castShad}>
        <boxGeometry args={[0.24, 0.07, 0.28]} />
      </mesh>

      {/* Front Handlebar Assembly & Console Pod */}
      <mesh
        position={[0, 1.06, 0.36]}
        rotation={[0, 0, Math.PI / 2]}
        material={fMats.chrome}
        castShadow={castShad}
      >
        <cylinderGeometry args={[0.024, 0.024, 0.54, 8]} />
      </mesh>
      {[-0.24, 0.24].map((hx, idx) => (
        <mesh
          key={`bk-grip-${idx}`}
          position={[hx, 1.08, 0.3]}
          rotation={[0.9, 0, 0]}
          material={fMats.darkRubber}
        >
          <cylinderGeometry args={[0.028, 0.028, 0.18, 8]} />
        </mesh>
      ))}
      <mesh position={[0, 1.12, 0.38]} rotation={[-0.45, 0, 0]} material={fMats.blueSteel} castShadow={castShad}>
        <boxGeometry args={[0.18, 0.04, 0.14]} />
      </mesh>

      {/* Rotating Crank Spindle + Pedals */}
      <group ref={crankRef} position={[0, 0.36, 0.16]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={fMats.chrome}>
          <cylinderGeometry args={[0.024, 0.024, 0.36, 8]} />
        </mesh>
        {/* Left Crank & Pedal */}
        <mesh position={[-0.17, 0.08, 0]} material={fMats.chrome}>
          <boxGeometry args={[0.03, 0.19, 0.035]} />
        </mesh>
        <mesh ref={leftPedalRef} position={[-0.22, 0.16, 0]} material={fMats.darkRubber}>
          <boxGeometry args={[0.12, 0.035, 0.16]} />
        </mesh>
        {/* Right Crank & Pedal */}
        <mesh position={[0.17, -0.08, 0]} material={fMats.chrome}>
          <boxGeometry args={[0.03, 0.19, 0.035]} />
        </mesh>
        <mesh ref={rightPedalRef} position={[0.22, -0.16, 0]} material={fMats.darkRubber}>
          <boxGeometry args={[0.12, 0.035, 0.16]} />
        </mesh>
      </group>
    </group>
  );
}

function WaistTwisterModel({
  station,
  fMats,
  castShad,
}: {
  station: OutdoorFitnessStationDef;
  fMats: FitnessMaterials;
  castShad: boolean;
}) {
  const discRefs = useRef<(THREE.Group | null)[]>([null, null, null]);
  const slotIds = useMemo(
    () => [station.id, `${station.id}-2`, `${station.id}-3`],
    [station.id]
  );

  useFrame((_, dt) => {
    const remotePhase = performance.now() * 0.0044;
    for (let i = 0; i < 3; i++) {
      const disc = discRefs.current[i];
      if (!disc) continue;
      const slotId = slotIds[i];
      const isLocal = WORKOUT_RUNTIME.activeId === slotId;
      const isRemote = !isLocal && WORKOUT_RUNTIME.remoteActiveIds.has(slotId);
      const targetRot = isLocal
        ? Math.sin(WORKOUT_RUNTIME.phase) * 0.72
        : isRemote
        ? Math.sin(remotePhase) * 0.72
        : 0;
      disc.rotation.y = THREE.MathUtils.damp(disc.rotation.y, targetRot, 14, dt);
    }
  });

  const angles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];

  return (
    <group position={[station.x, 0, station.z]} rotation={[0, station.rotationY, 0]}>
      {/* Central Heavy Anchor Base */}
      <mesh position={[0, 0.08, 0]} material={fMats.blueSteel} castShadow={castShad} receiveShadow={castShad}>
        <cylinderGeometry args={[0.36, 0.42, 0.05, 14]} />
      </mesh>

      {/* Main Central Yellow Column */}
      <mesh position={[0, 0.72, 0]} material={fMats.yellowSteel} castShadow={castShad}>
        <cylinderGeometry args={[0.085, 0.1, 1.32, 12]} />
      </mesh>
      {/* Top Crown Instructional Cap */}
      <mesh position={[0, 1.4, 0]} material={fMats.blueSteel} castShadow={castShad}>
        <cylinderGeometry args={[0.15, 0.12, 0.12, 12]} />
      </mesh>

      {/* 3 Radial Twister Stations */}
      {angles.map((ang, idx) => (
        <group key={`wt-arm-${idx}`} rotation={[0, ang, 0]}>
          {/* Outrigger Floor Beam */}
          <mesh position={[0, 0.09, 0.38]} material={fMats.yellowSteel} castShadow={castShad}>
            <boxGeometry args={[0.12, 0.05, 0.72]} />
          </mesh>
          {/* Rotating Turntable Disc (All 3 stations spin independently for local or remote players) */}
          <group
            ref={(el) => {
              discRefs.current[idx] = el;
            }}
            position={[0, 0.135, 0.72]}
          >
            <mesh material={fMats.blueSteel} castShadow={castShad} receiveShadow={castShad}>
              <cylinderGeometry args={[0.25, 0.25, 0.05, 16]} />
            </mesh>
            {/* Non-slip Yellow Foot Pad Markers so rotation is visually crisp */}
            {[-0.08, 0.08].map((fx, fi) => (
              <mesh key={`fp-${fi}`} position={[fx, 0.028, 0]} material={fMats.yellowSteel}>
                <boxGeometry args={[0.09, 0.012, 0.24]} />
              </mesh>
            ))}
          </group>

          {/* Chest-height Grab Ring Arm */}
          <mesh position={[0, 1.04, 0.2]} material={fMats.yellowSteel} castShadow={castShad}>
            <boxGeometry args={[0.06, 0.05, 0.36]} />
          </mesh>
          <mesh
            position={[0, 1.04, 0.4]}
            rotation={[Math.PI / 2, 0, 0]}
            material={fMats.chrome}
            castShadow={castShad}
          >
            <torusGeometry args={[0.16, 0.02, 8, 18]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ChestPressModel({
  station,
  fMats,
  castShad,
}: {
  station: OutdoorFitnessStationDef;
  fMats: FitnessMaterials;
  castShad: boolean;
}) {
  const pressArmRef = useRef<THREE.Group>(null);

  useFrame((_, dt) => {
    if (!pressArmRef.current) return;
    const isLocal = WORKOUT_RUNTIME.activeId === station.id;
    const isRemote = !isLocal && WORKOUT_RUNTIME.remoteActiveIds.has(station.id);
    const isActive = isLocal || isRemote;
    const phase = isLocal ? WORKOUT_RUNTIME.phase : performance.now() * 0.0044;
    const push = isActive ? (Math.sin(phase) + 1) * 0.5 : 0;
    const targetRot = -0.1 + push * 0.34;
    pressArmRef.current.rotation.x = THREE.MathUtils.damp(
      pressArmRef.current.rotation.x,
      targetRot,
      14,
      dt
    );
  });

  return (
    <group position={[station.x, 0, station.z]} rotation={[0, station.rotationY, 0]}>
      {/* Ground Base Sled */}
      <mesh position={[0, 0.08, -0.05]} material={fMats.blueSteel} castShadow={castShad} receiveShadow={castShad}>
        <boxGeometry args={[0.64, 0.04, 1.18]} />
      </mesh>

      {/* Main Rear Upright Post */}
      <mesh position={[0, 0.88, -0.32]} material={fMats.yellowSteel} castShadow={castShad}>
        <cylinderGeometry args={[0.055, 0.065, 1.62, 10]} />
      </mesh>
      {/* Top Overhead Arm Bracket */}
      <mesh position={[0, 1.64, -0.22]} material={fMats.blueSteel} castShadow={castShad}>
        <boxGeometry args={[0.24, 0.1, 0.32]} />
      </mesh>

      {/* Seat Support & Padded Dark Seat + Backrest */}
      <mesh position={[0, 0.3, 0.14]} material={fMats.yellowSteel} castShadow={castShad}>
        <cylinderGeometry args={[0.042, 0.048, 0.44, 8]} />
      </mesh>
      <mesh position={[0, 0.52, 0.16]} material={fMats.darkRubber} castShadow={castShad}>
        <boxGeometry args={[0.42, 0.07, 0.38]} />
      </mesh>
      <mesh position={[0, 0.86, -0.08]} rotation={[-0.12, 0, 0]} material={fMats.darkRubber} castShadow={castShad}>
        <boxGeometry args={[0.38, 0.46, 0.07]} />
      </mesh>
      {/* Front Footrest Bar */}
      <mesh
        position={[0, 0.22, 0.46]}
        rotation={[0, 0, Math.PI / 2]}
        material={fMats.chrome}
      >
        <cylinderGeometry args={[0.022, 0.022, 0.44, 8]} />
      </mesh>

      {/* Articulated Overhead Dual Press Arm */}
      <group ref={pressArmRef} position={[0, 1.62, -0.14]}>
        <mesh position={[0, -0.02, 0.28]} material={fMats.yellowSteel} castShadow={castShad}>
          <boxGeometry args={[0.56, 0.05, 0.52]} />
        </mesh>
        {[-0.28, 0.28].map((hx, idx) => (
          <group key={`cp-h-${idx}`} position={[hx, 0, 0.52]}>
            <mesh position={[0, -0.32, 0]} material={fMats.chrome} castShadow={castShad}>
              <cylinderGeometry args={[0.022, 0.022, 0.64, 8]} />
            </mesh>
            <mesh position={[0, -0.58, 0.05]} rotation={[0.35, 0, 0]} material={fMats.darkRubber}>
              <cylinderGeometry args={[0.03, 0.03, 0.18, 8]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

export function OutdoorFitnessZone({
  mats,
  lod,
  castShad,
}: OutdoorFitnessZoneProps) {
  const fMats = useMemo<FitnessMaterials>(
    () => ({
      yellowSteel: new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        roughness: 0.34,
        metalness: 0.44,
      }),
      blueSteel: new THREE.MeshStandardMaterial({
        color: '#1d4ed8',
        roughness: 0.36,
        metalness: 0.46,
      }),
      chrome: new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        roughness: 0.18,
        metalness: 0.88,
      }),
      darkRubber: new THREE.MeshStandardMaterial({
        color: '#1e293b',
        roughness: 0.86,
        metalness: 0.05,
      }),
      padMat: new THREE.MeshStandardMaterial({
        color: '#2d5a47',
        roughness: 0.88,
        metalness: 0.04,
      }),
      padBorder: new THREE.MeshStandardMaterial({
        color: '#d97706',
        roughness: 0.6,
        metalness: 0.15,
      }),
    }),
    []
  );

  const signTex = useMemo(
    () =>
      getSignTexture(
        'KHU THỂ DỤC NGOÀI TRỜI',
        '#1d4ed8',
        '#fef08a',
        'BẤM [E] ĐỂ TẬP LUYỆN'
      ),
    []
  );

  useEffect(() => {
    return () => {
      fMats.yellowSteel.dispose();
      fMats.blueSteel.dispose();
      fMats.chrome.dispose();
      fMats.darkRubber.dispose();
      fMats.padMat.dispose();
      fMats.padBorder.dispose();
    };
  }, [fMats]);

  return (
    <group name="outdoor-fitness-zone-b8">
      {/* Grounded Beveled Rubberized Fitness Safety Pads on the White Courtyard */}
      {/* Cluster 1 Pad (Air Walker & Exercise Bike) */}
      <group position={[-8.05, 0, 53.7]} rotation={[0, 0.24, 0]}>
        <mesh position={[0, 0.042, 0]} material={fMats.padBorder} receiveShadow={castShad}>
          <boxGeometry args={[3.1, 0.024, 6.9]} />
        </mesh>
        <mesh position={[0, 0.048, 0]} material={fMats.padMat} receiveShadow={castShad}>
          <boxGeometry args={[2.92, 0.024, 6.72]} />
        </mesh>
      </group>

      {/* Cluster 2 Pad (Triple Waist Twister & Chest Press) */}
      <group position={[5.0, 0, 56.1]}>
        <mesh position={[0, 0.042, 0]} material={fMats.padBorder} receiveShadow={castShad}>
          <boxGeometry args={[8.4, 0.024, 3.3]} />
        </mesh>
        <mesh position={[0, 0.048, 0]} material={fMats.padMat} receiveShadow={castShad}>
          <boxGeometry args={[8.22, 0.024, 3.12]} />
        </mesh>
      </group>

      {/* Park Fitness Signpost */}
      {lod !== 'low' && (
        <group position={[-5.4, 0, 57.6]}>
          <mesh position={[0, 0.55, 0]} material={mats.metalDark} castShadow={castShad}>
            <cylinderGeometry args={[0.04, 0.045, 1.1, 8]} />
          </mesh>
          <mesh position={[0, 1.08, 0]} material={fMats.blueSteel} castShadow={castShad}>
            <boxGeometry args={[1.38, 0.42, 0.06]} />
          </mesh>
          <mesh position={[0, 1.08, 0.035]}>
            <planeGeometry args={[1.3, 0.36]} />
            <meshStandardMaterial map={signTex} roughness={0.45} />
          </mesh>
          <mesh position={[0, 1.08, -0.035]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[1.3, 0.36]} />
            <meshStandardMaterial map={signTex} roughness={0.45} />
          </mesh>
        </group>
      )}

      {/* 4 Interactive Outdoor Fitness Equipment Units */}
      {OUTDOOR_FITNESS_STATIONS.map((station) => {
        if (station.exerciseType === 'air_walker') {
          return (
            <AirWalkerModel
              key={station.id}
              station={station}
              fMats={fMats}
              castShad={castShad}
            />
          );
        }
        if (station.exerciseType === 'exercise_bike') {
          return (
            <ExerciseBikeModel
              key={station.id}
              station={station}
              fMats={fMats}
              castShad={castShad}
            />
          );
        }
        if (station.exerciseType === 'waist_twister') {
          return (
            <WaistTwisterModel
              key={station.id}
              station={station}
              fMats={fMats}
              castShad={castShad}
            />
          );
        }
        return (
          <ChestPressModel
            key={station.id}
            station={station}
            fMats={fMats}
            castShad={castShad}
          />
        );
      })}
    </group>
  );
}
