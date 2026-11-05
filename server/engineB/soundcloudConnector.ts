import { Track } from '../../src/types/index';

interface SoundCloudToken {
  access_token: string;
  expires_at: number;
}

let cachedToken: SoundCloudToken | null = null;

export class SoundCloudConnector {
  static isConfigured(): boolean {
    return Boolean(process.env.SOUNDCLOUD_CLIENT_ID && process.env.SOUNDCLOUD_CLIENT_SECRET);
  }

  static async getAccessToken(): Promise<string | null> {
    if (!this.isConfigured()) return null;
    if (cachedToken && Date.now() < cachedToken.expires_at - 30_000) {
      return cachedToken.access_token;
    }

    try {
      const creds = Buffer.from(
        `${process.env.SOUNDCLOUD_CLIENT_ID}:${process.env.SOUNDCLOUD_CLIENT_SECRET}`
      ).toString('base64');

      const res = await fetch('https://secure.soundcloud.com/oauth/token', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${creds}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json; charset=utf-8',
        },
        body: 'grant_type=client_credentials',
      });

      if (!res.ok) return null;
      const data = await res.json();
      if (data.access_token) {
        cachedToken = {
          access_token: data.access_token,
          expires_at: Date.now() + (data.expires_in || 3600) * 1000,
        };
        return cachedToken.access_token;
      }
    } catch (err) {
      console.warn('[Engine B - SoundCloud] Token error:', err instanceof Error ? err.message : err);
    }
    return null;
  }

  static async searchTracks(query: string, limit = 8): Promise<Track[]> {
    const token = await this.getAccessToken();
    if (!token) return [];

    try {
      const url = `https://api.soundcloud.com/tracks?q=${encodeURIComponent(query)}&access=playable&limit=${limit}`;
      const res = await fetch(url, {
        headers: {
          Authorization: `OAuth ${token}`,
          Accept: 'application/json; charset=utf-8',
        },
      });
      if (!res.ok) return [];
      const items = await res.json();
      if (!Array.isArray(items)) return [];

      return items
        .filter((item: any) => item && item.id && item.streamable)
        .map((item: any) => ({
          id: `sc-${item.id}`,
          title: item.title || 'Untitled',
          artist: item.user?.username || 'SoundCloud Artist',
          album: item.genre || 'SoundCloud',
          coverUrl:
            (item.artwork_url || item.user?.avatar_url || '').replace('-large', '-t500x500') ||
            'https://images.unsplash.com/photo-1614613535768-52799979ce3c?w=400&q=80',
          duration: Math.round((item.duration || 180000) / 1000),
          provider: 'engine_b' as const,
          providerId: String(item.id),
          audioUrl: item.stream_url ? `${item.stream_url}?oauth_token=${token}` : undefined,
          language: 'English',
          genre: item.genre || 'Electronic',
          moods: ['Energetic'],
          streamingAvailable: true,
          downloadAvailable: Boolean(item.downloadable),
        }));
    } catch (err) {
      console.warn('[Engine B - SoundCloud] Search error:', err instanceof Error ? err.message : err);
      return [];
    }
  }
}
