import {
  CampusWeatherSnapshot,
  ResolvedCampusWeather,
  WeatherCondition,
  WeatherMode,
} from '../types/campus';

// 175 Phan Đăng Lưu, Kiến An, Hải Phòng (sát khuôn viên Trường ĐH Hải Phòng)
export const KIEN_AN_LAT = 20.810319;
export const KIEN_AN_LON = 106.623647;
export const KIEN_AN_LOCATION_LABEL = '175 Phan Đăng Lưu, Kiến An';
export const WEATHER_REFRESH_INTERVAL_MS = 2 * 60 * 1000;

const WEATHER_CACHE_KEY = 'dhhp-kien-an-weather-cache-v1';
const WEATHER_STALE_MAX_MS = 60 * 60 * 1000;

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    precipitation?: number;
    rain?: number;
    showers?: number;
    weather_code?: number;
    is_day?: number;
    cloud_cover?: number;
    wind_speed_10m?: number;
  };
}

export function getKienAnLocalTime(): {
  hour: number;
  minute: number;
  label: string;
  isDayByClock: boolean;
} {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const hourRaw = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
    const minuteRaw = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    const hour = Number.isFinite(hourRaw) ? hourRaw % 24 : 12;
    const minute = Number.isFinite(minuteRaw) ? minuteRaw % 60 : 0;
    const label = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    return {
      hour,
      minute,
      label,
      isDayByClock: hour >= 6 && hour < 18,
    };
  } catch {
    const now = new Date();
    const hour = now.getHours();
    const minute = now.getMinutes();
    return {
      hour,
      minute,
      label: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
      isDayByClock: hour >= 6 && hour < 18,
    };
  }
}

export function mapWmoToWeather(
  wmoCode: number,
  precipitationMm: number,
  cloudCoverPct: number,
  isDay: boolean
): { condition: WeatherCondition; labelVi: string } {
  if (wmoCode >= 95) {
    return { condition: 'storm', labelVi: 'Mưa dông' };
  }
  if (
    (wmoCode >= 61 && wmoCode <= 67) ||
    (wmoCode >= 80 && wmoCode <= 82) ||
    precipitationMm >= 1.5
  ) {
    return {
      condition: 'rain',
      labelVi: precipitationMm >= 4 ? 'Mưa rào' : 'Đang mưa',
    };
  }
  if (
    (wmoCode >= 51 && wmoCode <= 57) ||
    (precipitationMm >= 0.08 && precipitationMm < 1.5)
  ) {
    return { condition: 'drizzle', labelVi: 'Mưa nhẹ' };
  }
  if (wmoCode === 45 || wmoCode === 48) {
    return { condition: 'cloudy', labelVi: 'Sương mù' };
  }
  if (wmoCode === 3 || (wmoCode === 2 && cloudCoverPct >= 65) || cloudCoverPct >= 75) {
    return { condition: 'cloudy', labelVi: 'Trời âm u' };
  }
  if (wmoCode === 2 || cloudCoverPct >= 38) {
    return {
      condition: 'cloudy',
      labelVi: isDay ? 'Nhiều mây' : 'Đêm có mây',
    };
  }
  return {
    condition: 'clear',
    labelVi: isDay ? 'Nắng đẹp' : 'Đêm quang',
  };
}

export function createFallbackWeatherSnapshot(): CampusWeatherSnapshot {
  const clock = getKienAnLocalTime();
  return {
    condition: 'clear',
    isDay: clock.isDayByClock,
    temperatureC: clock.isDayByClock ? 27 : 23,
    precipitationMm: 0,
    cloudCoverPct: 24,
    windSpeedKmh: 9,
    wmoCode: clock.isDayByClock ? 1 : 0,
    labelVi: clock.isDayByClock ? 'Nắng nhẹ' : 'Đêm quang',
    fetchedAt: Date.now(),
    source: 'fallback',
  };
}

