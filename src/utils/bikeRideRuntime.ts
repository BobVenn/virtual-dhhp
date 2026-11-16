import * as THREE from 'three';

export interface LiveRemotePose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  horizSpeed: number;
}

/**
 * Shared 60fps live interpolated world transforms for remote players.
 * Written inside RemotePlayers useFrame (in-place mutation, zero GC) and read by
 * StudentCharacter & passenger RemotePlayerActors for lag-free 2-person bike riding.
 */
export const REMOTE_LIVE_POSES = new Map<string, LiveRemotePose>();

export const PILLION_BACK_OFFSET = 0.48;
export const PILLION_DISMOUNT_SIDE_OFFSET = 0.88;

export function setPillionWorldPosition(
  out: THREE.Vector3,
  hostX: number,
  hostY: number,
  hostZ: number,
  hostYaw: number
): THREE.Vector3 {
  const sinY = Math.sin(hostYaw);
  const cosY = Math.cos(hostYaw);
  out.set(
    hostX - sinY * PILLION_BACK_OFFSET,
    hostY,
    hostZ - cosY * PILLION_BACK_OFFSET
  );
  return out;
}
