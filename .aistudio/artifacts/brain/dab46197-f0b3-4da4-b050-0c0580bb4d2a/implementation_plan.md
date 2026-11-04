# Viora+Music: Continuous Background Audio & Dual-Engine Architecture

A comprehensive blueprint for upgrading Viora+Music into a professional, mobile-first music streaming Progressive Web App with reliable background playback on Android and desktop, compliant MediaSession lock-screen controls, and a clean dual-engine architecture.

## User Review & Critical Decisions

> [!IMPORTANT]
> The following product decisions were confirmed during the interactive interview in Phase 1:

- **Confirmed Decision 1 (Engine Routing)**: Auto-Route to background audio when available. When a user selects a track that has an authorized direct stream, Viora immediately plays via the persistent HTML5 Audio engine for continuous background playback; YouTube video results remain in the dedicated visible video player.
- **Confirmed Decision 2 (Lock-Screen Controls Style)**: Essential Controls focused on instant play, pause, previous, next, and seek scrubbing, ensuring immediate responsiveness in the Android notification shade, lock screen, and Bluetooth accessories.
- **Confirmed Decision 3 (Mobile Player Posture)**: Docked Mini-Player default. Initiating playback docks a sleek mini-player above the mobile bottom bar with tap and swipe-up gestures to expand the full-screen player.

---

## 1. Overview & Core Concept

- **What It Does**: Upgrades Viora+Music into a high-fidelity, installable music Progressive Web App (PWA). Audio continues playing seamlessly when navigating between pages, minimizing Chrome, switching apps, locking the phone screen, and using Bluetooth headphones.
- **Target Audience / Persona**: Music listeners on Android mobile devices and desktop computers who want uninterrupted playback while multitasking, working out, or commuting.
- **Key Value**: Delivers native-app playback reliability without hacks, hidden iframes, or platform violations. Provides a compliant dual-engine setup: YouTube Data API for search and music discovery, paired with a persistent HTML5 Audio Engine for licensed background playback.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Discovery & Playback**:
   - The user browses or searches songs via the top search bar.
   - Upon pressing Play, Viora auto-routes: background-capable tracks play immediately through the persistent audio engine; YouTube discovery videos open in the visible video player.
   - A docked mini-player appears above the bottom navigation bar with album artwork, title, artist, like button, and touch-friendly controls ($48 \times 48\text{px}$).

2. **Multitasking & Screen Lock**:
   - The user switches apps or locks their Android device.
   - The browser MediaSession displays track metadata and native controls (Play, Pause, Skip Next, Skip Previous, Seek) in the Android notification shade and on the lock screen.
   - Bluetooth headphones and car audio controls trigger actions via the MediaSession API.

3. **Expanded Now Playing & Gestures**:
   - Tapping or swiping up on the mini-player reveals the full-screen player modal with queue management, lyrics, and sleep timer.
   - Swiping down dismisses the player back to the docked mini-player; swiping left/right changes tracks.

4. **Progressive Web App Installation**:
   - Users can install Viora+Music via the integrated install button or Chrome's install prompt.
   - Launches in standalone mode with custom splash screen, branded app icons (192px/512px maskable), and offline app shell caching.

### Visual Identity & Theme

- **Aesthetic Direction**: Obsidian minimalist luxury. Charcoal and pure black backdrops (`#050507`), soft translucent glass overlays, and crisp white typography.
- **Color Discipline (60-30-10 Rule)**:
  - 60% Canvas: `#050507` ultra-dark neutral field.
  - 30% Structural Surfaces: `#0c0e17` cards, hairline borders (`border-white/10`).
  - 10% Accent: Crisp white for active states and primary play actions, with subtle violet aura for intelligent features.
- **Typography & Hierarchy**:
  - Headings: *Plus Jakarta Sans* (`font-extrabold tracking-tight`).
  - Body: Clean sans-serif with 4.5:1 contrast against dark background.
  - Metadata: Unboxed text with subtle middle-dot separators (`·`), strictly avoiding static pill badges.
- **Mobile Ergonomics**:
  - Touch targets $\ge 44\text{px}$ across all interactive controls.
  - 15% Sticky Cap: Mini-player and bottom navigation bar combined respect viewport safe areas (`env(safe-area-inset-bottom)`).

---

## 3. Key Product Decisions & Trade-Offs

