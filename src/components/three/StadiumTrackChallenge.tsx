import { MutableRefObject, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  STADIUM_TRACK_CHECKPOINTS,
  TRACK_START_POS,
} from '../../data/campusShop';

interface StadiumTrackChallengeProps {
  playerPosRef: MutableRefObject<THREE.Vector3>;
  active: boolean;
  checkpointIdx: number;
  onReachCheckpoint: (nextIdx: number) => void;
}

export function StadiumTrackChallenge({
  playerPosRef,
  active,
  checkpointIdx,
  onReachCheckpoint,
}: StadiumTrackChallengeProps) {
  const ringRef = useRef<THREE.Mesh>(null);
  const lastFiredIdxRef = useRef(-1);

  useFrame(({ clock }) => {
    if (!active) {
      lastFiredIdxRef.current = -1;
      return;
    }

    const cp = STADIUM_TRACK_CHECKPOINTS[checkpointIdx];
    if (!cp) return;

    if (ringRef.current) {
      const t = clock.getElapsedTime();
      ringRef.current.position.y = 1.05 + Math.sin(t * 3.5) * 0.14;
      ringRef.current.rotation.y = t * 1.4;
    }

    if (lastFiredIdxRef.current === checkpointIdx) return;

    const px = playerPosRef.current.x;
    const pz = playerPosRef.current.z;
    const dist = Math.hypot(px - cp.x, pz - cp.z);
    if (dist <= 3.8 && playerPosRef.current.y < 2.2) {
      lastFiredIdxRef.current = checkpointIdx;
      onReachCheckpoint(checkpointIdx + 1);
    }
  });

  const activeCp = active ? STADIUM_TRACK_CHECKPOINTS[checkpointIdx] : null;

  return (
    <group name="stadium-track-challenge">
      {/* Start / Finish Marker Cones on South Track Straight (-22, 0, -58.1) */}
      <group position={[TRACK_START_POS[0], 0, TRACK_START_POS[2]]}>
        <mesh position={[-1.4, 0.28, 0]}>
          <coneGeometry args={[0.2, 0.56, 10]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.5} />
        </mesh>
        <mesh position={[1.4, 0.28, 0]}>
          <coneGeometry args={[0.2, 0.56, 10]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.8, 0.35]} />
          <meshBasicMaterial color="#fef08a" transparent opacity={0.85} />
        </mesh>
      </group>

      {/* Active Glowing Checkpoint Ring */}
      {activeCp && (
        <group position={[activeCp.x, 0, activeCp.z]}>
          <mesh ref={ringRef} position={[0, 1.05, 0]}>
            <torusGeometry args={[1.15, 0.08, 8, 24]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.2, 1.6, 24]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.55} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
    </group>
  );
}
