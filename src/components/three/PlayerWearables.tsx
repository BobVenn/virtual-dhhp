import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  AccessoryType,
  BackpackType,
  OutfitType,
  VehicleType,
} from '../../types/campus';

// Singleton shared geometries & materials — zero per-frame allocations & minimal GPU overhead
const SHARED = (() => {
  const darkMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45 });
  const royalBlueMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.58 });
  const skyMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.45 });
  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: '#22d3ee',
    emissive: '#0891b2',
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });
  const redMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    roughness: 0.32,
    metalness: 0.45,
  });
  const haloMat = new THREE.MeshStandardMaterial({
    color: '#fde047',
    emissive: '#f59e0b',
    emissiveIntensity: 0.75,
    roughness: 0.22,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.35,
    metalness: 0.55,
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.65 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.72 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.55 });
  const neonPinkMat = new THREE.MeshStandardMaterial({
    color: '#e879f9',
    emissive: '#a21caf',
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const mintMat = new THREE.MeshStandardMaterial({ color: '#2dd4bf', roughness: 0.5 });
  const tanLeatherMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.68 });
  const wickerMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.85 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.72 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.78 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.55 });
  const navyMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.72 });
  const bearBrownMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.85 });
  const bearBellyMat = new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.82 });
  const backpackSlateMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.82 });
  const backpackDarkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
  const backpackOliveMat = new THREE.MeshStandardMaterial({ color: '#3b522e', roughness: 0.82 });
  const backpackOliveDarkMat = new THREE.MeshStandardMaterial({ color: '#2c3d22', roughness: 0.85 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });

  return {
    mats: {
      darkMat,
      royalBlueMat,
      skyMat,
      cyanGlowMat,
      redMat,
      goldMat,
      haloMat,
      silverMat,
      whiteMat,
      creamMat,
      pinkMat,
      neonPinkMat,
      mintMat,
      tanLeatherMat,
      wickerMat,
      woodMat,
      darkWoodMat,
      orangeMat,
      navyMat,
      bearBrownMat,
      bearBellyMat,
      backpackSlateMat,
      backpackDarkMat,
      backpackOliveMat,
      backpackOliveDarkMat,
      rubberMat,
    },
    // Existing Head Accessories
    capCrownGeo: new THREE.SphereGeometry(0.192, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.54),
    capBrimGeo: new THREE.BoxGeometry(0.24, 0.02, 0.16),
    capBadgeGeo: new THREE.BoxGeometry(0.06, 0.04, 0.015),
    glassLensGeo: new THREE.BoxGeometry(0.09, 0.055, 0.025),
    glassBridgeGeo: new THREE.BoxGeometry(0.26, 0.018, 0.02),
    hpBandGeo: new THREE.TorusGeometry(0.195, 0.022, 6, 14, Math.PI),
    hpCupGeo: new THREE.CylinderGeometry(0.065, 0.065, 0.045, 10),
    gradCapBaseGeo: new THREE.CylinderGeometry(0.185, 0.185, 0.08, 12),
    gradBoardGeo: new THREE.BoxGeometry(0.36, 0.024, 0.36),
    gradTasselGeo: new THREE.CylinderGeometry(0.008, 0.012, 0.15, 6),

    // New Head Accessories
    bucketCrownGeo: new THREE.CylinderGeometry(0.175, 0.19, 0.11, 14),
    bucketRibbonGeo: new THREE.CylinderGeometry(0.193, 0.195, 0.032, 14),
    bucketBrimGeo: new THREE.CylinderGeometry(0.275, 0.305, 0.022, 16),
    bunnyEarGeo: new THREE.CapsuleGeometry(0.038, 0.16, 4, 8),
    bunnyInnerGeo: new THREE.CapsuleGeometry(0.02, 0.12, 4, 6),
    catEarConeGeo: new THREE.ConeGeometry(0.052, 0.11, 4),
    haloRingGeo: new THREE.TorusGeometry(0.165, 0.02, 8, 20),
    crownBaseGeo: new THREE.CylinderGeometry(0.155, 0.145, 0.065, 10),
    crownSpikeGeo: new THREE.ConeGeometry(0.036, 0.085, 6),
    crownGemGeo: new THREE.OctahedronGeometry(0.024, 0),

    // Backpacks / Back Props
    classicMainGeo: new THREE.CapsuleGeometry(0.19, 0.24, 6, 10),
    classicPocketGeo: new THREE.BoxGeometry(0.28, 0.18, 0.07),
    sportStripeGeo: new THREE.BoxGeometry(0.22, 0.045, 0.018),
    sportBottleGeo: new THREE.CylinderGeometry(0.038, 0.036, 0.17, 8),
    bearHeadGeo: new THREE.SphereGeometry(0.145, 12, 10),
    bearBodyGeo: new THREE.CapsuleGeometry(0.135, 0.16, 6, 10),
    bearEarGeo: new THREE.SphereGeometry(0.052, 8, 8),
    bearSnoutGeo: new THREE.SphereGeometry(0.058, 8, 8),
    bearLimbGeo: new THREE.CapsuleGeometry(0.042, 0.1, 4, 8),
    guitarBodyLowerGeo: new THREE.CylinderGeometry(0.155, 0.155, 0.08, 14),
    guitarBodyUpperGeo: new THREE.CylinderGeometry(0.118, 0.118, 0.08, 12),
    guitarHoleGeo: new THREE.CylinderGeometry(0.048, 0.048, 0.086, 12),
    guitarNeckGeo: new THREE.BoxGeometry(0.055, 0.48, 0.032),
    guitarHeadGeo: new THREE.BoxGeometry(0.075, 0.09, 0.035),
    wingCoreGeo: new THREE.BoxGeometry(0.46, 0.18, 0.04),
    wingTipGeo: new THREE.BoxGeometry(0.32, 0.13, 0.035),
    wingTrimGeo: new THREE.BoxGeometry(0.42, 0.04, 0.048),
    jetTankGeo: new THREE.CylinderGeometry(0.075, 0.075, 0.36, 10),
    jetCapGeo: new THREE.SphereGeometry(0.075, 10, 8),
    jetNozzleGeo: new THREE.CylinderGeometry(0.045, 0.068, 0.09, 10),
    jetFlameGeo: new THREE.ConeGeometry(0.046, 0.14, 8),
    jetAuraGeo: new THREE.ConeGeometry(0.078, 0.2, 8),
    jetCoreGeo: new THREE.CylinderGeometry(0.042, 0.042, 0.04, 12),
    jetNozzleRingGeo: new THREE.TorusGeometry(0.056, 0.012, 6, 12),
    jetBridgeGeo: new THREE.BoxGeometry(0.24, 0.16, 0.09),

    // Ground Vehicles
    skateDeckGeo: new THREE.BoxGeometry(0.26, 0.026, 0.86),
    skateTruckGeo: new THREE.BoxGeometry(0.22, 0.024, 0.04),
    skateWheelGeo: new THREE.CylinderGeometry(0.036, 0.036, 0.032, 10),

    scooterDeckGeo: new THREE.BoxGeometry(0.22, 0.038, 0.78),
    scooterWheelGeo: new THREE.CylinderGeometry(0.11, 0.11, 0.05, 14),
    scooterRimGeo: new THREE.CylinderGeometry(0.065, 0.065, 0.054, 10),
    scooterStemGeo: new THREE.CylinderGeometry(0.022, 0.026, 0.88, 10),
    scooterBarGeo: new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8),

    bikeWheelGeo: new THREE.TorusGeometry(0.28, 0.036, 8, 18),
    bikeRimGeo: new THREE.TorusGeometry(0.22, 0.014, 6, 14),
    bikeHubGeo: new THREE.CylinderGeometry(0.03, 0.03, 0.09, 8),
    bikeBarGeo: new THREE.CylinderGeometry(0.022, 0.022, 0.56, 8),
    bikeShortBarGeo: new THREE.CylinderGeometry(0.022, 0.022, 0.44, 8),
    bikeHandleGeo: new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8),
    bikeSeatGeo: new THREE.BoxGeometry(0.15, 0.045, 0.24),
    bikePillionRackGeo: new THREE.BoxGeometry(0.18, 0.025, 0.36),
    bikePillionCushionGeo: new THREE.BoxGeometry(0.19, 0.065, 0.32),
    bikeRackStayGeo: new THREE.CylinderGeometry(0.013, 0.013, 0.44, 6),
    bikeFootpegGeo: new THREE.CylinderGeometry(0.016, 0.016, 0.32, 8),
    bikeHeadlampGeo: new THREE.CylinderGeometry(0.042, 0.036, 0.06, 10),
    bikeBasketGeo: new THREE.BoxGeometry(0.26, 0.19, 0.2),
    ebikeBatteryGeo: new THREE.BoxGeometry(0.1, 0.26, 0.14),
    ebikeBackrestGeo: new THREE.BoxGeometry(0.2, 0.14, 0.045),
  };
})();

