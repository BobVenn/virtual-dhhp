import { getBuiltInSpotifyPlaylist } from '../src/data/spotifyPresetCatalog';

export interface ServerSpotifyTrack {
  trackId: string;
  uri: string;
  title: string;
  artist: string;
  durationMs: number;
  previewUrl: string | null;
  spotifyUrl: string;
  coverUrl?: string;
  youtubeIds?: string[];
}

export interface CachedSpotifyPlaylist {
  playlistId: string;
  title: string;
  coverUrl?: string;
  tracks: ServerSpotifyTrack[];
  fetchedAt: number;
}

export const SPOTIFY_PRESETS = [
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

const SPOTIFY_PLAYLIST_CACHE_TTL_MS = 15 * 60 * 1000;
const FULL_TRACK_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const spotifyPlaylistCache = new Map<string, CachedSpotifyPlaylist>();
const fullTrackYoutubeCache = new Map<
  string,
  { youtubeIds: string[]; durationSec: number; cachedAt: number }
>();

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

export async function fetchSpotifyEmbedEntity(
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
        'User-Agent': BROWSER_UA,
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
      props?: {
        pageProps?: { state?: { data?: { entity?: Record<string, unknown> } } };
      };
    };
    return parsed?.props?.pageProps?.state?.data?.entity ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function resolveFullTrackYoutubeIds(params: {
  trackId?: string;
  title: string;
  artist: string;
  durationMs?: number;
  variant?: 'vocal' | 'karaoke';
}): Promise<{ youtubeIds: string[]; durationSec: number }> {
  const variant = params.variant === 'karaoke' ? 'karaoke' : 'vocal';
  const cleanTitle = params.title.trim().slice(0, 90);
  const cleanArtist = params.artist.trim().slice(0, 90);
  const targetSec = Math.max(
    65,
    Math.min(600, Math.round((params.durationMs || 200_000) / 1000))
  );

  const cacheKey = `${params.trackId || `${cleanTitle}__${cleanArtist}`}:${variant}`;
  const hit = fullTrackYoutubeCache.get(cacheKey);
  if (hit && Date.now() - hit.cachedAt < FULL_TRACK_CACHE_TTL_MS) {
    return { youtubeIds: hit.youtubeIds, durationSec: hit.durationSec };
  }

  const primaryArtist = cleanArtist.split(',')[0]?.trim() || cleanArtist;
  const query =
    variant === 'karaoke'
      ? `${cleanTitle} ${primaryArtist} karaoke beat chuẩn`
      : `${cleanTitle} ${cleanArtist} official lyrics audio`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);

  try {
    const url =
      `https://www.youtube.com/results?search_query=` +
      `${encodeURIComponent(query)}&hl=vi`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': BROWSER_UA,
        'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8',
      },
    });
    if (!res.ok) {
      return { youtubeIds: [], durationSec: targetSec };
    }
    const html = await res.text();
    const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
    if (!match) {
      const rawIds = Array.from(
        new Set(
          Array.from(html.matchAll(/"videoId":"([A-Za-z0-9_-]{11})"/g)).map(
            (m) => m[1]
          )
        )
      ).slice(0, 5);
      if (rawIds.length > 0) {
        fullTrackYoutubeCache.set(cacheKey, {
          youtubeIds: rawIds,
          durationSec: targetSec,
          cachedAt: Date.now(),
        });
      }
      return { youtubeIds: rawIds, durationSec: targetSec };
    }

    const data = JSON.parse(match[1]) as {
      contents?: {
        twoColumnSearchResultsRenderer?: {
          primaryContents?: {
            sectionListRenderer?: {
              contents?: Array<{
                itemSectionRenderer?: {
                  contents?: Array<{
                    videoRenderer?: {
                      videoId?: string;
                      lengthText?: { simpleText?: string };
                      title?: { runs?: Array<{ text?: string }> };
                      ownerText?: { runs?: Array<{ text?: string }> };
                    };
                  }>;
                };
              }>;
            };
          };
        };
      };
    };

    const sections =
      data?.contents?.twoColumnSearchResultsRenderer?.primaryContents
        ?.sectionListRenderer?.contents ?? [];

    const scored: Array<{ videoId: string; secLen: number; score: number }> = [];
    const seen = new Set<string>();

    for (const sec of sections) {
      const list = sec?.itemSectionRenderer?.contents ?? [];
      for (const entry of list) {
        const v = entry?.videoRenderer;
        const vid = v?.videoId;
        if (!vid || seen.has(vid)) continue;
        const lenText = v?.lengthText?.simpleText ?? '';
        if (!lenText) continue; // skip live streams
        const parts = lenText.split(':').map(Number);
        let secLen = 0;
        if (parts.length === 2) {
          secLen = parts[0] * 60 + parts[1];
        } else if (parts.length === 3) {
          secLen = parts[0] * 3600 + parts[1] * 60 + parts[2];
        }
        if (!Number.isFinite(secLen) || secLen < 65 || secLen > 660) continue;

        const vTitle = (v?.title?.runs ?? [])
          .map((r) => r.text ?? '')
          .join('');
        const channel = v?.ownerText?.runs?.[0]?.text ?? '';
        const lower = vTitle.toLowerCase();

        let score = Math.abs(secLen - targetSec);
        const isKaraokeTitle =
          /karaoke|beat|instrumental|nhạc sống|tone nam|tone nữ/i.test(lower);

        if (variant === 'vocal') {
          if (isKaraokeTitle) score += 140;
          if (
            /cover|remix|speed up|sped up|slowed|1 hour|1 giờ|playlist|tổng hợp|liên khúc/i.test(
              lower
            )
          ) {
            score += 75;
          }
          if (/lyric|lyrics|lời bài hát/i.test(lower)) {
            score -= 10; // Lyric videos rarely block 3rd-party embed and match studio track length
          }
          if (/- topic$/i.test(channel)) {
            score += 8; // Auto-generated Topic tracks occasionally block 3P embed
          }
        } else {
          if (!isKaraokeTitle) score += 140;
          if (/chuẩn|chạy chữ|có bè/i.test(lower)) score -= 8;
        }

        seen.add(vid);
        scored.push({ videoId: vid, secLen, score });
      }
    }

    scored.sort((a, b) => a.score - b.score);
    const youtubeIds = scored.slice(0, 6).map((s) => s.videoId);
    const bestDuration = scored[0]?.secLen ?? targetSec;

    if (youtubeIds.length > 0) {
      fullTrackYoutubeCache.set(cacheKey, {
        youtubeIds,
        durationSec: bestDuration,
        cachedAt: Date.now(),
      });
    }

    return { youtubeIds, durationSec: bestDuration };
  } catch {
    return { youtubeIds: [], durationSec: targetSec };
  } finally {
    clearTimeout(timer);
  }
}

