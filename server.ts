import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

interface ChatHistoryEntry {
  role: 'user' | 'model';
  text: string;
}

interface NpcChatRequestBody {
  npcName?: string;
  npcRole?: string;
  npcMajorYear?: string;
  npcLocationLabel?: string;
  message?: string;
  history?: ChatHistoryEntry[];
  playerContext?: {
    x?: number;
    z?: number;
    nearbyLandmarkName?: string | null;
    interiorBuildingName?: string | null;
    interiorFloor?: number | null;
  };
}

type ServerWeatherCondition = 'clear' | 'cloudy' | 'drizzle' | 'rain' | 'storm';

interface ServerWeatherSnapshot {
  condition: ServerWeatherCondition;
  isDay: boolean;
  temperatureC: number;
  precipitationMm: number;
  cloudCoverPct: number;
  windSpeedKmh: number;
  wmoCode: number;
  labelVi: string;
  fetchedAt: number;
  source: 'live' | 'cache' | 'fallback';
}

interface UpstreamOpenMeteoResponse {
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

const KIEN_AN_LAT = 20.810319;
const KIEN_AN_LON = 106.623647;
const SERVER_WEATHER_TTL_MS = 2 * 60 * 1000;
const SERVER_FORCE_COOLDOWN_MS = 25 * 1000;

let serverWeatherCache: ServerWeatherSnapshot | null = null;
let inFlightWeatherPromise: Promise<ServerWeatherSnapshot> | null = null;
const weatherSseClients = new Set<Response>();

function getServerKienAnClock(): { isDayByClock: boolean } {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? '12') % 24;
    return { isDayByClock: h >= 6 && h < 18 };
  } catch {
    const h = (new Date().getUTCHours() + 7) % 24;
    return { isDayByClock: h >= 6 && h < 18 };
  }
}

function mapServerWmoToWeather(
  wmoCode: number,
  precipitationMm: number,
  cloudCoverPct: number,
  isDay: boolean
): { condition: ServerWeatherCondition; labelVi: string } {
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

function createServerFallbackWeather(): ServerWeatherSnapshot {
  const { isDayByClock } = getServerKienAnClock();
  return {
    condition: 'clear',
    isDay: isDayByClock,
    temperatureC: isDayByClock ? 27 : 23,
    precipitationMm: 0,
    cloudCoverPct: 24,
    windSpeedKmh: 9,
    wmoCode: isDayByClock ? 1 : 0,
    labelVi: isDayByClock ? 'Nắng nhẹ' : 'Đêm quang',
    fetchedAt: Date.now(),
    source: 'fallback',
  };
}

function broadcastWeatherToSseClients(snapshot: ServerWeatherSnapshot): void {
  if (weatherSseClients.size === 0) return;
  const payload = `data: ${JSON.stringify(snapshot)}\n\n`;
  for (const client of weatherSseClients) {
    try {
      client.write(payload);
    } catch {
      weatherSseClients.delete(client);
    }
  }
}

async function refreshServerWeather(force = false): Promise<ServerWeatherSnapshot> {
  const now = Date.now();
  if (serverWeatherCache) {
    const age = now - serverWeatherCache.fetchedAt;
    if (!force && age < SERVER_WEATHER_TTL_MS) {
      return serverWeatherCache;
    }
    if (force && age < SERVER_FORCE_COOLDOWN_MS) {
      return serverWeatherCache;
    }
  }

  if (inFlightWeatherPromise) {
    return inFlightWeatherPromise;
  }

  inFlightWeatherPromise = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const url =
        `https://api.open-meteo.com/v1/forecast` +
        `?latitude=${KIEN_AN_LAT}&longitude=${KIEN_AN_LON}` +
        `&current=temperature_2m,precipitation,rain,showers,weather_code,is_day,cloud_cover,wind_speed_10m` +
        `&timezone=Asia%2FHo_Chi_Minh`;

      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) {
        throw new Error(`Open-Meteo HTTP ${res.status}`);
      }

      const data = (await res.json()) as UpstreamOpenMeteoResponse;
      const current = data.current;
      if (!current) {
        throw new Error('Missing current weather payload');
      }

      const { isDayByClock } = getServerKienAnClock();
      const isDay =
        typeof current.is_day === 'number' ? current.is_day === 1 : isDayByClock;
      const temperatureC = Number.isFinite(current.temperature_2m)
        ? Math.round(Number(current.temperature_2m) * 10) / 10
        : isDayByClock
        ? 27
        : 23;
      const precipRaw = Number(current.precipitation ?? 0);
      const rainShowersRaw =
        Number(current.rain ?? 0) + Number(current.showers ?? 0);
      const precipitationMm = Math.max(0, precipRaw, rainShowersRaw);
      const cloudCoverPct = Math.max(
        0,
        Math.min(100, Number(current.cloud_cover ?? 20))
      );
      const windSpeedKmh = Math.max(0, Number(current.wind_speed_10m ?? 8));
      const wmoCode = Number(current.weather_code ?? 0);

      const mapped = mapServerWmoToWeather(
        wmoCode,
        precipitationMm,
        cloudCoverPct,
        isDay
      );

      const snapshot: ServerWeatherSnapshot = {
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

      serverWeatherCache = snapshot;
      broadcastWeatherToSseClients(snapshot);
      return snapshot;
    } catch {
      if (serverWeatherCache) {
        const { isDayByClock } = getServerKienAnClock();
        return {
          ...serverWeatherCache,
          isDay: isDayByClock,
          source: 'cache',
        };
      }
      return createServerFallbackWeather();
    } finally {
      clearTimeout(timer);
      inFlightWeatherPromise = null;
    }
  })();

  return inFlightWeatherPromise;
}

