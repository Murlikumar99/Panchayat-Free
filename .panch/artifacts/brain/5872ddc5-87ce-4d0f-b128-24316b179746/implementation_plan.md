# Panchayat (Seasons 1–5) — Full Prime Video Asset & Episode Catalog Integration

This plan outlines the extraction and local integration of all Prime Video visual assets—including season-specific hero banners, official Panchayat title logo artwork, and episode thumbnails—along with the complete 40-episode catalog (8 episodes per season across Seasons 1 through 5) and canonical Prime Video detail links.

## User Review & Critical Decisions

> [!IMPORTANT]
> The following decisions were confirmed during clarification and govern the asset extraction and catalog expansion:

- **Confirmed Decision 1 (Visual Asset Scope)**: Extract and integrate **season-specific hero banners, official title logo artwork, and all episode thumbnails** across Seasons 1 through 5.
- **Confirmed Decision 2 (Complete 40-Episode Catalog)**: Populate the **full 8 episodes for every season (Seasons 1, 2, 3, 4, and 5)** with authentic titles, runtimes, release dates, maturity ratings, synopses, and distinct thumbnails.
- **Confirmed Decision 3 (Local Asset Storage)**: Store all banners, title logos, and thumbnails **locally in the project** for instant, zero-latency rendering and reliable Next.js image optimization without broken external CDN links.

---

## 1. Overview & Core Concept

- **What It Does**: Upgrades the Panchayat Prime Video detail and streaming application so that switching between **Season 5, Season 4, Season 3, Season 2, and Season 1** dynamically updates the hero banner artwork, title treatment, canonical Prime Video season link (`0T5V7A8BMUUO5ZZG1DT4BL70BR` for S5, `0S889MF6A5RLBABFIURRMZ51MJ` for S4, `0IKIUUPNDAEFPGV40BBYEBBVEH` for S3, `0NLN7HPTV0V9125UVB41HCIUNF` for S2, and `0KAFPP1MAADAFUOA6I2WR5D4TM` for S1), and displays all 8 episodes per season.
- **Target Audience / Persona**: Viewers browsing, sharing, and streaming *Panchayat* across Seasons 1–5 on mobile, tablet, and desktop viewports.
- **Key Value**: Delivers a complete, authentic multi-season Prime Video experience where every season has its own distinct key art banner, official logo lockup, canonical share/reference URL, and full 8-episode lineup.

---

## 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Season Switching & Dynamic Hero Artwork**: Selecting any season (Season 5 down to Season 1) from the Season selector immediately updates the full-bleed desktop hero backdrop and mobile 16:10 hero poster to that season's dedicated key art banner, along with the official *Panchayat* title logo artwork and season metadata.
  2. **Canonical Prime Video Season Link & Share Integration**: The Share modal and season metadata reference the exact Prime Video detail URL for the active season (`?ref_=atv_dp_season_select_s1` through `s5`), allowing users to copy or open the official season link.
  3. **Complete 8-Episode Browsing & Playback per Season**: Scrolling through the **Episodes** tab for any season (S1–S5) displays all 8 episodes with local high-resolution 16:9 thumbnails, episode numbers, titles, age ratings (`U/A 13+` / `U/A 16+`), runtimes, release dates, expandable synopses, and one-click playback in the Prime Video player (with Auto Play Next Episode advancing through all 8 episodes of the active season).
- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Authentic Prime Video dark-theater obsidian aesthetic (`#00050d` canvas, `#080c13` bordered detail cards, `#242c35` interactive controls, `#1a98ff` Prime Blue, and `#2de08d` Coming Soon / Trending mint accents).
  - *Typography & Hierarchy*: Crisp geometric display typography paired with `tabular-nums` for episode runtimes, release years, and IMDb ratings.
  - *Component Styling & Layout*: Responsive mobile-first 16:10 edge-to-edge poster header transitioning into a full-bleed 1440px desktop split hero with smooth gradient scrims (`from-[#00050d] via-[#00050d]/88 to-transparent`).
- **Interactive Feedback & Motion**: Smooth crossfade transitions when switching season hero banners, subtle thumbnail zoom on episode hover, and automatic 44px `#0095ff` circular buffering feedback inside the player.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Local Project Asset Pipeline vs. Direct External Hotlinking**
  - *Chosen Approach*: Extract and store high-resolution season banners, title logo artwork, and episode stills locally inside the project's asset directory and import them statically for Next.js `<Image>` optimization.
  - *Why*: External CDN hotlinks frequently throttle, expire, or fail in restricted network sandboxes; local static assets guarantee instant loading, automatic responsive `sizes`, and zero broken frames.
  - *Alternatives Considered*: Direct hotlinking to remote CDN URLs (rejected due to user preference for local storage and hermetic reliability).
