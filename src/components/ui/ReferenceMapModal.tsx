import { MutableRefObject, useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, Users, X } from 'lucide-react';
import * as THREE from 'three';
import {
  AERIAL_MAP_URL,
  LANDMARKS,
  REFERENCE_MAP_URL,
} from '../../data/campusData';
import { HO_HANH_PHUC_LANDMARK_PREVIEW } from '../three/HoHanhPhucComingSoon';
import { CHECKIN_SPOTS } from '../../data/dailyRetention';
import { FACULTIES } from '../../data/studentProfile';
import {
  DailyTreasureSpot,
  LandmarkData,
  RemotePlayerState,
} from '../../types/campus';

interface ReferenceMapModalProps {
  isInGame?: boolean;
  playerPosRef?: MutableRefObject<THREE.Vector3>;
  playerYawRef?: MutableRefObject<number>;
  visitedIds?: Set<string>;
  remotePlayers?: RemotePlayerState[];
  dailyTreasures?: DailyTreasureSpot[];
  collectedTreasureIds?: string[];
  onFastTravelLandmark?: (landmark: LandmarkData) => void;
  onTeleportToPlayer?: (player: RemotePlayerState) => void;
  onClose: () => void;
}

function toSvgX(wx: number): number {
  return Math.max(2, Math.min(195, wx + 80));
}

function toSvgY(wz: number): number {
  return Math.max(4, Math.min(311, wz + 132));
}

