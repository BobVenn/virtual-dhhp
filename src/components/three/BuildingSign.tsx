import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { getBuildingBadgeTexture } from '../../utils/textures';

interface BuildingSignProps {
  code: string;
  sublabel?: string;
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  height?: number;
  bgColor?: string;
  textColor?: string;
}

const SHARED_SIGN_BOX = new THREE.BoxGeometry(1, 1, 1);
const SHARED_SIGN_PLANE = new THREE.PlaneGeometry(1, 1);
const SHARED_SIGN_FRAME_MAT = new THREE.MeshStandardMaterial({
  color: '#1e293b',
  roughness: 0.45,
  metalness: 0.35,
});

export function BuildingSign({
  code,
  sublabel,
  position,
  rotationY = 0,
  width,
  height = 1.15,
  bgColor = '#163d73',
  textColor = '#ffffff',
}: BuildingSignProps) {
  const isWide = code.length > 4 || Boolean(sublabel);
  const w = width ?? (isWide ? 3.45 : 2.3);
  const isCompactPlaque = w <= 2.0 || height <= 0.65;

  const tex = useMemo(
    () => getBuildingBadgeTexture(code, sublabel, bgColor, textColor, isCompactPlaque),
    [code, sublabel, bgColor, textColor, isCompactPlaque]
  );

  const faceMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }),
    [tex]
  );

  useEffect(() => {
    return () => {
      faceMat.dispose();
    };
  }, [faceMat]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Shared aluminum/slate backing frame — zero geometry/material churn */}
      <mesh
        position={[0, 0, -0.02]}
        scale={[w + 0.14, height + 0.14, 0.08]}
        geometry={SHARED_SIGN_BOX}
        material={SHARED_SIGN_FRAME_MAT}
      />
      {/* Crisp enamel badge face */}
      <mesh
        position={[0, 0, 0.03]}
        scale={[w, height, 1]}
        geometry={SHARED_SIGN_PLANE}
        material={faceMat}
      />
    </group>
  );
}
