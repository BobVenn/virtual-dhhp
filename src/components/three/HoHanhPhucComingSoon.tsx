import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CampusCollider, LandmarkData, QualityPreset } from '../../types/campus';
import {
  getPBRPavingMaps,
  getTiledPBRMaps,
  PBRMapSet,
} from '../../utils/textures';

interface HoHanhPhucComingSoonProps {
  quality: QualityPreset;
}

export const HO_HANH_PHUC_CENTER: [number, number, number] = [-51.2, 0, 150.0];

// Fenced central covered zone (leaves wide 4.8m–6.8m stone promenades & 4 surrounding asphalt roads 100% walkable)
export const HO_HANH_PHUC_COLLIDERS: CampusCollider[] = [
  {
    id: 'col-hhp-cover-zone',
    type: 'box',
    minX: -67.0,
    maxX: -35.4,
    minZ: 132.2,
    maxZ: 167.8,
    minY: 0,
    maxY: 6.2,
  },
];

// Standalone fast-travel target for Radar Minimap & Live Map (kept separate from the 17 campus academic landmarks)
export const HO_HANH_PHUC_LANDMARK_PREVIEW: LandmarkData = {
  id: 'vuon_hoa_ho_hanh_phuc',
  code: 'Hồ Hạnh Phúc',
  name: 'Vườn hoa Hồ Hạnh Phúc (Coming Soon)',
  subtitle: 'Đối diện Khu C · Đường Phan Đăng Lưu',
  departments: ['Khu dạo bộ ven hồ', 'Quảng trường hoa văn (Sắp ra mắt)'],
  zone: 'south_gates',
  category: 'Không gian xanh mở rộng',
  position: [-51.2, 0, 150.0],
  interactPosition: [-51.2, 0, 129.0],
  interactRadius: 8.0,
  spawnFocusPosition: [-51.2, 0, 128.4],
  footprint: {
    x: -51.2,
    z: 150.0,
    width: 31.6,
    depth: 35.6,
    color: '#0f766e',
    shortLabel: 'Hồ Hạnh Phúc',
  },
  summary: 'Khu vực Vườn hoa Hồ Hạnh Phúc đối diện Trường ĐH Hải Phòng đang được hoàn thiện.',
  architectureNote: 'Bốn tuyến đường bao quanh đã mở thông để dạo bộ trước ngày khánh thành.',
  needsRealPhoto: false,
  photoStatusNote: 'Coming Soon',
  memories: [],
};

function createMainPortalBannerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 1024, 384);
    bg.addColorStop(0, '#0b2942');
    bg.addColorStop(0.5, '#0f4c5c');
    bg.addColorStop(1, '#0b2942');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 384);

    // Subtle architectural double border
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 10;
    ctx.strokeRect(16, 16, 992, 352);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 3;
    ctx.strokeRect(30, 30, 964, 324);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 28px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('KHÔNG GIAN DẠO BỘ & HẸN HÒ MỚI ĐỐI DIỆN ĐH HẢI PHÒNG', 512, 78, 920);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 68px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('VƯỜN HOA HỒ HẠNH PHÚC', 512, 166, 930);

    // Gold Coming Soon ribbon bar
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(192, 198, 640, 86, 18);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 50px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('COMING SOON · SẮP RA MẮT', 512, 258, 600);

    ctx.fillStyle = '#fef3c7';
    ctx.font = '600 27px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('Mời bạn đi dạo vòng quanh 4 tuyến đường bao quanh công viên!', 512, 330, 900);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createSideHoardingBannerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 1024, 0);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.5, '#115e59');
    bg.addColorStop(1, '#0f172a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, 1000, 232);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 56px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('COMING SOON · VƯỜN HOA HỒ HẠNH PHÚC', 512, 118, 940);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 32px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('ĐANG THI CÔNG HOÀN THIỆN · HÃY ĐÓN CHỜ NHÉ!', 512, 188, 920);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createSkyTarpEmblemTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#0c4a6e');
    grad.addColorStop(0.5, '#0f766e');
    grad.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Diagonal subtle fabric weave stripes
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 6;
    for (let i = -512; i < 1536; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 512, 512);
      ctx.stroke();
    }

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 14;
    ctx.strokeRect(22, 22, 980, 468);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 112px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('COMING SOON', 512, 206, 920);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 66px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('VƯỜN HOA HỒ HẠNH PHÚC', 512, 318, 920);

    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 36px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('ĐANG ẤP Ủ BẤT NGỜ LỚN DÀNH CHO SINH VIÊN ĐHHP', 512, 412, 920);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Builds a realistic sculpted draped cloth / ceremonial tarpaulin mesh covering the central park plot.
 */
