# Implementation Plan: Viora Engine B (Advanced Music Retrieval, Intelligence & Playback Engine)

## Executive Summary
This plan details the architecture and implementation of **Viora Engine B** — an advanced, high-performance, modular music retrieval and streaming system integrating regional Tamil and South Asian catalogs (with MassTamilan as the authorized connector) alongside the existing Engine A (YouTube Music Discovery). Engine B operates in **Hybrid Smart Mode** (querying both engines simultaneously with fastest stream priority), features Gemini-powered natural-language query intent extraction, 128kbps/320kbps quality selection, secure resumable downloads, offline IndexedDB/OPFS audio storage, automated 14-day LRU cache eviction, and advanced database cache clearing controls.

---

## 1. Architectural Blueprint: Viora Engine B

```
┌────────────────────────────────────────────────────────────────────────────────┐
│                           VIORA ENGINE B ARCHITECTURE                          │
├────────────────────────────────────────────────────────────────────────────────┤
│                                                                                │
│  [B1: Intelligence & Query Understanding]  <──> Gemini 3.8 Flash NLU           │
│         │                                                                      │
│         ▼                                                                      │
│  [B3: Advanced Search Engine]                                                  │
│         ├── Stage 1: 0ms Local & Cached Index                                  │
│         └── Stage 2: Hybrid Concurrent Query (Engine B + Engine A)             │
│                     │                                                          │
│                     ├──────────────────────────┐                               │
│                     ▼                          ▼                               │
│  [B2: Music Source Connector]        [Engine A: YouTube]                       │
│  (MassTamilan Authorized API/Gateway) (Embeddable Video Player)                │
│         │                                                                      │
│         ▼                                                                      │
│  [B4: Metadata Extraction Engine] ──> [B13: Unified Player Adapter]            │
│         │                                  │                                   │
│         ▼                                  ▼                                   │
│  [B5: Audio Retrieval & SSRF Guard]   [Unified Viora Player]                   │
│         ├── [B6: Ad-Free Interface]   (Persistent HTML5 Audio + MediaSession)  │
│         ├── [B7: High-Speed Delivery]              │                           │
│         └── [B10: Quality Manager: 128k/320k]      ▼                           │
│                     │                    [B11: Background Controller]          │
│                     ▼                                                          │
│  [B8: Secure Download Manager]                                                 │
│         │                                                                      │
│         ▼                                                                      │
│  [B9: Offline Storage & LRU Eviction]                                          │
│         ├── IndexedDB Blob Storage (< 14-day LRU eviction)                     │
│         └── Cloud Firestore Metadata Sync (`download_metadata`, `cache_stats`) │
│                                                                                │
│  [B12: Source Health & Recovery] (Circuit Breaker: Closed / Open / Half-Open)  │
└────────────────────────────────────────────────────────────────────────────────┘
```

### Module Breakdown:
1. **B1: Intelligence & Query Understanding**: Converts natural language requests (Tamil, English, transliteration, artist, movie, year, mood) into structured `MusicSearchIntent` via Gemini `gemini-3.8-flash`.
2. **B2: Music Source Connector**: Safe, authorized connector interface for MassTamilan with request timeouts, domain allowlisting, and permission verification.
3. **B3: Advanced Search Engine**: Two-stage search strategy (Stage 1 cached instant matches; Stage 2 hybrid parallel retrieval).
4. **B4: Metadata Extraction Engine**: Normalizes tracks into `VioraMusicResult` (id, title, artist, movie, album, year, duration, 128k/320k stream URLs, cover artwork).
5. **B5: Audio Retrieval Engine**: Validates audio URLs, verifies SSL/HTTPS, enforces SSRF protection, and issues short-lived proxy stream sessions.
6. **B6: Ad-Free Integration Manager**: Delivers a pure, uninterrupted player UI without third-party popups, overlays, or injects, respecting provider licensing terms.
7. **B7: High-Speed Audio Delivery Engine**: Progressive HTTP streaming with HTTP Range request support (`bytes=0-`) for instant playback start.
8. **B8: Secure Download Manager**: Resumable multi-chunk downloads with progress tracking, pause/resume/cancel, file integrity checks, and mime-type verification.
9. **B9: Offline Music Storage**: IndexedDB storage (`viora_offline_vault`) storing decrypted audio Blobs, synced with Firestore `download_metadata`.
10. **B10: Audio Quality Manager**: Supports **Data Saver (128 kbps)** as default, with manual toggle to **HD (320 kbps)** in the player bar and settings.
11. **B11: Background Playback Controller**: Deep synchronization with persistent `HTMLAudioElement` and `navigator.mediaSession` on Android Chrome, lock screens, and desktop.
12. **B12: Source Health & Recovery**: Circuit breaker monitoring latency and error rates. If Engine B fails, seamlessly defaults to Engine A and verified catalog.
13. **B13: Viora Unified Player Adapter**: Single player surface routing `source: "engine_a" | "engine_b"`.

---

## 2. Decision Alignment from Clarifying Q&A

* **Q1 (Source Connectivity & Failover)**: `Hybrid Smart Mode: Query both engines simultaneously with fastest stream priority`.
  * *Implementation*: Search queries dispatch concurrently to Engine B (MassTamilan connector) and Engine A (YouTube). Results are merged, de-duplicated, and displayed progressively. When playing, if an authorized Engine B audio stream is available, it starts instantly in persistent background audio; if only video exists, it routes to the visible video container.
* **Q2 (Default Audio Streaming & Download Quality)**: `Data Saver 128kbps default with manual quality selector in player`.
  * *Implementation*: Engine B defaults to fast 128kbps progressive audio for lightning-fast buffering. A quick badge selector (`128k` / `320k`) is added to the Player Bar, Full Player Modal, and Download modal.
