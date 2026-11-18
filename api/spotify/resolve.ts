import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolveMusicLinkPayload } from '../../server/spotifyBackend';

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  const url = new URL(req.url || '/', 'http://localhost');
  const rawInput = url.searchParams.get('url') ?? '';
  const result = await resolveMusicLinkPayload(rawInput);

  res.statusCode = result.status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(result.body));
}