function createDrapedTarpaulinGeometry(width: number, depth: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, depth, 36, 40);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const halfW = width * 0.5;
  const halfD = depth * 0.5;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / halfW; // -1..1
    const nz = z / halfD; // -1..1

    // Smooth edge falloff so edges tuck cleanly inside the hoarding down to ~1.05m
    const edgeFactor = Math.max(0, 1 - Math.pow(Math.max(Math.abs(nx), Math.abs(nz)), 2.4));

    // Central grand peak + two subtle secondary peaks hinting at hidden architectural structures underneath
    const rCenter = Math.hypot(nx * 0.92, nz * 0.88);
    const mainPeak = Math.exp(-rCenter * rCenter * 2.15) * 4.35;

    const rSub1 = Math.hypot((nx + 0.42) * 1.5, (nz - 0.34) * 1.5);
    const rSub2 = Math.hypot((nx - 0.42) * 1.5, (nz + 0.32) * 1.5);
    const subPeaks = (Math.exp(-rSub1 * rSub1 * 3.0) + Math.exp(-rSub2 * rSub2 * 3.0)) * 1.35;

    // Gentle radial fabric drape folds
    const angle = Math.atan2(nz, nx);
    const radialFolds = Math.cos(angle * 10) * 0.12 * Math.min(1, rCenter * 1.4) * edgeFactor;

    const y = 0.95 + (mainPeak + subPeaks) * edgeFactor + radialFolds;
    pos.setY(i, y);
  }

  geo.computeVertexNormals();
  return geo;
}