let cachedAi: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

const CAMPUS_GUIDE_KNOWLEDGE = `
BẢN ĐỒ & 17 ĐỊA ĐIỂM TRƯỜNG ĐẠI HỌC HẢI PHÒNG (Số 171 Phan Đăng Lưu, Kiến An, Hải Phòng):
Quy ước hướng trong khuôn viên:
- Đường Phan Đăng Lưu nằm ở mép Nam (phía trước mặt trường). Đi từ cổng vào sâu bên trong là hướng Bắc. Bên phải là hướng Đông, bên trái là hướng Tây.
- Trục đại lộ trung tâm (có dải phân cách cây xanh ở giữa) chạy thẳng từ Cổng Chính (Cổng B) hướng Bắc lên Sân vận động.

Danh sách 17 địa điểm chính:
1. Cổng A (Đông Nam, đường Phan Đăng Lưu): Lối vào Khu Hiệu bộ (Khu A).
2. Cổng Chính / Cổng B (Giữa mặt tiền đường Phan Đăng Lưu, vòm chữ A trắng-xanh dương + quả địa cầu xanh): Cổng chính dẫn thẳng đại lộ trung tâm lên Sân vận động.
3. Cổng C (Tây Nam, đường Phan Đăng Lưu): Lối vào Khu C, có Trạm lấy vé xe thông minh và Phòng Bảo vệ.
4. Cụm Nhà C1 & Khu để xe Khu C (phía Tây trục chính, ngay phía Bắc phòng Bảo vệ): C1 nằm góc Tây Nam; phía Đông C1 là bãi đỗ xe Khu C (nửa phải có hàng rào chắn đơn sơ để gửi xe, nửa trái là bãi đất trống).
5. Nhà C3 (phía Tây đường nhánh Khu C, giữa sân gạch): Giảng đường Khoa Kinh tế & Quản trị Kinh doanh, Khoa Xây dựng.
6. Căng tin Khu C (nằm giữa C3 và C5, phía Tây Thư viện C4).
7. Thư viện Trung tâm C4 (tòa bát giác nổi bật phía Tây đại lộ trung tâm, đối diện ngang với B8): Có 3 tầng — Tầng 1 gồm sảnh Information Desk và 2 phòng Lab thực hành; Tầng 2 và Tầng 3 là tầng đọc sách, giá sách và phòng làm việc của cán bộ phụ trách thư viện.
8. Nhà C5 (góc Tây đường trục Khu C, phía Bắc căng tin Khu C): Khoa Kế toán - Tài chính (5 tầng, nối trực tiếp hành lang cầu tầng 2 Khu C).
9. Cụm Nhà C6 & C8–C9 (gần trục chính phía Tây, đối diện Vườn Sinh Nông).
10. Nhà C7 (phía Tây Bắc Khu C, gần ngã tư hướng lên Sân vận động).
11. Cụm Khu A (A1–A9, phía Đông Nam sau Cổng A): Nổi bật là Nhà Hiệu bộ A1 (4 tầng, 6 cột đỏ-trắng mặt tiền), các phòng ban hành chính, phòng Đào tạo, Công tác HSSV (A2–A9).
12. Cụm Giảng đường B3–B7 (giữa đại lộ trung tâm và trục Đông, ngay phía Bắc Cổng Chính): Gồm giảng đường B3, B4, B5, B6, B7 và sân cây xanh trung tâm.
13. Căng tin & Khu B8 (dọc đại lộ trung tâm phía Đông, đối diện chéo Thư viện C4).
14. Cụm Nhà B9–B10 (phía Đông Bắc Khu B, cạnh Vườn Sinh Nông và Vườn Cây).
15. Trung tâm Giáo dục Quốc phòng & An ninh (GDQP&AN) (khuôn viên có hàng rào riêng ở góc Đông Bắc, phía Bắc Vườn Cây): Có cổng chính có mái che, vườn cỏ kéo dài dọc hàng rào, 2 tòa KTX sinh viên GDQP, nhà ăn 2 tầng (có cổng phụ bên cạnh nhà ăn), Hội trường, giảng đường chữ U và các tòa G1–G2.
16. Sân vận động, Nhà thi đấu Đa năng, Bể bơi & Sân Tennis (Khu Thể thao phía Bắc đại lộ trung tâm): Sân bóng cỏ xanh có đường chạy điền kinh đất nung đỏ ở giữa, Nhà thi đấu đa năng mái vòm xanh dương và Bể bơi ở phía Đông sân, Sân Tennis ở góc Tây Bắc sân.
17. Khu Ký túc xá K1–K4 (góc Tây Bắc khuôn viên, phía Tây Sân vận động): Cụm 4 tòa KTX cao tầng nằm giữa khu cây xanh và nhà sinh hoạt chung.
`;

