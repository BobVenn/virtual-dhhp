import { getBuiltInSpotifyPlaylist } from '../data/spotifyPresetCatalog';
import {
  KaraokeTrackInfo,
  SpotifyPlaylistPreset,
  StadiumKaraokeState,
} from '../types/campus';

export { getBuiltInSpotifyPlaylist };

export const SPOTIFY_PLAYLIST_PRESETS: SpotifyPlaylistPreset[] = [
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

export const DEFAULT_KARAOKE_STATE: StadiumKaraokeState = {
  playlistId: SPOTIFY_PLAYLIST_PRESETS[0].id,
  playlistTitle: SPOTIFY_PLAYLIST_PRESETS[0].label,
  trackId: '3vazRRgWcQXqWVmD0PJejS',
  uri: 'spotify:track:3vazRRgWcQXqWVmD0PJejS',
  title: 'Như Một Người Rưng',
  artist: 'Osad, Hà An Huy',
  durationMs: 177_313,
  youtubeIds: [
    'rj6QZTPPRL4',
    'Azxg4VMJzPs',
    'VRzjUqHtuxE',
    'm37FbV0kIjw',
    'hGu7BVQy5G0',
  ],
  audioVariant: 'vocal',
  previewUrl: null,
  spotifyUrl: 'https://open.spotify.com/track/3vazRRgWcQXqWVmD0PJejS',
  isPlaying: false,
  startedAt: 0,
  djName: 'Loa Sân Vận Động',
  djId: '',
  updatedAt: 0,
  playbackMode: 'speaker',
  embedUri: `spotify:playlist:${SPOTIFY_PLAYLIST_PRESETS[0].id}`,
};

export interface SpotifyPlaylistFetchResult {
  presets: SpotifyPlaylistPreset[];
  playlistId: string;
  title: string;
  coverUrl: string | null;
  tracks: KaraokeTrackInfo[];
  live: boolean;
}

const clientFullTrackCache = new Map<
  string,
  { youtubeIds: string[]; durationSec: number }
>();

export async function fetchSpotifyPlaylistTracks(
  playlistId: string
): Promise<SpotifyPlaylistFetchResult> {
  const seedBuiltIn = (): SpotifyPlaylistFetchResult => {
    const builtIn = getBuiltInSpotifyPlaylist(playlistId);
    for (const t of builtIn.tracks) {
      if (t.youtubeIds && t.youtubeIds.length > 0) {
        clientFullTrackCache.set(`${t.trackId}:vocal`, {
          youtubeIds: t.youtubeIds,
          durationSec: Math.round(t.durationMs / 1000),
        });
      }
    }
    return {
      presets: SPOTIFY_PLAYLIST_PRESETS,
      playlistId: builtIn.playlistId,
      title: builtIn.title,
      coverUrl: builtIn.coverUrl,
      tracks: builtIn.tracks,
      live: false,
    };
  };

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4500);
    const res = await fetch(
      `/api/spotify/playlists?playlistId=${encodeURIComponent(playlistId)}`,
      { signal: controller.signal }
    ).finally(() => window.clearTimeout(timer));

    if (!res.ok) {
      return seedBuiltIn();
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return seedBuiltIn();
    }
    const data = (await res.json()) as SpotifyPlaylistFetchResult;
    if (!Array.isArray(data.tracks) || data.tracks.length === 0) {
      return seedBuiltIn();
    }
    for (const t of data.tracks) {
      if (t.youtubeIds && t.youtubeIds.length > 0) {
        clientFullTrackCache.set(`${t.trackId}:vocal`, {
          youtubeIds: t.youtubeIds,
          durationSec: Math.round(t.durationMs / 1000),
        });
      }
    }
    return data;
  } catch {
    return seedBuiltIn();
  }
}

async function fallbackPipedSearch(params: {
  title: string;
  artist: string;
  durationMs: number;
  variant: 'vocal' | 'karaoke';
}): Promise<{ youtubeIds: string[]; durationSec: number }> {
  const targetSec = Math.max(
    65,
    Math.min(600, Math.round((params.durationMs || 200_000) / 1000))
  );
  const primaryArtist = params.artist.split(',')[0]?.trim() || params.artist;
  const query =
    params.variant === 'karaoke'
      ? `${params.title} ${primaryArtist} karaoke beat chuẩn`
      : `${params.title} ${params.artist} official lyrics audio`;

  try {
    const res = await fetch(
      `https://api.piped.private.coffee/search?q=${encodeURIComponent(
        query
      )}&filter=videos`
    );
    if (!res.ok) return { youtubeIds: [], durationSec: targetSec };
    const data = (await res.json()) as {
      items?: Array<{
        url?: string;
        title?: string;
        duration?: number;
        uploaderName?: string;
      }>;
    };
    const items = Array.isArray(data.items) ? data.items : [];
    const scored: Array<{ videoId: string; secLen: number; score: number }> = [];
    for (const item of items) {
      const m = (item.url ?? '').match(/v=([A-Za-z0-9_-]{11})/);
      if (!m) continue;
      const secLen = Number(item.duration ?? 0);
      if (!Number.isFinite(secLen) || secLen < 65 || secLen > 660) continue;
      const lower = (item.title ?? '').toLowerCase();
      let score = Math.abs(secLen - targetSec);
      const isKaraokeTitle =
        /karaoke|beat|instrumental|nhạc sống|tone nam|tone nữ/i.test(lower);
      if (params.variant === 'vocal') {
        if (isKaraokeTitle) score += 140;
        if (/lyric|lyrics|lời bài hát/i.test(lower)) score -= 10;
      } else if (!isKaraokeTitle) {
        score += 140;
      }
      scored.push({ videoId: m[1], secLen, score });
    }
    scored.sort((a, b) => a.score - b.score);
    return {
      youtubeIds: scored.slice(0, 6).map((s) => s.videoId),
      durationSec: scored[0]?.secLen ?? targetSec,
    };
  } catch {
    return { youtubeIds: [], durationSec: targetSec };
  }
}

