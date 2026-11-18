import {
  KaraokeTrackInfo,
  SpotifyPlaylistPreset,
  StadiumKaraokeState,
} from '../types/campus';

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

export async function fetchSpotifyPlaylistTracks(
  playlistId: string
): Promise<SpotifyPlaylistFetchResult> {
  const res = await fetch(
    `/api/spotify/playlists?playlistId=${encodeURIComponent(playlistId)}`
  );
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as SpotifyPlaylistFetchResult;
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
  const res = await fetch(
    `/api/spotify/resolve?url=${encodeURIComponent(url.trim())}`
  );
  const data = (await res.json()) as SpotifyResolveResult & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Không thể đọc link Spotify này.');
  }
  return data;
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
