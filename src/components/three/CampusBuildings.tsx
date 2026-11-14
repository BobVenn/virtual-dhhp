import { MutableRefObject, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LANDMARKS } from '../../data/campusData';
import { GamePhase, QualityPreset } from '../../types/campus';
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

function InteractionBeacon({
  position,
  isNearby,
  isVisited,
}: {
  position: [number, number, number];
  isNearby: boolean;
  isVisited: boolean;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const diamondRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ringRef.current) {
      const pulse = isNearby ? 1 + Math.sin(t * 4) * 0.08 : 1;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
    if (diamondRef.current) {
      diamondRef.current.position.y = 2.6 + Math.sin(t * 2.2) * 0.16;
      diamondRef.current.rotation.y = t * 1.1;
    }
  });

  const color = isNearby ? '#f59e0b' : isVisited ? '#0d9488' : '#e0a943';

  return (
    <group position={[position[0], 0, position[2]]}>
      <mesh ref={ringRef} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.05, 1.38, 24]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={isNearby ? 0.92 : 0.45}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={diamondRef} position={[0, 2.6, 0]}>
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

      {LANDMARKS.map((landmark) => (
        <InteractionBeacon
          key={landmark.id}
          position={landmark.interactPosition}
          isNearby={nearbyLandmarkId === landmark.id}
          isVisited={visitedIds.has(landmark.id)}
        />
      ))}
    </group>
  );
}