export function loadCachedKienAnWeather(
  maxAgeMs = WEATHER_STALE_MAX_MS
): CampusWeatherSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CampusWeatherSnapshot>;
    if (
      typeof parsed.fetchedAt !== 'number' ||
      typeof parsed.temperatureC !== 'number' ||
      typeof parsed.condition !== 'string'
    ) {
      return null;
    }
    if (Date.now() - parsed.fetchedAt > maxAgeMs) {
      return null;
    }
    return {
      condition: parsed.condition as WeatherCondition,
      isDay: Boolean(parsed.isDay),
      temperatureC: parsed.temperatureC,
      precipitationMm: Number(parsed.precipitationMm ?? 0),
      cloudCoverPct: Number(parsed.cloudCoverPct ?? 25),
      windSpeedKmh: Number(parsed.windSpeedKmh ?? 8),
      wmoCode: Number(parsed.wmoCode ?? 0),
      labelVi: String(parsed.labelVi ?? 'Kiến An'),
      fetchedAt: parsed.fetchedAt,
      source: 'cache',
    };
  } catch {
    return null;
  }
}

function saveCachedKienAnWeather(snapshot: CampusWeatherSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota errors
  }
}

function parseServerWeatherPayload(raw: unknown): CampusWeatherSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<CampusWeatherSnapshot>;
  if (
    typeof p.condition !== 'string' ||
    typeof p.temperatureC !== 'number' ||
    typeof p.fetchedAt !== 'number'
  ) {
    return null;
  }
  return {
    condition: p.condition as WeatherCondition,
    isDay: Boolean(p.isDay),
    temperatureC: p.temperatureC,
    precipitationMm: Math.max(0, Number(p.precipitationMm ?? 0)),
    cloudCoverPct: Math.max(0, Math.min(100, Number(p.cloudCoverPct ?? 20))),
    windSpeedKmh: Math.max(0, Number(p.windSpeedKmh ?? 8)),
    wmoCode: Number(p.wmoCode ?? 0),
    labelVi: String(p.labelVi ?? 'Kiến An'),
    fetchedAt: p.fetchedAt,
    source:
      p.source === 'live' || p.source === 'cache' || p.source === 'fallback'
        ? p.source
        : 'live',
  };
}