### Decision 1: Compliant Dual-Engine Architecture
- **Chosen Approach**:
  - **Engine A (YouTube Discovery)**: Uses the official YouTube IFrame API to play music videos in a visible, dedicated video player. Complies strictly with YouTube Developer Policies (no audio extraction, no hidden iframes, no background stream interception).
  - **Engine B (Viora Audio Engine)**: Uses a persistent `HTMLAudioElement` with licensed direct progressive audio streams for 100% compliant background playback, lock-screen controls, and Bluetooth integration.
- **Why**: Protects user security and ensures long-term platform compliance without fragile scraping or banned workarounds.

### Decision 2: Single Persistent Root Audio Controller
- **Chosen Approach**: Mount a centralized `PlayerProvider` at the application root (`src/context/PlayerContext.tsx`) that owns the single `HTMLAudioElement`. Route transitions update view state without touching the audio element.
- **Why**: Prevents accidental pause/reload cycles during client-side navigation.

### Decision 3: Essential MediaSession Handler Architecture
- **Chosen Approach**: Register native handlers for `play`, `pause`, `previoustrack`, `nexttrack`, `seekto`, `seekbackward`, and `seekforward` via `navigator.mediaSession.setActionHandler`. Synchronize state bidirectionally with the centralized audio engine.
- **Why**: Guarantees Android lock screen and notification shade controls trigger the real player actions immediately.

---

## 4. Technical Architecture & Data Strategy

### System Architecture Diagram

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Viora+Music Application                         │
├────────────────────────────────────────────────────────────────────────┤
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                     Application Root (App.tsx)                   │  │
│  │                                                                  │  │
│  │  ┌───────────────────────┐          ┌─────────────────────────┐  │  │
│  │  │   AuthContext         │          │   LibraryContext        │  │  │
│  │  │   (Firebase Auth)     │          │   (Firestore Sync)      │  │  │
│  │  └──────────┬────────────┘          └────────────┬────────────┘  │  │
│  │             │                                    │               │  │
│  │  ┌──────────┴────────────────────────────────────┴────────────┐  │  │
│  │  │                  PlayerContext (Root Engine)               │  │  │
│  │  │                                                            │  │
│  │  │   ┌────────────────────────┐    ┌───────────────────────┐  │  │  │
│  │  │   │ Persistent HTML5 Audio │    │ Visible YouTube Video │  │  │  │
│  │  │   │ (Background & Mobile)  │    │ (Official Player API) │  │  │  │
│  │  │   └───────────┬────────────┘    └───────────────────────┘  │  │  │
│  │  └───────────────┼────────────────────────────────────────────┘  │  │
│  └──────────────────┼───────────────────────────────────────────────┘  │
│                     │                                                  │
│      ┌──────────────┴──────────────┐                                   │
│      ▼                             ▼                                   │
│  ┌──────────────────────┐    ┌───────────────────────────────────┐     │
│  │  MediaSession API    │    │  UI Presentation Layer            │     │
│  │  • Lock Screen Meta  │    │  • Navbar (Clean Search & Menu)   │     │
│  │  • Android Shade     │    │  • Docked Mini-Player             │     │
│  │  • Headphone Buttons │    │  • FullPlayerModal (Swipe Gestures│     │
│  │  • Position State    │    │  • SettingsView (Control Hub)     │     │
│  └──────────────────────┘    └───────────────────────────────────┘     │
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                Progressive Web App Infrastructure                │  │
│  │  • public/manifest.webmanifest (Standalone, Theme #050507, Icons) │  │
│  │  • public/sw.js (App Shell Caching, Notification Routing)        │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

### Component & State Mapping

- **Audio Element Lifetime**: Created once inside `PlayerContext` and preserved across all view changes (`home`, `search`, `library`, `playlists`, `settings`).
- **Visibility & Focus Loss**: Browser `visibilitychange`, `blur`, and tab switches will **not** pause audio; the persistent audio engine continues uninterrupted.
- **Lock-Screen Synchronization**: Whenever a track loads or changes state, `updateMediaSession` updates metadata (artwork, title, artist, album) and binds action handlers directly to `actionsRef` to prevent stale closure bugs.
- **PWA Service Worker**: Caches application shell assets (`index.html`, icons, manifest, stylesheets) while allowing direct progressive audio streams to flow through the browser's native network stack.
- **Firebase Firestore Vault**: Preserves user playlists, favorite songs, recently played tracks, and custom listening preferences tied to the user's account (`ai-studio-dab46197-f0b3-4da4-b050-0c0580bb4d2a`).
