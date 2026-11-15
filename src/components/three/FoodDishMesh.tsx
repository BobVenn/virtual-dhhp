import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { HeldItemType } from '../../types/campus';

interface FoodDishMeshProps {
  dishId: HeldItemType;
  position?: [number, number, number];
  scale?: number;
  withSteam?: boolean;
  castShadow?: boolean;
}

const BROTH_COLOR_BY_DISH: Record<string, string> = {
  banh_da_cua: '#b93815',
  pho_tai: '#d99b38',
  bun_ca: '#ea580c',
  mien_tron: '#92400e',
};

const NOODLE_COLOR_BY_DISH: Record<string, string> = {
  banh_da_cua: '#9a3412',
  pho_tai: '#fefce8',
  bun_ca: '#fffbeb',
  mien_tron: '#e7e5e4',
};

export function FoodDishMesh({
  dishId,
  position = [0, 0, 0],
  scale = 1,
  withSteam = false,
  castShadow = false,
}: FoodDishMeshProps) {
  const steamARef = useRef<THREE.Mesh>(null);
  const steamBRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!withSteam) return;
    const t = clock.getElapsedTime();
    if (steamARef.current) {
      const p1 = (t * 0.65) % 1;
      steamARef.current.position.y = 0.14 + p1 * 0.18;
      steamARef.current.scale.setScalar(0.75 + p1 * 0.9);
      (steamARef.current.material as THREE.MeshBasicMaterial).opacity =
        0.36 * (1 - p1);
    }
    if (steamBRef.current) {
      const p2 = (t * 0.65 + 0.5) % 1;
      steamBRef.current.position.y = 0.14 + p2 * 0.18;
      steamBRef.current.scale.setScalar(0.75 + p2 * 0.9);
      (steamBRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.34 * (1 - p2);
    }
  });

  if (dishId === 'tra_da') {
    return (
      <group position={position} scale={scale}>
        <mesh position={[0, 0.06, 0]} castShadow={castShadow}>
          <cylinderGeometry args={[0.044, 0.034, 0.12, 10]} />
          <meshStandardMaterial
            color="#d97706"
            roughness={0.22}
            transparent
            opacity={0.86}
          />
        </mesh>
        <mesh position={[0, 0.105, 0]}>
          <boxGeometry args={[0.032, 0.025, 0.032]} />
          <meshStandardMaterial color="#e0f2fe" roughness={0.18} />
        </mesh>
        <mesh position={[0.015, 0.135, 0]} rotation={[0, 0, -0.15]}>
          <cylinderGeometry args={[0.0045, 0.0045, 0.08, 6]} />
          <meshStandardMaterial color="#16a34a" roughness={0.4} />
        </mesh>
      </group>
    );
  }

  const brothColor = BROTH_COLOR_BY_DISH[dishId] ?? '#b93815';
  const noodleColor = NOODLE_COLOR_BY_DISH[dishId] ?? '#9a3412';

  return (
    <group position={position} scale={scale}>
      {/* Ceramic bowl (bát sứ trắng viền xanh) */}
      <mesh position={[0, 0.052, 0]} castShadow={castShadow}>
        <cylinderGeometry args={[0.115, 0.072, 0.095, 14]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.35} />
      </mesh>
      {/* Blue rim accent */}
      <mesh position={[0, 0.094, 0]}>
        <cylinderGeometry args={[0.117, 0.115, 0.01, 14]} />
        <meshStandardMaterial color="#2563eb" roughness={0.4} />
      </mesh>
      {/* Broth surface */}
      <mesh position={[0, 0.088, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.104, 14]} />
        <meshStandardMaterial color={brothColor} roughness={0.3} />
      </mesh>
      {/* Noodles mound */}
      <mesh position={[-0.015, 0.094, 0.01]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.058, 10]} />
        <meshStandardMaterial color={noodleColor} roughness={0.78} />
      </mesh>
      {/* Fresh green vegetables (rau muống / hành lá) */}
      <mesh position={[0.036, 0.098, -0.02]}>
        <sphereGeometry args={[0.026, 8, 6]} />
        <meshStandardMaterial color="#15803d" roughness={0.8} />
      </mesh>
      {/* Toppings (chả lá lốt / thịt tái / cá chiên) */}
      <mesh position={[-0.028, 0.1, -0.025]}>
        <boxGeometry args={[0.042, 0.018, 0.03]} />
        <meshStandardMaterial
          color={dishId === 'pho_tai' ? '#be123c' : dishId === 'bun_ca' ? '#f59e0b' : '#1e3a1e'}
          roughness={0.72}
        />
      </mesh>
      <mesh position={[0.028, 0.101, 0.03]}>
        <sphereGeometry args={[0.019, 8, 6]} />
        <meshStandardMaterial color="#ea580c" roughness={0.62} />
      </mesh>
      {/* Pair of chopsticks resting across bowl */}
      <mesh position={[0.01, 0.106, 0.02]} rotation={[0, 0.35, Math.PI / 2]}>
        <cylinderGeometry args={[0.004, 0.003, 0.23, 6]} />
        <meshStandardMaterial color="#78350f" roughness={0.65} />
      </mesh>
      <mesh position={[0.01, 0.106, -0.005]} rotation={[0, 0.42, Math.PI / 2]}>
        <cylinderGeometry args={[0.004, 0.003, 0.23, 6]} />
        <meshStandardMaterial color="#78350f" roughness={0.65} />
      </mesh>

      {withSteam && (
        <>
          <mesh ref={steamARef} position={[-0.02, 0.16, 0]}>
            <sphereGeometry args={[0.035, 8, 8]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.3} depthWrite={false} />
          </mesh>
          <mesh ref={steamBRef} position={[0.025, 0.2, 0.01]}>
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.28} depthWrite={false} />
          </mesh>
        </>
      )}
    </group>
  );
}
