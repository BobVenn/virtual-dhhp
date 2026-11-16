import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { TREE_PLACEMENTS } from '../../data/campusData';
import { QualityPreset } from '../../types/campus';
import { isMobileGpuDevice } from '../../utils/mobile';
import {
  getBarkMaps,
  getContactShadowTexture,
  getFoliageTexture,
} from '../../utils/textures';

interface CampusFoliageProps {
  quality: QualityPreset;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function CampusFoliage({ quality }: CampusFoliageProps) {
  const isMobileDevice = useMemo(() => isMobileGpuDevice(), []);

  const shadeTrees = useMemo(() => {
    const nonPalms = TREE_PLACEMENTS.filter((t) => t.id !== 'c5-t1' && t.id !== 'c5-t2');
    return quality === 'low' || isMobileDevice
      ? nonPalms.filter((_, i) => i % 3 !== 2)
      : nonPalms;
  }, [isMobileDevice, quality]);

  // Royal palms (Cau cảnh) framing Nhà C5, Khu A & Central Boulevard median (image_56eafdd7.png)
  const palmTrees = useMemo(() => {
    const courtyardPalms = TREE_PLACEMENTS.filter(
      (t) =>
        t.id === 'c5-t1' ||
        t.id === 'c5-t2' ||
        t.id === 'ka-t1' ||
        t.id === 'ka-t2'
    ).map((t) => ({ x: t.x, z: t.z, scale: t.scale }));

    const boulevardPalmZs = [
      103, 95, 87, 79, 65, 57, 49, 31, 23, 15, 7, -1, -9, -17,
    ];
    const medianPalms = boulevardPalmZs.map((pz) => ({
      x: -18,
      z: pz,
      scale: 0.88,
    }));

    // Hàng cau vua cao dọc lề Đông trục đường Cổng Chính trước panô xanh (per photos image_210f4ac8 & image_03430bb1)
    const eastAvenuePalms = [105, 98, 91, 84, 77, 70].map((pz) => ({
      x: -12.82,
      z: pz,
      scale: 0.98,
    }));

    // Twin Royal Palm rows lining the wide walkway between B7 (z=73.4) and B8-B9 (z=59.5) (image_b736f7f0.png)
    const b7b8PalmXs = [-8, -1, 6, 13, 20];
    const b7b8Palms = [
      ...b7b8PalmXs.map((px) => ({ x: px, z: 72.4, scale: 0.96 })),
      ...b7b8PalmXs.map((px) => ({ x: px, z: 60.0, scale: 0.96 })),
    ];

    return [...courtyardPalms, ...medianPalms, ...eastAvenuePalms, ...b7b8Palms];
  }, []);

  const barkMaps = useMemo(() => getBarkMaps(quality), [quality]);
  const foliageTex = useMemo(() => getFoliageTexture(quality), [quality]);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const bough1Ref = useRef<THREE.InstancedMesh>(null);
  const bough2Ref = useRef<THREE.InstancedMesh>(null);
  const bough3Ref = useRef<THREE.InstancedMesh>(null);
  const shadowRef = useRef<THREE.InstancedMesh>(null);

  const palmTrunkRef = useRef<THREE.InstancedMesh>(null);
  const palmCrownRef = useRef<THREE.InstancedMesh>(null);

  const castTrunkShadows = quality === 'ultra' && !isMobileDevice;
  const receiveFoliageShadows = quality !== 'low' && !isMobileDevice;

  useLayoutEffect(() => {
    if (
      !trunkRef.current ||
      !bough1Ref.current ||
      !bough2Ref.current ||
      !bough3Ref.current ||
      !shadowRef.current
    ) {
      return;
    }

    shadeTrees.forEach((tree, i) => {
      const yaw = (i * 2.17) % (Math.PI * 2);
      const s = tree.scale;
      const isPine = tree.variant === 'pine';

      // Trunk with slight natural lean
      _dummy.position.set(tree.x, 1.45 * s, tree.z);
      _dummy.rotation.set(0.02, yaw, -0.02);
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      trunkRef.current!.setMatrixAt(i, _dummy.matrix);

      // Lower-main broad canopy cluster
      _dummy.position.set(tree.x, (isPine ? 3.5 : 3.7) * s, tree.z);
      _dummy.rotation.set(0.04, yaw, 0.03);
      _dummy.scale.set(
        (isPine ? 1.05 : 1.48) * s,
        (isPine ? 1.45 : 1.05) * s,
        (isPine ? 1.05 : 1.48) * s
      );
      _dummy.updateMatrix();
      bough1Ref.current!.setMatrixAt(i, _dummy.matrix);

      // Upper-sunlit crown cluster
      _dummy.position.set(
        tree.x + Math.cos(yaw) * 0.36 * s,
        (isPine ? 4.9 : 4.85) * s,
        tree.z + Math.sin(yaw) * 0.36 * s
      );
      _dummy.rotation.set(-0.05, yaw + 1.1, 0.04);
      _dummy.scale.set(
        (isPine ? 0.78 : 1.12) * s,
        (isPine ? 1.2 : 0.88) * s,
        (isPine ? 0.78 : 1.12) * s
      );
      _dummy.updateMatrix();
      bough2Ref.current!.setMatrixAt(i, _dummy.matrix);

      // Side asymmetric organic sub-crown
      _dummy.position.set(
        tree.x - Math.cos(yaw + 0.8) * 0.55 * s,
        (isPine ? 4.1 : 4.0) * s,
        tree.z - Math.sin(yaw + 0.8) * 0.55 * s
      );
      _dummy.rotation.set(0.06, yaw + 2.3, -0.04);
      _dummy.scale.set(0.95 * s, 0.82 * s, 0.95 * s);
      _dummy.updateMatrix();
      bough3Ref.current!.setMatrixAt(i, _dummy.matrix);

      // Ground contact AO shadow
      _dummy.position.set(tree.x, 0.024, tree.z);
      _dummy.rotation.set(-Math.PI / 2, 0, 0);
      _dummy.scale.set(s * 4.4, s * 4.4, 1);
      _dummy.updateMatrix();
      shadowRef.current!.setMatrixAt(i, _dummy.matrix);

      if (tree.variant === 'maple') {
        _color.set(i % 2 === 0 ? '#507839' : '#5e8441');
      } else if (tree.variant === 'pine') {
        _color.set(i % 2 === 0 ? '#2b5139' : '#335d42');
      } else {
        _color.set(i % 2 === 0 ? '#3b6432' : '#46723a');
      }
      bough1Ref.current!.setColorAt(i, _color);
      _color.offsetHSL(0.01, -0.02, 0.05);
      bough2Ref.current!.setColorAt(i, _color);
      _color.offsetHSL(-0.01, 0.01, -0.04);
      bough3Ref.current!.setColorAt(i, _color);
    });

    [trunkRef, bough1Ref, bough2Ref, bough3Ref, shadowRef].forEach((r) => {
      if (!r.current) return;
      r.current.instanceMatrix.needsUpdate = true;
      if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
      r.current.computeBoundingSphere();
    });
  }, [shadeTrees]);

  useLayoutEffect(() => {
    if (!palmTrunkRef.current || !palmCrownRef.current) return;
    palmTrees.forEach((p, i) => {
      const s = p.scale;
      _dummy.position.set(p.x, 2.7 * s, p.z);
      _dummy.rotation.set(0, i * 0.9, 0);
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      palmTrunkRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(p.x, 5.4 * s, p.z);
      _dummy.scale.set(1.65 * s, 0.72 * s, 1.65 * s);
      _dummy.updateMatrix();
      palmCrownRef.current!.setMatrixAt(i, _dummy.matrix);
    });
    palmTrunkRef.current.instanceMatrix.needsUpdate = true;
    palmCrownRef.current.instanceMatrix.needsUpdate = true;
    palmTrunkRef.current.computeBoundingSphere();
    palmCrownRef.current.computeBoundingSphere();
  }, [palmTrees]);

  const segs =
    quality === 'low' || isMobileDevice ? 7 : quality === 'high' ? 9 : 11;

  return (
    <group name="campus-foliage">
      {/* Ground Contact AO Shadows under trees */}
      <instancedMesh
        ref={shadowRef}
        args={[undefined, undefined, shadeTrees.length]}
        frustumCulled={false}
        userData={{ noShadow: true }}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={shadowTex}
          transparent
          depthWrite={false}
          opacity={0.7}
        />
      </instancedMesh>

      {/* Realistic Textured Tree Trunks */}
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, shadeTrees.length]}
        castShadow={castTrunkShadows}
        receiveShadow={receiveFoliageShadows}
        frustumCulled={false}
        userData={{ noCastShadow: !castTrunkShadows }}
      >
        <cylinderGeometry args={[0.17, 0.34, 2.9, 8]} />
        <meshStandardMaterial
          map={barkMaps.map}
          bumpMap={quality === 'low' ? undefined : barkMaps.bumpMap}
          bumpScale={0.04}
          roughness={0.92}
        />
      </instancedMesh>

