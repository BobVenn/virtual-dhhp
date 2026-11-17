import { MutableRefObject, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CAMPUS_NPCS,
  CampusNpcDef,
  NPC_RUNTIME_POSITIONS,
} from '../../data/npcs';
import { QualityPreset } from '../../types/campus';
import { isCampusSphereVisible } from '../../utils/campusCulling';

interface CampusNpcsProps {
  quality: QualityPreset;
  isFlying: boolean;
  playerPosRef: MutableRefObject<THREE.Vector3>;
  nearbyNpcId: string | null;
}

interface NpcSharedResources {
  legGeo: THREE.CapsuleGeometry;
  shoeGeo: THREE.BoxGeometry;
  torsoGeo: THREE.CapsuleGeometry;
  collarGeo: THREE.CylinderGeometry;
  badgeGeo: THREE.BoxGeometry;
  sashGeo: THREE.BoxGeometry;
  backpackGeo: THREE.BoxGeometry;
  armGeo: THREE.CapsuleGeometry;
  handGeo: THREE.SphereGeometry;
  neckGeo: THREE.CylinderGeometry;
  headGeo: THREE.SphereGeometry;
  eyeGeo: THREE.SphereGeometry;
  hairCapGeo: THREE.SphereGeometry;
  hairBackGeo: THREE.BoxGeometry;
  ringGeo: THREE.RingGeometry;
  markerGeo: THREE.OctahedronGeometry;
  shoeMat: THREE.MeshStandardMaterial;
  collarMat: THREE.MeshStandardMaterial;
  backpackMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
  badgeMat: THREE.MeshStandardMaterial;
  sashMat: THREE.MeshStandardMaterial;
  volunteerMarkerMat: THREE.MeshStandardMaterial;
  guardMarkerMat: THREE.MeshStandardMaterial;
  guardCapMat: THREE.MeshStandardMaterial;
}

function createSharedResources(): NpcSharedResources {
  return {
    legGeo: new THREE.CapsuleGeometry(0.085, 0.44, 4, 8),
    shoeGeo: new THREE.BoxGeometry(0.14, 0.1, 0.22),
    torsoGeo: new THREE.CapsuleGeometry(0.2, 0.34, 4, 10),
    collarGeo: new THREE.CylinderGeometry(0.115, 0.135, 0.08, 10),
    badgeGeo: new THREE.BoxGeometry(0.11, 0.08, 0.03),
    sashGeo: new THREE.BoxGeometry(0.08, 0.44, 0.34),
    backpackGeo: new THREE.BoxGeometry(0.28, 0.38, 0.14),
    armGeo: new THREE.CapsuleGeometry(0.064, 0.32, 4, 8),
    handGeo: new THREE.SphereGeometry(0.064, 8, 8),
    neckGeo: new THREE.CylinderGeometry(0.06, 0.07, 0.11, 8),
    headGeo: new THREE.SphereGeometry(0.17, 12, 10),
    eyeGeo: new THREE.SphereGeometry(0.02, 6, 6),
    hairCapGeo: new THREE.SphereGeometry(0.174, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairBackGeo: new THREE.BoxGeometry(0.23, 0.15, 0.07),
    ringGeo: new THREE.RingGeometry(0.55, 0.72, 20),
    markerGeo: new THREE.OctahedronGeometry(0.14, 0),
    shoeMat: new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.6 }),
    collarMat: new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 }),
    backpackMat: new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 }),
    eyeMat: new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3 }),
    badgeMat: new THREE.MeshStandardMaterial({
      color: '#facc15',
      roughness: 0.35,
      metalness: 0.25,
    }),
    sashMat: new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      roughness: 0.55,
    }),
    volunteerMarkerMat: new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.45,
      roughness: 0.3,
    }),
    guardMarkerMat: new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#ca8a04',
      emissiveIntensity: 0.5,
      roughness: 0.25,
    }),
    guardCapMat: new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.6,
      metalness: 0.12,
    }),
  };
}

interface LowPolyNpcActorProps {
  index: number;
  npc: CampusNpcDef;
  shared: NpcSharedResources;
  castShad: boolean;
  isFlying: boolean;
  isNearby: boolean;
  playerPosRef: MutableRefObject<THREE.Vector3>;
}

