import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { QualityPreset } from '../../types/campus';
import { getCampusMaterials } from '../../utils/materials';
import {
  getPBRAsphaltMaps,
  getPBRLawnMaps,
  getPBRPavingMaps,
} from '../../utils/textures';

interface CampusTerrainProps {
  quality: QualityPreset;
}

const LAMP_POSITIONS: [number, number][] = [
  [-21.8, 108.5],
  [-14.2, 104],
  [-21.8, 82],
  [-14.2, 82],
  [-21.8, 56],
  [-14.2, 56],
  [-21.8, 28],
  [-14.2, 28],
  [-21.8, 2],
  [-14.2, 2],
  [-21.8, -22],
  [-14.2, -22],
  [27.2, 100],
  [32.8, 100],
  [27.2, 64],
  [32.8, 64],
  [27.2, 20],
  [32.8, 20],
  [27.2, -22],
  [32.8, -22],
];

// Stone & avenue classic park benches placed along avenues, Vườn Sinh Nông & courtyards
export const BENCH_POSITIONS: { x: number; z: number; ry: number }[] = [
  { x: -13.4, z: 92, ry: -Math.PI / 2 },
  { x: -13.4, z: 76, ry: -Math.PI / 2 },
  { x: -13.4, z: 48, ry: -Math.PI / 2 },
  { x: -13.4, z: 22, ry: -Math.PI / 2 },
  { x: -23.4, z: 92, ry: Math.PI / 2 },
  { x: -23.4, z: 84, ry: Math.PI / 2 },
  { x: -23.4, z: 76, ry: Math.PI / 2 },
  { x: -23.4, z: 66, ry: Math.PI / 2 },
  { x: -23.4, z: 48, ry: Math.PI / 2 },
  { x: -49.5, z: 60, ry: Math.PI / 2 },
  { x: -49.5, z: 44, ry: Math.PI / 2 },
  { x: -46.5, z: 16, ry: Math.PI / 2 },
  { x: -46.5, z: 8.5, ry: Math.PI / 2 },
  { x: 4.0, z: 18.8, ry: 0 },
  { x: 10.0, z: 18.8, ry: 0 },
  { x: 4.0, z: -2.0, ry: Math.PI },
  { x: 10.0, z: -2.0, ry: Math.PI },
  { x: 47.4, z: 83.8, ry: 0 },
  { x: 65.6, z: 83.8, ry: 0 },
  { x: -2.0, z: 61.6, ry: 0 },
  { x: 6.0, z: 61.6, ry: 0 },
  { x: 14.0, z: 61.6, ry: 0 },
  { x: -4.0, z: 112.0, ry: Math.PI },
  { x: 6.0, z: 112.0, ry: Math.PI },
];

// Surrounding Kiến An urban blocks beyond campus boundary walls (realistic skyline context)
const SURROUNDING_CONTEXT: { x: number; z: number; w: number; h: number; d: number; color: string }[] = [
  { x: -95, z: 141, w: 18, h: 9, d: 12, color: '#dcd4c5' },
  { x: -62, z: 142, w: 22, h: 11, d: 12, color: '#e3dcd0' },
  { x: -30, z: 143.5, w: 18, h: 8, d: 10, color: '#d6cfc2' },
  { x: 18, z: 143, w: 24, h: 10, d: 10, color: '#e0d8c8' },
  { x: 64, z: 141, w: 20, h: 9, d: 12, color: '#d8d0c2' },
  { x: -92, z: 80, w: 14, h: 10, d: 24, color: '#ded6c7' },
  { x: -93, z: 20, w: 14, h: 9, d: 30, color: '#d7cfc1' },
  { x: -94, z: -45, w: 15, h: 12, d: 28, color: '#e2d9c9' },
  { x: 123, z: 84, w: 14, h: 9, d: 26, color: '#ddd5c7' },
  { x: 124, z: 22, w: 14, h: 11, d: 28, color: '#d6cec0' },
  { x: 126, z: -38, w: 15, h: 10, d: 32, color: '#dfd7c8' },
];