function buildSystemInstruction(body: NpcChatRequestBody): string {
  const npcName = body.npcName || 'Minh Anh';
  const npcMajorYear = body.npcMajorYear || 'Sinh viên khóa trên K22';
  const locationLabel = body.npcLocationLabel || 'Cổng Chính (Cổng B)';
  const px = body.playerContext?.x;
  const pz = body.playerContext?.z;
  const posText =
    typeof px === 'number' && typeof pz === 'number'
      ? `Tọa độ hiện tại của người chơi trong bản đồ 3D: (x=${px.toFixed(1)}, z=${pz.toFixed(1)})` +
        (body.playerContext?.nearbyLandmarkName
          ? `, đang ở gần: ${body.playerContext.nearbyLandmarkName}`
          : '') +
        (body.playerContext?.interiorBuildingName
          ? `, đang ở trong ${body.playerContext.interiorBuildingName} tầng ${body.playerContext.interiorFloor ?? 1}`
          : '')
      : 'Người chơi đang đứng nói chuyện trực tiếp với bạn tại khuôn viên.';

  return `Bạn là ${npcName} (${npcMajorYear}), một sinh viên tình nguyện khóa trên thân thiện, nhiệt tình của Trường Đại học Hải Phòng (ĐHHP), hiện đang trực hỗ trợ tân sinh viên và khách tham quan tại khu vực: ${locationLabel}.

Vai trò của bạn:
- Đóng vai sinh viên khóa trên ĐHHP thực thụ: xưng hô gần gũi ("mình" - "bạn" hoặc "anh/chị" - "bạn"), trả lời bằng tiếng Việt tự nhiên, ngắn gọn (khoảng 2–5 câu hoặc gạch đầu dòng dễ đọc), hữu ích và đúng thực tế khuôn viên 3D trong game.
- Hướng dẫn chỉ đường chi tiết dựa trên vị trí hiện tại của người chơi và vị trí các cổng/tòa nhà trong bản đồ. Luôn nhắc tên trục đường hoặc mốc dễ nhìn (vòm Cổng Chính, đại lộ trung tâm, tòa bát giác Thư viện C4, mái vòm xanh Nhà thi đấu, đường chạy đỏ Sân vận động, v.v.).
- Có thể gợi ý người chơi nhấn phím V để bật/tắt chế độ Bay tự do ngắm toàn cảnh hoặc nhấn Esc -> Địa điểm để dịch chuyển nhanh nếu muốn, hoặc đi bộ vào cửa tòa nhà để tham quan nội thất.
- Không nhắc tới mình là AI hay mô hình ngôn ngữ; giữ đúng vai sinh viên tình nguyện ĐHHP.

${posText}

${CAMPUS_GUIDE_KNOWLEDGE}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Prime shared 2-minute Kiến An weather cache on server boot & schedule background sync
  void refreshServerWeather(true);
  setInterval(() => {
    void refreshServerWeather(true);
  }, SERVER_WEATHER_TTL_MS);
  setInterval(() => {
    for (const client of weatherSseClients) {
      try {
        client.write(': keepalive\n\n');
      } catch {
        weatherSseClients.delete(client);
      }
    }
  }, 25_000);

  app.get('/api/weather', async (req: Request, res: Response) => {
    const force = req.query.force === '1' || req.query.force === 'true';
    const snapshot = await refreshServerWeather(force);
    res.setHeader('Cache-Control', 'no-store');
    res.json(snapshot);
  });

  app.get('/api/weather/stream', async (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    weatherSseClients.add(res);
    req.on('close', () => {
      weatherSseClients.delete(res);
    });

    const initial = await refreshServerWeather(false);
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify(initial)}\n\n`);
    }
  });

  app.post('/api/npc-chat', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as NpcChatRequestBody;
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (!message) {
        res.status(400).json({ error: 'Tin nhắn không được để trống.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Chưa cấu hình GEMINI_API_KEY trong Settings > Secrets để kích hoạt sinh viên tình nguyện AI.',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const historyItems = Array.isArray(body.history)
        ? body.history
            .filter(
              (item): item is ChatHistoryEntry =>
                Boolean(item) &&
                (item.role === 'user' || item.role === 'model') &&
                typeof item.text === 'string' &&
                item.text.trim().length > 0
            )
            .slice(-12)
            .map((item) => ({
              role: item.role,
              parts: [{ text: item.text.trim() }],
            }))
        : [];

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        history: historyItems,
        config: {
          systemInstruction: buildSystemInstruction(body),
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const response = await chat.sendMessage({ message });
      const reply = response.text?.trim();

      if (!reply) {
        res.status(502).json({
          error: 'Sinh viên tình nguyện chưa kịp trả lời, bạn thử nhắn lại nhé.',
        });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const errObj = err as { status?: number; message?: string } | undefined;
      const status = typeof errObj?.status === 'number' ? errObj.status : 500;
      const msg = errObj?.message ?? 'Lỗi kết nối trợ lý sinh viên tình nguyện.';

      if (status === 403 || status === 401 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
        res.status(status).json({
          error:
            'API key Gemini chưa hợp lệ hoặc thiếu quyền. Vui lòng kiểm tra lại trong Settings > Secrets.',
          code: 'API_KEY_INVALID',
        });
        return;
      }
      if (status === 429 || /RESOURCE_EXHAUSTED/i.test(msg)) {
        res.status(429).json({
          error: 'Hệ thống đang hơi quá tải lượt hỏi đáp, bạn đợi vài giây rồi thử lại nhé.',
          code: 'RATE_LIMITED',
        });
        return;
      }

      res.status(500).json({
        error: 'Không thể kết nối tới sinh viên tình nguyện lúc này. Vui lòng thử lại.',
        detail: msg,
      });
    }
  });

  interface ServerSpotifyTrack {
    trackId: string;
    uri: string;
    title: string;
    artist: string;
    durationMs: number;
    previewUrl: string | null;
    spotifyUrl: string;
    coverUrl?: string;
  }

  interface CachedSpotifyPlaylist {
    playlistId: string;
    title: string;
    coverUrl?: string;
    tracks: ServerSpotifyTrack[];
    fetchedAt: number;
  }

  const SPOTIFY_PLAYLIST_CACHE_TTL_MS = 15 * 60 * 1000;
  const spotifyPlaylistCache = new Map<string, CachedSpotifyPlaylist>();

  const SPOTIFY_PRESETS = [
    {
      id: '37i9dQZEVXbLdGSmz6xilI',
      label: 'Top 50 Việt Nam',
      subtitle: 'BXH Spotify Hot nhất tại Việt Nam',
      spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZEVXbLdGSmz6xilI',
    },
    {
      id: '37i9dQZF1DX0F4i7Q9pshJ',
      label: 'Hot Hits Vietnam',
      subtitle: 'Những bản hit V-Pop & US-UK thịnh hành',
      spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX0F4i7Q9pshJ',
    },
    {
      id: '37i9dQZF1DX4g8Gs5nUhpp',
      label: 'V-Pop Không Thể Thiếu',
      subtitle: 'Tuyển tập V-Pop chill & sôi động',
      spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX4g8Gs5nUhpp',
    },
    {
      id: '37i9dQZF1DX9tPFwDMOaN1',
      label: 'K-Pop ON! (온)',
      subtitle: 'K-Pop hot nhất hiện nay',
      spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX9tPFwDMOaN1',
    },
    {
      id: '37i9dQZEVXbMDoHDwVN2tF',
      label: 'Top 50 Global',
      subtitle: 'BXH Spotify toàn cầu',
      spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZEVXbMDoHDwVN2tF',
    },
    {
      id: '37i9dQZF1DX4WYpdgoIcn6',
      label: 'Chill Hits',
      subtitle: 'Nhạc chill thư giãn trên khán đài',
      spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX4WYpdgoIcn6',
    },
  ];

  async function fetchSpotifyEmbedEntity(
    kind: 'playlist' | 'track',
    id: string
  ): Promise<Record<string, unknown> | null> {
    if (!/^[A-Za-z0-9]{10,32}$/.test(id)) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    try {
      const res = await fetch(`https://open.spotify.com/embed/${kind}/${id}`, {
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml',
        },
      });
      if (!res.ok) return null;
      const html = await res.text();
      const match = html.match(
        /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/
      );
      if (!match) return null;
      const parsed = JSON.parse(match[1]) as {
        props?: { pageProps?: { state?: { data?: { entity?: Record<string, unknown> } } } };
      };
      return parsed?.props?.pageProps?.state?.data?.entity ?? null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function loadSpotifyPlaylistCached(
    playlistId: string
  ): Promise<CachedSpotifyPlaylist | null> {
    const cached = spotifyPlaylistCache.get(playlistId);
    if (cached && Date.now() - cached.fetchedAt < SPOTIFY_PLAYLIST_CACHE_TTL_MS) {
      return cached;
    }
    const entity = await fetchSpotifyEmbedEntity('playlist', playlistId);
    if (!entity) return cached ?? null;

    const rawTracks = Array.isArray(entity.trackList) ? entity.trackList : [];
    const visualImages = (
      entity.visualIdentity as { image?: Array<{ url?: string }> } | undefined
    )?.image;
    const playlistCover =
      Array.isArray(visualImages) && typeof visualImages[0]?.url === 'string'
        ? visualImages[0].url
        : undefined;

    const tracks: ServerSpotifyTrack[] = [];
    for (const item of rawTracks) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const uri = typeof rec.uri === 'string' ? rec.uri : '';
      const idPart = uri.startsWith('spotify:track:')
        ? uri.slice('spotify:track:'.length)
        : '';
      if (!idPart) continue;
      const title =
        typeof rec.title === 'string' && rec.title.trim() ? rec.title.trim() : 'Spotify Track';
      const artist =
        typeof rec.subtitle === 'string' && rec.subtitle.trim()
          ? rec.subtitle.replace(/\u00a0/g, ' ').trim()
          : 'Nhiều nghệ sĩ';
      const audioPreview = rec.audioPreview as { url?: unknown } | undefined;
      const previewUrl =
        audioPreview && typeof audioPreview.url === 'string' ? audioPreview.url : null;
      const durationMs =
        typeof rec.duration === 'number' && Number.isFinite(rec.duration)
          ? rec.duration
          : 180_000;

      tracks.push({
        trackId: idPart,
        uri,
        title,
        artist,
        durationMs,
        previewUrl,
        spotifyUrl: `https://open.spotify.com/track/${idPart}`,
        coverUrl: playlistCover,
      });
    }

    const result: CachedSpotifyPlaylist = {
      playlistId,
      title:
        typeof entity.name === 'string' && entity.name.trim()
          ? entity.name.trim()
          : 'Spotify Playlist',
      coverUrl: playlistCover,
      tracks,
      fetchedAt: Date.now(),
    };
    spotifyPlaylistCache.set(playlistId, result);
    return result;
  }

  app.get('/api/spotify/playlists', async (req: Request, res: Response) => {
    const requestedId =
      typeof req.query.playlistId === 'string' && /^[A-Za-z0-9]{10,32}$/.test(req.query.playlistId)
        ? req.query.playlistId
        : SPOTIFY_PRESETS[0].id;
    const loaded = await loadSpotifyPlaylistCached(requestedId);
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json({
      presets: SPOTIFY_PRESETS,
      playlistId: requestedId,
      title: loaded?.title ?? SPOTIFY_PRESETS.find((p) => p.id === requestedId)?.label ?? 'Top 50 Việt Nam',
      coverUrl: loaded?.coverUrl ?? null,
      tracks: loaded?.tracks ?? [],
      live: Boolean(loaded && loaded.tracks.length > 0),
    });
  });

  app.get('/api/spotify/resolve', async (req: Request, res: Response) => {
    const rawInput = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawInput) {
      res.status(400).json({ error: 'Vui lòng dán link hoặc URI Spotify.' });
      return;
    }

    const match = rawInput.match(
      /(?:open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|playlist)\/|spotify:(track|playlist):)([A-Za-z0-9]{10,32})/i
    );
    if (!match) {
      res.status(400).json({
        error: 'Link chưa đúng định dạng Spotify (hỗ trợ link bài hát hoặc playlist open.spotify.com).',
      });
      return;
    }

    const kind = (match[1] || match[2]).toLowerCase() as 'track' | 'playlist';
    const id = match[3];

    if (kind === 'playlist') {
      const loaded = await loadSpotifyPlaylistCached(id);
      if (!loaded) {
        res.status(404).json({ error: 'Không tải được playlist Spotify này.' });
        return;
      }
      res.json({
        kind: 'playlist',
        playlistId: id,
        title: loaded.title,
        coverUrl: loaded.coverUrl ?? null,
        spotifyUrl: `https://open.spotify.com/playlist/${id}`,
        embedUri: `spotify:playlist:${id}`,
        tracks: loaded.tracks,
      });
      return;
    }

    const entity = await fetchSpotifyEmbedEntity('track', id);
    if (!entity) {
      res.status(404).json({ error: 'Không tìm thấy bài hát Spotify này.' });
      return;
    }
    const artistsRaw = Array.isArray(entity.artists) ? entity.artists : [];
    const artistNames = artistsRaw
      .map((a) => (a && typeof (a as { name?: unknown }).name === 'string' ? (a as { name: string }).name : ''))
      .filter(Boolean)
      .join(', ');
    const visualImages = (
      entity.visualIdentity as { image?: Array<{ url?: string }> } | undefined
    )?.image;
    const coverUrl =
      Array.isArray(visualImages) && typeof visualImages[0]?.url === 'string'
        ? visualImages[0].url
        : undefined;
    const audioPreview = entity.audioPreview as { url?: unknown } | undefined;
    const previewUrl =
      audioPreview && typeof audioPreview.url === 'string' ? audioPreview.url : null;
    const title =
      typeof entity.name === 'string' && entity.name.trim()
        ? entity.name.trim()
        : typeof entity.title === 'string' && entity.title.trim()
        ? entity.title.trim()
        : 'Spotify Track';

    const track: ServerSpotifyTrack = {
      trackId: id,
      uri: `spotify:track:${id}`,
      title,
      artist: artistNames || 'Spotify Artist',
      durationMs:
        typeof entity.duration === 'number' && Number.isFinite(entity.duration)
          ? entity.duration
          : 180_000,
      previewUrl,
      spotifyUrl: `https://open.spotify.com/track/${id}`,
      coverUrl,
    };

    res.json({
      kind: 'track',
      track,
      embedUri: `spotify:track:${id}`,
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ĐHHP Virtual Campus server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