function LowPolyNpcActor({
  index,
  npc,
  shared,
  castShad,
  isFlying,
  isNearby,
  playerPosRef,
}: LowPolyNpcActorProps) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const markerRef = useRef<THREE.Mesh>(null);

  const mats = useMemo(
    () => ({
      shirt: new THREE.MeshStandardMaterial({ color: npc.shirtColor, roughness: 0.78 }),
      pants: new THREE.MeshStandardMaterial({ color: npc.pantsColor, roughness: 0.85 }),
      hair: new THREE.MeshStandardMaterial({ color: npc.hairColor, roughness: 0.86 }),
      skin: new THREE.MeshStandardMaterial({ color: npc.skinColor, roughness: 0.64 }),
    }),
    [npc.hairColor, npc.pantsColor, npc.shirtColor, npc.skinColor]
  );

  useEffect(() => {
    return () => {
      mats.shirt.dispose();
      mats.pants.dispose();
      mats.hair.dispose();
      mats.skin.dispose();
    };
  }, [mats]);

  // Precompute walking path metrics once
  const walkStateRef = useRef({
    progress: (index * 0.27) % 1,
    dir: index % 2 === 0 ? 1 : -1,
    pauseTimer: 0,
    yaw: npc.standYaw ?? 0,
    phase: index * 1.3,
    curX: npc.mode === 'stand' ? (npc.standPos?.[0] ?? 0) : (npc.waypoints?.[0]?.[0] ?? 0),
    curZ: npc.mode === 'stand' ? (npc.standPos?.[1] ?? 0) : (npc.waypoints?.[0]?.[1] ?? 0),
  });

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const st = walkStateRef.current;

    const px = playerPosRef.current.x;
    const pz = playerPosRef.current.z;
    const distToPlayer = Math.hypot(px - st.curX, pz - st.curZ);
    const playerEngaged = !isFlying && playerPosRef.current.y < 3.5 && distToPlayer < 2.85;

    let isWalkingNow = false;
    let targetYaw = npc.standYaw ?? 0;

    if (npc.mode === 'walk' && npc.waypoints && npc.waypoints.length >= 2) {
      const [ax, az] = npc.waypoints[0];
      const [bx, bz] = npc.waypoints[1];
      const segLen = Math.max(0.5, Math.hypot(bx - ax, bz - az));
      const speed = npc.speed ?? 1.5;

      if (playerEngaged) {
        // Pause politely & face the player when nearby
        targetYaw = Math.atan2(px - st.curX, pz - st.curZ);
      } else if (st.pauseTimer > 0) {
        st.pauseTimer -= dt;
        const moveDx = (bx - ax) * st.dir;
        const moveDz = (bz - az) * st.dir;
        targetYaw = Math.atan2(moveDx, moveDz);
      } else {
        isWalkingNow = true;
        st.progress += (speed / segLen) * dt * st.dir;
        if (st.progress >= 1) {
          st.progress = 1;
          st.dir = -1;
          st.pauseTimer = 0.65;
        } else if (st.progress <= 0) {
          st.progress = 0;
          st.dir = 1;
          st.pauseTimer = 0.65;
        }
        st.curX = ax + (bx - ax) * st.progress;
        st.curZ = az + (bz - az) * st.progress;
        targetYaw = Math.atan2((bx - ax) * st.dir, (bz - az) * st.dir);
      }
    } else if (playerEngaged) {
      targetYaw = Math.atan2(px - st.curX, pz - st.curZ);
    }

    // Smooth yaw turn
    let yawDiff = targetYaw - st.yaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    st.yaw += yawDiff * (1 - Math.exp(-9 * dt));

    // Update shared runtime coordinate table for proximity check
    if (NPC_RUNTIME_POSITIONS[index]) {
      NPC_RUNTIME_POSITIONS[index].x = st.curX;
      NPC_RUNTIME_POSITIONS[index].z = st.curZ;
    }

    const visible =
      isNearby || isCampusSphereVisible(st.curX, 1.1, st.curZ, 1.35, 16);

    if (rootRef.current) {
      rootRef.current.position.set(st.curX, 0, st.curZ);
      rootRef.current.visible = visible;
    }

    // Skip expensive limb/bob/marker animation when occluded, outside frustum, or faraway
    if (!visible || distToPlayer > 55) {
      if (visible && bodyRef.current) {
        bodyRef.current.rotation.y = st.yaw;
      }
      return;
    }

    if (bodyRef.current) {
      bodyRef.current.rotation.y = st.yaw;
      if (isWalkingNow) {
        st.phase += dt * 7.8;
        bodyRef.current.position.y = Math.abs(Math.cos(st.phase)) * 0.035;
      } else {
        bodyRef.current.position.y = THREE.MathUtils.damp(bodyRef.current.position.y, 0, 12, dt);
      }
    }

    const swing = isWalkingNow ? Math.sin(st.phase) * 0.48 : 0;
    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.damp(leftLegRef.current.rotation.x, swing, 14, dt);
      rightLegRef.current.rotation.x = THREE.MathUtils.damp(rightLegRef.current.rotation.x, -swing, 14, dt);
    }
    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.damp(leftArmRef.current.rotation.x, -swing * 0.8, 14, dt);
      rightArmRef.current.rotation.x = THREE.MathUtils.damp(rightArmRef.current.rotation.x, swing * 0.8, 14, dt);
    }

    if (markerRef.current) {
      const t = clock.getElapsedTime() + index;
      markerRef.current.position.y = 2.16 + Math.sin(t * 2.4) * 0.08;
      markerRef.current.rotation.y = t * 1.4;
    }
  });

  const initialPos: [number, number, number] =
    npc.mode === 'stand'
      ? [npc.standPos?.[0] ?? 0, 0, npc.standPos?.[1] ?? 0]
      : [npc.waypoints?.[0]?.[0] ?? 0, 0, npc.waypoints?.[0]?.[1] ?? 0];

  return (
    <group ref={rootRef} position={initialPos} userData={{ noCastShadow: !castShad }}>
      {/* Volunteer or nearby subtle ground highlight ring */}
      {(npc.isVolunteer || isNearby) && (
        <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={shared.ringGeo}>
          <meshBasicMaterial
            color={isNearby ? '#f59e0b' : npc.isGuard ? '#facc15' : '#38bdf8'}
            transparent
            opacity={isNearby ? 0.9 : 0.45}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Volunteer / Guard floating diamond icon above head */}
      {npc.isVolunteer && (
        <mesh
          ref={markerRef}
          position={[0, 2.16, 0]}
          geometry={shared.markerGeo}
          material={npc.isGuard ? shared.guardMarkerMat : shared.volunteerMarkerMat}
        />
      )}

      <group ref={bodyRef} rotation={[0, npc.standYaw ?? 0, 0]}>
        {/* Left Leg */}
        <group ref={leftLegRef} position={[-0.125, 0.72, 0]}>
          <mesh position={[0, -0.32, 0]} geometry={shared.legGeo} material={mats.pants} castShadow={castShad} />
          <mesh position={[0, -0.66, 0.04]} geometry={shared.shoeGeo} material={shared.shoeMat} />
        </group>

        {/* Right Leg */}
        <group ref={rightLegRef} position={[0.125, 0.72, 0]}>
          <mesh position={[0, -0.32, 0]} geometry={shared.legGeo} material={mats.pants} castShadow={castShad} />
          <mesh position={[0, -0.66, 0.04]} geometry={shared.shoeGeo} material={shared.shoeMat} />
        </group>

        {/* Torso */}
        <mesh
          position={[0, 1.06, 0]}
          scale={[1.15, 1.0, 0.72]}
          geometry={shared.torsoGeo}
          material={mats.shirt}
          castShadow={castShad}
        />
        <mesh position={[0, 1.37, 0.02]} geometry={shared.collarGeo} material={shared.collarMat} />

        {/* Volunteer yellow badge & sash (or Guard chest insignia without student sash) */}
        {npc.isVolunteer && (
          <>
            <mesh position={[0.09, 1.15, 0.16]} geometry={shared.badgeGeo} material={shared.badgeMat} />
            {!npc.isGuard && (
              <mesh
                position={[-0.08, 1.08, 0]}
                rotation={[0, 0, -0.36]}
                geometry={shared.sashGeo}
                material={shared.sashMat}
              />
            )}
          </>
        )}

        {/* Backpack for regular students */}
        {!npc.isVolunteer && (
          <mesh
            position={[0, 1.08, -0.19]}
            geometry={shared.backpackGeo}
            material={shared.backpackMat}
            castShadow={castShad}
          />
        )}

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.29, 1.29, 0]}>
          <mesh position={[0, -0.21, 0]} geometry={shared.armGeo} material={mats.shirt} castShadow={castShad} />
          <mesh position={[0, -0.44, 0]} geometry={shared.handGeo} material={mats.skin} />
        </group>

        {/* Right Arm */}
        <group ref={rightArmRef} position={[0.29, 1.29, 0]}>
          <mesh position={[0, -0.21, 0]} geometry={shared.armGeo} material={mats.shirt} castShadow={castShad} />
          <mesh position={[0, -0.44, 0]} geometry={shared.handGeo} material={mats.skin} />
        </group>

        {/* Neck & Head */}
        <mesh position={[0, 1.43, 0]} geometry={shared.neckGeo} material={mats.skin} />
        <group position={[0, 1.61, 0]}>
          <mesh geometry={shared.headGeo} material={mats.skin} castShadow={castShad} />
          <mesh position={[-0.06, 0.01, 0.15]} geometry={shared.eyeGeo} material={shared.eyeMat} />
          <mesh position={[0.06, 0.01, 0.15]} geometry={shared.eyeGeo} material={shared.eyeMat} />
          <mesh
            position={[0, 0.05, -0.02]}
            scale={[1.04, 0.94, 1.06]}
            geometry={shared.hairCapGeo}
            material={mats.hair}
          />
          <mesh position={[0, 0.01, -0.14]} geometry={shared.hairBackGeo} material={mats.hair} />
          {npc.isGuard && (
            <group position={[0, 0.14, 0.02]}>
              <mesh scale={[1.06, 0.45, 1.08]} geometry={shared.headGeo} material={shared.guardCapMat} />
              <mesh position={[0, -0.02, 0.16]} scale={[1.6, 0.35, 0.7]} geometry={shared.badgeGeo} material={shared.guardCapMat} />
              <mesh position={[0, 0.02, 0.17]} scale={[0.5, 0.5, 0.5]} geometry={shared.badgeGeo} material={shared.badgeMat} />
            </group>
          )}
        </group>
      </group>
    </group>
  );
}

