import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GUESTBOOK_HOTSPOTS } from '../../data/guestbook';

interface GuestbookHotspotsProps {
  nearbyHotspotId: string | null;
}

export function GuestbookHotspots({ nearbyHotspotId }: GuestbookHotspotsProps) {
  const ringRefs = useRef<Array<THREE.Mesh | null>>([]);
  const crystalRefs = useRef<Array<THREE.Mesh | null>>([]);

  const shared = useMemo(
    () => ({
      pedestalGeo: new THREE.CylinderGeometry(0.28, 0.36, 0.9, 12),
      pedestalMat: new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        roughness: 0.65,
      }),
      ringGeo: new THREE.RingGeometry(0.7, 1.05, 24),
      crystalGeo: new THREE.OctahedronGeometry(0.32, 0),
      bookGeo: new THREE.BoxGeometry(0.38, 0.06, 0.28),
      bookMat: new THREE.MeshStandardMaterial({
        color: '#1e293b',
        roughness: 0.55,
      }),
      pageMat: new THREE.MeshStandardMaterial({
        color: '#fef3c7',
        roughness: 0.8,
      }),
    }),
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    for (let i = 0; i < GUESTBOOK_HOTSPOTS.length; i++) {
      const crystal = crystalRefs.current[i];
      if (crystal) {
        crystal.rotation.y = t * 1.45 + i;
        crystal.position.y = 1.65 + Math.sin(t * 2.4 + i) * 0.12;
      }
      const ring = ringRefs.current[i];
      if (ring) {
        const pulse = 1 + Math.sin(t * 3 + i) * 0.12;
        ring.scale.set(pulse, pulse, 1);
      }
    }
  });

  return (
    <group>
      {GUESTBOOK_HOTSPOTS.map((spot, idx) => {
        const isNear = nearbyHotspotId === spot.id;
        return (
          <group
            key={spot.id}
            position={[spot.position[0], spot.position[1], spot.position[2]]}
          >
            {/* Glowing Ground Beacon Ring */}
            <mesh
              ref={(el) => {
                ringRefs.current[idx] = el;
              }}
              geometry={shared.ringGeo}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0.04, 0]}
            >
              <meshBasicMaterial
                color={spot.accentColor}
                transparent
                opacity={isNear ? 0.85 : 0.48}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>

            {/* White Lectern Pedestal */}
            <mesh
              geometry={shared.pedestalGeo}
              material={shared.pedestalMat}
              position={[0, 0.45, 0]}
            />

            {/* Open Guestbook Plaque on Pedestal */}
            <mesh
              geometry={shared.bookGeo}
              material={shared.bookMat}
              position={[0, 0.94, 0]}
              rotation={[-0.35, 0, 0]}
            />
            <mesh
              position={[0, 0.96, 0.01]}
              rotation={[-0.35, 0, 0]}
              material={shared.pageMat}
            >
              <boxGeometry args={[0.32, 0.025, 0.22]} />
            </mesh>

            {/* Floating Glowing Crystal Marker */}
            <mesh
              ref={(el) => {
                crystalRefs.current[idx] = el;
              }}
              geometry={shared.crystalGeo}
              position={[0, 1.65, 0]}
            >
              <meshStandardMaterial
                color={spot.accentColor}
                emissive={spot.accentColor}
                emissiveIntensity={isNear ? 1.15 : 0.65}
                roughness={0.25}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
