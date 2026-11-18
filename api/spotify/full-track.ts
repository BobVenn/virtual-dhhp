import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolveFullTrackYoutubeIds } from '../../server/spotifyBackend';

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  const url = new URL(req.url || '/', 'http://localhost');
  const title = (url.searchParams.get('title') ?? '').trim();
  const artist = (url.searchParams.get('artist') ?? '').trim();
  const trackId = (url.searchParams.get('trackId') ?? '').trim();
  const durationMs = Number(url.searchParams.get('durationMs') ?? '200000') || 200_000;
  const variant =
    url.searchParams.get('variant') === 'karaoke' ? 'karaoke' : 'vocal';

  if (!title) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Thiếu tên bài hát.' }));
    return;
  }

  const resolved = await resolveFullTrackYoutubeIds({
    trackId: trackId || undefined,
    title,
    artist,
    durationMs,
    variant,
  });

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.end(JSON.stringify(resolved));
}
