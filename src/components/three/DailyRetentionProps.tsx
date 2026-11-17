import { MutableRefObject, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CHECKIN_SPOTS,
  TREASURE_PICKUP_RADIUS,
} from '../../data/dailyRetention';
import { DailyTreasureSpot } from '../../types/campus';

interface DailyRetentionPropsProps {
  treasures: DailyTreasureSpot[];
  collectedTreasureIds: string[];
  nearbyCheckinSpotId: string | null;
  isFlying: boolean;
  playerPosRef: MutableRefObject<THREE.Vector3>;
  onCollectTreasure: (spot: DailyTreasureSpot) => void;
  onNearbyCheckinSpotChange?: (spotId: string | null) => void;
}

const NO_SHADOW_DATA = { noShadow: true };

export function DailyRetentionProps({
  treasures,
  collectedTreasureIds,
  nearbyCheckinSpotId,
  isFlying,
  playerPosRef,
  onCollectTreasure,
  onNearbyCheckinSpotChange,
}: DailyRetentionPropsProps) {
  const tokenRefs = useRef<Array<THREE.Mesh | null>>([]);
  const tokenRingRefs = useRef<Array<THREE.Mesh | null>>([]);
  const checkinRingRefs = useRef<Array<THREE.Mesh | null>>([]);
  const checkinBadgeRefs = useRef<Array<THREE.Mesh | null>>([]);

  const checkAccumRef = useRef(0);
  const lastCheckinIdRef = useRef<string | null>(null);
  const pickedLocalRef = useRef<Set<string>>(new Set());

  const collectedSet = useMemo(() => {
    const s = new Set(collectedTreasureIds);
    // Prune local optimistic guard when date changes or list resets
    for (const id of Array.from(pickedLocalRef.current)) {
      if (!treasures.some((t) => t.id === id)) {
        pickedLocalRef.current.delete(id);
      }
    }
    return s;
  }, [collectedTreasureIds, treasures]);

  const shared = useMemo(
    () => ({
      tokenGeo: new THREE.OctahedronGeometry(0.42, 0),
      tokenCoreGeo: new THREE.OctahedronGeometry(0.24, 0),
      tokenMat: new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#f59e0b',
        emissiveIntensity: 0.72,
        roughness: 0.22,
        metalness: 0.65,
      }),
      tokenCoreMat: new THREE.MeshBasicMaterial({
        color: '#fef08a',
      }),
      tokenRingGeo: new THREE.RingGeometry(0.55, 0.88, 24),
      tokenRingMat: new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      checkinRingGeo: new THREE.RingGeometry(1.15, 1.48, 28),
      checkinBadgeGeo: new THREE.OctahedronGeometry(0.22, 0),
    }),
    []
  );

  useEffect(() => {
    return () => {
      shared.tokenGeo.dispose();
      shared.tokenCoreGeo.dispose();
      shared.tokenMat.dispose();
      shared.tokenCoreMat.dispose();
      shared.tokenRingGeo.dispose();
      shared.tokenRingMat.dispose();
      shared.checkinRingGeo.dispose();
      shared.checkinBadgeGeo.dispose();
    };
  }, [shared]);

  useFrame(({ clock }, rawDelta) => {
    const t = clock.getElapsedTime();

    for (let i = 0; i < treasures.length; i++) {
      const token = tokenRefs.current[i];
      if (token) {
        token.rotation.y = t * 1.9 + i * 0.9;
        token.position.y = 1.15 + Math.sin(t * 2.8 + i) * 0.16;
      }
      const ring = tokenRingRefs.current[i];
      if (ring) {
        const s = 1 + Math.sin(t * 3.2 + i) * 0.14;
        ring.scale.set(s, s, 1);
      }
    }

    for (let i = 0; i < CHECKIN_SPOTS.length; i++) {
      const ring = checkinRingRefs.current[i];
      if (ring) {
        const s = 1 + Math.sin(t * 2.2 + i * 1.1) * 0.06;
        ring.scale.set(s, s, 1);
      }
      const badge = checkinBadgeRefs.current[i];
      if (badge) {
        badge.rotation.y = t * 1.3 + i;
        badge.position.y = 1.9 + Math.sin(t * 2.1 + i) * 0.1;
      }
    }

    checkAccumRef.current += rawDelta;
    if (checkAccumRef.current < 0.12) return;
    checkAccumRef.current = 0;

    const px = playerPosRef.current.x;
    const py = playerPosRef.current.y;
    const pz = playerPosRef.current.z;

    if (!isFlying) {
      const pickupSq = TREASURE_PICKUP_RADIUS * TREASURE_PICKUP_RADIUS;
      for (let i = 0; i < treasures.length; i++) {
        const spot = treasures[i];
        if (collectedSet.has(spot.id) || pickedLocalRef.current.has(spot.id)) {
          continue;
        }
        if (Math.abs(py - spot.position[1]) >= 1.35) {
          continue;
        }
        const dx = px - spot.position[0];
        const dz = pz - spot.position[2];
        if (dx * dx + dz * dz <= pickupSq) {
          pickedLocalRef.current.add(spot.id);
          onCollectTreasure(spot);
          break;
        }
      }
    }

    if (onNearbyCheckinSpotChange) {
      let nearestId: string | null = null;
      let nearestSq = Infinity;
      if (!isFlying && py < 1.5) {
        for (let i = 0; i < CHECKIN_SPOTS.length; i++) {
          const spot = CHECKIN_SPOTS[i];
          const dx = px - spot.position[0];
          const dz = pz - spot.position[2];
          const dSq = dx * dx + dz * dz;
          if (dSq <= spot.radius * spot.radius && dSq < nearestSq) {
            nearestSq = dSq;
            nearestId = spot.id;
          }
        }
      }
      if (nearestId !== lastCheckinIdRef.current) {
        lastCheckinIdRef.current = nearestId;
        onNearbyCheckinSpotChange(nearestId);
      }
    }
  });

  return (
    <group>
      {/* Daily 5 Campus Treasure Tokens */}
      {treasures.map((spot, idx) => {
        if (collectedSet.has(spot.id)) return null;
        return (
          <group
            key={spot.id}
            position={[spot.position[0], spot.position[1], spot.position[2]]}
          >
            <mesh
              ref={(el) => {
                tokenRingRefs.current[idx] = el;
              }}
              geometry={shared.tokenRingGeo}
              material={shared.tokenRingMat}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0.045, 0]}
              castShadow={false}
              receiveShadow={false}
              userData={NO_SHADOW_DATA}
            />
            <mesh
              ref={(el) => {
                tokenRefs.current[idx] = el;
              }}
              geometry={shared.tokenGeo}
              material={shared.tokenMat}
              position={[0, 1.15, 0]}
              castShadow={false}
              receiveShadow={false}
              userData={NO_SHADOW_DATA}
            >
              <mesh
                geometry={shared.tokenCoreGeo}
                material={shared.tokenCoreMat}
                castShadow={false}
                receiveShadow={false}
                userData={NO_SHADOW_DATA}
              />
            </mesh>
          </group>
        );
      })}

      {/* 5 Scenic Photo Check-in Spots */}
      {CHECKIN_SPOTS.map((spot, idx) => {
        const isNear = nearbyCheckinSpotId === spot.id;
        return (
          <group
            key={spot.id}
            position={[spot.position[0], spot.position[1], spot.position[2]]}
          >
            <mesh
              ref={(el) => {
                checkinRingRefs.current[idx] = el;
              }}
              geometry={shared.checkinRingGeo}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0.035, 0]}
              castShadow={false}
              receiveShadow={false}
              userData={NO_SHADOW_DATA}
            >
              <meshBasicMaterial
                color={spot.accentColor}
                transparent
                opacity={isNear ? 0.85 : 0.4}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>

            <mesh
              ref={(el) => {
                checkinBadgeRefs.current[idx] = el;
              }}
              geometry={shared.checkinBadgeGeo}
              position={[0, 1.9, 0]}
              castShadow={false}
              receiveShadow={false}
              userData={NO_SHADOW_DATA}
            >
              <meshStandardMaterial
                color={spot.accentColor}
                emissive={spot.accentColor}
                emissiveIntensity={isNear ? 1.0 : 0.45}
                roughness={0.3}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