export function HeadAccessoryMesh({ accessory }: { accessory?: AccessoryType }) {
  if (!accessory || accessory === 'none') return null;

  if (accessory === 'cap') {
    return (
      <group position={[0, 0.055, 0]}>
        <mesh geometry={SHARED.capCrownGeo} material={SHARED.mats.royalBlueMat} />
        <mesh
          geometry={SHARED.capBrimGeo}
          material={SHARED.mats.royalBlueMat}
          position={[0, -0.005, 0.165]}
          rotation={[0.12, 0, 0]}
        />
        <mesh
          geometry={SHARED.capBadgeGeo}
          material={SHARED.mats.goldMat}
          position={[0, 0.07, 0.185]}
        />
      </group>
    );
  }

  if (accessory === 'bucket_hat') {
    return (
      <group position={[0, 0.095, 0]}>
        <mesh geometry={SHARED.bucketCrownGeo} material={SHARED.mats.creamMat} position={[0, 0.04, 0]} />
        <mesh geometry={SHARED.bucketRibbonGeo} material={SHARED.mats.skyMat} position={[0, 0.002, 0]} />
        <mesh geometry={SHARED.bucketBrimGeo} material={SHARED.mats.creamMat} position={[0, -0.018, 0]} />
      </group>
    );
  }

  if (accessory === 'sunglasses') {
    return (
      <group position={[0, 0.012, 0.165]}>
        <mesh
          geometry={SHARED.glassLensGeo}
          material={SHARED.mats.darkMat}
          position={[-0.068, 0, 0]}
        />
        <mesh
          geometry={SHARED.glassLensGeo}
          material={SHARED.mats.darkMat}
          position={[0.068, 0, 0]}
        />
        <mesh
          geometry={SHARED.glassBridgeGeo}
          material={SHARED.mats.silverMat}
          position={[0, 0.016, -0.005]}
        />
      </group>
    );
  }

  if (accessory === 'bunny_ears') {
    return (
      <group position={[0, 0.025, 0]}>
        <mesh geometry={SHARED.hpBandGeo} material={SHARED.mats.pinkMat} />
        <group position={[-0.085, 0.23, 0.01]} rotation={[0.06, 0, 0.14]}>
          <mesh geometry={SHARED.bunnyEarGeo} material={SHARED.mats.whiteMat} />
          <mesh geometry={SHARED.bunnyInnerGeo} material={SHARED.mats.pinkMat} position={[0, 0, 0.022]} />
        </group>
        <group position={[0.085, 0.23, 0.01]} rotation={[0.06, 0, -0.14]}>
          <mesh geometry={SHARED.bunnyEarGeo} material={SHARED.mats.whiteMat} />
          <mesh geometry={SHARED.bunnyInnerGeo} material={SHARED.mats.pinkMat} position={[0, 0, 0.022]} />
        </group>
      </group>
    );
  }

  if (accessory === 'headphones') {
    return (
      <group position={[0, 0.02, 0]}>
        <mesh geometry={SHARED.hpBandGeo} material={SHARED.mats.darkMat} />
        <mesh
          geometry={SHARED.hpCupGeo}
          material={SHARED.mats.skyMat}
          position={[-0.19, -0.02, 0]}
          rotation={[0, 0, Math.PI / 2]}
        />
        <mesh
          geometry={SHARED.hpCupGeo}
          material={SHARED.mats.skyMat}
          position={[0.19, -0.02, 0]}
          rotation={[0, 0, Math.PI / 2]}
        />
      </group>
    );
  }

  if (accessory === 'cat_headphones') {
    return (
      <group position={[0, 0.02, 0]}>
        <mesh geometry={SHARED.hpBandGeo} material={SHARED.mats.darkMat} />
        <mesh
          geometry={SHARED.hpCupGeo}
          material={SHARED.mats.neonPinkMat}
          position={[-0.19, -0.02, 0]}
          rotation={[0, 0, Math.PI / 2]}
        />
        <mesh
          geometry={SHARED.hpCupGeo}
          material={SHARED.mats.neonPinkMat}
          position={[0.19, -0.02, 0]}
          rotation={[0, 0, Math.PI / 2]}
        />
        <mesh
          geometry={SHARED.catEarConeGeo}
          material={SHARED.mats.neonPinkMat}
          position={[-0.115, 0.21, 0]}
          rotation={[0, Math.PI / 4, 0.24]}
        />
        <mesh
          geometry={SHARED.catEarConeGeo}
          material={SHARED.mats.neonPinkMat}
          position={[0.115, 0.21, 0]}
          rotation={[0, Math.PI / 4, -0.24]}
        />
      </group>
    );
  }

  if (accessory === 'halo') {
    return (
      <group position={[0, 0.28, 0]}>
        <mesh
          geometry={SHARED.haloRingGeo}
          material={SHARED.mats.haloMat}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </group>
    );
  }

  if (accessory === 'crown') {
    return (
      <group position={[0, 0.165, 0]}>
        <mesh geometry={SHARED.crownBaseGeo} material={SHARED.mats.goldMat} />
        <mesh geometry={SHARED.crownSpikeGeo} material={SHARED.mats.goldMat} position={[0, 0.06, 0.125]} />
        <mesh geometry={SHARED.crownSpikeGeo} material={SHARED.mats.goldMat} position={[0, 0.06, -0.125]} />
        <mesh geometry={SHARED.crownSpikeGeo} material={SHARED.mats.goldMat} position={[-0.125, 0.06, 0]} />
        <mesh geometry={SHARED.crownSpikeGeo} material={SHARED.mats.goldMat} position={[0.125, 0.06, 0]} />
        <mesh geometry={SHARED.crownGemGeo} material={SHARED.mats.redMat} position={[0, 0.015, 0.15]} />
      </group>
    );
  }

  // grad_hat
  return (
    <group position={[0, 0.145, -0.01]}>
      <mesh
        geometry={SHARED.gradCapBaseGeo}
        material={SHARED.mats.darkMat}
        position={[0, -0.02, 0]}
      />
      <mesh
        geometry={SHARED.gradBoardGeo}
        material={SHARED.mats.darkMat}
        position={[0, 0.03, 0]}
        rotation={[0, Math.PI / 4, 0]}
      />
      <mesh
        geometry={SHARED.gradTasselGeo}
        material={SHARED.mats.goldMat}
        position={[0.17, -0.04, 0.08]}
        rotation={[0, 0, 0.25]}
      />
    </group>
  );
}