export function ReferenceMapModal({
  isInGame = false,
  playerPosRef,
  playerYawRef,
  visitedIds,
  remotePlayers = [],
  dailyTreasures = [],
  collectedTreasureIds = [],
  onFastTravelLandmark,
  onTeleportToPlayer,
  onClose,
}: ReferenceMapModalProps) {
  const collectedTreasureSet = new Set(collectedTreasureIds);
  const remainingTreasures = dailyTreasures.filter(
    (t) => !collectedTreasureSet.has(t.id)
  );
  const [mapType, setMapType] = useState<'live' | 'blueprint' | 'aerial'>(
    isInGame ? 'live' : 'blueprint'
  );
  const playerMarkerRef = useRef<SVGGElement>(null);
  const [hoveredName, setHoveredName] = useState<string | null>(null);

  useEffect(() => {
    if (mapType !== 'live' || !playerPosRef || !playerYawRef) return;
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
  }, [mapType, playerPosRef, playerYawRef]);

  const byId = (id: string) => LANDMARKS.find((l) => l.id === id);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ref-map-title"
    >
      <div
        data-allow-scroll="true"
        className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-[#faf8f4] text-slate-900 border border-stone-200 shadow-2xl overflow-hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-stone-200">
          <div>
            <h2
              id="ref-map-title"
              className="font-display text-base sm:text-xl font-semibold text-slate-900"
            >
              Sơ đồ mặt bằng Trường Đại học Hải Phòng
            </h2>
            <p className="text-xs text-slate-500">
              Số 171 Phan Đăng Lưu, Kiến An, Hải Phòng · Chấm vàng là vị trí người chơi khác
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-1 rounded-lg bg-stone-200/80">
              {isInGame && (
                <button
                  onClick={() => setMapType('live')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    mapType === 'live'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-yellow-400" />
                  <span>Bản đồ trực tiếp ({remotePlayers.length})</span>
                </button>
              )}
              <button
                onClick={() => setMapType('blueprint')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                  mapType === 'blueprint'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bản đồ chi tiết
              </button>
              <button
                onClick={() => setMapType('aerial')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                  mapType === 'aerial'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sơ đồ Khoa (K24)
              </button>
            </div>
            <button
              onClick={onClose}
              aria-label="Đóng sơ đồ"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-stone-200/70 hover:bg-stone-300/80 text-slate-700 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-4 h-4" />
              <span>Đóng</span>
            </button>
          </div>
        </div>

        {mapType === 'live' ? (
          <div className="p-3 sm:p-5 overflow-y-auto bg-[#162319] text-white grid grid-cols-1 md:grid-cols-[1fr_250px] gap-4 items-start">
            <div className="relative flex flex-col items-center">
              {hoveredName && (
                <div className="mb-2 px-3 py-1 rounded-full bg-slate-950/90 border border-yellow-400/50 text-xs font-semibold text-yellow-300">
                  {hoveredName}
                </div>
              )}

              <svg
                viewBox="0 0 198 314"
                className="w-full max-w-[420px] h-auto block rounded-xl bg-[#3c6333] border border-white/15 shadow-2xl"
                aria-label="Bản đồ trực tiếp Đại học Hải Phòng"
              >
                {/* Perimeter Streets */}
                <rect x={1} y={0} width={6.8} height={310.4} fill="#334155" />
                <rect x={185.6} y={42} width={6.8} height={210} fill="#334155" />
                <rect x={0} y={247} width={198} height={10} fill="#334155" />
                {/* Vườn hoa Hồ Hạnh Phúc Surrounding Loop Roads */}
                <rect x={49.8} y={256.8} width={5.6} height={53.6} fill="#334155" />
                <rect x={1} y={304.8} width={54.4} height={5.6} fill="#334155" />

                {/* Vườn hoa Hồ Hạnh Phúc Promenade & Covered Coming Soon Plot */}
                <g
                  className="cursor-pointer"
                  onClick={() => {
                    if (onFastTravelLandmark) {
                      onFastTravelLandmark(HO_HANH_PHUC_LANDMARK_PREVIEW);
                      onClose();
                    }
                  }}
                  onMouseEnter={() =>
                    setHoveredName('Vườn hoa Hồ Hạnh Phúc (Coming Soon) · Click để tới dạo quanh')
                  }
                  onMouseLeave={() => setHoveredName(null)}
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

                {/* Green Zones */}
                <rect x={32} y={176} width={18} height={24} fill="#4d8a3f" />
                <rect x={71} y={121} width={32} height={30} fill="#568743" />
                <circle cx={87} cy={138} r={5} fill="#d2cbc0" />
                <circle cx={87} cy={138} r={3.6} fill="#3f7334" />
                <rect x={71} y={103} width={32} height={16} fill="#64748b" />
                <rect x={114} y={131} width={70} height={56} fill="#467c37" />

                {/* Khu A Asphalt Courtyard & Sub-Buildings */}
                <g
                  className="cursor-pointer"
                  onClick={() => {
                    const lm = byId('khu_a');
                    if (lm && onFastTravelLandmark) {
                      onFastTravelLandmark(lm);
                      onClose();
                    }
                  }}
                  onMouseEnter={() => setHoveredName('Khu A (A1–A9) · Click để dịch chuyển')}
                  onMouseLeave={() => setHoveredName(null)}
                >
                  <rect x={113.4} y={190.6} width={50.2} height={55.2} fill="#64748b" stroke="#1e293b" strokeWidth={0.6} />
                  <rect x={125.7} y={218.8} width={1.6} height={10.8} fill="#3f7334" />
                  <rect x={145.8} y={218.8} width={1.6} height={10.8} fill="#3f7334" />
                  <rect x={122.65} y={213.6} width={1.5} height={14.8} fill="#3f7334" />
                  <rect x={128.4} y={192.0} width={19.2} height={6.8} rx={0.8} fill="#c25943" stroke="#0f172a" strokeWidth={0.55} />
                  <text x={138.0} y={196.7} textAnchor="middle" fontSize="4.2" fontWeight="700" fill="#ffffff">A9</text>
                  <rect x={128.2} y={202.1} width={19.6} height={7.4} rx={0.8} fill="#f1f5f9" stroke="#0f172a" strokeWidth={0.55} />
                  <text x={138.0} y={207.2} textAnchor="middle" fontSize="4.4" fontWeight="700" fill="#0f172a">A7</text>
                  <rect x={113.5} y={192.6} width={10.6} height={10.8} rx={0.8} fill="#e2e8f0" stroke="#0f172a" strokeWidth={0.55} />
                  <text x={118.8} y={199.4} textAnchor="middle" fontSize="4.6" fontWeight="700" fill="#0f172a">A8</text>
                  <rect x={113.1} y={209.4} width={7.4} height={23.2} rx={0.8} fill="#f1f5f9" stroke="#0f172a" strokeWidth={0.55} />
                  <text x={116.8} y={222.4} textAnchor="middle" fontSize="4.4" fontWeight="700" fill="#0f172a">A3</text>
                  <rect x={115.4} y={236.5} width={13.6} height={6.2} rx={0.8} fill="#c25943" stroke="#0f172a" strokeWidth={0.55} />
                  <text x={122.2} y={240.9} textAnchor="middle" fontSize="4.4" fontWeight="700" fill="#ffffff">A2</text>
                  <rect x={153.8} y={204.7} width={6.8} height={18.6} rx={0.8} fill="#c25943" stroke="#0f172a" strokeWidth={0.55} />
                  <text x={157.2} y={215.4} textAnchor="middle" fontSize="4.4" fontWeight="700" fill="#ffffff">A6</text>
                  <rect x={152.3} y={227.0} width={7.8} height={9.2} rx={0.8} fill="#c25943" stroke="#0f172a" strokeWidth={0.55} />
                  <text x={156.2} y={232.8} textAnchor="middle" fontSize="4.4" fontWeight="700" fill="#ffffff">A5</text>
                  <rect x={153.6} y={192.5} width={7.2} height={9.4} rx={0.6} fill="#991b1b" stroke="#0f172a" strokeWidth={0.45} />
                  <rect x={141.2} y={239.8} width={4.0} height={4.0} rx={0.6} fill="#f8fafc" stroke="#991b1b" strokeWidth={0.5} />
                  <rect x={145.4} y={237.8} width={12.8} height={7.6} fill="#475569" stroke="#cbd5e1" strokeWidth={0.45} strokeDasharray="1.2 0.8" />
                  <rect x={152.3} y={237.8} width={5.8} height={7.6} rx={0.6} fill="#1d4ed8" stroke="#0f172a" strokeWidth={0.45} />
                </g>

                {/* GDQP Zone */}
                <g
                  className="cursor-pointer"
                  onClick={() => {
                    const lm = byId('tt_gdqp');
                    if (lm && onFastTravelLandmark) {
                      onFastTravelLandmark(lm);
                      onClose();
                    }
                  }}
                  onMouseEnter={() => setHoveredName('Trung tâm GDQP & AN (Click để dịch chuyển)')}
                  onMouseLeave={() => setHoveredName(null)}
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

                {/* Stadium Oval */}
                <g
                  className="cursor-pointer"
                  onClick={() => {
                    const lm = byId('san_van_dong');
                    if (lm && onFastTravelLandmark) {
                      onFastTravelLandmark(lm);
                      onClose();
                    }
                  }}
                  onMouseEnter={() => setHoveredName('Sân vận động & Thể thao (Click để dịch chuyển)')}
                  onMouseLeave={() => setHoveredName(null)}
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

                {/* Building Footprints */}
                {LANDMARKS.map((lm) => {
                  const isVisited = visitedIds?.has(lm.id) ?? false;
                  const fx = toSvgX(lm.footprint.x) - lm.footprint.width / 2;
                  const fy = toSvgY(lm.footprint.z) - lm.footprint.depth / 2;
                  return (
                    <g
                      key={lm.id}
                      className="cursor-pointer hover:opacity-90"
                      onClick={() => {
                        if (onFastTravelLandmark) {
                          onFastTravelLandmark(lm);
                          onClose();
                        }
                      }}
                      onMouseEnter={() => setHoveredName(`${lm.name} (Click để dịch chuyển)`)}
                      onMouseLeave={() => setHoveredName(null)}
                    >
                      <rect
                        x={fx}
                        y={fy}
                        width={lm.footprint.width}
                        height={lm.footprint.depth}
                        rx={lm.id === 'thu_vien_c4' ? lm.footprint.width / 2 : 1.5}
                        fill={isVisited ? '#14b8a6' : lm.footprint.color}
                        fillOpacity={lm.id === 'tt_gdqp' ? (isVisited ? 0.28 : 0.16) : 1}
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

                {/* Remote Players: Bright Yellow Dots + Name Tags */}
                {remotePlayers.map((rp) => {
                  const rx = toSvgX(rp.x);
                  const ry = toSvgY(rp.z);
                  const fac = FACULTIES.find((f) => f.id === rp.facultyId);
                  const tag = rp.classGroup?.trim() || fac?.shortName || 'SV';
                  const shortName = rp.name.length > 14 ? `${rp.name.slice(0, 13)}…` : rp.name;
                  return (
                    <g
                      key={`full-rp-${rp.id}`}
                      transform={`translate(${rx.toFixed(1)}, ${ry.toFixed(1)})`}
                      className="cursor-pointer"
                      onClick={() => {
                        if (onTeleportToPlayer) {
                          onTeleportToPlayer(rp);
                          onClose();
                        }
                      }}
                      onMouseEnter={() => setHoveredName(`[${tag}] ${rp.name} · Click để tới gặp`)}
                      onMouseLeave={() => setHoveredName(null)}
                    >
                      <circle r={7.5} fill="rgba(250, 204, 21, 0.35)">
                        <animate
                          attributeName="r"
                          values="5.5;9;5.5"
                          dur="1.8s"
                          repeatCount="indefinite"
                        />
                      </circle>
                      <circle r={4.2} fill="#ffffff" />
                      <circle r={3.5} fill="#facc15" stroke="#0f172a" strokeWidth={0.8} />
                      <text
                        x={0}
                        y={-6.2}
                        textAnchor="middle"
                        fontSize="4.6"
                        fontWeight="700"
                        fill="#fef08a"
                        stroke="#0f172a"
                        strokeWidth={1.2}
                        paintOrder="stroke"
                      >
                        {shortName}
                      </text>
                    </g>
                  );
                })}

                {/* Scenic Check-in Spots */}
                {CHECKIN_SPOTS.map((spot) => {
                  const cx = toSvgX(spot.position[0]);
                  const cy = toSvgY(spot.position[2]);
                  return (
                    <g
                      key={`ref-ci-${spot.id}`}
                      transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)})`}
                      onMouseEnter={() => setHoveredName(`Góc Check-in: ${spot.title}`)}
                      onMouseLeave={() => setHoveredName(null)}
                    >
                      <circle
                        r={3.8}
                        fill="rgba(14, 165, 233, 0.25)"
                        stroke="#38bdf8"
                        strokeWidth={0.9}
                      />
                      <rect x={-1.6} y={-1.1} width={3.2} height={2.2} rx={0.4} fill="#e0f2fe" />
                    </g>
                  );
                })}

                {/* Uncollected Daily Treasures */}
                {remainingTreasures.map((spot) => {
                  const tx = toSvgX(spot.position[0]);
                  const ty = toSvgY(spot.position[2]);
                  return (
                    <g
                      key={`ref-tr-${spot.id}`}
                      transform={`translate(${tx.toFixed(1)}, ${ty.toFixed(1)})`}
                      onMouseEnter={() =>
                        setHoveredName(`${spot.label} (${spot.zoneHint})`)
                      }
                      onMouseLeave={() => setHoveredName(null)}
                    >
                      <circle r={5.4} fill="rgba(245, 158, 11, 0.34)" />
                      <polygon
                        points="0,-3.8 3.4,0 0,3.8 -3.4,0"
                        fill="#fbbf24"
                        stroke="#0f172a"
                        strokeWidth={0.8}
                      />
                    </g>
                  );
                })}

                {/* Local Player Position Arrow */}
                {playerPosRef && (
                  <g ref={playerMarkerRef} transform="translate(62, 252)">
                    <circle r={5.4} fill="rgba(56, 189, 248, 0.4)" />
                    <polygon
                      points="0,-5.4 3.8,3.8 0,1.7 -3.8,3.8"
                      fill="#38bdf8"
                      stroke="#ffffff"
                      strokeWidth={1.0}
                    />
                  </g>
                )}
              </svg>
            </div>

            {/* Legend & Online Players Sidebar */}
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-3 space-y-2">
                <div className="text-xs font-bold text-slate-100 uppercase tracking-wider">
                  Chú thích bản đồ
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-200">
                  <span className="w-3 h-3 rounded-full bg-yellow-400 border-2 border-white shadow-[0_0_8px_rgba(250,204,21,0.9)] shrink-0" />
                  <span>
                    <strong className="text-yellow-300">Chấm vàng:</strong> Vị trí người chơi khác
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-200">
                  <span className="w-3 h-3 rotate-45 bg-amber-400 border border-slate-950 shrink-0" />
                  <span>
                    <strong className="text-amber-300">Kim cương vàng:</strong> Kho báu hôm nay ({remainingTreasures.length} còn lại)
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-200">
                  <span className="w-3 h-3 rounded-full bg-sky-400/30 border-2 border-sky-400 shrink-0" />
                  <span>
                    <strong className="text-sky-300">Vòng xanh dương:</strong> Góc Check-in Postcard
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-200">
                  <span className="w-3 h-3 rounded-full bg-sky-400 border-2 border-white shrink-0" />
                  <span>
                    <strong className="text-sky-300">Mũi tên xanh:</strong> Vị trí của bạn
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Click bất kỳ khu vực hoặc chấm vàng để dịch chuyển nhanh.</span>
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-3">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-100">
                    <Users className="w-3.5 h-3.5 text-yellow-400" />
                    <span>Người chơi khác ({remotePlayers.length})</span>
                  </span>
                </div>

                {remotePlayers.length === 0 ? (
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Hiện chưa có người chơi khác trực tuyến trong sân trường. Khi có người vào chơi, vị trí của họ sẽ hiện bằng <strong className="text-yellow-300">chấm vàng</strong> trên bản đồ.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {remotePlayers.map((rp) => {
                      const fac = FACULTIES.find((f) => f.id === rp.facultyId);
                      const tag = rp.classGroup?.trim() || fac?.shortName || 'SV';
                      return (
                        <button
                          key={`ref-rp-${rp.id}`}
                          type="button"
                          onClick={() => {
                            if (onTeleportToPlayer) {
                              onTeleportToPlayer(rp);
                              onClose();
                            }
                          }}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-slate-800/90 hover:bg-yellow-400/20 border border-white/10 text-left text-xs transition-colors cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 shrink-0" />
                            <span className="truncate text-slate-100">
                              <strong className="text-yellow-300">[{tag}]</strong>{' '}
                              {rp.name}
                            </span>
                          </span>
                          <Navigation className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 overflow-y-auto bg-stone-100 flex justify-center">
            <img
              src={mapType === 'blueprint' ? REFERENCE_MAP_URL : AERIAL_MAP_URL}
              alt={
                mapType === 'blueprint'
                  ? 'Sơ đồ chi tiết các khu nhà Trường Đại học Hải Phòng'
                  : 'Sơ đồ các khu giảng đường Đại học Hải Phòng K24'
              }
              className="max-h-[74vh] w-auto rounded-lg border border-stone-200 shadow-sm"
            />
          </div>
        )}
      </div>
    </div>
  );
}
