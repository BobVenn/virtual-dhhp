import { MutableRefObject, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Map as MapIcon, Navigation, Users, X } from 'lucide-react';
import * as THREE from 'three';
import { LANDMARKS } from '../../data/campusData';
import { HO_HANH_PHUC_LANDMARK_PREVIEW } from '../three/HoHanhPhucComingSoon';
import { CHECKIN_SPOTS } from '../../data/dailyRetention';
import { FACULTIES } from '../../data/studentProfile';
import {
  DailyTreasureSpot,
  LandmarkData,
  RemotePlayerState,
} from '../../types/campus';

interface CampusMinimapProps {
  playerPosRef: MutableRefObject<THREE.Vector3>;
  playerYawRef: MutableRefObject<number>;
  visitedIds: Set<string>;
  nearbyLandmarkId: string | null;
  remotePlayers: RemotePlayerState[];
  dailyTreasures?: DailyTreasureSpot[];
  collectedTreasureIds?: string[];
  nearbyCheckinSpotId?: string | null;
  onOpenReferenceMap: () => void;
  onFastTravelLandmark: (landmark: LandmarkData) => void;
  onTeleportToPlayer: (player: RemotePlayerState) => void;
  onHide?: () => void;
}

// Map world coordinates [-80..118] x [-132..182] -> SVG [0..198] x [0..314]
function toSvgX(wx: number): number {
  return Math.max(2, Math.min(195, wx + 80));
}
function toSvgY(wz: number): number {
  return Math.max(4, Math.min(311, wz + 132));
}

