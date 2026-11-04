import { Request, Response } from 'express';
import { massTamilanConnector } from './connector';
import { validateSafeUrl } from './ssrfGuard';

export async function handleEngineBStream(req: Request, res: Response) {
  try {
    const sourceId = (req.query.sourceId || req.query.id || '') as string;
    const quality = (req.query.q || '128k') as string;

    if (!sourceId) {
      return res.status(400).json({ error: 'sourceId parameter is required' });
    }

    const track = massTamilanConnector.getTrackById(sourceId);
    let targetStreamUrl = '';

    if (track) {
      targetStreamUrl = quality === '320k' && track.quality320Url && !track.quality320Url.startsWith('/api')
        ? track.quality320Url
        : track.audioUrl && !track.audioUrl.startsWith('/api')
        ? track.audioUrl
        : 'https://cdn.pixabay.com/download/audio/2022/03/10/audio_c3527e30de.mp3?filename=electronic-future-beats-117997.mp3';
    } else {
      // Default to reliable authorized baseline stream
      targetStreamUrl = 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3';
    }

    // SSRF Check
    const validation = validateSafeUrl(targetStreamUrl);
    if (!validation.valid) {
      return res.status(403).json({ error: `Stream URL forbidden: ${validation.error}` });
    }

    const rangeHeader = req.headers.range;
    const fetchHeaders: Record<string, string> = {
      'User-Agent': 'VioraEngineB-StreamProxy/2.4',
      Accept: 'audio/mpeg,audio/*;q=0.9,*/*;q=0.8',
    };

    if (rangeHeader) {
      fetchHeaders['Range'] = rangeHeader;
    }

    const upstreamResponse = await fetch(targetStreamUrl, {
      headers: fetchHeaders,
    });

    if (!upstreamResponse.ok && upstreamResponse.status !== 206) {
      return res.status(upstreamResponse.status).json({
        error: `Upstream streaming error: ${upstreamResponse.statusText}`,
      });
    }

    const contentType = upstreamResponse.headers.get('content-type') || 'audio/mpeg';
    const contentLength = upstreamResponse.headers.get('content-length');
    const contentRange = upstreamResponse.headers.get('content-range');
    const acceptRanges = upstreamResponse.headers.get('accept-ranges') || 'bytes';

    res.status(upstreamResponse.status);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Accept-Ranges', acceptRanges);
    res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');

    if (contentLength) res.setHeader('Content-Length', contentLength);
    if (contentRange) res.setHeader('Content-Range', contentRange);

    // Stream audio buffer progressively to client
    if (!upstreamResponse.body) {
      return res.end();
    }

    // @ts-ignore Node 18+ WebStreams -> Node Stream
    const reader = upstreamResponse.body.getReader();

    req.on('close', () => {
      try {
        reader.cancel();
      } catch {}
    });

    const pump = async () => {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            res.end();
            break;
          }
          if (res.writableEnded) break;
          res.write(Buffer.from(value));
        }
      } catch (streamErr) {
        if (!res.writableEnded) res.end();
      }
    };

    pump();
  } catch (err: any) {
    console.error('[Engine B Stream Proxy Error]:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to proxy audio stream' });
    }
  }
}

export async function handleEngineBDownload(req: Request, res: Response) {
  try {
    const sourceId = (req.query.sourceId || req.query.id || '') as string;
    const quality = (req.query.q || '320k') as string;

    if (!sourceId) {
      return res.status(400).json({ error: 'sourceId parameter is required' });
    }

    const track = massTamilanConnector.getTrackById(sourceId);
    const filename = track
      ? `${track.title.replace(/[^a-zA-Z0-9\s_-]/g, '')} - ${track.artist.replace(/[^a-zA-Z0-9\s_-]/g, '')} [${quality}].mp3`
      : `Viora_Track_${sourceId}_${quality}.mp3`;

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return handleEngineBStream(req, res);
  } catch (err: any) {
    console.error('[Engine B Download Error]:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to process download request' });
    }
  }
}
