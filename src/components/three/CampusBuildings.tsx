import { MutableRefObject, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LANDMARKS } from '../../data/campusData';
import { GamePhase, QualityPreset } from '../../types/campus';
import { isCampusSphereVisible } from '../../utils/campusCulling';
import { NorthSportsZone } from './zones/NorthSportsZone';
import { SouthGatesZone } from './zones/SouthGatesZone';
import { ZoneBEast } from './zones/ZoneBEast';
import { ZoneCWest } from './zones/ZoneCWest';

interface CampusBuildingsProps {
  gamePhase: GamePhase;
  quality: QualityPreset;
  playerPosRef: MutableRefObject<THREE.Vector3>;
  nearbyLandmarkId: string | null;
  visitedIds: Set<string>;
}

interface BeaconItem {
  id: string;
  position: [number, number, number];
}

function InteractionBeaconsLayer({
  items,
  playerPosRef,
  nearbyLandmarkId,
  visitedIds,
}: {
  items: BeaconItem[];
  playerPosRef: MutableRefObject<THREE.Vector3>;
  nearbyLandmarkId: string | null;
  visitedIds: Set<string>;
}) {
  const groupRefs = useRef<(THREE.Group | null)[]>([]);
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);
  const diamondRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const px = playerPosRef.current.x;
    const pz = playerPosRef.current.z;

    for (let i = 0; i < items.length; i++) {
      const lm = items[i];
      const isNearby = nearbyLandmarkId === lm.id;
      const grp = groupRefs.current[i];
      const visible =
        isNearby ||
        isCampusSphereVisible(lm.position[0], 1.4, lm.position[2], 1.8, 16);
      if (grp) {
        grp.visible = visible;
      }
      if (!visible) continue;

      const dx = lm.position[0] - px;
      const dz = lm.position[2] - pz;
      const distSq = dx * dx + dz * dz;

      const ring = ringRefs.current[i];
      if (ring && isNearby) {
        const pulse = 1 + Math.sin(t * 4) * 0.08;
        ring.scale.set(pulse, pulse, 1);
      } else if (ring && ring.scale.x !== 1) {
        ring.scale.set(1, 1, 1);
      }

      const diamond = diamondRefs.current[i];
      if (diamond && distSq < 5625) {
        diamond.position.y = 2.6 + Math.sin(t * 2.2 + i * 0.4) * 0.16;
        diamond.rotation.y = t * 1.1 + i * 0.3;
      }
    }
  });

  return (
    <>
      {items.map((landmark, i) => {
        const isNearby = nearbyLandmarkId === landmark.id;
        const isVisited = visitedIds.has(landmark.id);
        const color = isNearby ? '#f59e0b' : isVisited ? '#0d9488' : '#e0a943';

        return (
          <group
            key={landmark.id}
            ref={(el) => {
              groupRefs.current[i] = el;
            }}
            position={[landmark.position[0], 0, landmark.position[2]]}
          >
            <mesh
              ref={(el) => {
                ringRefs.current[i] = el;
              }}
              position={[0, 0.05, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              userData={{ noShadow: true }}
            >
              <ringGeometry args={[1.05, 1.38, 20]} />
              <meshBasicMaterial
                color={color}
                transparent
                opacity={isNearby ? 0.92 : 0.45}
                depthWrite={false}
              />
            </mesh>
            <mesh
              ref={(el) => {
                diamondRefs.current[i] = el;
              }}
              position={[0, 2.6, 0]}
              userData={{ noCastShadow: true }}
            >
              <octahedronGeometry args={[0.26, 0]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={isNearby ? 0.55 : 0.22}
                roughness={0.28}
                metalness={0.35}
              />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

export function CampusBuildings({
  gamePhase,
  quality,
  playerPosRef,
  nearbyLandmarkId,
  visitedIds,
}: CampusBuildingsProps) {
  return (
    <group name="campus-dhhp-buildings">
      <SouthGatesZone quality={quality} gamePhase={gamePhase} playerPosRef={playerPosRef} />
      <ZoneCWest quality={quality} gamePhase={gamePhase} playerPosRef={playerPosRef} />
      <ZoneBEast quality={quality} gamePhase={gamePhase} playerPosRef={playerPosRef} />
      <NorthSportsZone quality={quality} gamePhase={gamePhase} playerPosRef={playerPosRef} />

      <InteractionBeaconsLayer
        items={LANDMARKS.map((l) => ({ id: l.id, position: l.interactPosition }))}
        playerPosRef={playerPosRef}
        nearbyLandmarkId={nearbyLandmarkId}
        visitedIds={visitedIds}
      />
    </group>
  );
}