export function CampusMinimap({
  playerPosRef,
  playerYawRef,
  visitedIds,
  nearbyLandmarkId,
  remotePlayers,
  dailyTreasures = [],
  collectedTreasureIds = [],
  nearbyCheckinSpotId = null,
  onOpenReferenceMap,
  onFastTravelLandmark,
  onTeleportToPlayer,
  onHide,
}: CampusMinimapProps) {
  const playerMarkerRef = useRef<SVGGElement>(null);
  const [hoveredTarget, setHoveredTarget] = useState<{
    label: string;
    hint: string;
  } | null>(null);
  const [friendsExpanded, setFriendsExpanded] = useState(false);
  const collectedTreasureSet = new Set(collectedTreasureIds);
  const remainingTreasures = dailyTreasures.filter(
    (t) => !collectedTreasureSet.has(t.id)
  );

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

  const byId = (id: string) => LANDMARKS.find((l) => l.id === id);

  return (
    <div className="pointer-events-auto rounded-xl bg-slate-950/88 text-white border border-white/15 shadow-xl overflow-hidden w-[112px] sm:w-[144px] md:w-[206px]">
      <div className="flex items-center justify-between px-2 py-1 md:px-2.5 md:py-1.5 border-b border-white/10 gap-1">
        <span className="inline-flex items-center gap-1.5 text-[10px] md:text-[11px] font-semibold tracking-tight text-slate-100 truncate">
          <span className="truncate">Radar ĐHHP</span>
          {remotePlayers.length > 0 && (
            <span
              title={`${remotePlayers.length} người chơi khác đang online (chấm vàng)`}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-yellow-400/20 border border-yellow-400/60 text-[9px] font-bold text-yellow-300 tabular-nums shrink-0"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" />
              {remotePlayers.length}
            </span>
          )}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={onOpenReferenceMap}
            title="Mở bản đồ lớn & xem chấm vàng vị trí người khác"
            className="inline-flex items-center gap-1 text-[9px] md:text-[10px] font-medium text-amber-300 hover:text-amber-200 cursor-pointer shrink-0"
          >
            <MapIcon className="w-3 h-3" />
            <span className="hidden md:inline">Bản đồ</span>
          </button>
          {onHide && (
            <button
              type="button"
              onClick={onHide}
              title="Thu gọn / Ẩn Radar bản đồ (Phím M)"
              aria-label="Ẩn Radar bản đồ"
              className="p-0.5 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="relative p-1 md:p-2 bg-[#162319]">
        {hoveredTarget && (
          <div className="hidden md:block absolute top-2 left-2 right-2 z-10 pointer-events-none rounded-md bg-slate-950/95 border border-amber-400/50 px-2 py-1 shadow-lg text-center">
            <div className="text-[10px] font-bold text-amber-300 truncate">
              {hoveredTarget.label}
            </div>
            <div className="text-[9px] text-slate-300 truncate">
              {hoveredTarget.hint}
            </div>
          </div>
        )}

        <svg
          viewBox="0 0 198 314"
          className="w-full h-auto block rounded-md bg-[#3c6333]"
          aria-label="Radar bản đồ Đại học Hải Phòng — Bấm địa điểm để dịch chuyển nhanh"
        >
          {/* Perimeter Streets */}
          <rect x={1} y={0} width={6.8} height={310.4} fill="#334155" />
          <rect x={185.6} y={42} width={6.8} height={210} fill="#334155" />
          <rect x={0} y={247} width={198} height={10} fill="#334155" />
          {/* Vườn hoa Hồ Hạnh Phúc Surrounding Loop Roads (East & South) */}
          <rect x={49.8} y={256.8} width={5.6} height={53.6} fill="#334155" />
          <rect x={1} y={304.8} width={54.4} height={5.6} fill="#334155" />

          {/* Vườn hoa Hồ Hạnh Phúc Promenade & Covered Coming Soon Plot */}
          <g
            className="cursor-pointer"
            onClick={() => onFastTravelLandmark(HO_HANH_PHUC_LANDMARK_PREVIEW)}
            onMouseEnter={() =>
              setHoveredTarget({
                label: 'Vườn hoa Hồ Hạnh Phúc (Coming Soon)',
                hint: 'Click để tới dạo quanh 4 tuyến đường bao',
              })
            }
            onMouseLeave={() => setHoveredTarget(null)}
          >
            <rect x={7.8} y={257.2} width={42.0} height={47.6} rx={1.5} fill="#cbd5e1" opacity={0.82} />
            <rect
              x={13.0}
              y={264.2}
              width={31.6}
              height={35.6}
              rx={1.8}
              fill="#0f766e"
              stroke="#fbbf24"
              strokeWidth={0.9}
              strokeDasharray="2.2 1.2"
            />
            <text x={28.8} y={279.5} textAnchor="middle" fontSize="4.6" fontWeight="800" fill="#ffffff">
              HỒ HẠNH PHÚC
            </text>
            <text x={28.8} y={286.2} textAnchor="middle" fontSize="4.1" fontWeight="800" fill="#fde047">
              COMING SOON
            </text>
          </g>

          {/* South Sidewalk & Quán Bánh Đa Cua */}
          <rect x={55.4} y={257} width={142.6} height={13} fill="#94a3b8" opacity={0.55} />
          <rect x={56} y={258} width={22} height={11} rx={1.5} fill="#c2410c" stroke="#fef08a" strokeWidth={0.7} />
          <text x={67} y={265.2} textAnchor="middle" fontSize="4.6" fontWeight="700" fill="#ffffff">
            Bánh Đa Cua
          </text>

          {/* Internal Roads */}
          <rect x={58.5} y={90} width={7} height={158} fill="#525a65" />
          <rect x={107} y={46} width={6} height={202} fill="#525a65" />
          <rect x={14.5} y={106} width={4} height={142} fill="#525a65" />
          <rect x={7} y={217} width={9.5} height={20} fill="#64748b" />
          <rect x={13.5} y={237} width={6} height={3} fill="#2563eb" stroke="#facc15" strokeWidth={0.5} />
          <rect x={7} y={202} width={105} height={4.2} fill="#525a65" />
          <rect x={110} y={187.5} width={78} height={4.0} fill="#525a65" />
          <rect x={64} y={195} width={43} height={13} fill="#5a6370" />
          <rect x={16} y={172} width={46} height={4.2} fill="#525a65" />
          <rect x={63} y={153} width={68} height={4.2} fill="#525a65" />
          <rect x={8} y={95.5} width={178} height={5} fill="#525a65" />
          <rect x={8} y={42} width={120} height={4.5} fill="#525a65" />

          {/* Khu C Parking & Sports */}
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

          {/* Green Zones */}
          <rect x={32} y={176} width={18} height={24} fill="#4d8a3f" />
          <rect x={71} y={121} width={32} height={30} fill="#568743" />
          <circle cx={87} cy={138} r={5} fill="#d2cbc0" />
          <circle cx={87} cy={138} r={3.6} fill="#3f7334" />
          <rect x={71} y={103} width={32} height={16} fill="#64748b" />
          <rect x={114} y={131} width={70} height={56} fill="#467c37" />

          {/* Khu A Asphalt Courtyard & Sub-Buildings A2, A3, A5, A6, A7, A8, A9, Nhà xe (matching site plan image_c14358db) */}
          <g
            className="cursor-pointer"
            onClick={() => {
              const lm = byId('khu_a');
              if (lm) onFastTravelLandmark(lm);
            }}
            onMouseEnter={() => {
              const lm = byId('khu_a');
              if (lm) {
                setHoveredTarget({
                  label: 'Khu A (A1–A9)',
                  hint: 'Click để tới Hội trường A1 & Khu A',
                });
              }
            }}
            onMouseLeave={() => setHoveredTarget(null)}
          >
            {/* Unified Khu A asphalt plaza */}
            <rect x={113.4} y={190.6} width={50.2} height={55.2} fill="#64748b" stroke="#1e293b" strokeWidth={0.6} />
            {/* Courtyard green planters flanking A1 & A3 */}
            <rect x={125.7} y={218.8} width={1.6} height={10.8} fill="#3f7334" />
            <rect x={145.8} y={218.8} width={1.6} height={10.8} fill="#3f7334" />
            <rect x={122.65} y={213.6} width={1.5} height={14.8} fill="#3f7334" />
            {/* A9 (North, red roof) */}
            <rect x={128.4} y={192.0} width={19.2} height={6.8} rx={0.8} fill="#c25943" stroke="#0f172a" strokeWidth={0.55} />
            <text x={138.0} y={196.7} textAnchor="middle" fontSize="4.2" fontWeight="700" fill="#ffffff">A9</text>
            {/* A7 (4 floors, white/red roof) */}
            <rect x={128.2} y={202.1} width={19.6} height={7.4} rx={0.8} fill="#f1f5f9" stroke="#0f172a" strokeWidth={0.55} />
            <text x={138.0} y={207.2} textAnchor="middle" fontSize="4.4" fontWeight="700" fill="#0f172a">A7</text>
            {/* A8 (West-North, Hiệu bộ wood-slat portal) */}
            <rect x={113.5} y={192.6} width={10.6} height={10.8} rx={0.8} fill="#e2e8f0" stroke="#0f172a" strokeWidth={0.55} />
            <text x={118.8} y={199.4} textAnchor="middle" fontSize="4.6" fontWeight="700" fill="#0f172a">A8</text>
            {/* A3 (Long West wing) */}
            <rect x={113.1} y={209.4} width={7.4} height={23.2} rx={0.8} fill="#f1f5f9" stroke="#0f172a" strokeWidth={0.55} />
            <text x={116.8} y={222.4} textAnchor="middle" fontSize="4.4" fontWeight="700" fill="#0f172a">A3</text>
            {/* A2 (South-West along Phan Đăng Lưu) */}
            <rect x={115.4} y={236.5} width={13.6} height={6.2} rx={0.8} fill="#c25943" stroke="#0f172a" strokeWidth={0.55} />
            <text x={122.2} y={240.9} textAnchor="middle" fontSize="4.4" fontWeight="700" fill="#ffffff">A2</text>
            {/* A6 (Long East wing along Khúc Trì) */}
            <rect x={153.8} y={204.7} width={6.8} height={18.6} rx={0.8} fill="#c25943" stroke="#0f172a" strokeWidth={0.55} />
            <text x={157.2} y={215.4} textAnchor="middle" fontSize="4.4" fontWeight="700" fill="#ffffff">A6</text>
            {/* A5 (South-East L-corner) */}
            <rect x={152.3} y={227.0} width={7.8} height={9.2} rx={0.8} fill="#c25943" stroke="#0f172a" strokeWidth={0.55} />
            <text x={156.2} y={232.8} textAnchor="middle" fontSize="4.4" fontWeight="700" fill="#ffffff">A5</text>
            {/* Nhà xe Đông Bắc (red roof), Bảo vệ Cổng A (bên phải Cổng A), Hàng rào để xe & Nhà xe Đông Nam (blue roof) */}
            <rect x={153.6} y={192.5} width={7.2} height={9.4} rx={0.6} fill="#991b1b" stroke="#0f172a" strokeWidth={0.45} />
            <rect x={141.2} y={239.8} width={4.0} height={4.0} rx={0.6} fill="#f8fafc" stroke="#991b1b" strokeWidth={0.5} />
            <rect x={145.4} y={237.8} width={12.8} height={7.6} fill="#475569" stroke="#cbd5e1" strokeWidth={0.45} strokeDasharray="1.2 0.8" />
            <rect x={152.3} y={237.8} width={5.8} height={7.6} rx={0.6} fill="#1d4ed8" stroke="#0f172a" strokeWidth={0.45} />
          </g>

          {/* GDQP Zone (Clickable Fast Travel) */}
          <g
            className="cursor-pointer"
            onClick={() => {
              const lm = byId('tt_gdqp');
              if (lm) onFastTravelLandmark(lm);
            }}
            onMouseEnter={() => {
              const lm = byId('tt_gdqp');
              if (lm) {
                setHoveredTarget({
                  label: lm.code,
                  hint: 'Click để dịch chuyển nhanh',
                });
              }
            }}
            onMouseLeave={() => setHoveredTarget(null)}
          >
            <rect x={113.5} y={46} width={70.5} height={84} fill="#cbb18c" stroke="#1e293b" strokeWidth={0.8} />
            <rect x={114.9} y={61.5} width={5.6} height={24} fill="#437d32" />
            <rect x={114.9} y={104.0} width={5.6} height={21.5} fill="#437d32" />
            <rect x={110} y={95.5} width={6} height={5} fill="#525a65" />
            <rect x={110} y={54.5} width={6} height={4.5} fill="#525a65" />
            <rect x={126.0} y={48.3} width={13.0} height={6.6} fill="#d97757" stroke="#0f172a" strokeWidth={0.45} />
            <rect x={126.6} y={60.0} width={7.2} height={18.0} fill="#eab308" stroke="#0f172a" strokeWidth={0.45} />
            <rect x={143.9} y={56.0} width={7.2} height={19.0} fill="#eab308" stroke="#0f172a" strokeWidth={0.45} />
            <rect x={156.1} y={74.8} width={14.8} height={8.4} fill="#dc2626" stroke="#0f172a" strokeWidth={0.45} />
            <rect x={170.2} y={101.0} width={8.6} height={14.0} fill="#e2e8f0" stroke="#0f172a" strokeWidth={0.45} />
            <rect x={123.0} y={90.5} width={42.0} height={29.5} fill="#a86250" stroke="#7c2d12" strokeWidth={0.5} />
          </g>

          {/* Stadium oval (Clickable Fast Travel) */}
          <g
            className="cursor-pointer"
            onClick={() => {
              const lm = byId('san_van_dong');
              if (lm) onFastTravelLandmark(lm);
            }}
            onMouseEnter={() => {
              const lm = byId('san_van_dong');
              if (lm) {
                setHoveredTarget({
                  label: lm.code,
                  hint: 'Click để dịch chuyển nhanh',
                });
              }
            }}
            onMouseLeave={() => setHoveredTarget(null)}
          >
            <ellipse
              cx={58}
              cy={63}
              rx={21}
              ry={13.5}
              fill="#2d6a3e"
              stroke="#c85d44"
              strokeWidth={3.2}
            />
          </g>

          <rect x={41} y={81} width={12} height={15} fill="#0ea5e9" />
          <path d="M 10 55 H 28 V 62 H 17 V 70 H 10 Z" fill="#c25943" />
          <rect x={85} y={81} width={13} height={14} fill="#1d63dc" />
          <rect x={86.5} y={52.5} width={6.8} height={12.6} fill="#3a5b88" stroke="#2f6a4f" strokeWidth={1.1} />
          <rect x={93.8} y={52.5} width={9.2} height={13} fill="#cbd5e1" stroke="#475569" strokeWidth={0.7} />

          {/* Building Footprints (Clickable Fast Travel!) */}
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
              <g
                key={lm.id}
                className="cursor-pointer hover:opacity-90"
                onClick={() => onFastTravelLandmark(lm)}
                onMouseEnter={() =>
                  setHoveredTarget({
                    label: lm.code,
                    hint: `Dịch chuyển tới ${lm.name}`,
                  })
                }
                onMouseLeave={() => setHoveredTarget(null)}
              >
                <title>{`Click để dịch chuyển nhanh tới ${lm.name}`}</title>
                <rect
                  x={fx}
                  y={fy}
                  width={lm.footprint.width}
                  height={lm.footprint.depth}
                  rx={lm.id === 'thu_vien_c4' ? lm.footprint.width / 2 : 1.5}
                  fill={fill}
                  fillOpacity={lm.id === 'tt_gdqp' ? (isNear || isVisited ? 0.28 : 0.16) : 1}
                  stroke="#0f172a"
                  strokeWidth={0.8}
                />
                <text
                  x={toSvgX(lm.footprint.x)}
                  y={lm.id === 'tt_gdqp' ? fy + 8.5 : toSvgY(lm.footprint.z) + 2.5}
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

          {/* Real-time Online Friends Yellow Dots */}
          {remotePlayers.map((rp) => {
            const rx = toSvgX(rp.x);
            const ry = toSvgY(rp.z);
            const fac = FACULTIES.find((f) => f.id === rp.facultyId);
            const tag = rp.classGroup?.trim() || fac?.shortName || 'SV';
            return (
              <g
                key={`rp-dot-${rp.id}`}
                transform={`translate(${rx.toFixed(1)}, ${ry.toFixed(1)})`}
                className="cursor-pointer"
                onClick={() => onTeleportToPlayer(rp)}
                onMouseEnter={() =>
                  setHoveredTarget({
                    label: `[${tag}] ${rp.name}`,
                    hint: 'Chấm vàng · Click để tới cạnh bạn',
                  })
                }
                onMouseLeave={() => setHoveredTarget(null)}
              >
                <title>{`[${tag}] ${rp.name} — Click để tới gặp`}</title>
                <circle r={7.2} fill="rgba(250, 204, 21, 0.34)">
                  <animate
                    attributeName="r"
                    values="5.2;8.6;5.2"
                    dur="1.8s"
                    repeatCount="indefinite"
                  />
                  <animate
                    attributeName="opacity"
                    values="0.55;0.15;0.55"
                    dur="1.8s"
                    repeatCount="indefinite"
                  />
                </circle>
                <circle
                  r={4.2}
                  fill="#ffffff"
                />
                <circle
                  r={3.5}
                  fill="#facc15"
                  stroke="#0f172a"
                  strokeWidth={0.85}
                />
              </g>
            );
          })}

          {/* Scenic Check-in Spots (subtle sky camera rings) */}
          {CHECKIN_SPOTS.map((spot) => {
            const cx = toSvgX(spot.position[0]);
            const cy = toSvgY(spot.position[2]);
            const isNear = nearbyCheckinSpotId === spot.id;
            return (
              <g
                key={`mp-ci-${spot.id}`}
                transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)})`}
                onMouseEnter={() =>
                  setHoveredTarget({
                    label: `Check-in: ${spot.title}`,
                    hint: 'Vòng chụp ảnh Postcard ĐHHP (Phím H)',
                  })
                }
                onMouseLeave={() => setHoveredTarget(null)}
              >
                <circle
                  r={isNear ? 4.4 : 3.2}
                  fill="rgba(14, 165, 233, 0.28)"
                  stroke="#38bdf8"
                  strokeWidth={isNear ? 1.1 : 0.75}
                />
                <rect x={-1.5} y={-1.1} width={3} height={2.2} rx={0.4} fill="#e0f2fe" />
              </g>
            );
          })}

          {/* Uncollected Daily Treasures (golden amber diamond beacons) */}
          {remainingTreasures.map((spot) => {
            const tx = toSvgX(spot.position[0]);
            const ty = toSvgY(spot.position[2]);
            return (
              <g
                key={`mp-tr-${spot.id}`}
                transform={`translate(${tx.toFixed(1)}, ${ty.toFixed(1)})`}
                onMouseEnter={() =>
                  setHoveredTarget({
                    label: spot.label,
                    hint: spot.zoneHint,
                  })
                }
                onMouseLeave={() => setHoveredTarget(null)}
              >
                <title>{`${spot.label} — ${spot.zoneHint}`}</title>
                <circle r={5.4} fill="rgba(245, 158, 11, 0.34)" />
                <polygon
                  points="0,-3.6 3.2,0 0,3.6 -3.2,0"
                  fill="#fbbf24"
                  stroke="#0f172a"
                  strokeWidth={0.75}
                />
              </g>
            );
          })}

          {/* Real-time Local Player Position & Direction */}
          <g ref={playerMarkerRef} transform="translate(62, 252)">
            <circle r={5.4} fill="rgba(56, 189, 248, 0.4)" />
            <polygon
              points="0,-5.4 3.8,3.8 0,1.7 -3.8,3.8"
              fill="#38bdf8"
              stroke="#ffffff"
              strokeWidth={1.0}
            />
          </g>
        </svg>

        {/* Clear Legend: Local Cyan Arrow, Yellow Player Dots, Treasures */}
        <div className="flex items-center justify-between gap-1 text-[9px] text-slate-300 mt-1 px-0.5 tabular-nums">
          <span className="inline-flex items-center gap-1 truncate">
            <span className="w-2 h-2 rounded-full bg-sky-400 border border-white shrink-0" />
            <span className="truncate">Bạn</span>
          </span>
          <span className="inline-flex items-center gap-1 truncate">
            <span className="w-2 h-2 rotate-45 bg-amber-400 border border-slate-900 shrink-0" />
            <span className="truncate">Kho báu ({remainingTreasures.length})</span>
          </span>
          <span className="inline-flex items-center gap-1 truncate">
            <span className="w-2 h-2 rounded-full bg-yellow-400 border border-slate-900 shrink-0" />
            <span className="truncate">Online ({remotePlayers.length})</span>
          </span>
        </div>

        {/* Online Friends List & One-Click Teleport */}
        <div className="mt-1.5 pt-1.5 border-t border-white/10">
          <button
            type="button"
            onClick={() => setFriendsExpanded((v) => !v)}
            className="w-full flex items-center justify-between gap-1 px-1.5 py-1 rounded-md bg-white/6 hover:bg-white/12 text-[10px] font-semibold text-slate-200 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-1 truncate">
              <Users className="w-3 h-3 text-yellow-400 shrink-0" />
              <span className="truncate">
                Bạn online ({remotePlayers.length})
              </span>
            </span>
            {friendsExpanded ? (
              <ChevronUp className="w-3 h-3 text-slate-400 shrink-0" />
            ) : (
              <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
            )}
          </button>

          {friendsExpanded && (
            <div
              data-allow-scroll="true"
              className="mt-1 max-h-24 overflow-y-auto space-y-1 pr-0.5"
            >
              {remotePlayers.length === 0 ? (
                <div className="text-[10px] text-slate-400 px-1.5 py-1">
                  Chưa có bạn khác online.
                </div>
              ) : (
                remotePlayers.map((rp) => {
                  const fac = FACULTIES.find((f) => f.id === rp.facultyId);
                  const tag = rp.classGroup?.trim() || fac?.shortName || 'SV';
                  return (
                    <button
                      key={`rp-list-${rp.id}`}
                      type="button"
                      onClick={() => onTeleportToPlayer(rp)}
                      title={`Dịch chuyển ngay tới cạnh ${rp.name}`}
                      className="w-full flex items-center justify-between gap-1.5 px-1.5 py-1 rounded bg-slate-900/90 hover:bg-amber-400/20 border border-white/10 text-left text-[10px] transition-colors cursor-pointer"
                    >
                      <span className="truncate text-slate-100">
                        <strong className="text-amber-300">[{tag}]</strong>{' '}
                        {rp.name}
                      </span>
                      <Navigation className="w-2.5 h-2.5 text-sky-300 shrink-0" />
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