const FENCE_SEGMENTS = [
  { x: -72.0, w: 8.0 },
  { x: -44.4, w: 29.2 },
  { x: 22.15, w: 58.3 },
  { x: 83.2, w: 45.0 },
];

const _dummy = new THREE.Object3D();

export function CampusTerrain({ quality }: CampusTerrainProps) {
  const lawnMaps = useMemo(() => getPBRLawnMaps(quality), [quality]);
  const asphaltMaps = useMemo(() => getPBRAsphaltMaps(quality), [quality]);
  const pavingMaps = useMemo(() => getPBRPavingMaps(quality), [quality]);
  const mats = useMemo(() => getCampusMaterials(quality), [quality]);

  const poleRef = useRef<THREE.InstancedMesh>(null);
  const armRef = useRef<THREE.InstancedMesh>(null);
  const bulbRef = useRef<THREE.InstancedMesh>(null);
  const benchSeatRef = useRef<THREE.InstancedMesh>(null);
  const benchBackRef = useRef<THREE.InstancedMesh>(null);

  const isLow = quality === 'low';
  const showFurniture = !isLow;
  const receiveShad = !isLow;

  useLayoutEffect(() => {
    if (!poleRef.current || !armRef.current || !bulbRef.current) return;
    LAMP_POSITIONS.forEach(([lx, lz], i) => {
      const sideDir = lx < 0 ? 1 : -1;
      _dummy.position.set(lx, 2.0, lz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      poleRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(lx + sideDir * 0.4, 3.95, lz);
      _dummy.rotation.set(0, 0, -sideDir * 0.25);
      _dummy.updateMatrix();
      armRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(lx + sideDir * 0.72, 3.88, lz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      bulbRef.current!.setMatrixAt(i, _dummy.matrix);
    });
    [poleRef, armRef, bulbRef].forEach((r) => {
      if (!r.current) return;
      r.current.instanceMatrix.needsUpdate = true;
      r.current.computeBoundingSphere();
    });
  }, []);

  useLayoutEffect(() => {
    if (!showFurniture || !benchSeatRef.current || !benchBackRef.current) return;
    BENCH_POSITIONS.forEach((b, i) => {
      _dummy.position.set(b.x, 0.42, b.z);
      _dummy.rotation.set(0, b.ry, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      benchSeatRef.current!.setMatrixAt(i, _dummy.matrix);

      const backOffset = 0.22;
      _dummy.position.set(
        b.x - Math.sin(b.ry) * backOffset,
        0.74,
        b.z - Math.cos(b.ry) * backOffset
      );
      _dummy.rotation.set(-0.12, b.ry, 0);
      _dummy.updateMatrix();
      benchBackRef.current!.setMatrixAt(i, _dummy.matrix);
    });
    benchSeatRef.current.instanceMatrix.needsUpdate = true;
    benchBackRef.current.instanceMatrix.needsUpdate = true;
    benchSeatRef.current.computeBoundingSphere();
    benchBackRef.current.computeBoundingSphere();
  }, [showFurniture]);

  const asphaltProps = {
    map: asphaltMaps.map,
    bumpMap: isLow ? undefined : asphaltMaps.bumpMap,
    bumpScale: 0.025,
    roughnessMap: isLow ? undefined : asphaltMaps.roughnessMap,
    roughness: 0.88,
    metalness: 0.04,
  };

  return (
    <group name="campus-terrain-dhhp">
      {/* Expansive realistic campus grass */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[460, 520]} />
        <meshStandardMaterial
          map={lawnMaps.map}
          bumpMap={isLow ? undefined : lawnMaps.bumpMap}
          bumpScale={0.035}
          roughness={0.94}
          metalness={0.0}
        />
      </mesh>

      {/* =========================================================
          ĐƯỜNG BAO QUANH TRƯỜNG (Phan Đăng Lưu, Đại Hồng Môn, Khúc Trì)
      ========================================================= */}
      <mesh position={[10, 0.02, 120]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[260, 10.2]} />
        <meshStandardMaterial {...asphaltProps} color="#8b929c" />
      </mesh>
      {/* Đường Phan Đăng Lưu dashed center lane markings */}
      {!isLow &&
        Array.from({ length: 32 }).map((_, i) => (
          <mesh
            key={`road-dash-${i}`}
            position={[-95 + i * 7, 0.03, 120]}
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow={receiveShad}
          >
            <planeGeometry args={[3.0, 0.16]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
          </mesh>
        ))}

      {/* Sidewalk along Phan Đăng Lưu with stone pavers & concrete curb */}
      <mesh position={[17, 0.035, 114.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[192, 3.0]} />
        <meshStandardMaterial
          map={pavingMaps.map}
          bumpMap={isLow ? undefined : pavingMaps.bumpMap}
          bumpScale={0.025}
          roughness={0.86}
        />
      </mesh>
      <mesh position={[17, 0.07, 115.9]} receiveShadow={receiveShad}>
        <boxGeometry args={[192, 0.14, 0.22]} />
        <meshStandardMaterial color="#b5afa3" roughness={0.86} />
      </mesh>

      {/* Pedestrian Crosswalks outside Cổng Chính & Cổng A (x = 56.0) */}
      {!isLow &&
        [-18, 56.0].map((cx) =>
          [-2.4, -1.2, 0, 1.2, 2.4].map((ox, j) => (
            <mesh
              key={`cw-${cx}-${j}`}
              position={[cx + ox, 0.032, cx === -18 ? 120 : 119.8]}
              rotation={[-Math.PI / 2, 0, 0]}
              receiveShadow={receiveShad}
            >
              <planeGeometry args={[0.55, cx === -18 ? 7.8 : 7.2]} />
              <meshStandardMaterial color="#e5e7eb" roughness={0.78} />
            </mesh>
          ))
        )}

      {/* Vỉa hè phía Nam đường Phan Đăng Lưu (đối diện cổng trường) */}
      <mesh position={[10, 0.034, 127.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[230, 5.0]} />
        <meshStandardMaterial
          map={pavingMaps.map}
          bumpMap={isLow ? undefined : pavingMaps.bumpMap}
          bumpScale={0.028}
          color="#cfc9bd"
          roughness={0.86}
        />
      </mesh>
      {/* Sân vỉa hè lát gạch rộng khu vực Quán Bánh Đa Cua đối diện Cổng B */}
      <mesh position={[-16.0, 0.037, 130.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[23.5, 10.6]} />
        <meshStandardMaterial
          map={pavingMaps.map}
          bumpMap={isLow ? undefined : pavingMaps.bumpMap}
          bumpScale={0.028}
          color="#d5cfc3"
          roughness={0.85}
        />
      </mesh>
      {/* Bó vỉa hè phía Nam */}
      <mesh position={[10, 0.04, 125.12]} receiveShadow={receiveShad}>
        <boxGeometry args={[230, 0.08, 0.24]} />
        <meshStandardMaterial color="#b5afa3" roughness={0.86} />
      </mesh>

      {/* Đường Đại Hồng Môn (West perimeter) */}
      <mesh position={[-76, 0.02, -4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[6.8, 256]} />
        <meshStandardMaterial {...asphaltProps} color="#8f96a0" />
      </mesh>

      {/* Đường Khúc Trì (East perimeter shifted East for wider campus & expanded GDQP) */}
      <mesh position={[109, 0.02, 16]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[6.8, 212]} />
        <meshStandardMaterial {...asphaltProps} color="#8f96a0" />
      </mesh>

      {/* =========================================================
          HỆ THỐNG ĐƯỜNG NỘI BỘ CHẤT LIỆU NHỰA & BÓ VỈA BÊ TÔNG
      ========================================================= */}
      {/* Trục đường chính (Cổng Chính x = -18 -> Sân vận động) */}
      <mesh position={[-18, 0.026, 36]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[9.2, 158]} />
        <meshStandardMaterial {...asphaltProps} color="#a0a7b0" />
      </mesh>
      {/* Dải phân cách trồng cau cảnh giữa đại lộ Cổng Chính (image_56eafdd7.png) */}
      {[91, 57, 19, -9].map((mz, idx) => (
        <group key={`median-${idx}`} position={[-18, 0, mz]}>
          <mesh position={[0, 0.08, 0]} receiveShadow={receiveShad}>
            <boxGeometry args={[1.15, 0.16, 22]} />
            <meshStandardMaterial color="#c4beb2" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.165, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
            <planeGeometry args={[0.85, 21.4]} />
            <meshStandardMaterial map={lawnMaps.map} color="#8fb076" roughness={0.94} />
          </mesh>
        </group>
      ))}
      {/* Quảng trường Thể thao lát đá sáng giữa Bể bơi (-33) và Nhà thi đấu Đa năng (+12) (image_aa78204e.png) */}
      <mesh position={[-11, 0.027, -43]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[32, 22]} />
        <meshStandardMaterial
          map={pavingMaps.map}
          bumpMap={isLow ? undefined : pavingMaps.bumpMap}
          bumpScale={0.02}
          color="#ddd7cc"
          roughness={0.86}
        />
      </mesh>
      {/* Concrete curbs + West tiled stone sidewalk (per photo image_e8875b9c) + East palm lawn curb (per image_210f4ac8) */}
      {!isLow && (
        <>
          <mesh position={[-22.7, 0.06, 28]} receiveShadow={receiveShad}>
            <boxGeometry args={[0.24, 0.12, 138]} />
            <meshStandardMaterial color="#b9b2a5" roughness={0.86} />
          </mesh>
          <mesh position={[-22.7, 0.06, 109.5]} receiveShadow={receiveShad}>
            <boxGeometry args={[0.24, 0.12, 7]} />
            <meshStandardMaterial color="#b9b2a5" roughness={0.86} />
          </mesh>
          <mesh position={[-13.3, 0.06, 36]} receiveShadow={receiveShad}>
            <boxGeometry args={[0.24, 0.12, 154]} />
            <meshStandardMaterial color="#b9b2a5" roughness={0.86} />
          </mesh>
          {/* West stone-tiled sidewalk from Cổng Chính along tree-lined yard (z = 44..97 & 105.5..112.5) */}
          <mesh position={[-24.15, 0.028, 70.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
            <planeGeometry args={[2.7, 53.0]} />
            <meshStandardMaterial map={pavingMaps.map} color="#cbc5b9" roughness={0.86} />
          </mesh>
          <mesh position={[-24.15, 0.028, 109.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
            <planeGeometry args={[2.7, 7.0]} />
            <meshStandardMaterial map={pavingMaps.map} color="#cbc5b9" roughness={0.86} />
          </mesh>
          {/* East green palm planting strip along main boulevard curb (z = 72..108) */}
          <mesh position={[-12.82, 0.032, 90.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
            <planeGeometry args={[0.85, 36.0]} />
            <meshStandardMaterial map={lawnMaps.map} color="#63964a" roughness={0.94} />
          </mesh>
        </>
      )}

      {/* Trục đường Đông-Trung tâm (x = 30) */}
      <mesh position={[30, 0.025, 14]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[5.8, 200]} />
        <meshStandardMaterial {...asphaltProps} color="#9aa1ab" />
      </mesh>

      {/* Sân nhựa rộng toàn cụm Khu A (A1–A9) & Lối vào Cổng A (x = 56.0) đồng bộ vệ tinh image_d1b7e544 */}
      <mesh position={[58.5, 0.0245, 86.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[50.2, 55.2]} />
        <meshStandardMaterial {...asphaltProps} color="#a3aab4" />
      </mesh>
      <mesh position={[56.0, 0.026, 113.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[9.2, 5.6]} />
        <meshStandardMaterial {...asphaltProps} color="#9fa6b0" />
      </mesh>
      {/* Đường nội bộ phía Bắc Khu A nối từ trục Đông (x = 30) qua A9/Nhà xe ra đường Khúc Trì (x = 109) */}
      <mesh position={[69.5, 0.025, 57.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[79.0, 4.4]} />
        <meshStandardMaterial {...asphaltProps} color="#9aa1ab" />
      </mesh>

      {/* Trục đường Tây Khu C (nối thẳng từ Cổng C x = -63.5 qua Trạm lấy vé xe vào Nhà xe C1 & lên Bắc) */}
      <mesh position={[-63.5, 0.025, 109.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[6.8, 13.6]} />
        <meshStandardMaterial {...asphaltProps} color="#9fa6b0" />
      </mesh>
      {!isLow &&
        [-64.95, -62.05].map((lx, i) => (
          <mesh key={`cong-c-lane-${i}`} position={[lx, 0.032, 108.4]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.16, 8.8]} />
            <meshStandardMaterial color="#facc15" roughness={0.7} />
          </mesh>
        ))}
      {/* Nền nhựa khu để xe C1 ([-70.5, 95]) nối thông vào Trục Tây Khu C */}
      <mesh position={[-70.5, 0.0245, 95]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[9.4, 20.4]} />
        <meshStandardMaterial {...asphaltProps} color="#929aa4" />
      </mesh>
      <mesh position={[-63.5, 0.024, 42]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[4.4, 136]} />
        <meshStandardMaterial {...asphaltProps} color="#989fa9" />
      </mesh>

      {/* Đường ngang nội bộ Khu C – Khu B (tới trục x = 30) */}
      <mesh position={[-21.5, 0.023, 66.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[103, 4.8]} />
        <meshStandardMaterial {...asphaltProps} color="#9ba2ac" />
      </mesh>
      {/* Lối đi rộng lát nhựa giữa Nhà B7 (z=73.4) với cụm B8–B9 (z=56.0) theo image_b736f7f0.png */}
      <mesh position={[6.5, 0.025, 66.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[42, 11.6]} />
        <meshStandardMaterial {...asphaltProps} color="#9ea5af" />
      </mesh>
      {!isLow &&
        [60.4, 72.0].map((cz, i) => (
          <mesh key={`b7-curb-${i}`} position={[6.5, 0.06, cz]} receiveShadow={receiveShad}>
            <boxGeometry args={[38, 0.12, 0.24]} />
            <meshStandardMaterial color="#b9b2a5" roughness={0.86} />
          </mesh>
        ))}
      {/* Nhánh đường ngang Khu C (nam Thư viện C4) */}
      <mesh position={[-41, 0.023, 41.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[46, 4.8]} />
        <meshStandardMaterial {...asphaltProps} color="#9ba2ac" />
      </mesh>
      {/* Nhánh đường ngang giữa B8-B10 và Vườn Sinh Nông (bắc Căng tin B8) */}
      <mesh position={[16, 0.023, 20.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[72, 4.6]} />
        <meshStandardMaterial {...asphaltProps} color="#9ba2ac" />
      </mesh>
      {/* Đường ngang dẫn thẳng qua Cổng Chính Trung tâm GDQP-AN (x=-60..+65, z=-34) */}
      <mesh position={[2, 0.026, -34]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[128, 5.4]} />
        <meshStandardMaterial {...asphaltProps} color="#9ea5af" />
      </mesh>
      {/* Đường dẫn vào Cổng Phụ bên cạnh Nhà ăn 2 tầng GDQP (x=30..53, z=-75) */}
      <mesh position={[41.5, 0.026, -75]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[23, 4.8]} />
        <meshStandardMaterial {...asphaltProps} color="#9ea5af" />
      </mesh>
      <mesh position={[-12, 0.023, -89]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[124, 4.8]} />
        <meshStandardMaterial {...asphaltProps} color="#9ba2ac" />
      </mesh>

      {/* =========================================================
          KHU C: KHU ĐỂ XE (SAU PHÒNG BẢO VỆ), SÂN GẠCH C3, SÂN THỂ THAO CỎ XANH & SÂN BÊ TÔNG C5
      ========================================================= */}
      {/* Nửa Trái/Tây phía Bắc: Bãi đất trống (z = 73..83.8); Phía Nam (z = 83.8..95.6): Vườn cỏ & Sân gạch bàn ghế mái kính trước C1–C2 */}
      <mesh position={[-39.875, 0.025, 78.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[10.75, 10.8]} />
        <meshStandardMaterial
          color="#9c896a"
          bumpMap={isLow ? undefined : lawnMaps.bumpMap}
          bumpScale={0.045}
          roughness={0.96}
          metalness={0}
        />
      </mesh>
      <mesh position={[-41.5, 0.026, 89.7]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[12.8, 11.8]} />
        <meshStandardMaterial map={lawnMaps.map} color="#538b3f" roughness={0.93} />
      </mesh>
      <mesh position={[-41.5, 0.032, 89.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[5.4, 10.8]} />
        <meshStandardMaterial
          map={pavingMaps.map}
          bumpMap={isLow ? undefined : pavingMaps.bumpMap}
          bumpScale={0.025}
          color="#d5cfc4"
          roughness={0.85}
        />
      </mesh>
      <group position={[-29.125, 0, 83.6]}>
        <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
          <planeGeometry args={[10.75, 21.2]} />
          <meshStandardMaterial {...asphaltProps} color="#8f97a1" />
        </mesh>
        {/* Car bay stripes in North-West corner of parking half */}
        {[-8.8, -6.4].map((pz, i) => (
          <mesh key={`fenced-car-mark-${i}`} position={[-1.375, 0.032, pz]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[4.2, 0.11]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
          </mesh>
        ))}
        {/* 3 motorbike bay rows stacked North-South on West side, leaving East entrance lane clear */}
        {[-2.4, 2.6, 7.2].map((rz, idx) => (
          <group key={`fenced-bay-${idx}`} position={[-1.275, 0.032, rz]}>
            <mesh position={[0, 0, -1.05]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[6.8, 0.11]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0, 1.05]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[6.8, 0.11]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
            </mesh>
          </group>
        ))}
      </group>
      <group position={[-36.5, 0, 100.5]}>
        <mesh position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
          <planeGeometry args={[23, 13.5]} />
          <meshStandardMaterial {...asphaltProps} color="#949ca6" />
        </mesh>
        {/* Driveway apron connecting Central Avenue (x = -22.6) straight through Ticket Gate (x = -28.2, z = 101.5) */}
        <mesh position={[12.8, 0.025, 1.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
          <planeGeometry args={[6.2, 9.2]} />
          <meshStandardMaterial {...asphaltProps} color="#969ea8" />
        </mesh>
        {/* Entry & Exit East-West lane guide lines leading through ticket checkpoint (z = 101.5 -> local z = +1.0) */}
        {[-2.2, 2.2].map((lx, i) => (
          <mesh key={`gate-lane-${i}`} position={[9.2, 0.032, 1.0 + lx]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[10.5, 0.16]} />
            <meshStandardMaterial color="#facc15" roughness={0.7} />
          </mesh>
        ))}
        {/* Crisp white car parking bay markings in South-West apron */}
        {[-8.5, -5.5].map((px, i) => (
          <mesh key={`pk-line-${i}`} position={[px, 0.032, 3.0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.14, 4.4]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
          </mesh>
        ))}
      </group>

      <mesh position={[-50.5, 0.032, 52]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[9.2, 22]} />
        <meshStandardMaterial
          map={pavingMaps.map}
          bumpMap={isLow ? undefined : pavingMaps.bumpMap}
          bumpScale={0.025}
          roughness={0.86}
        />
      </mesh>
      {/* Lối dạo lát đá nối dọc hành lang trắng C1–C3 bên cạnh bãi cỏ xanh (per photo image_6a6f7f39.png) */}
      <mesh position={[-50.5, 0.031, 74.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[7.2, 22.0]} />
        <meshStandardMaterial
          map={pavingMaps.map}
          bumpMap={isLow ? undefined : pavingMaps.bumpMap}
          bumpScale={0.022}
          roughness={0.86}
        />
      </mesh>

      {/* Sân thể thao Khu C — Thảm cỏ xanh rộng (image_56eafdd7.png & image_aa78204e.png) */}
      <group position={[-39, 0, 56]}>
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
          <planeGeometry args={[18, 24]} />
          <meshStandardMaterial map={lawnMaps.map} color="#588e42" roughness={0.92} />
        </mesh>
        {[-10, 0, 10].map((lz, idx) => (
          <mesh key={idx} position={[0, 0.036, lz]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[15.8, 0.12]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.75} />
          </mesh>
        ))}
      </group>

      {/* Sân lát trước Nhà C5 & lối nối Căng tin Khu C – Thư viện C4 (ảnh 40895252.png) */}
      <mesh position={[-44, 0.029, 6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[20, 34]} />
        <meshStandardMaterial
          map={pavingMaps.map}
          bumpMap={isLow ? undefined : pavingMaps.bumpMap}
          bumpScale={0.022}
          color="#cbc5b9"
          roughness={0.88}
        />
      </mesh>
      <mesh position={[-44.5, 0.028, 31.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[21, 17]} />
        <meshStandardMaterial
          map={pavingMaps.map}
          bumpMap={isLow ? undefined : pavingMaps.bumpMap}
          bumpScale={0.022}
          color="#cfc9bd"
          roughness={0.88}
        />
      </mesh>

      {/* =========================================================
          KHU B: VƯỜN SINH NÔNG (có bồn hoa tròn chia 4 góc như vệ tinh image_aa78204e.png) & BÃI ĐỂ XE Ô TÔ
      ========================================================= */}
      <group position={[7, 0, 4]}>
        <mesh position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
          <planeGeometry args={[32, 30]} />
          <meshStandardMaterial
            map={pavingMaps.map}
            color="#c7c2b4"
            roughness={0.88}
          />
        </mesh>
        {[-9, 0, 9].map((bx) =>
          [-9, 0, 9].map((bz) => (
            <group key={`${bx}-${bz}`} position={[bx, 0, bz]}>
              <mesh position={[0, 0.05, 0]} receiveShadow={receiveShad}>
                <boxGeometry args={[7.5, 0.1, 7.2]} />
                <meshStandardMaterial color="#a69e8e" roughness={0.88} />
              </mesh>
              <mesh position={[0, 0.105, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
                <planeGeometry args={[7.0, 6.7]} />
                <meshStandardMaterial
                  map={lawnMaps.map}
                  color="#a5be8b"
                  roughness={0.94}
                />
              </mesh>
            </group>
          ))
        )}
        {/* Bồn hoa tròn chia 4 ô đường giao nhau ở tâm Vườn Sinh Nông */}
        <group position={[0, 0.12, 2]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
            <circleGeometry args={[5.4, 28]} />
            <meshStandardMaterial color="#d2cbc0" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[4.4, 28]} />
            <meshStandardMaterial map={lawnMaps.map} color="#588a43" roughness={0.94} />
          </mesh>
          <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[9.4, 0.95]} />
            <meshStandardMaterial color="#d8d1c6" roughness={0.84} />
          </mesh>
          <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.95, 9.4]} />
            <meshStandardMaterial color="#d8d1c6" roughness={0.84} />
          </mesh>
        </group>
      </group>

      {/* Bãi để xe Ô tô */}
      <group position={[7, 0, -21]}>
        <mesh position={[0, 0.028, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
          <planeGeometry args={[32, 16]} />
          <meshStandardMaterial {...asphaltProps} color="#969ea8" />
        </mesh>
        {[-12, -6, 0, 6, 12].map((px, i) => (
          <group key={i}>
            <mesh position={[px, 0.036, -3.5]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.14, 4.8]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
            </mesh>
            <mesh position={[px, 0.036, 3.5]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.14, 4.8]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Vườn Cây phía Bắc Khu A (z = -3..55) & Sân gạch điều lệnh toàn Khu GDQP-AN */}
      <mesh position={[69.0, 0.018, 26]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[70, 58]} />
        <meshStandardMaterial map={lawnMaps.map} color="#8fa979" roughness={0.94} />
      </mesh>
      <mesh position={[68.75, 0.024, -44.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={receiveShad}>
        <planeGeometry args={[70.5, 84.0]} />
        <meshStandardMaterial
          map={pavingMaps.map}
          bumpMap={isLow ? undefined : pavingMaps.bumpMap}
          bumpScale={0.022}
          color="#c7b5a3"
          roughness={0.88}
        />
      </mesh>

      {/* Hàng rào mặt tiền Phan Đăng Lưu (chân tường gạch đỏ + trụ vàng kem + song sắt xanh theo image_819f4d34.png) */}
      {FENCE_SEGMENTS.map((seg, i) => {
        const postCount = Math.max(2, Math.floor(seg.w / 4.2));
        return (
          <group key={i} position={[seg.x, 0, 114]}>
            <mesh position={[0, 0.32, 0]} material={mats.brickRed} castShadow={receiveShad} receiveShadow={receiveShad}>
              <boxGeometry args={[seg.w, 0.64, 0.44]} />
            </mesh>
            <mesh position={[0, 1.38, 0]} material={mats.greenIron}>
              <boxGeometry args={[seg.w - 0.3, 0.07, 0.08]} />
            </mesh>
            <mesh position={[0, 0.86, 0]} material={mats.greenIron}>
              <boxGeometry args={[seg.w - 0.3, 0.06, 0.08]} />
            </mesh>
            {Array.from({ length: postCount }).map((_, pIdx) => {
              const px = -seg.w / 2 + ((pIdx + 0.5) / postCount) * seg.w;
              return (
                <group key={pIdx} position={[px, 0, 0]}>
                  <mesh
                    position={[0, 0.92, 0]}
                    material={mats.stuccoWarm}
                    castShadow={receiveShad}
                  >
                    <boxGeometry args={[0.38, 1.84, 0.46]} />
                  </mesh>
                  <mesh position={[0, 1.89, 0]} material={mats.concretePlinth}>
                    <boxGeometry args={[0.46, 0.1, 0.54]} />
                  </mesh>
                </group>
              );
            })}
          </group>
        );
      })}

      {/* Instanced Street Lamps with Angled Arm & Warm Luminaire */}
      <instancedMesh
        ref={poleRef}
        args={[undefined, undefined, LAMP_POSITIONS.length]}
        castShadow={receiveShad}
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.065, 0.1, 4.0, 8]} />
        <meshStandardMaterial color="#27303a" roughness={0.38} metalness={0.72} />
      </instancedMesh>
      <instancedMesh
        ref={armRef}
        args={[undefined, undefined, LAMP_POSITIONS.length]}
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.04, 0.045, 0.95, 6]} />
        <meshStandardMaterial color="#27303a" roughness={0.38} metalness={0.72} />
      </instancedMesh>
      <instancedMesh
        ref={bulbRef}
        args={[undefined, undefined, LAMP_POSITIONS.length]}
        frustumCulled={false}
        userData={{ noCastShadow: true }}
      >
        <boxGeometry args={[0.34, 0.1, 0.18]} />
        <meshStandardMaterial
          color="#fff7d6"
          emissive="#fbbf24"
          emissiveIntensity={0.45}
          roughness={0.25}
        />
      </instancedMesh>

      {/* Outdoor Campus Park Benches (Ghế công viên đen & ghế đá) */}
      {showFurniture && (
        <>
          <instancedMesh
            ref={benchSeatRef}
            args={[undefined, undefined, BENCH_POSITIONS.length]}
            castShadow={quality === 'ultra'}
            receiveShadow={receiveShad}
            frustumCulled={false}
            userData={{ noCastShadow: quality !== 'ultra' }}
          >
            <boxGeometry args={[1.65, 0.1, 0.52]} />
            <meshStandardMaterial color="#27303b" roughness={0.58} metalness={0.28} />
          </instancedMesh>
          <instancedMesh
            ref={benchBackRef}
            args={[undefined, undefined, BENCH_POSITIONS.length]}
            castShadow={quality === 'ultra'}
            receiveShadow={receiveShad}
            frustumCulled={false}
            userData={{ noCastShadow: quality !== 'ultra' }}
          >
            <boxGeometry args={[1.65, 0.44, 0.08]} />
            <meshStandardMaterial color="#1f2732" roughness={0.6} metalness={0.3} />
          </instancedMesh>
        </>
      )}

      {/* Surrounding Kiến An Urban Context (distant street-side silhouettes outside perimeter) */}
      {!isLow &&
        SURROUNDING_CONTEXT.map((b, i) => (
          <mesh key={`ctx-${i}`} position={[b.x, b.h / 2, b.z]} userData={{ noCastShadow: true }}>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial color={b.color} roughness={0.86} />
          </mesh>
        ))}
    </group>
  );
}
