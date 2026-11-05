# SoundCloud Discover & Search Integration Plan

## 1. Backend SoundCloud Discover & Search Connector (`server/engineB/soundcloudConnector.ts` & `server/apiRouter.ts`)
- Extend `SoundCloudConnector` to fetch curated/trending tracks from SoundCloud (`GET /api/soundcloud/discover` and `GET /api/soundcloud/search?q=...`) using `SOUNDCLOUD_CLIENT_ID` / `SOUNDCLOUD_CLIENT_SECRET` OAuth2 `client_credentials` when configured, with graceful fallback to SoundCloud's public oEmbed/Widget resolver so tracks always play even without API keys.
- Include SoundCloud results in `/api/music/hybrid-search` so live word-by-word search in `SearchView` automatically surfaces SoundCloud tracks alongside YouTube and local catalog tracks.

## 2. Docked Mini-Player Playback (`src/context/PlayerContext.tsx` & `src/components/PlayerBar.tsx`)
- When a SoundCloud track (`provider === 'soundcloud'` or `id.startsWith('sc-')`) is selected, open it in the **docked mini-player (`PlayerBar`)** (`setIsExpanded(false)`) without forcing full-screen takeover.
- Support direct `audioUrl` playback when available, or a hidden/docked SoundCloud Widget iframe (`https://w.soundcloud.com/player/?url=...&auto_play=true`) controlled by `PlayerContext` (`play`, `pause`, `seekTo`, `volume`).

## 3. Discover & Search Views + Queue/Save (`src/views/DiscoverView.tsx`, `src/views/SearchView.tsx`, `src/components/TrackItem.tsx`)
- **Discover View**: Add a **SoundCloud Discover** section displaying trending & newly discovered SoundCloud tracks with one-tap **Play**, **Add to Queue**, **Play Next**, and **Save to Library/Playlist**.
- **Search View**: Merge SoundCloud search results into the live word-by-word search list, allowing users to queue, save, and play SoundCloud tracks seamlessly alongside local and YouTube tracks.
