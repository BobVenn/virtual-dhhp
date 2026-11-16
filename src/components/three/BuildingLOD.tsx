import { MutableRefObject, ReactNode, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GamePhase, QualityPreset } from '../../types/campus';
import { isInAppWebView, isMobileGpuDevice } from '../../utils/mobile';

export type DetailLevel = 'high' | 'medium' | 'low';

const IS_MOBILE_GPU = isMobileGpuDevice();
const IS_WEBVIEW = isInAppWebView();

interface BuildingLODProps {
  center: [number, number];
  quality: QualityPreset;
  gamePhase: GamePhase;
  playerPosRef: MutableRefObject<THREE.Vector3>;
  children: (lod: DetailLevel) => ReactNode;
}

function getThresholds(quality: QualityPreset): [number, number] {
  if (IS_WEBVIEW) {
    if (quality === 'low') return [22, 44];
    if (quality === 'high') return [34, 66];
    return [46, 86];
  }
  if (IS_MOBILE_GPU) {
    if (quality === 'low') return [28, 56];
    if (quality === 'high') return [44, 82];
    return [58, 106];
  }
  if (quality === 'low') return [42, 85];
  if (quality === 'high') return [68, 125];
  return [95, 175];
}

export function BuildingLOD({
  center,
  quality,
  gamePhase,
  playerPosRef,
  children,
}: BuildingLODProps) {
  const [lod, setLod] = useState<DetailLevel>('high');
  const lastLodRef = useRef<DetailLevel>('high');
  const frameSkipRef = useRef(
    Math.abs(Math.round(center[0] * 7 + center[1] * 13)) % 6
  );

  useFrame(() => {
    if (gamePhase === 'start') {
      const target: DetailLevel = quality === 'low' ? 'medium' : 'high';
      if (lastLodRef.current !== target) {
        lastLodRef.current = target;
        setLod(target);
      }
      return;
    }

    // Throttle distance evaluation to every 6 frames for minimal CPU overhead
    frameSkipRef.current = (frameSkipRef.current + 1) % 6;
    if (frameSkipRef.current !== 0) return;

    const dx = playerPosRef.current.x - center[0];
    const dz = playerPosRef.current.z - center[1];
    const dist = Math.hypot(dx, dz);
    const [highDist, medDist] = getThresholds(quality);

    // 4m hysteresis band prevents flicker at LOD boundaries
    let next: DetailLevel = lastLodRef.current;
    if (lastLodRef.current === 'high') {
      if (dist > medDist + 4) next = 'low';
      else if (dist > highDist + 4) next = 'medium';
    } else if (lastLodRef.current === 'medium') {
      if (dist < highDist - 4) next = 'high';
      else if (dist > medDist + 4) next = 'low';
    } else {
      if (dist < highDist - 4) next = 'high';
      else if (dist < medDist - 4) next = 'medium';
    }

    if (next !== lastLodRef.current) {
      lastLodRef.current = next;
      setLod(next);
    }
  });

  return <>{children(lod)}</>;
}

export function useNearBuilding(
  center: [number, number],
  maxDistance: number,
  gamePhase: GamePhase,
  playerPosRef: MutableRefObject<THREE.Vector3>
): boolean {
  const effectiveMaxDist = IS_WEBVIEW
    ? Math.min(maxDistance, 17)
    : IS_MOBILE_GPU
    ? Math.min(maxDistance, 22)
    : maxDistance;
  const [isNear, setIsNear] = useState<boolean>(() => {
    if (gamePhase === 'start') return false;
    return (
      Math.hypot(
        playerPosRef.current.x - center[0],
        playerPosRef.current.z - center[1]
      ) < effectiveMaxDist
    );
  });
  const lastRef = useRef(isNear);
  const frameSkipRef = useRef(
    Math.abs(Math.round(center[0] * 7 + center[1] * 13)) % 6
  );

  useFrame(() => {
    if (gamePhase === 'start') {
      if (lastRef.current) {
        lastRef.current = false;
        setIsNear(false);
      }
      return;
    }

    frameSkipRef.current = (frameSkipRef.current + 1) % 6;
    if (frameSkipRef.current !== 0) return;

    const dist = Math.hypot(
      playerPosRef.current.x - center[0],
      playerPosRef.current.z - center[1]
    );
    const next = dist < effectiveMaxDist;
    if (next !== lastRef.current) {
      lastRef.current = next;
      setIsNear(next);
    }
  });

  return isNear;
}