export function CampusNpcs({
  quality,
  isFlying,
  playerPosRef,
  nearbyNpcId,
}: CampusNpcsProps) {
  const shared = useMemo(() => createSharedResources(), []);
  const castShad = quality !== 'low';

  useEffect(() => {
    return () => {
      shared.legGeo.dispose();
      shared.shoeGeo.dispose();
      shared.torsoGeo.dispose();
      shared.collarGeo.dispose();
      shared.badgeGeo.dispose();
      shared.sashGeo.dispose();
      shared.backpackGeo.dispose();
      shared.armGeo.dispose();
      shared.handGeo.dispose();
      shared.neckGeo.dispose();
      shared.headGeo.dispose();
      shared.eyeGeo.dispose();
      shared.hairCapGeo.dispose();
      shared.hairBackGeo.dispose();
      shared.ringGeo.dispose();
      shared.markerGeo.dispose();
      shared.shoeMat.dispose();
      shared.collarMat.dispose();
      shared.backpackMat.dispose();
      shared.eyeMat.dispose();
      shared.badgeMat.dispose();
      shared.sashMat.dispose();
      shared.volunteerMarkerMat.dispose();
      shared.guardMarkerMat.dispose();
      shared.guardCapMat.dispose();
    };
  }, [shared]);

  return (
    <group name="campus-student-npcs">
      {CAMPUS_NPCS.map((npc, idx) => (
        <LowPolyNpcActor
          key={npc.id}
          index={idx}
          npc={npc}
          shared={shared}
          castShad={castShad}
          isFlying={isFlying}
          isNearby={nearbyNpcId === npc.id}
          playerPosRef={playerPosRef}
        />
      ))}
    </group>
  );
}