export async function fetchKienAnWeather(
  forceRefresh = false
): Promise<CampusWeatherSnapshot> {
  // 1. Primary path: query shared authoritative server endpoint (/api/weather)
  // so thousands of students on the same school Wi-Fi share 1 server poll every 2 minutes!
  const serverController = new AbortController();
  const serverTimeoutId =
    typeof window !== 'undefined'
      ? window.setTimeout(() => serverController.abort(), 4500)
      : null;

  try {
    const serverRes = await fetch(
      `/api/weather${forceRefresh ? '?force=1' : ''}`,
      {
        signal: serverController.signal,
        cache: 'no-store',
      }
    );
    if (serverRes.ok) {
      const json = (await serverRes.json()) as unknown;
      const parsed = parseServerWeatherPayload(json);
      if (parsed) {
        saveCachedKienAnWeather(parsed);
        return parsed;
      }
    }
  } catch {
    // Fall through to local cache / direct Open-Meteo backup if server endpoint unavailable
  } finally {
    if (serverTimeoutId !== null && typeof window !== 'undefined') {
      window.clearTimeout(serverTimeoutId);
    }
  }

  // 2. Fallback path if server endpoint is temporarily unreachable
  if (!forceRefresh) {
    const fresh = loadCachedKienAnWeather(WEATHER_REFRESH_INTERVAL_MS);
    if (fresh) return fresh;
  }

  const controller = new AbortController();
  const timeoutId =
    typeof window !== 'undefined'
      ? window.setTimeout(() => controller.abort(), 5500)
      : null;

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${KIEN_AN_LAT}&longitude=${KIEN_AN_LON}` +
      `&current=temperature_2m,precipitation,rain,showers,weather_code,is_day,cloud_cover,wind_speed_10m` +
      `&timezone=Asia%2FHo_Chi_Minh`;

    const res = await fetch(url, {
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error(`Weather HTTP ${res.status}`);
    }

    const data = (await res.json()) as OpenMeteoResponse;
    const current = data.current;
    if (!current) {
      throw new Error('Missing current weather payload');
    }

    const clock = getKienAnLocalTime();
    const isDay =
      typeof current.is_day === 'number'
        ? current.is_day === 1
        : clock.isDayByClock;
    const temperatureC = Number.isFinite(current.temperature_2m)
      ? Math.round(Number(current.temperature_2m) * 10) / 10
      : clock.isDayByClock
      ? 27
      : 23;
    const precipRaw = Number(current.precipitation ?? 0);
    const rainShowersRaw =
      Number(current.rain ?? 0) + Number(current.showers ?? 0);
    const precipitationMm = Math.max(0, precipRaw, rainShowersRaw);
    const cloudCoverPct = Math.max(0, Math.min(100, Number(current.cloud_cover ?? 20)));
    const windSpeedKmh = Math.max(0, Number(current.wind_speed_10m ?? 8));
    const wmoCode = Number(current.weather_code ?? 0);

    const mapped = mapWmoToWeather(wmoCode, precipitationMm, cloudCoverPct, isDay);
    const snapshot: CampusWeatherSnapshot = {
      condition: mapped.condition,
      isDay,
      temperatureC,
      precipitationMm,
      cloudCoverPct,
      windSpeedKmh,
      wmoCode,
      labelVi: mapped.labelVi,
      fetchedAt: Date.now(),
      source: 'live',
    };

    saveCachedKienAnWeather(snapshot);
    return snapshot;
  } catch {
    const stale = loadCachedKienAnWeather(WEATHER_STALE_MAX_MS);
    if (stale) {
      const clock = getKienAnLocalTime();
      return {
        ...stale,
        isDay: clock.isDayByClock,
        source: 'cache',
      };
    }
    return createFallbackWeatherSnapshot();
  } finally {
    if (timeoutId !== null && typeof window !== 'undefined') {
      window.clearTimeout(timeoutId);
    }
  }
}

export function subscribeKienAnWeatherStream(
  onSnapshot: (snapshot: CampusWeatherSnapshot) => void
): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return () => {};
  }

  let es: EventSource | null = null;
  try {
    es = new EventSource('/api/weather/stream');
    es.onmessage = (ev) => {
      try {
        const parsed = parseServerWeatherPayload(JSON.parse(ev.data));
        if (parsed) {
          saveCachedKienAnWeather(parsed);
          onSnapshot(parsed);
        }
      } catch {
        // Ignore malformed event
      }
    };
  } catch {
    return () => {};
  }

  return () => {
    es?.close();
  };
}

export function resolveCampusWeather(
  liveSnapshot: CampusWeatherSnapshot,
  mode: WeatherMode,
  localTimeLabel: string
): ResolvedCampusWeather {
  let effective: CampusWeatherSnapshot = liveSnapshot;

  if (mode === 'sunny') {
    effective = {
      ...liveSnapshot,
      condition: 'clear',
      isDay: true,
      precipitationMm: 0,
      cloudCoverPct: 12,
      windSpeedKmh: 9,
      temperatureC: Math.max(25, Math.round(liveSnapshot.temperatureC)),
      labelVi: 'Nắng ngày',
      source: 'manual',
    };
  } else if (mode === 'rain') {
    effective = {
      ...liveSnapshot,
      condition: 'rain',
      isDay: true,
      precipitationMm: Math.max(3.6, liveSnapshot.precipitationMm),
      cloudCoverPct: 92,
      windSpeedKmh: Math.max(16, liveSnapshot.windSpeedKmh),
      temperatureC: Math.min(25, Math.round(liveSnapshot.temperatureC)),
      labelVi: 'Mưa rào',
      source: 'manual',
    };
  } else if (mode === 'night') {
    effective = {
      ...liveSnapshot,
      condition: 'clear',
      isDay: false,
      precipitationMm: 0,
      cloudCoverPct: 18,
      windSpeedKmh: 7,
      temperatureC: Math.min(24, Math.round(liveSnapshot.temperatureC)),
      labelVi: 'Đêm quang',
      source: 'manual',
    };
  }

  const rainIntensity =
    effective.condition === 'storm'
      ? 1.0
      : effective.condition === 'rain'
      ? 0.78
      : effective.condition === 'drizzle'
      ? 0.42
      : 0;

  const overcastFactor =
    effective.condition === 'storm'
      ? 0.96
      : effective.condition === 'rain'
      ? 0.86
      : effective.condition === 'drizzle'
      ? 0.72
      : effective.condition === 'cloudy'
      ? Math.max(0.42, Math.min(0.76, effective.cloudCoverPct / 100))
      : Math.min(0.16, effective.cloudCoverPct / 300);

  return {
    ...effective,
    mode,
    isRaining: rainIntensity > 0,
    rainIntensity,
    overcastFactor,
    localTimeLabel,
  };
}
