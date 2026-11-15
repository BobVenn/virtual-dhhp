import * as THREE from 'three';
import { AccessoryType, VehicleType } from '../../types/campus';

// Singleton shared geometries & materials — zero per-frame allocations & minimal GPU overhead
const SHARED = (() => {
  const darkMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45 });
  const royalBlueMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.58 });
  const skyMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.45 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.38 });
  const silverMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.35,
    metalness: 0.55,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.72 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });

  return {
    mats: {
      darkMat,
      royalBlueMat,
      skyMat,
      redMat,
      goldMat,
      silverMat,
      woodMat,
      rubberMat,
    },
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
    skateDeckGeo: new THREE.BoxGeometry(0.26, 0.026, 0.86),
    skateTruckGeo: new THREE.BoxGeometry(0.22, 0.024, 0.04),
    skateWheelGeo: new THREE.CylinderGeometry(0.036, 0.036, 0.032, 10),
    bikeWheelGeo: new THREE.TorusGeometry(0.28, 0.034, 8, 16),
    bikeRimGeo: new THREE.TorusGeometry(0.22, 0.014, 6, 12),
    bikeBarGeo: new THREE.CylinderGeometry(0.02, 0.02, 0.56, 8),
    bikeShortBarGeo: new THREE.CylinderGeometry(0.02, 0.02, 0.42, 8),
    bikeHandleGeo: new THREE.CylinderGeometry(0.016, 0.016, 0.42, 8),
    bikeSeatGeo: new THREE.BoxGeometry(0.14, 0.04, 0.24),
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

  // Low-poly ĐHHP sport bicycle
  return (
    <group position={[0, 0, 0]}>
      {/* Rear Wheel */}
      <mesh
        geometry={SHARED.bikeWheelGeo}
        material={SHARED.mats.rubberMat}
        position={[0, 0.3, -0.48]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <mesh
        geometry={SHARED.bikeRimGeo}
        material={SHARED.mats.silverMat}
        position={[0, 0.3, -0.48]}
        rotation={[0, Math.PI / 2, 0]}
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
      {/* Handlebars */}
      <mesh
        geometry={SHARED.bikeHandleGeo}
        material={SHARED.mats.darkMat}
        position={[0, 0.89, 0.38]}
        rotation={[0, 0, Math.PI / 2]}
      />
      {/* Saddle */}
      <mesh
        geometry={SHARED.bikeSeatGeo}
        material={SHARED.mats.darkMat}
        position={[0, 0.72, -0.14]}
      />
    </group>
  );
}
