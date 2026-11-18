import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  loadSpotifyPlaylistCached,
  SPOTIFY_PRESETS,
} from '../../server/spotifyBackend';
import { getBuiltInSpotifyPlaylist } from '../../src/data/spotifyPresetCatalog';

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  const url = new URL(req.url || '/', 'http://localhost');
  const rawId = url.searchParams.get('playlistId') ?? '';
  const playlistId = /^[A-Za-z0-9]{10,32}$/.test(rawId)
    ? rawId
    : SPOTIFY_PRESETS[0].id;

  let loaded = null;
  try {
    loaded = await loadSpotifyPlaylistCached(playlistId);
  } catch {
    loaded = null;
  }

  const builtIn = getBuiltInSpotifyPlaylist(playlistId);
  const tracks =
    loaded && loaded.tracks.length > 0 ? loaded.tracks : builtIn.tracks;

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.end(
    JSON.stringify({
      presets: SPOTIFY_PRESETS,
      playlistId,
      title:
        loaded?.title ??
        builtIn.title ??
        SPOTIFY_PRESETS.find((p) => p.id === playlistId)?.label ??
        'Top 50 Việt Nam',
      coverUrl: loaded?.coverUrl ?? builtIn.coverUrl ?? null,
      tracks,
      live: Boolean(loaded && loaded.tracks.length > 0),
    })
  );
}