export async function loadSpotifyPlaylistCached(
  playlistId: string
): Promise<CachedSpotifyPlaylist | null> {
  const cached = spotifyPlaylistCache.get(playlistId);
  if (cached && Date.now() - cached.fetchedAt < SPOTIFY_PLAYLIST_CACHE_TTL_MS) {
    // Attach any newly cached full-track youtubeIds
    for (const tr of cached.tracks) {
      const hit = fullTrackYoutubeCache.get(`${tr.trackId}:vocal`);
      if (hit && hit.youtubeIds.length > 0) {
        tr.youtubeIds = hit.youtubeIds;
      }
    }
    return cached;
  }

  const entity = await fetchSpotifyEmbedEntity('playlist', playlistId);
  const rawTracks =
    entity && Array.isArray(entity.trackList) ? entity.trackList : [];
  if (!entity || rawTracks.length === 0) {
    if (cached && cached.tracks.length > 0) return cached;
    const builtIn = getBuiltInSpotifyPlaylist(playlistId);
    const fallbackResult: CachedSpotifyPlaylist = {
      playlistId: builtIn.playlistId,
      title: builtIn.title,
      coverUrl: builtIn.coverUrl ?? undefined,
      tracks: builtIn.tracks,
      fetchedAt: Date.now() - SPOTIFY_PLAYLIST_CACHE_TTL_MS + 60_000,
    };
    return fallbackResult;
  }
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
      typeof rec.title === 'string' && rec.title.trim()
        ? rec.title.trim()
        : 'Spotify Track';
    const artist =
      typeof rec.subtitle === 'string' && rec.subtitle.trim()
        ? rec.subtitle.replace(/\u00a0/g, ' ').trim()
        : 'Nhiều nghệ sĩ';
    const audioPreview = rec.audioPreview as { url?: unknown } | undefined;
    const previewUrl =
      audioPreview && typeof audioPreview.url === 'string'
        ? audioPreview.url
        : null;
    const durationMs =
      typeof rec.duration === 'number' && Number.isFinite(rec.duration)
        ? rec.duration
        : 200_000;

    const hit = fullTrackYoutubeCache.get(`${idPart}:vocal`);
    tracks.push({
      trackId: idPart,
      uri,
      title,
      artist,
      durationMs,
      previewUrl,
      spotifyUrl: `https://open.spotify.com/track/${idPart}`,
      coverUrl: playlistCover,
      youtubeIds: hit?.youtubeIds,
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

  // Warm up top 3 hot tracks in the background so clicking them starts in 0ms
  void (async () => {
    for (const tr of tracks.slice(0, 3)) {
      if (!fullTrackYoutubeCache.has(`${tr.trackId}:vocal`)) {
        const resolved = await resolveFullTrackYoutubeIds({
          trackId: tr.trackId,
          title: tr.title,
          artist: tr.artist,
          durationMs: tr.durationMs,
          variant: 'vocal',
        });
        if (resolved.youtubeIds.length > 0) {
          tr.youtubeIds = resolved.youtubeIds;
        }
      }
    }
  })();

  return result;
}

export async function resolveMusicLinkPayload(rawInput: string): Promise<{
  status: number;
  body: Record<string, unknown>;
}> {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      status: 400,
      body: { error: 'Vui lòng dán link Spotify hoặc YouTube.' },
    };
  }

  // 1. Direct YouTube video URL support (youtube.com/watch?v=... or youtu.be/...)
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  if (ytMatch) {
    const vid = ytMatch[1];
    let title = 'Bài hát YouTube';
    let artist = 'YouTube Music';
    let coverUrl = `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
    try {
      const oembedRes = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(
          `https://www.youtube.com/watch?v=${vid}`
        )}&format=json`
      );
      if (oembedRes.ok) {
        const meta = (await oembedRes.json()) as {
          title?: string;
          author_name?: string;
          thumbnail_url?: string;
        };
        if (meta.title) title = meta.title;
        if (meta.author_name) artist = meta.author_name;
        if (meta.thumbnail_url) coverUrl = meta.thumbnail_url;
      }
    } catch {
      // Ignore oembed error
    }

    const track: ServerSpotifyTrack = {
      trackId: `yt_${vid}`,
      uri: `youtube:video:${vid}`,
      title,
      artist,
      durationMs: 240_000,
      previewUrl: null,
      spotifyUrl: `https://www.youtube.com/watch?v=${vid}`,
      coverUrl,
      youtubeIds: [vid],
    };

    return {
      status: 200,
      body: {
        kind: 'track',
        track,
        embedUri: `spotify:playlist:${SPOTIFY_PRESETS[0].id}`,
      },
    };
  }

  // 2. Spotify Track or Playlist URL / URI
  const match = trimmed.match(
    /(?:open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|playlist)\/|spotify:(track|playlist):)([A-Za-z0-9]{10,32})/i
  );
  if (!match) {
    return {
      status: 400,
      body: {
        error:
          'Link chưa đúng định dạng (hỗ trợ link bài hát / playlist Spotify hoặc link YouTube).',
      },
    };
  }

  const kind = (match[1] || match[2]).toLowerCase() as 'track' | 'playlist';
  const id = match[3];

  if (kind === 'playlist') {
    const loaded = await loadSpotifyPlaylistCached(id);
    if (!loaded) {
      return {
        status: 404,
        body: { error: 'Không tải được playlist Spotify này.' },
      };
    }
    return {
      status: 200,
      body: {
        kind: 'playlist',
        playlistId: id,
        title: loaded.title,
        coverUrl: loaded.coverUrl ?? null,
        spotifyUrl: `https://open.spotify.com/playlist/${id}`,
        embedUri: `spotify:playlist:${id}`,
        tracks: loaded.tracks,
      },
    };
  }

  const entity = await fetchSpotifyEmbedEntity('track', id);
  if (!entity) {
    return {
      status: 404,
      body: { error: 'Không tìm thấy bài hát Spotify này.' },
    };
  }
  const artistsRaw = Array.isArray(entity.artists) ? entity.artists : [];
  const artistNames = artistsRaw
    .map((a) =>
      a && typeof (a as { name?: unknown }).name === 'string'
        ? (a as { name: string }).name
        : ''
    )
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
    audioPreview && typeof audioPreview.url === 'string'
      ? audioPreview.url
      : null;
  const title =
    typeof entity.name === 'string' && entity.name.trim()
      ? entity.name.trim()
      : typeof entity.title === 'string' && entity.title.trim()
      ? entity.title.trim()
      : 'Spotify Track';
  const durationMs =
    typeof entity.duration === 'number' && Number.isFinite(entity.duration)
      ? entity.duration
      : 200_000;

  const fullResolved = await resolveFullTrackYoutubeIds({
    trackId: id,
    title,
    artist: artistNames || 'Spotify Artist',
    durationMs,
    variant: 'vocal',
  });

  const track: ServerSpotifyTrack = {
    trackId: id,
    uri: `spotify:track:${id}`,
    title,
    artist: artistNames || 'Spotify Artist',
    durationMs,
    previewUrl,
    spotifyUrl: `https://open.spotify.com/track/${id}`,
    coverUrl,
    youtubeIds: fullResolved.youtubeIds,
  };

  return {
    status: 200,
    body: {
      kind: 'track',
      track,
      embedUri: `spotify:track:${id}`,
    },
  };
}