export function HoHanhPhucComingSoon({ quality }: HoHanhPhucComingSoonProps) {
  const isLow = quality === 'low';
  const balloonsRef = useRef<THREE.Group>(null);

  const pavingMaps = useMemo(() => getPBRPavingMaps(quality), [quality]);
  const promenadePavingProps = useMemo(() => {
    const set: PBRMapSet = getTiledPBRMaps(pavingMaps, `hhp-pav-${quality}`, 18, 20);
    return {
      map: set.map,
      bumpMap: isLow ? undefined : set.bumpMap,
      bumpScale: 0.04,
      roughnessMap: isLow ? undefined : set.roughnessMap,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.36,
    };
  }, [isLow, pavingMaps, quality]);

  const portalTex = useMemo(() => createMainPortalBannerTexture(), []);
  const sideBannerTex = useMemo(() => createSideHoardingBannerTexture(), []);
  const skyEmblemTex = useMemo(() => createSkyTarpEmblemTexture(), []);
  const tarpGeo = useMemo(() => createDrapedTarpaulinGeometry(29.2, 33.2), []);

  const mats = useMemo(
    () => ({
      curbStone: new THREE.MeshStandardMaterial({ color: '#b7b0a2', roughness: 0.86 }),
      mosaicCream: new THREE.MeshStandardMaterial({ color: '#e7dfd1', roughness: 0.82 }),
      mosaicTerracotta: new THREE.MeshStandardMaterial({ color: '#c26d53', roughness: 0.84 }),
      hoardPanelDark: new THREE.MeshStandardMaterial({
        color: '#163042',
        roughness: 0.62,
        metalness: 0.18,
      }),
      hoardTrimGold: new THREE.MeshStandardMaterial({
        color: '#eab308',
        roughness: 0.36,
        metalness: 0.52,
      }),
      pillarSteel: new THREE.MeshStandardMaterial({
        color: '#0f172a',
        roughness: 0.44,
        metalness: 0.65,
      }),
      tarpFabric: new THREE.MeshStandardMaterial({
        color: '#0e7490',
        roughness: 0.58,
        metalness: 0.08,
      }),
      ropeGold: new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        roughness: 0.42,
        metalness: 0.35,
      }),
      balloonGold: new THREE.MeshStandardMaterial({
        color: '#fbbf24',
        emissive: '#d97706',
        emissiveIntensity: 0.2,
        roughness: 0.28,
        metalness: 0.22,
      }),
      balloonSky: new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.18,
        roughness: 0.28,
        metalness: 0.2,
      }),
      portalBanner: new THREE.MeshBasicMaterial({ map: portalTex }),
      sideBanner: new THREE.MeshBasicMaterial({ map: sideBannerTex }),
      skyEmblem: new THREE.MeshBasicMaterial({ map: skyEmblemTex }),
    }),
    [portalTex, sideBannerTex, skyEmblemTex]
  );

  useEffect(() => {
    return () => {
      tarpGeo.dispose();
      portalTex.dispose();
      sideBannerTex.dispose();
      skyEmblemTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats, portalTex, sideBannerTex, skyEmblemTex, tarpGeo]);

  useFrame(({ clock }) => {
    if (isLow || !balloonsRef.current) return;
    const t = clock.getElapsedTime();
    balloonsRef.current.position.y = Math.sin(t * 1.5) * 0.22;
  });

  // Local coordinates relative to HO_HANH_PHUC_CENTER [-51.2, 0, 150.0]:
  // Outer walkable stone block: width 42.0m (X: -21..+21 => world -72.2..-30.2), depth 47.6m (Z: -24.8..+22.8 => world 125.2..172.8)
  // Fenced covered center: width 31.6m (X: -15.8..+15.8 => world -67.0..-35.4), depth 35.6m (Z: -17.8..+17.8 => world 132.2..167.8)
  const fenceHalfW = 15.8;
  const fenceHalfD = 17.8;
  const fenceH = 2.35;

  return (
    <group name="ho-hanh-phuc-coming-soon" position={HO_HANH_PHUC_CENTER}>
      {/* =========================================================
          1. VỈA HÈ ĐÁ DẠO BỘ BAO QUANH 4 MẶT (100% WALKABLE)
      ========================================================= */}
      <mesh position={[0, 0.032, -1.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={!isLow}>
        <planeGeometry args={[42.0, 47.6]} />
        <meshStandardMaterial {...promenadePavingProps} color="#d6d0c4" />
      </mesh>

      {/* Bó vỉa đá 4 cạnh giáp 4 tuyến đường bao quanh */}
      <mesh position={[0, 0.06, -24.75]} material={mats.curbStone}>
        <boxGeometry args={[42.0, 0.1, 0.24]} />
      </mesh>
      <mesh position={[0, 0.06, 22.75]} material={mats.curbStone}>
        <boxGeometry args={[42.0, 0.1, 0.24]} />
      </mesh>
      <mesh position={[-20.95, 0.06, -1.0]} material={mats.curbStone}>
        <boxGeometry args={[0.24, 0.1, 47.6]} />
      </mesh>
      <mesh position={[20.95, 0.06, -1.0]} material={mats.curbStone}>
        <boxGeometry args={[0.24, 0.1, 47.6]} />
      </mesh>

      {/* Họa tiết gạch bán nguyệt sân trước mặt đường Phan Đăng Lưu */}
      <mesh position={[0, 0.038, -21.2]} rotation={[-Math.PI / 2, 0, 0]} material={mats.mosaicTerracotta}>
        <ringGeometry args={[2.2, 3.1, 28]} />
      </mesh>
      <mesh position={[0, 0.039, -21.2]} rotation={[-Math.PI / 2, 0, 0]} material={mats.mosaicCream}>
        <circleGeometry args={[2.1, 24]} />
      </mesh>

      {/* =========================================================
          2. HÀNG RÀO DỰ ÁN KIẾN TRÚC & BẢNG HIỆU 4 MẶT
      ========================================================= */}
      {/* North & South Hoarding Walls */}
      {[-fenceHalfD, fenceHalfD].map((fz, idx) => (
        <group key={`hhp-fence-ns-${idx}`} position={[0, 0, fz]}>
          <mesh position={[0, fenceH * 0.5, 0]} material={mats.hoardPanelDark} castShadow={!isLow}>
            <boxGeometry args={[fenceHalfW * 2, fenceH, 0.22]} />
          </mesh>
          <mesh position={[0, fenceH + 0.06, 0]} material={mats.hoardTrimGold}>
            <boxGeometry args={[fenceHalfW * 2 + 0.16, 0.12, 0.28]} />
          </mesh>
          <mesh position={[0, 0.12, 0]} material={mats.curbStone}>
            <boxGeometry args={[fenceHalfW * 2 + 0.2, 0.24, 0.34]} />
          </mesh>
        </group>
      ))}

      {/* East & West Hoarding Walls */}
      {[-fenceHalfW, fenceHalfW].map((fx, idx) => (
        <group key={`hhp-fence-ew-${idx}`} position={[fx, 0, 0]}>
          <mesh position={[0, fenceH * 0.5, 0]} material={mats.hoardPanelDark} castShadow={!isLow}>
            <boxGeometry args={[0.22, fenceH, fenceHalfD * 2]} />
          </mesh>
          <mesh position={[0, fenceH + 0.06, 0]} material={mats.hoardTrimGold}>
            <boxGeometry args={[0.28, 0.12, fenceHalfD * 2 + 0.16]} />
          </mesh>
          <mesh position={[0, 0.12, 0]} material={mats.curbStone}>
            <boxGeometry args={[0.34, 0.24, fenceHalfD * 2 + 0.2]} />
          </mesh>
        </group>
      ))}

      {/* Corner & Midpoint Steel-Gold Columns */}
      {[
        [-fenceHalfW, -fenceHalfD],
        [0, -fenceHalfD],
        [fenceHalfW, -fenceHalfD],
        [-fenceHalfW, 0],
        [fenceHalfW, 0],
        [-fenceHalfW, fenceHalfD],
        [0, fenceHalfD],
        [fenceHalfW, fenceHalfD],
      ].map(([px, pz], idx) => (
        <group key={`hhp-post-${idx}`} position={[px, 0, pz]}>
          <mesh position={[0, 1.4, 0]} material={mats.pillarSteel}>
            <boxGeometry args={[0.42, 2.8, 0.42]} />
          </mesh>
          <mesh position={[0, 2.9, 0]} material={mats.hoardTrimGold}>
            <boxGeometry args={[0.52, 0.18, 0.52]} />
          </mesh>
        </group>
      ))}

      {/* CỔNG CHÀO & BẢNG HIỆU LỚN PHÍA BẮC (HƯỚNG THẲNG VỀ CỔNG TRƯỜNG ĐHHP) */}
      <group position={[0, 0, -fenceHalfD - 0.14]}>
        {/* Left & Right Portal Towers */}
        {[-5.8, 5.8].map((tx, idx) => (
          <mesh key={`portal-col-${idx}`} position={[tx, 2.65, 0]} material={mats.pillarSteel} castShadow={!isLow}>
            <boxGeometry args={[0.48, 5.3, 0.48]} />
          </mesh>
        ))}
        {/* Backing Frame */}
        <mesh position={[0, 3.85, 0.02]} material={mats.pillarSteel} castShadow={!isLow}>
          <boxGeometry args={[12.2, 4.35, 0.22]} />
        </mesh>
        {/* Front Face (towards university) */}
        <mesh position={[0, 3.85, -0.11]} rotation={[0, Math.PI, 0]} material={mats.portalBanner}>
          <planeGeometry args={[11.6, 4.1]} />
        </mesh>
        {/* Back Face */}
        <mesh position={[0, 3.85, 0.15]} material={mats.portalBanner}>
          <planeGeometry args={[11.6, 4.1]} />
        </mesh>
      </group>

      {/* BẢNG HIỆU 3 MẶT ĐÔNG · NAM · TÂY CHO NGƯỜI ĐI DẠO QUANH ĐƯỜNG BAO */}
      {/* South Banner (+Z) */}
      <mesh position={[0, 1.32, fenceHalfD + 0.14]} material={mats.sideBanner}>
        <planeGeometry args={[13.6, 1.85]} />
      </mesh>
      {/* East Banner (+X) */}
      <mesh position={[fenceHalfW + 0.14, 1.32, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.sideBanner}>
        <planeGeometry args={[14.4, 1.85]} />
      </mesh>
      {/* West Banner (-X) */}
      <mesh position={[-fenceHalfW - 0.14, 1.32, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.sideBanner}>
        <planeGeometry args={[14.4, 1.85]} />
      </mesh>

      {/* =========================================================
          3. TẤM BẠT LỤA KHỔNG LỒ PHỦ GIỮA CÔNG VIÊN & CHỮ COMING SOON TRÊN ĐỈNH
      ========================================================= */}
      <mesh geometry={tarpGeo} material={mats.tarpFabric} castShadow={!isLow} receiveShadow={!isLow} />

      {/* 4 Taut Corner Tie-Down Straps anchoring the giant tarpaulin */}
      {[
        [-13.8, -15.8, 0.65],
        [13.8, -15.8, -0.65],
        [-13.8, 15.8, 2.49],
        [13.8, 15.8, -2.49],
      ].map(([rx, rz, rotY], idx) => (
        <mesh
          key={`tarp-strap-${idx}`}
          position={[rx * 0.86, 1.65, rz * 0.86]}
          rotation={[0.36, rotY, 0]}
          material={mats.ropeGold}
        >
          <boxGeometry args={[0.16, 0.08, 4.6]} />
        </mesh>
      ))}

      {/* Giant Sky-Facing & North-Tilted Emblem Banner atop the Covered Park (readable from Khu C upper floors & flying) */}
      <group position={[0, 5.42, -1.2]} rotation={[-1.18, Math.PI, 0]}>
        <mesh position={[0, 0, -0.06]} material={mats.pillarSteel}>
          <boxGeometry args={[18.8, 9.4, 0.1]} />
        </mesh>
        <mesh material={mats.skyEmblem}>
          <planeGeometry args={[18.4, 9.0]} />
        </mesh>
      </group>

      {/* Celebratory Floating Corner Balloons */}
      <group ref={balloonsRef}>
        {[
          [-13.5, 6.8, -14.8, true],
          [13.5, 6.8, -14.8, false],
          [-13.5, 6.6, 14.8, false],
          [13.5, 6.6, 14.8, true],
        ].map(([bx, by, bz, isGold], idx) => (
          <group key={`hhp-balloon-${idx}`} position={[bx as number, by as number, bz as number]}>
            <mesh material={isGold ? mats.balloonGold : mats.balloonSky} castShadow={!isLow}>
              <sphereGeometry args={[0.92, 16, 14]} />
            </mesh>
            <mesh position={[0, -2.3, 0]} material={mats.ropeGold}>
              <cylinderGeometry args={[0.02, 0.02, 4.2, 6]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