      {/* Layered Botanical Foliage Crowns (Smooth Leaf-Textured Cutout, NO alpha-test shadow pass) */}
      <instancedMesh
        ref={bough1Ref}
        args={[undefined, undefined, shadeTrees.length]}
        castShadow={false}
        receiveShadow={receiveFoliageShadows}
        frustumCulled={false}
        userData={{ noCastShadow: true }}
      >
        <sphereGeometry args={[1.45, segs, Math.max(6, segs - 2)]} />
        <meshStandardMaterial
          map={foliageTex}
          alphaTest={0.35}
          side={THREE.DoubleSide}
          roughness={0.82}
          metalness={0.02}
        />
      </instancedMesh>

      <instancedMesh
        ref={bough2Ref}
        args={[undefined, undefined, shadeTrees.length]}
        castShadow={false}
        receiveShadow={receiveFoliageShadows}
        frustumCulled={false}
        userData={{ noCastShadow: true }}
      >
        <sphereGeometry args={[1.3, segs, Math.max(6, segs - 2)]} />
        <meshStandardMaterial
          map={foliageTex}
          alphaTest={0.35}
          side={THREE.DoubleSide}
          roughness={0.8}
          metalness={0.02}
        />
      </instancedMesh>

      <instancedMesh
        ref={bough3Ref}
        args={[undefined, undefined, shadeTrees.length]}
        castShadow={false}
        receiveShadow={receiveFoliageShadows}
        frustumCulled={false}
        userData={{ noCastShadow: true }}
      >
        <sphereGeometry args={[1.25, segs, Math.max(6, segs - 2)]} />
        <meshStandardMaterial
          map={foliageTex}
          alphaTest={0.35}
          side={THREE.DoubleSide}
          roughness={0.82}
          metalness={0.02}
        />
      </instancedMesh>

      {/* Courtyard Royal Palms (Cau cảnh) */}
      {palmTrees.length > 0 && (
        <>
          <instancedMesh
            ref={palmTrunkRef}
            args={[undefined, undefined, palmTrees.length]}
            castShadow={castTrunkShadows}
            frustumCulled={false}
            userData={{ noCastShadow: !castTrunkShadows }}
          >
            <cylinderGeometry args={[0.13, 0.22, 5.4, 8]} />
            <meshStandardMaterial color="#8f887d" roughness={0.86} />
          </instancedMesh>
          <instancedMesh
            ref={palmCrownRef}
            args={[undefined, undefined, palmTrees.length]}
            castShadow={false}
            receiveShadow={receiveFoliageShadows}
            frustumCulled={false}
            userData={{ noCastShadow: true }}
          >
            <sphereGeometry args={[1.35, 9, 7]} />
            <meshStandardMaterial
              map={foliageTex}
              color="#4c7a3b"
              alphaTest={0.35}
              side={THREE.DoubleSide}
              roughness={0.78}
            />
          </instancedMesh>
        </>
      )}
    </group>
  );
}
