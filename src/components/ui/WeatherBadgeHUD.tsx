import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Cloud,
  CloudDrizzle,
  CloudLightning,
  CloudRain,
  MapPin,
  Moon,
  RefreshCw,
  Sun,
} from 'lucide-react';
import { ResolvedCampusWeather, WeatherMode } from '../../types/campus';

interface WeatherBadgeHUDProps {
  weather: ResolvedCampusWeather;
  refreshing: boolean;
  onChangeMode: (mode: WeatherMode) => void;
  onRefresh: () => void;
}

const WEATHER_MODE_OPTIONS: {
  id: WeatherMode;
  label: string;
  sub: string;
}[] = [
  { id: 'auto', label: 'Tự động', sub: 'Giờ thực Kiến An' },
  { id: 'sunny', label: 'Nắng ngày', sub: 'Xem thử trời nắng' },
  { id: 'rain', label: 'Mưa rào', sub: 'Xem thử mưa 3D' },
  { id: 'night', label: 'Đêm quang', sub: 'Xem thử ban đêm' },
];

function WeatherStatusIcon({
  weather,
  className = 'w-3.5 h-3.5 shrink-0',
}: {
  weather: ResolvedCampusWeather;
  className?: string;
}) {
  if (weather.condition === 'storm') {
    return <CloudLightning className={`${className} text-amber-300`} />;
  }
  if (weather.condition === 'rain') {
    return <CloudRain className={`${className} text-sky-300`} />;
  }
  if (weather.condition === 'drizzle') {
    return <CloudDrizzle className={`${className} text-sky-200`} />;
  }
  if (weather.condition === 'cloudy') {
    return <Cloud className={`${className} text-slate-200`} />;
  }
  if (!weather.isDay) {
    return <Moon className={`${className} text-indigo-200`} />;
  }
  return <Sun className={`${className} text-amber-300`} />;
}

export function WeatherBadgeHUD({
  weather,
  refreshing,
  onChangeMode,
  onRefresh,
}: WeatherBadgeHUDProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [open]);

  const updatedClock = (() => {
    try {
      return new Intl.DateTimeFormat('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date(weather.fetchedAt));
    } catch {
      return weather.localTimeLabel;
    }
  })();

  return (
    <div
      ref={containerRef}
      className="pointer-events-auto relative flex flex-col items-end"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        title="Thời tiết thực tế tại 175 Phan Đăng Lưu, Kiến An — Bấm để chuyển Tự động / Thủ công"
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] sm:text-xs font-medium shadow-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          weather.isRaining
            ? 'bg-slate-950/92 border-sky-400/50 text-sky-50 hover:bg-slate-900'
            : !weather.isDay
            ? 'bg-slate-950/92 border-indigo-400/45 text-indigo-50 hover:bg-slate-900'
            : 'bg-slate-950/88 border-white/15 text-white hover:bg-slate-900'
        }`}
      >
        <WeatherStatusIcon weather={weather} />
        <span className="font-bold tabular-nums">
          {Math.round(weather.temperatureC)}°C
        </span>
        <span className="text-slate-400" aria-hidden="true">
          ·
        </span>
        <span className="max-w-[92px] sm:max-w-none truncate">
          {weather.labelVi}
        </span>
        <span className="hidden sm:inline text-slate-400" aria-hidden="true">
          ·
        </span>
        <span className="hidden sm:inline text-slate-300 text-[10px]">
          {weather.mode === 'auto' ? 'Kiến An' : 'Thử'}
        </span>
        <ChevronDown
          className={`w-3 h-3 text-slate-400 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute top-full right-0 mt-1.5 w-[256px] sm:w-[272px] rounded-2xl bg-slate-950/95 text-white border border-white/20 shadow-2xl p-3 z-40">
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-white/10">
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-sky-300 truncate">
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">175 Phan Đăng Lưu · Kiến An</span>
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
                {weather.localTimeLabel} · {Math.round(weather.temperatureC)}°C ·{' '}
                {weather.labelVi}
              </div>
            </div>
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              title="Làm mới dữ liệu thời tiết Kiến An"
              aria-label="Làm mới thời tiết"
              className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer transition-colors disabled:opacity-50 shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
              />
            </button>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            {WEATHER_MODE_OPTIONS.map((opt) => {
              const active = weather.mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onChangeMode(opt.id);
                    setOpen(false);
                  }}
                  className={`min-h-[42px] px-2.5 py-1.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-400 text-slate-950 border-sky-200 font-bold'
                      : 'bg-white/8 hover:bg-white/15 border-white/10 text-white'
                  }`}
                >
                  <div className="text-xs leading-tight whitespace-nowrap truncate">
                    {opt.label}
                  </div>
                  <div
                    className={`text-[10px] leading-tight mt-0.5 truncate ${
                      active ? 'text-slate-800 font-medium' : 'text-slate-400'
                    }`}
                  >
                    {opt.sub}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-2 pt-1.5 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
            <span>
              {weather.mode !== 'auto'
                ? 'Chế độ xem thử thủ công'
                : weather.source === 'live'
                ? `Đồng bộ trực tiếp · ${updatedClock}`
                : weather.source === 'cache'
                ? `Bộ nhớ đệm · ${updatedClock}`
                : `Giờ Việt Nam · ${weather.localTimeLabel}`}
            </span>
            {weather.isRaining && (
              <span className="text-sky-300 font-medium">Mái che trong nhà</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
