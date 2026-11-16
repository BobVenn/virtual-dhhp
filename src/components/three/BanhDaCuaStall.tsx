import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BANH_DA_CUA_BOWL_POS_BY_SEAT,
  BANH_DA_CUA_VENDOR_ID,
  SIDEWALK_DINING_TABLES,
} from '../../data/banhDaCuaStall';
import {
  DiningOrderState,
  QualityPreset,
  RemotePlayerState,
  WorldInteractable,
} from '../../types/campus';
import { getSignMaterial } from '../../utils/materials';
import { FoodDishMesh } from './FoodDishMesh';

interface BanhDaCuaStallProps {
  quality: QualityPreset;
  remotePlayers: RemotePlayerState[];
  seatedInteractable: WorldInteractable | null;
  diningOrder: DiningOrderState | null;
  nearbyInteractableId: string | null;
}

let cachedBanhDaCuaSignTex: THREE.CanvasTexture | null = null;

function createBanhDaCuaSignTexture(): THREE.CanvasTexture {
  if (cachedBanhDaCuaSignTex) return cachedBanhDaCuaSignTex;
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 240;
  const ctx =
    canvas.getContext('2d', { willReadFrequently: true }) || canvas.getContext('2d');
  if (ctx) {
    ctx.scale(0.75, 0.75);
    const grad = ctx.createLinearGradient(0, 0, 1024, 320);
    grad.addColorStop(0, '#0ea5e9');
    grad.addColorStop(0.6, '#38bdf8');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 320);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, 1000, 296);

    // Classic hand-painted Vietnamese street-food banner style
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 10;
    ctx.font = '800 72px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.strokeText('BÁNH ĐA CUA - PHỞ TÁI', 435, 118, 760);
    ctx.fillText('BÁNH ĐA CUA - PHỞ TÁI', 435, 118, 760);

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 6;
    ctx.font = '800 40px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.strokeText('BÚN CÁ · MIẾN TRỘN · CHÚC QUÝ KHÁCH NGON MIỆNG', 435, 198, 760);
    ctx.fillText('BÚN CÁ · MIẾN TRỘN · CHÚC QUÝ KHÁCH NGON MIỆNG', 435, 198, 760);

    ctx.fillStyle = '#e0f2fe';
    ctx.font = '700 28px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('ĐỐI DIỆN CỔNG B ĐH HẢI PHÒNG · 171 PHAN ĐĂNG LƯU (6H - 20H)', 435, 266, 760);

    // Bowl emblem on right (matching banner in photo)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(905, 158, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c2410c';
    ctx.beginPath();
    ctx.arc(905, 158, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(886, 146, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(926, 168, 18, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  cachedBanhDaCuaSignTex = tex;
  return tex;
}

export function BanhDaCuaStall({
  quality,
  remotePlayers,
  seatedInteractable,
  diningOrder,
  nearbyInteractableId,
}: BanhDaCuaStallProps) {
  const isLow = quality === 'low';
  const castShad = true;
  const vendorRightArmRef = useRef<THREE.Group>(null);
  const vendorLeftArmRef = useRef<THREE.Group>(null);
  const potSteam1Ref = useRef<THREE.Mesh>(null);
  const potSteam2Ref = useRef<THREE.Mesh>(null);
  const markerRef = useRef<THREE.Mesh>(null);

  const signTex = useMemo(() => createBanhDaCuaSignTexture(), []);

  const mats = useMemo(
    () => ({
      wallCream: new THREE.MeshStandardMaterial({ color: '#e9decb', roughness: 0.85 }),
      awningRed: new THREE.MeshStandardMaterial({
        color: '#a8362a',
        roughness: 0.78,
        side: THREE.DoubleSide,
      }),
      steel: new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        roughness: 0.3,
        metalness: 0.72,
      }),
      darkIron: new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.52,
        metalness: 0.6,
      }),
      glass: new THREE.MeshStandardMaterial({
        color: '#dbeafe',
        roughness: 0.14,
        metalness: 0.1,
        transparent: true,
        opacity: 0.36,
      }),
      plasticRed: new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.56 }),
      plasticBlue: new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.56 }),
      plasticGreen: new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.6 }),
      apronRed: new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.72 }),
      sweaterCream: new THREE.MeshStandardMaterial({ color: '#f3efe6', roughness: 0.8 }),
      jeansBlue: new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.82 }),
      skin: new THREE.MeshStandardMaterial({ color: '#ecc09e', roughness: 0.62 }),
      hairDark: new THREE.MeshStandardMaterial({ color: '#1c1612', roughness: 0.85 }),
      concretePole: new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.88 }),
    }),
    []
  );

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  // Animate Cô Bán Hàng blanching noodles & rising stockpot steam
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const isBusy =
      nearbyInteractableId === BANH_DA_CUA_VENDOR_ID ||
      diningOrder?.status === 'waiting_15s';
    const speed = isBusy ? 5.2 : 2.1;

    if (vendorRightArmRef.current) {
      vendorRightArmRef.current.rotation.x = -0.78 + Math.sin(t * speed) * 0.22;
    }
    if (vendorLeftArmRef.current) {
      vendorLeftArmRef.current.rotation.x = -0.64 + Math.cos(t * speed * 0.85) * 0.14;
    }

    if (potSteam1Ref.current) {
      const p1 = (t * 0.55) % 1;
      potSteam1Ref.current.position.y = 0.85 + p1 * 0.65;
      potSteam1Ref.current.scale.setScalar(0.8 + p1 * 1.35);
      (potSteam1Ref.current.material as THREE.MeshBasicMaterial).opacity =
        0.38 * (1 - p1);
    }
    if (potSteam2Ref.current) {
      const p2 = (t * 0.55 + 0.5) % 1;
      potSteam2Ref.current.position.y = 0.85 + p2 * 0.65;
      potSteam2Ref.current.scale.setScalar(0.8 + p2 * 1.35);
      (potSteam2Ref.current.material as THREE.MeshBasicMaterial).opacity =
        0.35 * (1 - p2);
    }

    if (markerRef.current) {
      markerRef.current.position.y = 2.25 + Math.sin(t * 2.6) * 0.08;
      markerRef.current.rotation.y = t * 1.5;
    }
  });

  // Compute active served bowls on every sidewalk table (local + remote players eating)
  const activeTableBowls = useMemo(() => {
    const list: { key: string; dishId: NonNullable<DiningOrderState['dishId']>; pos: [number, number, number] }[] = [];
    if (
      seatedInteractable &&
      diningOrder?.status === 'eating' &&
      BANH_DA_CUA_BOWL_POS_BY_SEAT.has(seatedInteractable.id)
    ) {
      const pos = BANH_DA_CUA_BOWL_POS_BY_SEAT.get(seatedInteractable.id)!;
      list.push({
        key: `local-${seatedInteractable.id}`,
        dishId: diningOrder.dishId,
        pos,
      });
    }

    for (let i = 0; i < remotePlayers.length; i++) {
      const rp = remotePlayers[i];
      if (
        rp.seatId &&
        rp.activity === 'eating' &&
        rp.diningDish &&
        BANH_DA_CUA_BOWL_POS_BY_SEAT.has(rp.seatId)
      ) {
        const pos = BANH_DA_CUA_BOWL_POS_BY_SEAT.get(rp.seatId)!;
        list.push({
          key: `rp-${rp.id}-${rp.seatId}`,
          dishId: rp.diningDish,
          pos,
        });
      }
    }
    return list;
  }, [diningOrder, remotePlayers, seatedInteractable]);

  return (
    <group name="banh-da-cua-stall-cong-b">
      {/* =========================================================
          1. MẶT TIỀN QUÁN, BIỂN HIỆU XANH & MÁI BẠT ĐỎ (z = 128..135)
      ========================================================= */}
      {/* Back shopfront masonry & grilled window */}
      <mesh position={[-16.0, 2.0, 134.85]} material={mats.wallCream} receiveShadow={castShad}>
        <boxGeometry args={[10.4, 4.0, 0.35]} />
      </mesh>
      <mesh position={[-18.6, 1.85, 134.62]} material={mats.darkIron}>
        <boxGeometry args={[2.6, 1.5, 0.08]} />
      </mesh>
      <mesh position={[-13.0, 1.25, 134.62]} material={mats.darkIron}>
        <boxGeometry args={[1.6, 2.5, 0.08]} />
      </mesh>

      {/* Overhead blue signboard (Biển hiệu "BÁNH ĐA CUA - PHỞ TÁI") */}
      <mesh position={[-16.0, 3.05, 134.48]} material={mats.darkIron}>
        <boxGeometry args={[6.55, 2.02, 0.08]} />
      </mesh>
      <mesh position={[-16.0, 3.05, 134.42]} rotation={[0, Math.PI, 0]} material={getSignMaterial(signTex)}>
        <planeGeometry args={[6.4, 1.9]} />
      </mesh>

      {/* Sloped Red Tarp Awning (Mái bạt đỏ che quầy & bàn vỉa hè) */}
      <mesh
        position={[-16.0, 3.12, 131.35]}
        rotation={[0.14, 0, 0]}
        material={mats.awningRed}
        castShadow={castShad}
      >
        <boxGeometry args={[10.4, 0.06, 6.8]} />
      </mesh>
      {/* Front awning valance strip */}
      <mesh position={[-16.0, 2.58, 128.0]} material={mats.awningRed}>
        <boxGeometry args={[10.4, 0.28, 0.05]} />
      </mesh>
      {/* Steel awning corner poles */}
      {[-21.0, -11.0].map((px, i) => (
        <mesh key={`aw-pole-${i}`} position={[px, 1.35, 128.0]} material={mats.darkIron} castShadow={castShad}>
          <cylinderGeometry args={[0.045, 0.05, 2.7, 8]} />
        </mesh>
      ))}

      {/* Street utility pole + grey electrical box on left edge (image_7d20c021.png) */}
      <group position={[-20.8, 0, 128.1]}>
        <mesh position={[0, 3.2, 0]} material={mats.concretePole} castShadow={castShad}>
          <cylinderGeometry args={[0.14, 0.18, 6.4, 10]} />
        </mesh>
        <mesh position={[0.18, 1.45, 0]} material={mats.steel}>
          <boxGeometry args={[0.28, 0.62, 0.34]} />
        </mesh>
      </group>

      {/* =========================================================
          2. TỦ KÍNH NGUYÊN LIỆU, NỒI NƯỚC DÙNG & RỔ BÁNH ĐA
      ========================================================= */}
      <group name="bdc-serving-counter">
        {/* Stainless prep base */}
        <mesh position={[-16.3, 0.45, 132.9]} material={mats.steel} castShadow={castShad} receiveShadow={castShad}>
          <boxGeometry args={[3.2, 0.9, 1.05]} />
        </mesh>
        {/* Glass showcase (tủ kính) */}
        <mesh position={[-16.3, 1.24, 132.9]} material={mats.glass}>
          <boxGeometry args={[3.15, 0.68, 0.98]} />
        </mesh>
        {/* Red plastic basket on top of glass case (image_1f6d4e74.png) */}
        <mesh position={[-17.4, 1.7, 132.85]} material={mats.plasticRed}>
          <cylinderGeometry args={[0.24, 0.18, 0.24, 10]} />
        </mesh>

        {/* Stainless food topping trays inside the glass case */}
        {[
          { x: -17.35, z: 132.72, color: '#9a3412' }, // Bánh đa đỏ
          { x: -16.8, z: 132.72, color: '#fef9c3' }, // Bánh phở trắng
          { x: -16.25, z: 132.72, color: '#15803d' }, // Rau muống / hành
          { x: -15.7, z: 132.72, color: '#be123c' }, // Thịt bò tái
          { x: -15.15, z: 132.72, color: '#78350f' }, // Chả lá lốt / mọc
          { x: -16.5, z: 133.1, color: '#ea580c' }, // Tôm / gạch cua
          { x: -15.5, z: 133.1, color: '#facc15' }, // Hành phi
        ].map((tray, i) => (
          <group key={`tray-${i}`} position={[tray.x, 0.96, tray.z]}>
            <mesh material={mats.steel}>
              <boxGeometry args={[0.46, 0.08, 0.34]} />
            </mesh>
            <mesh position={[0, 0.05, 0]}>
              <boxGeometry args={[0.4, 0.04, 0.28]} />
              <meshStandardMaterial color={tray.color} roughness={0.76} />
            </mesh>
          </group>
        ))}

        {/* Boiling broth stockpot beside glass counter (image_321d4d21.png) */}
        <group position={[-13.85, 0, 132.85]}>
          <mesh position={[0, 0.22, 0]} material={mats.darkIron} castShadow={castShad}>
            <cylinderGeometry args={[0.38, 0.42, 0.44, 12]} />
          </mesh>
          <mesh position={[0, 0.62, 0]} material={mats.steel} castShadow={castShad}>
            <cylinderGeometry args={[0.34, 0.33, 0.42, 16]} />
          </mesh>
          {/* Simmering crab broth inside */}
          <mesh position={[0, 0.78, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.31, 16]} />
            <meshStandardMaterial color="#b45309" roughness={0.28} />
          </mesh>
          {/* Rising steam puffs */}
          <mesh ref={potSteam1Ref} position={[-0.06, 0.95, 0]}>
            <sphereGeometry args={[0.14, 8, 8]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.32} depthWrite={false} />
          </mesh>
          <mesh ref={potSteam2Ref} position={[0.08, 1.15, 0.05]}>
            <sphereGeometry args={[0.13, 8, 8]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.28} depthWrite={false} />
          </mesh>
        </group>

        {/* Green & metal noodle baskets on red plastic chairs beside pot (image_321d4d21.png) */}
        <group position={[-12.85, 0, 133.1]}>
          <mesh position={[0, 0.22, 0]} material={mats.plasticRed}>
            <boxGeometry args={[0.38, 0.44, 0.38]} />
          </mesh>
          <mesh position={[0, 0.54, 0]} material={mats.plasticGreen}>
            <cylinderGeometry args={[0.25, 0.18, 0.2, 12]} />
          </mesh>
          <mesh position={[0, 0.63, 0]}>
            <sphereGeometry args={[0.21, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.85} />
          </mesh>
        </group>
      </group>

      {/* =========================================================
          3. CÔ BÁN HÀNG (Áo len kem + Tạp dề đỏ + Quần jean xanh)
      ========================================================= */}
      <group position={[-15.65, 0, 133.78]} rotation={[0, Math.PI, 0]}>
        {/* Legs (jeans) */}
        <mesh position={[-0.1, 0.36, 0]} material={mats.jeansBlue} castShadow={castShad}>
          <capsuleGeometry args={[0.08, 0.42, 4, 8]} />
        </mesh>
        <mesh position={[0.1, 0.36, 0]} material={mats.jeansBlue} castShadow={castShad}>
          <capsuleGeometry args={[0.08, 0.42, 4, 8]} />
        </mesh>
        {/* Torso (cream knit sweater + red apron) */}
        <mesh position={[0, 1.0, 0]} material={mats.sweaterCream} castShadow={castShad}>
          <capsuleGeometry args={[0.21, 0.36, 4, 10]} />
        </mesh>
        <mesh position={[0, 0.94, 0.17]} material={mats.apronRed}>
          <boxGeometry args={[0.34, 0.56, 0.08]} />
        </mesh>
        {/* Head & short dark hair */}
        <mesh position={[0, 1.54, 0]} material={mats.skin} castShadow={castShad}>
          <sphereGeometry args={[0.165, 12, 10]} />
        </mesh>
        <mesh position={[0, 1.59, -0.02]} material={mats.hairDark}>
          <sphereGeometry args={[0.172, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
        </mesh>
        <mesh position={[-0.055, 1.55, 0.145]}>
          <sphereGeometry args={[0.018, 6, 6]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0.055, 1.55, 0.145]}>
          <sphereGeometry args={[0.018, 6, 6]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        {/* Left & Right arms holding stainless tongs */}
        <group ref={vendorLeftArmRef} position={[-0.25, 1.2, 0]}>
          <mesh position={[0, -0.18, 0]} material={mats.sweaterCream} castShadow={castShad}>
            <capsuleGeometry args={[0.062, 0.3, 4, 8]} />
          </mesh>
          <mesh position={[0, -0.38, 0]} material={mats.skin}>
            <sphereGeometry args={[0.058, 8, 8]} />
          </mesh>
        </group>
        <group ref={vendorRightArmRef} position={[0.25, 1.2, 0]}>
          <mesh position={[0, -0.18, 0]} material={mats.sweaterCream} castShadow={castShad}>
            <capsuleGeometry args={[0.062, 0.3, 4, 8]} />
          </mesh>
          <mesh position={[0, -0.38, 0]} material={mats.skin}>
            <sphereGeometry args={[0.058, 8, 8]} />
          </mesh>
          {/* Stainless tongs (kẹp gắp bánh đa) */}
          <mesh position={[0, -0.4, 0.12]} rotation={[Math.PI / 2, 0, 0]} material={mats.steel}>
            <boxGeometry args={[0.025, 0.24, 0.015]} />
          </mesh>
        </group>

        {/* Highlight diamond above vendor when near or cooking 15s */}
        <mesh ref={markerRef} position={[0, 2.25, 0]}>
          <octahedronGeometry args={[0.14, 0]} />
          <meshStandardMaterial
            color={nearbyInteractableId === BANH_DA_CUA_VENDOR_ID ? '#facc15' : '#fb923c'}
            emissive={nearbyInteractableId === BANH_DA_CUA_VENDOR_ID ? '#eab308' : '#ea580c'}
            emissiveIntensity={0.6}
          />
        </mesh>
      </group>

      {/* =========================================================
          4. BÀN GHẾ NHỰA ĐỎ XANH RẢI RA XUNG QUANH VỈA HÈ (6 Bàn, 18 Ghế)
      ========================================================= */}
      {SIDEWALK_DINING_TABLES.map((table) => (
        <group key={table.id}>
          {/* Red plastic sidewalk table */}
          <group position={[table.x, 0, table.z]} rotation={[0, table.rotY, 0]}>
            <mesh position={[0, 0.5, 0]} material={mats.plasticRed} castShadow={castShad} receiveShadow={castShad}>
              <boxGeometry args={[0.78, 0.035, 0.56]} />
            </mesh>
            {[
              [-0.32, -0.22],
              [0.32, -0.22],
              [-0.32, 0.22],
              [0.32, 0.22],
            ].map(([lx, lz], li) => (
              <mesh key={li} position={[lx, 0.245, lz]} material={mats.plasticRed} castShadow={castShad}>
                <cylinderGeometry args={[0.022, 0.018, 0.49, 6]} />
              </mesh>
            ))}
            {/* Chopstick holder & chili sauce bottle on table */}
            <mesh position={[0, 0.57, 0]}>
              <cylinderGeometry args={[0.035, 0.032, 0.11, 8]} />
              <meshStandardMaterial color="#b45309" roughness={0.75} />
            </mesh>
            <mesh position={[0.09, 0.56, -0.04]}>
              <cylinderGeometry args={[0.022, 0.024, 0.1, 8]} />
              <meshStandardMaterial color="#ef4444" roughness={0.35} />
            </mesh>
          </group>

          {/* 3 Plastic chairs (red & blue) around each table */}
          {table.seats.map((seat) => {
            const chairMat = seat.chairColor === 'blue' ? mats.plasticBlue : mats.plasticRed;
            const isHighlighted =
              nearbyInteractableId === seat.id || seatedInteractable?.id === seat.id;
            return (
              <group key={seat.id} position={[seat.x, 0, seat.z]} rotation={[0, seat.yaw, 0]}>
                <mesh position={[0, 0.34, 0]} material={chairMat} castShadow={castShad} receiveShadow={castShad}>
                  <boxGeometry args={[0.36, 0.035, 0.36]} />
                </mesh>
                {/* Backrest facing away from table (-Z in seat local space) */}
                <mesh position={[0, 0.53, -0.165]} rotation={[-0.08, 0, 0]} material={chairMat} castShadow={castShad}>
                  <boxGeometry args={[0.35, 0.35, 0.03]} />
                </mesh>
                {[
                  [-0.14, -0.14],
                  [0.14, -0.14],
                  [-0.14, 0.14],
                  [0.14, 0.14],
                ].map(([cx, cz], ci) => (
                  <mesh key={ci} position={[cx, 0.17, cz]} material={chairMat}>
                    <cylinderGeometry args={[0.018, 0.014, 0.34, 6]} />
                  </mesh>
                ))}
                {isHighlighted && (
                  <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[0.26, 0.32, 16]} />
                    <meshBasicMaterial color="#facc15" side={THREE.DoubleSide} />
                  </mesh>
                )}
              </group>
            );
          })}
        </group>
      ))}

      {/* =========================================================
          5. BÁT BÁNH ĐA CUA / PHỞ TÁI ĐANG ĂN TRÊN BÀN (LOCAL + MULTIPLAYER)
      ========================================================= */}
      {activeTableBowls.map((bowl) => (
        <FoodDishMesh
          key={bowl.key}
          dishId={bowl.dishId}
          position={bowl.pos}
          scale={1.15}
          withSteam={!isLow}
          castShadow={castShad}
        />
      ))}
    </group>
  );
}
