import { useMemo } from 'react';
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
  const tex = useMemo(
    () => getBuildingBadgeTexture(code, sublabel, bgColor, textColor),
    [code, sublabel, bgColor, textColor]
  );

  const isWide = code.length > 4 || Boolean(sublabel);
  const w = width ?? (isWide ? 3.45 : 2.3);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Thin architectural aluminum/slate backing frame */}
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[w + 0.14, height + 0.14, 0.08]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.35} />
      </mesh>
      {/* Crisp enamel badge face */}
      <mesh position={[0, 0, 0.03]}>
        <planeGeometry args={[w, height]} />
        <meshStandardMaterial
          map={tex}
          roughness={0.38}
          metalness={0.08}
          emissive="#ffffff"
          emissiveMap={tex}
          emissiveIntensity={0.14}
        />
      </mesh>
    </group>
  );
}