export async function fetchFullTrackYoutubeIds(params: {
  trackId: string;
  title: string;
  artist: string;
  durationMs: number;
  variant?: 'vocal' | 'karaoke';
}): Promise<{ youtubeIds: string[]; durationSec: number }> {
  const variant = params.variant === 'karaoke' ? 'karaoke' : 'vocal';
  const cacheKey = `${params.trackId || `${params.title}__${params.artist}`}:${variant}`;
  const cached = clientFullTrackCache.get(cacheKey);
  if (cached && cached.youtubeIds.length > 0) {
    return cached;
  }

  try {
    const qs = new URLSearchParams({
      trackId: params.trackId,
      title: params.title,
      artist: params.artist,
      durationMs: String(params.durationMs || 200_000),
      variant,
    });
    const res = await fetch(`/api/spotify/full-track?${qs.toString()}`);
    if (res.ok) {
      const data = (await res.json()) as {
        youtubeIds?: string[];
        durationSec?: number;
      };
      if (Array.isArray(data.youtubeIds) && data.youtubeIds.length > 0) {
        const result = {
          youtubeIds: data.youtubeIds,
          durationSec:
            Number(data.durationSec) ||
            Math.round((params.durationMs || 200_000) / 1000),
        };
        clientFullTrackCache.set(cacheKey, result);
        return result;
      }
    }
  } catch {
    // Fall through to browser CORS search fallback
  }

  const fallback = await fallbackPipedSearch({
    title: params.title,
    artist: params.artist,
    durationMs: params.durationMs,
    variant,
  });
  if (fallback.youtubeIds.length > 0) {
    clientFullTrackCache.set(cacheKey, fallback);
  }
  return fallback;
}

export type SpotifyResolveResult =
  | {
      kind: 'track';
      track: KaraokeTrackInfo;
      embedUri: string;
    }
  | {
      kind: 'playlist';
      playlistId: string;
      title: string;
      coverUrl: string | null;
      spotifyUrl: string;
      embedUri: string;
      tracks: KaraokeTrackInfo[];
    };

export async function resolveSpotifyLink(
  url: string
): Promise<SpotifyResolveResult> {
  const trimmed = url.trim();
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  try {
    const res = await fetch(
      `/api/spotify/resolve?url=${encodeURIComponent(trimmed)}`
    );
    const data = (await res.json()) as SpotifyResolveResult & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Không thể đọc link nhạc này.');
    }
    return data;
  } catch (err) {
    if (ytMatch) {
      const vid = ytMatch[1];
      return {
        kind: 'track',
        track: {
          trackId: `yt_${vid}`,
          uri: `youtube:video:${vid}`,
          title: 'Bài hát YouTube',
          artist: 'YouTube Music',
          durationMs: 240_000,
          previewUrl: null,
          spotifyUrl: `https://www.youtube.com/watch?v=${vid}`,
          coverUrl: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
          youtubeIds: [vid],
        },
        embedUri: `spotify:playlist:${SPOTIFY_PLAYLIST_PRESETS[0].id}`,
      };
    }
    throw err;
  }
}

export function buildSpotifyEmbedUrl(uriOrId: string): string {
  const trimmed = uriOrId.trim();
  if (trimmed.startsWith('spotify:playlist:')) {
    const id = trimmed.slice('spotify:playlist:'.length);
    return `https://open.spotify.com/embed/playlist/${id}?utm_source=generator&theme=0`;
  }
  if (trimmed.startsWith('spotify:track:')) {
    const id = trimmed.slice('spotify:track:'.length);
    return `https://open.spotify.com/embed/track/${id}?utm_source=generator&theme=0`;
  }
  return `https://open.spotify.com/embed/playlist/${SPOTIFY_PLAYLIST_PRESETS[0].id}?utm_source=generator&theme=0`;
}

export function formatTrackDuration(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function formatSecondsClock(sec: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
