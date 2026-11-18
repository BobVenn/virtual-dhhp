import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  EVENT_2011_BOARD_POS,
  EVENT_2011_BUILDING,
  EVENT_2011_INTERACTABLE_ID,
  EVENT_2011_KIOSK_POS,
} from '../../data/event2011';
import { QualityPreset } from '../../types/campus';

interface EventBillboard2011Props {
  quality: QualityPreset;
  nearbyInteractableId: string | null;
}

const BOARD_W = 15.6;
const BOARD_H = 6.2;
const FRAME_THICK = 0.24;

function createEvent2011PosterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich warm navy-to-crimson celebratory architectural gradient
    const bg = ctx.createLinearGradient(0, 0, 1536, 640);
    bg.addColorStop(0, '#0b223d');
    bg.addColorStop(0.54, '#13355c');
    bg.addColorStop(1, '#7f1d2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1536, 640);

    // Subtle geometric diagonal sheen lines
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.08)';
    ctx.lineWidth = 3;
    for (let x = -200; x < 1700; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 280, 640);
      ctx.stroke();
    }
    ctx.restore();

    // Inner double gold framing
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 8;
    ctx.strokeRect(20, 20, 1496, 600);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, 1464, 568);

    // Left hero block: Monumental 20/11 card
    const leftGrad = ctx.createLinearGradient(58, 58, 520, 582);
    leftGrad.addColorStop(0, '#9f1239');
    leftGrad.addColorStop(1, '#be123c');
    ctx.fillStyle = leftGrad;
    ctx.beginPath();
    ctx.roundRect(58, 58, 452, 524, 24);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 24px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('ĐẠI HỌC HẢI PHÒNG', 284, 122);

    ctx.fillStyle = '#fde047';
    ctx.font = '900 132px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('20/11', 284, 286);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 29px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('NGÀY NHÀ GIÁO VIỆT NAM', 284, 348);

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(118, 384);
    ctx.lineTo(450, 384);
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.font = '600 24px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('TRI ÂN NGƯỜI LÁI ĐÒ', 284, 434);
    ctx.fillStyle = '#ffe4e6';
    ctx.font = '500 22px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('VỮNG BƯỚC TƯƠNG LAI', 284, 472);

    // Bottom stamp inside hero card
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.beginPath();
    ctx.roundRect(108, 504, 352, 50, 12);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 21px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('171 PHAN ĐĂNG LƯU · KIẾN AN', 284, 536);

    // Right column: Invitation Details
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 25px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('TRÂN TRỌNG KÍNH MỜI QUÝ THẦY CÔ & SINH VIÊN THAM DỰ', 556, 114, 910);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 54px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('NGÀY HỘI TRI ÂN 20/11', 556, 186, 910);

    ctx.fillStyle = '#dbeafe';
    ctx.font = '500 27px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText(
      'Cùng hội ngộ, gửi lời chúc tri ân và tham gia chuỗi hoạt động chào mừng:',
      556,
      238,
      910
    );

    // Three clean horizontal schedule rows
    const schedule = [
      ['08:00 – 10:00', 'Lễ Kỷ niệm & Tuyên dương Nhà giáo · Hội trường Lớn A1'],
      ['10:15 – 12:00', 'Giao lưu cựu sinh viên, viết Lưu bút · Sảnh A1 & Thư viện C4'],
      ['14:30 – 17:00', 'Đêm nhạc Sinh viên & Kết nối Âm nhạc · Sân vận động ĐHHP'],
    ];
    schedule.forEach(([time, desc], i) => {
      const ry = 278 + i * 74;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
      ctx.beginPath();
      ctx.roundRect(556, ry, 910, 60, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.font = '800 24px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(time, 580, ry + 38);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 25px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText(desc, 772, ry + 38, 676);
    });

    // Bottom interaction CTA strip
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(556, 514, 910, 68, 16);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 28px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText(
      'LẠI GẦN VỈA HÈ BẤM [E] ĐỂ MỞ THIỆP MỜI CHI TIẾT & XÁC NHẬN THAM GIA',
      1011,
      558,
      870
    );
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createKioskPlaqueTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 512, 320);
    bg.addColorStop(0, '#0f2744');
    bg.addColorStop(1, '#7f1d2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 320);

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, 488, 296);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = '900 66px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('20 / 11', 256, 98);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('THIỆP MỜI SỰ KIỆN ĐHHP', 256, 152, 440);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 22px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('Hội trường Lớn A1 · Sân vận động', 256, 198, 440);

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(68, 230, 376, 56, 12);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 26px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText('BẤM [E] XEM & THAM GIA', 256, 267, 350);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function EventBillboard2011({
  quality,
  nearbyInteractableId,
}: EventBillboard2011Props) {
  const isLow = quality === 'low';
  const castShad = quality === 'ultra';
  const receiveShad = !isLow;
  const isNearby = nearbyInteractableId === EVENT_2011_INTERACTABLE_ID;

  const ledBorderMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const posterTex = useMemo(() => createEvent2011PosterTexture(), []);
  const plaqueTex = useMemo(() => createKioskPlaqueTexture(), []);

  useEffect(() => {
    return () => {
      posterTex.dispose();
      plaqueTex.dispose();
    };
  }, [plaqueTex, posterTex]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ledBorderMatRef.current) {
      ledBorderMatRef.current.emissiveIntensity = 0.85 + Math.sin(t * 2.2) * 0.3;
    }
    if (beaconRef.current && isNearby) {
      beaconRef.current.position.y = 1.62 + Math.sin(t * 3.4) * 0.08;
      beaconRef.current.rotation.y = t * 1.6;
    }
    if (ringRef.current) {
      const pulse = isNearby ? 1 + Math.sin(t * 3.2) * 0.06 : 1;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
  });

  const floodlightXs = [-6.2, -3.1, 0, 3.1, 6.2];

  return (
    <group name="event-billboard-2011-zone">
      {/* Backing Building Block across Phan Đăng Lưu opposite Cổng A (renders at all quality presets) */}
      <group position={[EVENT_2011_BUILDING.x, 0, EVENT_2011_BUILDING.z]}>
        {/* Architectural concrete plinth base */}
        <mesh position={[0, 0.2, 0]} receiveShadow={receiveShad}>
          <boxGeometry
            args={[
              EVENT_2011_BUILDING.width + 0.36,
              0.4,
              EVENT_2011_BUILDING.depth + 0.36,
            ]}
          />
          <meshStandardMaterial color="#a8a298" roughness={0.9} metalness={0.04} />
        </mesh>

        {/* Main Building Volume */}
        <mesh
          position={[0, EVENT_2011_BUILDING.height / 2, 0]}
          castShadow={castShad}
          receiveShadow={receiveShad}
        >
          <boxGeometry
            args={[
              EVENT_2011_BUILDING.width,
              EVENT_2011_BUILDING.height,
              EVENT_2011_BUILDING.depth,
            ]}
          />
          <meshStandardMaterial
            color={EVENT_2011_BUILDING.color}
            roughness={0.86}
            metalness={0.02}
          />
        </mesh>

        {/* Rooftop parapet trim */}
        <mesh position={[0, EVENT_2011_BUILDING.height + 0.16, 0]} receiveShadow={receiveShad}>
          <boxGeometry
            args={[
              EVENT_2011_BUILDING.width + 0.4,
              0.32,
              EVENT_2011_BUILDING.depth + 0.4,
            ]}
          />
          <meshStandardMaterial color="#b7afa2" roughness={0.84} />
        </mesh>
      </group>

      {/* Giant Steel-Framed Event Billboard mounted on North Facade facing Phan Đăng Lưu (-Z) */}
      <group
        position={EVENT_2011_BOARD_POS}
        rotation={[0, Math.PI, 0]}
        name="event-billboard-2011-panel"
      >
        {/* Wall-anchoring steel brackets behind frame */}
        {[-6.5, -2.2, 2.2, 6.5].map((bx) =>
          [-2.2, 2.2].map((by) => (
            <mesh key={`bracket-${bx}-${by}`} position={[bx, by, -0.22]}>
              <boxGeometry args={[0.22, 0.26, 0.42]} />
              <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.82} />
            </mesh>
          ))
        )}

        {/* Dark Steel Frame Backing */}
        <mesh position={[0, 0, -0.06]} castShadow={castShad}>
          <boxGeometry args={[BOARD_W + FRAME_THICK * 2, BOARD_H + FRAME_THICK * 2, 0.18]} />
          <meshStandardMaterial color="#182230" roughness={0.4} metalness={0.78} />
        </mesh>

        {/* Perimeter Warm-Gold LED Chase Trim (Top, Bottom, Left, Right) */}
        <mesh position={[0, BOARD_H / 2 + 0.06, 0.05]}>
          <boxGeometry args={[BOARD_W + 0.16, 0.08, 0.06]} />
          <meshStandardMaterial
            ref={ledBorderMatRef}
            color="#fbbf24"
            emissive="#f59e0b"
            emissiveIntensity={0.9}
            roughness={0.22}
          />
        </mesh>
        <mesh position={[0, -BOARD_H / 2 - 0.06, 0.05]}>
          <boxGeometry args={[BOARD_W + 0.16, 0.08, 0.06]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#f59e0b"
            emissiveIntensity={0.85}
            roughness={0.22}
          />
        </mesh>
        <mesh position={[-BOARD_W / 2 - 0.06, 0, 0.05]}>
          <boxGeometry args={[0.08, BOARD_H + 0.16, 0.06]} />
          <meshStandardMaterial
            color="#f43f5e"
            emissive="#e11d48"
            emissiveIntensity={0.85}
            roughness={0.22}
          />
        </mesh>
        <mesh position={[BOARD_W / 2 + 0.06, 0, 0.05]}>
          <boxGeometry args={[0.08, BOARD_H + 0.16, 0.06]} />
          <meshStandardMaterial
            color="#f43f5e"
            emissive="#e11d48"
            emissiveIntensity={0.85}
            roughness={0.22}
          />
        </mesh>

        {/* Illuminated 20/11 Canvas Poster Face */}
        <mesh position={[0, 0, 0.045]}>
          <planeGeometry args={[BOARD_W, BOARD_H]} />
          <meshStandardMaterial
            map={posterTex}
            emissiveMap={posterTex}
            emissive="#ffffff"
            emissiveIntensity={0.34}
            roughness={0.42}
            metalness={0.06}
          />
        </mesh>

        {/* 5 Overhead Steel Floodlight Arms & Warm Wash Cones */}
        {floodlightXs.map((lx) => (
          <group key={`flood-${lx}`} position={[lx, BOARD_H / 2 + 0.16, 0.02]}>
            {/* Horizontal cantilever steel arm */}
            <mesh position={[0, 0.14, 0.45]} rotation={[0.16, 0, 0]}>
              <boxGeometry args={[0.08, 0.08, 1.05]} />
              <meshStandardMaterial color="#1e293b" roughness={0.38} metalness={0.82} />
            </mesh>
            {/* Angled spotlight housing */}
            <mesh position={[0, 0.04, 0.94]} rotation={[0.52, 0, 0]}>
              <boxGeometry args={[0.46, 0.14, 0.28]} />
              <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.85} />
            </mesh>
            {/* Glowing LED floodlight lens */}
            <mesh position={[0, -0.02, 0.91]} rotation={[0.52, 0, 0]}>
              <planeGeometry args={[0.38, 0.2]} />
              <meshStandardMaterial
                color="#fef3c7"
                emissive="#fde047"
                emissiveIntensity={1.55}
                roughness={0.15}
                side={THREE.DoubleSide}
              />
            </mesh>
            {/* Soft volumetric downward light cone (skipped on low preset) */}
            {!isLow && (
              <mesh position={[0, -1.65, 0.45]} rotation={[-0.22, 0, 0]}>
                <coneGeometry args={[1.45, 3.2, 12, 1, true]} />
                <meshBasicMaterial
                  color="#fef08a"
                  transparent
                  opacity={0.075}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}
          </group>
        ))}
      </group>

      {/* Sidewalk Event Info & RSVP Kiosk Pedestal (at z = 129.75 facing road/Cổng A) */}
      <group position={EVENT_2011_KIOSK_POS} rotation={[0, Math.PI, 0]}>
        {/* Ground proximity ring on paved sidewalk */}
        <mesh ref={ringRef} position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.72, 0.94, 28]} />
          <meshBasicMaterial
            color={isNearby ? '#fbbf24' : '#f59e0b'}
            transparent
            opacity={isNearby ? 0.78 : 0.34}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Pedestal Steel Base */}
        <mesh position={[0, 0.06, 0]} receiveShadow={receiveShad}>
          <cylinderGeometry args={[0.34, 0.38, 0.12, 16]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.75} />
        </mesh>
        {/* Pedestal Twin Pillars */}
        <mesh position={[-0.26, 0.56, 0]} castShadow={castShad}>
          <cylinderGeometry args={[0.045, 0.045, 0.96, 10]} />
          <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[0.26, 0.56, 0]} castShadow={castShad}>
          <cylinderGeometry args={[0.045, 0.045, 0.96, 10]} />
          <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.8} />
        </mesh>

        {/* Angled Lectern Plaque */}
        <group position={[0, 1.04, 0.04]} rotation={[-0.36, 0, 0]}>
          <mesh castShadow={castShad}>
            <boxGeometry args={[0.96, 0.62, 0.07]} />
            <meshStandardMaterial color="#0f172a" roughness={0.38} metalness={0.78} />
          </mesh>
          <mesh position={[0, 0, 0.04]}>
            <planeGeometry args={[0.88, 0.55]} />
            <meshStandardMaterial
              map={plaqueTex}
              emissiveMap={plaqueTex}
              emissive="#ffffff"
              emissiveIntensity={isNearby ? 0.55 : 0.3}
              roughness={0.35}
            />
          </mesh>
        </group>

        {/* Interactive Diamond Indicator */}
        <mesh ref={beaconRef} position={[0, 1.62, 0]}>
          <octahedronGeometry args={[0.14, 0]} />
          <meshStandardMaterial
            color={isNearby ? '#fde047' : '#fbbf24'}
            emissive={isNearby ? '#f59e0b' : '#d97706'}
            emissiveIntensity={isNearby ? 1.5 : 0.7}
            roughness={0.2}
            metalness={0.4}
          />
        </mesh>
      </group>
    </group>
  );
}