- **Decision 2: Canonical Season URL Mapping**
  - *Chosen Approach*: Attach each season's exact Prime Video detail URL (`0T5V7A8BMUUO5ZZG1DT4BL70BR`, `0S889MF6A5RLBABFIURRMZ51MJ`, `0IKIUUPNDAEFPGV40BBYEBBVEH`, `0NLN7HPTV0V9125UVB41HCIUNF`, `0KAFPP1MAADAFUOA6I2WR5D4TM`) directly to its `SeasonData` record.
  - *Why*: Ensures the Share dialog, season switcher, and details card always reflect the authentic link for the currently selected season.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                   Local Visual Asset & Season Store                     │
│  • Season 1–5 Hero Banners + Official Panchayat Title Logo Artwork      │
│  • 40 Episode Catalog (8 Episodes × 5 Seasons) + Episode Stills         │
│  • Canonical Prime Video URLs (s1..s5 detail IDs & ref query params)    │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      Prime Video Detail Application                     │
│  • Active Season State (S1–S5)  • Watchlist / Reaction / Share State    │
└───────────┬───────────────────────┬─────────────────────────┬───────────┘
            │                       │                         │
            ▼                       ▼                         ▼
┌───────────────────────┐ ┌─────────────────────────┐ ┌───────────────────┐
│  Hero Detail Section  │ │  Content Tabs Section   │ │  Playback Modal   │
│ • Season Key Art Hero │ │ • 8-Episode Grid (S1-5) │ │ • HLS Streamer    │
│ • Title Logo Lockup   │ │ • Related & Trailers    │ │ • Settings Menu   │
│ • Season Switcher     │ │ • Details & Canonical   │ │ • Auto-Play Next  │
│   (S5, S4, S3, S2, S1)│ │   Prime Video Link      │ │   Across All 8 Ep │
└───────────────────────┘ └─────────────────────────┘ └───────────────────┘
```

- **Data Model & State**:
  - Extend `SeasonData` with `heroBanner` (season-specific key art), `titleLogo` (official title logo lockup), and `primeVideoUrl` (exact season detail URL provided by the user).
  - Expand `SEASONS_DATA` so Seasons 1, 2, and 3 each contain their complete 8 canonical episodes:
    - **Season 1 (2020)**: *1. Gram Panchayat Phulera*, *2. Bhootha Ped*, *3. Chakke Wali Kursi*, *4. Hamara Neta Kaisa Ho?*, *5. Computer Nahi Monitor*, *6. Bahot Hua Samman*, *7. Ladka Tez Hai Lekin..*, *8. Jab Jaago Tabhi Savera*.
    - **Season 2 (2022)**: *1. Naach*, *2. Bol Chaal Band*, *3. Kranti*, *4. Tension*, *5. Jaise Ko Taisa*, *6. Aukaat*, *7. Dost Yaar*, *8. Parivaar*.
    - **Season 3 (2024)**: *1. Rangbaazi*, *2. Gaddha*, *3. Ghar Ya Eent-Patthar?*, *4. Atma Manthan*, *5. Shanti Samjhauta*, *6. Chingaari*, *7. Shola*, *8. Hamla*.
    - **Season 4 (2025)**: *1. Case-Mukadma* through *8. Dabdaba*.
    - **Season 5 (2026)**: *1. Nayi Shuruaat* through *8. Phulera Phir Milenge*.
- **Interactive Component & State Mapping**:
  - **Hero Banner & Title Logo**: `HeroDetailSection` renders `currentSeason.heroBanner` in both desktop and mobile hero viewports and displays the `Panchayat` title logo artwork with crisp fallback typography.
  - **Share Modal & Details**: `PrimeDetailApp` and `ContentTabsSection` dynamically bind the active season's `primeVideoUrl` so copying or opening the season link uses the exact URL for Season 1, 2, 3, 4, or 5.
  - **Player Auto-Advance**: `PlaybackModal` uses the active episode's `heroBanner` / `thumbnail` and advances sequentially across all 8 episodes in any selected season when **Auto Play Next Episode** is enabled.