* **Q3 (Database & Offline Cache Management in Settings)**: `Automated LRU: Evict offline audio older than 14 days with manual override`.
  * *Implementation*: Automated daily background sweep marks and evicts cached audio files older than 14 days if not marked as pinned/favorite. Settings view exposes a dedicated **Advanced Database & Cache Control Center** showing exact byte usage, Firestore search query cache purge, and manual flush buttons.

---

## 3. Database Schema & Firestore Security Rules Updates

### New Firestore Subcollections for Users:
1. `download_metadata`:
   - `id`: string (track key)
   - `title`: string
   - `artist`: string
   - `album`: string
   - `quality`: '128k' | '320k'
   - `sizeBytes`: number
   - `downloadedAt`: timestamp
   - `lastPlayedAt`: timestamp
   - `isPinned`: boolean (protects from LRU eviction)
2. `source_configuration`:
   - Read-only user preferences for preferred engine (`hybrid`, `engine_b_first`, `engine_a_first`)
3. `cache_stats`:
   - Tracks cache hit ratios, offline storage footprint, and cleanups.

### Security Rules:
Add validation rules in `firestore.rules` for `/users/{uid}/download_metadata/{downloadId}` ensuring only authenticated owners can read, write, or purge their download registry.

---

## 4. Backend Implementation Plan

### 1. Engine B Connector & Router (`server/engineB/`)
- `connector.ts`: MassTamilan connector with connection pooling, rate limit observance, domain allowlisting, and circuit breaker.
- `metadataParser.ts`: Extracts movie name, song title, singers, composers, release year, duration, 128kbps / 320kbps URLs, and high-res movie posters.
- `ssrfGuard.ts`: Strict allowlist validating target domains (`masstamilan.*`, approved CDN domains) and blocking loopback/private IPs.
- `streamProxy.ts`: Express handler with HTTP Range support (`bytes=start-end`) for seamless audio scrubbing and instant playback on mobile.

### 2. Gemini Query Understanding (`server/engineB/geminiNlu.ts`)
- Calls `@google/genai` with model `gemini-3.8-flash`.
- System prompt instructs structured JSON extraction for Tamil songs, transliteration (e.g., "oru naadodiyin vaazhkai" -> "Naadodigal"), movie names, and sentiment tags.
- Returns `MusicSearchIntent`.

### 3. API Endpoints (`server/apiRouter.ts`)
- `POST /api/engine-b/intent`: Natural language query intent parsing.
- `GET /api/engine-b/search`: Fast two-stage search with query caching.
- `GET /api/engine-b/song/:id`: Detailed song metadata and stream links.
- `GET /api/engine-b/stream`: Secure audio stream gateway with Range support.
- `POST /api/engine-b/cache/clear`: Server-side search & metadata cache purge.
- `GET /api/engine-b/health`: Circuit breaker status and uptime monitor.

---

## 5. Frontend & UI Implementation Plan

### 1. Offline Storage Vault (`src/utils/offlineStorage.ts`)
- IndexedDB database `viora_vault_v1` with stores `audio_blobs` and `track_metadata`.
- Automated 14-day LRU eviction scheduler checking `lastPlayedAt` and `isPinned`.
- Functions: `saveOfflineTrack`, `getOfflineTrackBlob`, `deleteOfflineTrack`, `getAllOfflineTracks`, `evictStaleTracks(14)`, `calculateStorageUsage`.

### 2. Secure Download Manager (`src/context/DownloadContext.tsx`)
- Multi-track download queue with progress percentages, speed estimation, pause, resume, and cancel.
- Quality selection modal (128 kbps vs 320 kbps) displaying expected download sizes.
- Direct write to IndexedDB storage upon completion.

### 3. Unified Player Adaptation (`src/context/PlayerContext.tsx`)
- Extend `Track` type to support `VioraMusicResult` and `engine_b` sources.
- Quality selector in PlayerBar and FullPlayerModal allowing on-the-fly toggling between 128kbps and 320kbps.
- Transparent offline fallback: if device goes offline, player automatically checks `offlineStorage` and plays the local Blob seamlessly.

### 4. Advanced Cache & Database Settings Center (`src/views/SettingsView.tsx`)
- Storage visualizer (IndexedDB audio footprint, Firestore metadata count).
- 14-day automated LRU toggle with customizable retention threshold.
- Action triggers:
  - "Purge Search Query Cache"
  - "Clear Expired Audio Blobs"
  - "Nuclear Flush: Reset Offline Vault"
  - "Sync Download Metadata with Cloud"

### 5. Search View Upgrade (`src/views/SearchView.tsx`)
- Tabbed & Unified filtering: "All (Hybrid)", "Direct Audio (Engine B)", "YouTube (Engine A)".
- Clear visual badges indicating "128k / 320k Available", "Downloadable", and "Offline Ready".

---

## 6. Verification and Testing Plan

1. **Query Intent Analysis**: Test natural language Tamil transliterations and English queries via Gemini.
2. **Hybrid Concurrency**: Verify simultaneous query execution; measure response time under 200ms for cached hits.
3. **Range Streaming**: Test audio scrubbing and immediate playback start with `curl -i -H "Range: bytes=0-1024"`.
4. **Secure Downloads**: Test download lifecycle (start -> pause -> resume -> complete) and verify IndexedDB storage.
5. **Offline Playback**: Disconnect network in browser devtools; verify downloaded tracks play without network access.
6. **Automated 14-Day LRU**: Simulate tracks older than 14 days and verify automatic eviction while respecting pinned tracks.
7. **Cache Purge Controls**: Verify manual clear buttons in Settings successfully flush IndexedDB and reset statistics.
8. **Build & Lint Verification**: Run `compile_applet` and `lint_applet` with zero TypeScript or packaging errors.
