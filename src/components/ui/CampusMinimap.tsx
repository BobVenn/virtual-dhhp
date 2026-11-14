import { MutableRefObject, useEffect, useRef } from 'react';
import { Map as MapIcon } from 'lucide-react';
import * as THREE from 'three';
import { LANDMARKS } from '../../data/campusData';

interface CampusMinimapProps {
  playerPosRef: MutableRefObject<THREE.Vector3>;
  playerYawRef: MutableRefObject<number>;
  visitedIds: Set<string>;
  nearbyLandmarkId: string | null;
  onOpenReferenceMap: () => void;
}

// Map world coordinates [-80..80] x [-132..126] -> SVG [0..160] x [0..258]
function toSvgX(wx: number): number {
  return wx + 80;
}
function toSvgY(wz: number): number {
  return wz + 132;
}

export function CampusMinimap({
  playerPosRef,
  playerYawRef,
  visitedIds,
  nearbyLandmarkId,
  onOpenReferenceMap,
}: CampusMinimapProps) {
  const playerMarkerRef = useRef<SVGGElement>(null);

  useEffect(() => {
    let rafId = 0;
    let lastTick = 0;

    const update = (now: number) => {
      if (now - lastTick >= 50 && playerMarkerRef.current) {
        lastTick = now;
        const x = toSvgX(playerPosRef.current.x);
        const y = toSvgY(playerPosRef.current.z);
        const deg = 180 - (playerYawRef.current * 180) / Math.PI;
        playerMarkerRef.current.setAttribute(
          'transform',
          `translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${deg.toFixed(1)})`
        );
      }
      rafId = requestAnimationFrame(update);
    };

    rafId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafId);
  }, [playerPosRef, playerYawRef]);

  return (
    <div className="pointer-events-auto rounded-xl bg-slate-950/88 text-white border border-white/15 shadow-xl overflow-hidden w-[98px] sm:w-[132px] md:w-[188px]">
      <div className="flex items-center justify-between px-2 py-1 md:px-2.5 md:py-1.5 border-b border-white/10">
        <span className="text-[10px] md:text-[11px] font-semibold tracking-tight text-slate-100 truncate">
          Bản đồ ĐHHP
        </span>
        <button
          onClick={onOpenReferenceMap}
          title="Xem sơ đồ chi tiết"
          className="inline-flex items-center gap-1 text-[9px] md:text-[10px] font-medium text-amber-300 hover:text-amber-200 cursor-pointer shrink-0"
        >
          <MapIcon className="w-3 h-3" />
          <span className="hidden md:inline">Sơ đồ</span>
        </button>
      </div>

      <div className="p-1 md:p-2 bg-[#162319]">
        <svg
          viewBox="0 0 168 258"
          className="w-full h-auto block rounded-md bg-[#3c6333]"
          aria-label="Minimap khuôn viên Đại học Hải Phòng"
        >
          {/* Perimeter Streets */}
          {/* Đường Đại Hồng Môn (West) */}
          <rect x={1} y={0} width={6} height={252} fill="#334155" />
          {/* Đường Khúc Trì (East at x=82 -> svg 162) */}
          <rect x={159} y={42} width={7} height={210} fill="#334155" />
          {/* Đường Phan Đăng Lưu (South) */}
          <rect x={0} y={248} width={168} height={10} fill="#334155" />

          {/* Internal Roads */}
          {/* Trục chính (x = -18 -> svg x = 62) */}
          <rect x={58.5} y={90} width={7} height={158} fill="#525a65" />
          {/* Trục Đông (x = 30 -> svg x = 110) */}
          <rect x={107} y={46} width={6} height={202} fill="#525a65" />
          {/* Trục Tây Khu C (x = -63.5 -> svg x = 16.5) nối thẳng ra Cổng C & Trạm lấy vé xe */}
          <rect x={14.5} y={106} width={4} height={142} fill="#525a65" />
          <rect x={7} y={217} width={9.5} height={20} fill="#64748b" />
          <rect x={13.5} y={237} width={6} height={3} fill="#2563eb" stroke="#facc15" strokeWidth={0.5} />
          {/* E-W cross roads */}
          <rect x={7} y={202} width={152} height={4.2} fill="#525a65" />
          {/* Lối đi rộng giữa B7 và B8–B9 (image_b736f7f0.png) */}
          <rect x={64} y={195} width={43} height={13} fill="#5a6370" />
          <rect x={16} y={172} width={46} height={4.2} fill="#525a65" />
          <rect x={63} y={153} width={68} height={4.2} fill="#525a65" />
          <rect x={8} y={95.5} width={151} height={5} fill="#525a65" />
          <rect x={8} y={42} width={120} height={4.5} fill="#525a65" />

          {/* Khu C: Nửa Trái/Tây Bãi đất trống (x=-45.25..-34.5) + Nửa Phải/Đông Bãi đỗ xe có hàng rào đơn sơ (x=-34.5..-23.75) */}
          <rect x={34.75} y={205} width={10.75} height={21.2} fill="#9c896a" />
          <rect x={45.5} y={205} width={10.75} height={21.2} fill="#64748b" stroke="#cbd5e1" strokeWidth={0.55} strokeDasharray="1.4 0.9" />
          <rect x={32} y={226.2} width={23.5} height={13.8} fill="#64748b" />
          <rect x={54} y={229} width={5.5} height={9} fill="#64748b" />
          <line x1={46.5} y1={213.2} x2={52.8} y2={213.2} stroke="#e2e8f0" strokeWidth={0.95} strokeDasharray="1.5 1.0" />
          <line x1={46.5} y1={218.2} x2={52.8} y2={218.2} stroke="#e2e8f0" strokeWidth={0.95} strokeDasharray="1.5 1.0" />
          <line x1={46.5} y1={222.8} x2={52.8} y2={222.8} stroke="#e2e8f0" strokeWidth={0.95} strokeDasharray="1.5 1.0" />
          <rect x={50.5} y={229} width={3} height={9} fill="#2563eb" stroke="#facc15" strokeWidth={0.5} />
          <rect x={42} y={240} width={8} height={4} fill="#cbd5e1" stroke="#0f172a" strokeWidth={0.5} />
          {[
            [33.5, 208],
            [40.5, 207],
            [48, 207],
            [54.5, 206],
            [54.5, 224],
            [53, 240.5],
          ].map(([tx, ty], i) => (
            <circle key={`mp-pk-${i}`} cx={tx} cy={ty} r={1.6} fill="#3f7334" />
          ))}

          {/* Sân thể thao Khu C (cỏ xanh) */}
          <rect x={32} y={176} width={18} height={24} fill="#4d8a3f" />
          {/* Vườn Sinh Nông & bồn tròn trung tâm */}
          <rect x={71} y={121} width={32} height={30} fill="#568743" />
          <circle cx={87} cy={138} r={5} fill="#d2cbc0" />
          <circle cx={87} cy={138} r={3.6} fill="#3f7334" />
          {/* Bãi để xe Ô tô */}
          <rect x={71} y={103} width={32} height={16} fill="#64748b" />
          {/* Vườn Cây Khu A */}
          <rect x={115.5} y={131} width={40} height={70} fill="#467c37" />
          {/* Khu GDQP: hàng rào, vườn cỏ chữ nhật West, KTX A/B, Hội trường & sân điều lệnh G1-G2 */}
          <rect x={113.5} y={48} width={44.5} height={80} fill="#cbb18c" stroke="#1e293b" strokeWidth={0.8} />
          <rect x={115.5} y={66} width={4.2} height={28} fill="#437d32" />
          <rect x={115.5} y={102} width={4.2} height={22} fill="#437d32" />
          <rect x={110} y={95.5} width={6} height={5} fill="#525a65" />
          <rect x={110} y={54.5} width={6} height={4.5} fill="#525a65" />
          {/* Inner GDQP blocks: Nhà ăn, KTX B/A Bắc-Nam, Hội trường Đông-Tây, Sân điều lệnh vòng cung */}
          <rect x={117.5} y={50.5} width={13} height={6.5} fill="#d97757" />
          <rect x={126} y={58.5} width={7} height={19} fill="#eab308" />
          <rect x={139} y={56} width={7} height={20} fill="#eab308" />
          <rect x={130.5} y={79} width={15} height={9} fill="#dc2626" />
          <rect x={125} y={96} width={19} height={22} fill="#a86250" />

          {/* Stadium oval (centered x=-22 -> 58, z=-69 -> 63) - terracotta red running track */}
          <ellipse
            cx={58}
            cy={63}
            rx={21}
            ry={13.5}
            fill="#2d6a3e"
            stroke="#c85d44"
            strokeWidth={3.2}
          />
          {/* Bể bơi (Tây Quảng trường), TT.THKT chữ L, Nhà thi đấu, Sân Tennis xanh dương + nhà mái che xám */}
          <rect x={41} y={81} width={12} height={15} fill="#0ea5e9" />
          <path d="M 10 55 H 28 V 62 H 17 V 70 H 10 Z" fill="#c25943" />
          <rect x={85} y={81} width={13} height={14} fill="#1d63dc" />
          <rect x={86.5} y={52.5} width={6.8} height={12.6} fill="#3a5b88" stroke="#2f6a4f" strokeWidth={1.1} />
          <rect x={93.8} y={52.5} width={9.2} height={13} fill="#cbd5e1" stroke="#475569" strokeWidth={0.7} />

          {/* Building Footprints */}
          {LANDMARKS.map((lm) => {
            const isVisited = visitedIds.has(lm.id);
            const isNear = nearbyLandmarkId === lm.id;
            const fx = toSvgX(lm.footprint.x) - lm.footprint.width / 2;
            const fy = toSvgY(lm.footprint.z) - lm.footprint.depth / 2;
            const fill = isNear
              ? '#f59e0b'
              : isVisited
              ? '#14b8a6'
              : lm.footprint.color;

            return (
              <g key={lm.id}>
                <rect
                  x={fx}
                  y={fy}
                  width={lm.footprint.width}
                  height={lm.footprint.depth}
                  rx={1.5}
                  fill={fill}
                  stroke="#0f172a"
                  strokeWidth={0.8}
                />
                <text
                  x={toSvgX(lm.footprint.x)}
                  y={toSvgY(lm.footprint.z) + 2.5}
                  textAnchor="middle"
                  fontSize="6"
                  fontWeight="700"
                  fill="#0f172a"
                >
                  {lm.code}
                </text>
              </g>
            );
          })}

          {/* Real-time Player Position & Direction */}
          <g ref={playerMarkerRef} transform="translate(62, 252)">
            <circle r={4.5} fill="rgba(59, 130, 246, 0.35)" />
            <polygon
              points="0,-5 3.6,3.6 0,1.6 -3.6,3.6"
              fill="#60a5fa"
              stroke="#ffffff"
              strokeWidth={0.9}
            />
          </g>
        </svg>

        <div className="hidden md:flex items-center justify-between text-[10px] text-slate-300 mt-1.5 px-0.5">
          <span>Bắc (KTX / SVĐ)</span>
          <span>Nam (Phan Đăng Lưu)</span>
        </div>
      </div>
    </div>
  );
}