function JetpackBackMesh({
  isFlying = false,
  castShadow = false,
}: {
  isFlying?: boolean;
  castShadow?: boolean;
}) {
  const coreRef = useRef<THREE.Mesh>(null);
  const leftFlameRef = useRef<THREE.Mesh>(null);
  const rightFlameRef = useRef<THREE.Mesh>(null);
  const leftAuraRef = useRef<THREE.Mesh>(null);
  const rightAuraRef = useRef<THREE.Mesh>(null);
  const phaseRef = useRef(0);

  const mats = useMemo(() => {
    const coreMat = new THREE.MeshStandardMaterial({
      color: '#67e8f9',
      emissive: '#06b6d4',
      emissiveIntensity: 1.0,
      roughness: 0.2,
      metalness: 0.1,
    });
    const auraMat = new THREE.MeshBasicMaterial({
      color: '#67e8f9',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    return { coreMat, auraMat };
  }, []);

  useEffect(() => {
    return () => {
      mats.coreMat.dispose();
      mats.auraMat.dispose();
    };
  }, [mats]);

  useFrame((_, delta) => {
    phaseRef.current += Math.min(delta, 0.05);
    const t = phaseRef.current;

    if (isFlying) {
      const surge = 0.5 + 0.5 * Math.sin(t * 24.0);
      const shimmer = 0.5 + 0.5 * Math.cos(t * 17.0);
      mats.coreMat.emissiveIntensity = 1.55 + surge * 0.65;
      mats.auraMat.opacity = 0.34 + shimmer * 0.22;

      const coreScale = 1.06 + surge * 0.12;
      coreRef.current?.scale.set(coreScale, 1, coreScale);

      const flameY = 1.2 + surge * 0.38;
      const flameXZ = 1.06 + shimmer * 0.14;
      leftFlameRef.current?.scale.set(flameXZ, flameY, flameXZ);
      rightFlameRef.current?.scale.set(flameXZ, flameY, flameXZ);

      const auraY = 1.28 + shimmer * 0.34;
      const auraXZ = 1.12 + surge * 0.16;
      leftAuraRef.current?.scale.set(auraXZ, auraY, auraXZ);
      rightAuraRef.current?.scale.set(auraXZ, auraY, auraXZ);
    } else {
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.6);
      mats.coreMat.emissiveIntensity = 0.72 + pulse * 0.58;
      mats.auraMat.opacity = 0.15 + pulse * 0.15;

      const coreScale = 0.96 + pulse * 0.12;
      coreRef.current?.scale.set(coreScale, 1, coreScale);

      const flameY = 0.52 + pulse * 0.16;
      const flameXZ = 0.88 + pulse * 0.08;
      leftFlameRef.current?.scale.set(flameXZ, flameY, flameXZ);
      rightFlameRef.current?.scale.set(flameXZ, flameY, flameXZ);

      const auraY = 0.68 + pulse * 0.18;
      const auraXZ = 0.9 + pulse * 0.14;
      leftAuraRef.current?.scale.set(auraXZ, auraY, auraXZ);
      rightAuraRef.current?.scale.set(auraXZ, auraY, auraXZ);
    }
  });

  return (
    <group position={[0, 1.08, -0.2]}>
      <mesh
        geometry={SHARED.jetBridgeGeo}
        material={SHARED.mats.royalBlueMat}
        position={[0, 0.04, 0.03]}
      />
      <mesh
        ref={coreRef}
        geometry={SHARED.jetCoreGeo}
        material={mats.coreMat}
        position={[0, 0.04, -0.025]}
        rotation={[Math.PI / 2, 0, 0]}
      />

      <group position={[-0.11, 0, -0.02]}>
        <mesh geometry={SHARED.jetTankGeo} material={SHARED.mats.silverMat} castShadow={castShadow} />
        <mesh geometry={SHARED.jetCapGeo} material={SHARED.mats.redMat} position={[0, 0.18, 0]} />
        <mesh geometry={SHARED.jetNozzleGeo} material={SHARED.mats.darkMat} position={[0, -0.21, 0]} />
        <mesh
          geometry={SHARED.jetNozzleRingGeo}
          material={mats.coreMat}
          position={[0, -0.255, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <mesh
          ref={leftFlameRef}
          geometry={SHARED.jetFlameGeo}
          material={mats.coreMat}
          position={[0, -0.31, 0]}
          rotation={[Math.PI, 0, 0]}
        />
        <mesh
          ref={leftAuraRef}
          geometry={SHARED.jetAuraGeo}
          material={mats.auraMat}
          position={[0, -0.33, 0]}
          rotation={[Math.PI, 0, 0]}
        />
      </group>

      <group position={[0.11, 0, -0.02]}>
        <mesh geometry={SHARED.jetTankGeo} material={SHARED.mats.silverMat} castShadow={castShadow} />
        <mesh geometry={SHARED.jetCapGeo} material={SHARED.mats.redMat} position={[0, 0.18, 0]} />
        <mesh geometry={SHARED.jetNozzleGeo} material={SHARED.mats.darkMat} position={[0, -0.21, 0]} />
        <mesh
          geometry={SHARED.jetNozzleRingGeo}
          material={mats.coreMat}
          position={[0, -0.255, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <mesh
          ref={rightFlameRef}
          geometry={SHARED.jetFlameGeo}
          material={mats.coreMat}
          position={[0, -0.31, 0]}
          rotation={[Math.PI, 0, 0]}
        />
        <mesh
          ref={rightAuraRef}
          geometry={SHARED.jetAuraGeo}
          material={mats.auraMat}
          position={[0, -0.33, 0]}
          rotation={[Math.PI, 0, 0]}
        />
      </group>
    </group>
  );
}

export function BackAccessoryMesh({
  backpack = 'classic',
  outfit = 'windbreaker',
  isFlying = false,
  castShadow = false,
}: {
  backpack?: BackpackType;
  outfit?: OutfitType;
  isFlying?: boolean;
  castShadow?: boolean;
}) {
  if (backpack === 'none') return null;

  if (backpack === 'sport_bag') {
    return (
      <group position={[0, 1.07, -0.19]}>
        <mesh
          geometry={SHARED.classicMainGeo}
          material={SHARED.mats.navyMat}
          scale={[1.05, 1.0, 0.56]}
          castShadow={castShadow}
        />
        <mesh
          geometry={SHARED.classicPocketGeo}
          material={SHARED.mats.orangeMat}
          position={[0, -0.11, -0.08]}
          castShadow={castShadow}
        />
        <mesh
          geometry={SHARED.sportStripeGeo}
          material={SHARED.mats.whiteMat}
          position={[0, 0.05, -0.11]}
        />
        <mesh
          geometry={SHARED.sportBottleGeo}
          material={SHARED.mats.skyMat}
          position={[0.19, -0.07, -0.02]}
        />
      </group>
    );
  }

  if (backpack === 'bear_bag') {
    return (
      <group position={[0, 1.05, -0.22]}>
        <mesh geometry={SHARED.bearBodyGeo} material={SHARED.mats.bearBrownMat} castShadow={castShadow} />
        <mesh geometry={SHARED.bearHeadGeo} material={SHARED.mats.bearBrownMat} position={[0, 0.21, -0.01]} castShadow={castShadow} />
        <mesh geometry={SHARED.bearEarGeo} material={SHARED.mats.bearBrownMat} position={[-0.1, 0.33, -0.01]} />
        <mesh geometry={SHARED.bearEarGeo} material={SHARED.mats.bearBrownMat} position={[0.1, 0.33, -0.01]} />
        <mesh geometry={SHARED.bearSnoutGeo} material={SHARED.mats.bearBellyMat} position={[0, 0.19, -0.13]} />
        <mesh geometry={SHARED.bearLimbGeo} material={SHARED.mats.bearBrownMat} position={[-0.14, 0.05, 0.04]} rotation={[0.4, 0, -0.35]} />
        <mesh geometry={SHARED.bearLimbGeo} material={SHARED.mats.bearBrownMat} position={[0.14, 0.05, 0.04]} rotation={[0.4, 0, 0.35]} />
      </group>
    );
  }

  if (backpack === 'guitar') {
    return (
      <group position={[0.02, 1.08, -0.18]} rotation={[0, 0, -0.45]}>
        <mesh
          geometry={SHARED.guitarBodyLowerGeo}
          material={SHARED.mats.woodMat}
          position={[0, -0.16, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow={castShadow}
        />
        <mesh
          geometry={SHARED.guitarBodyUpperGeo}
          material={SHARED.mats.woodMat}
          position={[0, 0.01, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow={castShadow}
        />
        <mesh
          geometry={SHARED.guitarHoleGeo}
          material={SHARED.mats.darkWoodMat}
          position={[0, -0.08, -0.008]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <mesh
          geometry={SHARED.guitarNeckGeo}
          material={SHARED.mats.darkWoodMat}
          position={[0, 0.28, 0]}
          castShadow={castShadow}
        />
        <mesh
          geometry={SHARED.guitarHeadGeo}
          material={SHARED.mats.darkMat}
          position={[0, 0.54, 0]}
        />
      </group>
    );
  }

  if (backpack === 'angel_wings') {
    return (
      <group position={[0, 1.16, -0.16]}>
        <group position={[-0.24, 0.04, -0.04]} rotation={[0.12, 0.32, 0.26]}>
          <mesh geometry={SHARED.wingCoreGeo} material={SHARED.mats.whiteMat} castShadow={castShadow} />
          <mesh geometry={SHARED.wingTipGeo} material={SHARED.mats.whiteMat} position={[-0.22, -0.08, 0]} rotation={[0, 0, -0.22]} />
          <mesh geometry={SHARED.wingTrimGeo} material={SHARED.mats.goldMat} position={[0, 0.085, 0]} />
        </group>
        <group position={[0.24, 0.04, -0.04]} rotation={[0.12, -0.32, -0.26]}>
          <mesh geometry={SHARED.wingCoreGeo} material={SHARED.mats.whiteMat} castShadow={castShadow} />
          <mesh geometry={SHARED.wingTipGeo} material={SHARED.mats.whiteMat} position={[0.22, -0.08, 0]} rotation={[0, 0, 0.22]} />
          <mesh geometry={SHARED.wingTrimGeo} material={SHARED.mats.goldMat} position={[0, 0.085, 0]} />
        </group>
      </group>
    );
  }

  if (backpack === 'jetpack') {
    return <JetpackBackMesh isFlying={isFlying} castShadow={castShadow} />;
  }

  // 'classic' default ĐHHP backpack
  const isMilitary = outfit === 'military';
  return (
    <group position={[0, 1.07, -0.2]}>
      <mesh
        geometry={SHARED.classicMainGeo}
        material={isMilitary ? SHARED.mats.backpackOliveMat : SHARED.mats.backpackSlateMat}
        scale={[1.05, 1.0, 0.56]}
        castShadow={castShadow}
      />
      <mesh
        geometry={SHARED.classicPocketGeo}
        material={isMilitary ? SHARED.mats.backpackOliveDarkMat : SHARED.mats.backpackDarkMat}
        position={[0, -0.11, -0.08]}
        castShadow={castShadow}
      />
    </group>
  );
}

export function GroundVehicleMesh({ vehicle }: { vehicle?: VehicleType }) {
  if (!vehicle || vehicle === 'foot') return null;

  if (vehicle === 'skateboard') {
    return (
      <group position={[0, 0.075, 0]}>
        <mesh geometry={SHARED.skateDeckGeo} material={SHARED.mats.skyMat} />
        <mesh
          geometry={SHARED.skateTruckGeo}
          material={SHARED.mats.silverMat}
          position={[0, -0.024, 0.26]}
        />
        <mesh
          geometry={SHARED.skateTruckGeo}
          material={SHARED.mats.silverMat}
          position={[0, -0.024, -0.26]}
        />
        {[
          [-0.11, -0.038, 0.26],
          [0.11, -0.038, 0.26],
          [-0.11, -0.038, -0.26],
          [0.11, -0.038, -0.26],
        ].map(([wx, wy, wz], idx) => (
          <mesh
            key={idx}
            geometry={SHARED.skateWheelGeo}
            material={SHARED.mats.goldMat}
            position={[wx, wy, wz]}
            rotation={[0, 0, Math.PI / 2]}
          />
        ))}
      </group>
    );
  }

  if (vehicle === 'scooter') {
    return (
      <group position={[0, 0, 0]}>
        <mesh geometry={SHARED.scooterDeckGeo} material={SHARED.mats.darkMat} position={[0, 0.13, -0.02]} />
        <mesh
          geometry={SHARED.scooterWheelGeo}
          material={SHARED.mats.rubberMat}
          position={[0, 0.11, 0.42]}
          rotation={[0, 0, Math.PI / 2]}
        />
        <mesh
          geometry={SHARED.scooterRimGeo}
          material={SHARED.mats.cyanGlowMat}
          position={[0, 0.11, 0.42]}
          rotation={[0, 0, Math.PI / 2]}
        />
        <mesh
          geometry={SHARED.scooterWheelGeo}
          material={SHARED.mats.rubberMat}
          position={[0, 0.11, -0.44]}
          rotation={[0, 0, Math.PI / 2]}
        />
        <mesh
          geometry={SHARED.scooterRimGeo}
          material={SHARED.mats.cyanGlowMat}
          position={[0, 0.11, -0.44]}
          rotation={[0, 0, Math.PI / 2]}
        />
        <mesh
          geometry={SHARED.scooterStemGeo}
          material={SHARED.mats.silverMat}
          position={[0, 0.56, 0.36]}
          rotation={[-0.12, 0, 0]}
        />
        <mesh
          geometry={SHARED.scooterBarGeo}
          material={SHARED.mats.skyMat}
          position={[0, 0.99, 0.31]}
          rotation={[0, 0, Math.PI / 2]}
        />
      </group>
    );
  }

  if (vehicle === 'cruiser_bike') {
    return (
      <group position={[0, 0, 0]}>
        {/* Rear & Front Wheels */}
        <mesh geometry={SHARED.bikeWheelGeo} material={SHARED.mats.rubberMat} position={[0, 0.3, -0.5]} rotation={[0, Math.PI / 2, 0]} />
        <mesh geometry={SHARED.bikeRimGeo} material={SHARED.mats.creamMat} position={[0, 0.3, -0.5]} rotation={[0, Math.PI / 2, 0]} />
        <mesh geometry={SHARED.bikeHubGeo} material={SHARED.mats.silverMat} position={[0, 0.3, -0.5]} rotation={[0, 0, Math.PI / 2]} />

        <mesh geometry={SHARED.bikeWheelGeo} material={SHARED.mats.rubberMat} position={[0, 0.3, 0.52]} rotation={[0, Math.PI / 2, 0]} />
        <mesh geometry={SHARED.bikeRimGeo} material={SHARED.mats.creamMat} position={[0, 0.3, 0.52]} rotation={[0, Math.PI / 2, 0]} />
        <mesh geometry={SHARED.bikeHubGeo} material={SHARED.mats.silverMat} position={[0, 0.3, 0.52]} rotation={[0, 0, Math.PI / 2]} />

        {/* Pastel Mint Step-Through Frame */}
        <mesh geometry={SHARED.bikeBarGeo} material={SHARED.mats.mintMat} position={[0, 0.44, 0.02]} rotation={[Math.PI / 2 + 0.18, 0, 0]} />
        <mesh geometry={SHARED.bikeBarGeo} material={SHARED.mats.mintMat} position={[0, 0.48, -0.18]} rotation={[-0.45, 0, 0]} />
        <mesh geometry={SHARED.bikeShortBarGeo} material={SHARED.mats.silverMat} position={[0, 0.68, 0.42]} rotation={[-0.22, 0, 0]} />
        <mesh geometry={SHARED.bikeHandleGeo} material={SHARED.mats.tanLeatherMat} position={[0, 0.9, 0.38]} rotation={[0, 0, Math.PI / 2]} />

        {/* Front Wicker Basket */}
        <mesh geometry={SHARED.bikeBasketGeo} material={SHARED.mats.wickerMat} position={[0, 0.77, 0.53]} />

        {/* Tan Driver Saddle */}
        <mesh geometry={SHARED.bikeSeatGeo} material={SHARED.mats.tanLeatherMat} position={[0, 0.72, -0.12]} />

        {/* Rear Pillion Rack, Cushion & Footpegs (Chở 2 người) */}
        <mesh geometry={SHARED.bikePillionRackGeo} material={SHARED.mats.silverMat} position={[0, 0.65, -0.49]} />
        <mesh geometry={SHARED.bikePillionCushionGeo} material={SHARED.mats.tanLeatherMat} position={[0, 0.695, -0.5]} />
        <mesh geometry={SHARED.bikeRackStayGeo} material={SHARED.mats.silverMat} position={[-0.06, 0.48, -0.52]} rotation={[-0.14, 0, 0]} />
        <mesh geometry={SHARED.bikeRackStayGeo} material={SHARED.mats.silverMat} position={[0.06, 0.48, -0.52]} rotation={[-0.14, 0, 0]} />
        <mesh geometry={SHARED.bikeFootpegGeo} material={SHARED.mats.silverMat} position={[0, 0.28, -0.49]} rotation={[0, 0, Math.PI / 2]} />
      </group>
    );
  }

  if (vehicle === 'ebike') {
    return (
      <group position={[0, 0, 0]}>
        {/* Rear & Front Wheels */}
        <mesh geometry={SHARED.bikeWheelGeo} material={SHARED.mats.rubberMat} position={[0, 0.3, -0.5]} rotation={[0, Math.PI / 2, 0]} />
        <mesh geometry={SHARED.bikeRimGeo} material={SHARED.mats.royalBlueMat} position={[0, 0.3, -0.5]} rotation={[0, Math.PI / 2, 0]} />
        <mesh geometry={SHARED.bikeHubGeo} material={SHARED.mats.silverMat} position={[0, 0.3, -0.5]} rotation={[0, 0, Math.PI / 2]} />

        <mesh geometry={SHARED.bikeWheelGeo} material={SHARED.mats.rubberMat} position={[0, 0.3, 0.52]} rotation={[0, Math.PI / 2, 0]} />
        <mesh geometry={SHARED.bikeRimGeo} material={SHARED.mats.royalBlueMat} position={[0, 0.3, 0.52]} rotation={[0, Math.PI / 2, 0]} />
        <mesh geometry={SHARED.bikeHubGeo} material={SHARED.mats.silverMat} position={[0, 0.3, 0.52]} rotation={[0, 0, Math.PI / 2]} />

        {/* Sporty Blue & White E-Bike Frame + Battery Pack */}
        <mesh geometry={SHARED.bikeBarGeo} material={SHARED.mats.royalBlueMat} position={[0, 0.54, 0.02]} rotation={[Math.PI / 2 - 0.05, 0, 0]} />
        <mesh geometry={SHARED.bikeBarGeo} material={SHARED.mats.whiteMat} position={[0, 0.46, -0.18]} rotation={[-0.45, 0, 0]} />
        <mesh geometry={SHARED.ebikeBatteryGeo} material={SHARED.mats.darkMat} position={[0, 0.46, 0.04]} rotation={[0.35, 0, 0]} />
        <mesh geometry={SHARED.bikeShortBarGeo} material={SHARED.mats.whiteMat} position={[0, 0.68, 0.42]} rotation={[-0.22, 0, 0]} />
        <mesh geometry={SHARED.bikeHandleGeo} material={SHARED.mats.darkMat} position={[0, 0.9, 0.38]} rotation={[0, 0, Math.PI / 2]} />
        <mesh geometry={SHARED.bikeHeadlampGeo} material={SHARED.mats.cyanGlowMat} position={[0, 0.74, 0.5]} rotation={[Math.PI / 2, 0, 0]} />

        {/* Driver Saddle */}
        <mesh geometry={SHARED.bikeSeatGeo} material={SHARED.mats.darkMat} position={[0, 0.72, -0.12]} />

        {/* Comfy E-Bike Rear Pillion Seat, Backrest & Footpegs (Chở 2 người) */}
        <mesh geometry={SHARED.bikePillionRackGeo} material={SHARED.mats.whiteMat} position={[0, 0.65, -0.49]} />
        <mesh geometry={SHARED.bikePillionCushionGeo} material={SHARED.mats.darkMat} position={[0, 0.7, -0.5]} />
        <mesh geometry={SHARED.ebikeBackrestGeo} material={SHARED.mats.royalBlueMat} position={[0, 0.78, -0.66]} />
        <mesh geometry={SHARED.bikeRackStayGeo} material={SHARED.mats.silverMat} position={[-0.06, 0.48, -0.52]} rotation={[-0.14, 0, 0]} />
        <mesh geometry={SHARED.bikeRackStayGeo} material={SHARED.mats.silverMat} position={[0.06, 0.48, -0.52]} rotation={[-0.14, 0, 0]} />
        <mesh geometry={SHARED.bikeFootpegGeo} material={SHARED.mats.silverMat} position={[0, 0.28, -0.49]} rotation={[0, 0, Math.PI / 2]} />
      </group>
    );
  }

  // Upgraded Red ĐHHP Sport Bicycle with Rear Pillion Cushion & Footpegs (Chở 2 người)
  return (
    <group position={[0, 0, 0]}>
      {/* Rear Wheel */}
      <mesh
        geometry={SHARED.bikeWheelGeo}
        material={SHARED.mats.rubberMat}
        position={[0, 0.3, -0.5]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <mesh
        geometry={SHARED.bikeRimGeo}
        material={SHARED.mats.silverMat}
        position={[0, 0.3, -0.5]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <mesh
        geometry={SHARED.bikeHubGeo}
        material={SHARED.mats.redMat}
        position={[0, 0.3, -0.5]}
        rotation={[0, 0, Math.PI / 2]}
      />
      {/* Front Wheel */}
      <mesh
        geometry={SHARED.bikeWheelGeo}
        material={SHARED.mats.rubberMat}
        position={[0, 0.3, 0.52]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <mesh
        geometry={SHARED.bikeRimGeo}
        material={SHARED.mats.silverMat}
        position={[0, 0.3, 0.52]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <mesh
        geometry={SHARED.bikeHubGeo}
        material={SHARED.mats.redMat}
        position={[0, 0.3, 0.52]}
        rotation={[0, 0, Math.PI / 2]}
      />
      {/* Main Frame Tubes */}
      <mesh
        geometry={SHARED.bikeBarGeo}
        material={SHARED.mats.redMat}
        position={[0, 0.58, 0.02]}
        rotation={[Math.PI / 2 - 0.14, 0, 0]}
      />
      <mesh
        geometry={SHARED.bikeBarGeo}
        material={SHARED.mats.redMat}
        position={[0, 0.48, -0.18]}
        rotation={[-0.45, 0, 0]}
      />
      <mesh
        geometry={SHARED.bikeShortBarGeo}
        material={SHARED.mats.silverMat}
        position={[0, 0.68, 0.42]}
        rotation={[-0.22, 0, 0]}
      />
      {/* Handlebars + Front Light */}
      <mesh
        geometry={SHARED.bikeHandleGeo}
        material={SHARED.mats.darkMat}
        position={[0, 0.89, 0.38]}
        rotation={[0, 0, Math.PI / 2]}
      />
      <mesh
        geometry={SHARED.bikeHeadlampGeo}
        material={SHARED.mats.goldMat}
        position={[0, 0.76, 0.48]}
        rotation={[Math.PI / 2, 0, 0]}
      />
      {/* Driver Saddle */}
      <mesh
        geometry={SHARED.bikeSeatGeo}
        material={SHARED.mats.darkMat}
        position={[0, 0.72, -0.14]}
      />
      {/* Rear Luggage Rack + Pillion Cushion + Footpegs (Yên sau chở 2) */}
      <mesh
        geometry={SHARED.bikePillionRackGeo}
        material={SHARED.mats.silverMat}
        position={[0, 0.64, -0.49]}
      />
      <mesh
        geometry={SHARED.bikePillionCushionGeo}
        material={SHARED.mats.darkMat}
        position={[0, 0.685, -0.5]}
      />
      <mesh
        geometry={SHARED.bikeRackStayGeo}
        material={SHARED.mats.silverMat}
        position={[-0.06, 0.47, -0.52]}
        rotation={[-0.14, 0, 0]}
      />
      <mesh
        geometry={SHARED.bikeRackStayGeo}
        material={SHARED.mats.silverMat}
        position={[0.06, 0.47, -0.52]}
        rotation={[-0.14, 0, 0]}
      />
      <mesh
        geometry={SHARED.bikeFootpegGeo}
        material={SHARED.mats.silverMat}
        position={[0, 0.28, -0.49]}
        rotation={[0, 0, Math.PI / 2]}
      />
    </group>
  );
}
