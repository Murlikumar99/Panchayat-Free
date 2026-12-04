<div align="center">

# Panchayat Free

**Prime Video-inspired streaming interface for *Panchayat* with adaptive HLS playback, multi-resolution transcoding, and an interactive SVG icon studio.**

![Panchayat Free Preview](public/og-preview.jpg)

![Next.js](https://img.shields.io/badge/Next.js-15.4.9-black?style=for-the-badge&logo=next.js)
![React](https://img.shields.io/badge/React-19.2.1-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1.11-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

</div>

---

## Features

- **Prime Video Detail Interface** — Hero showcase, episode/content tabs, and responsive navigation bar.
- **Adaptive HLS Streaming** — Smooth video playback powered by `hls.js` with quality switching and download helpers.
- **Interactive SVG Icon Studio** — Built-in vector inspector and extracted SVG icon library.
- **Multi-Resolution Transcoding** — Included script (`scripts/transcode-multi-res.mjs`) for preparing adaptive video streams.
- **SEO & PWA Ready** — Configured `sitemap.ts`, `robots.ts`, `manifest.ts`, OpenGraph preview, and full favicon/app-icon suite.

---

## Project Structure

```text
├── app/                  # Next.js App Router pages, layout, and SEO routes
│   ├── watch/            # Video watch page
│   ├── globals.css
│   ├── layout.tsx
│   ├── loading.tsx
│   ├── manifest.ts
│   ├── page.tsx
│   ├── robots.ts
│   └── sitemap.ts
├── components/           # UI components (Hero, NavigationBar, PlaybackModal, etc.)
├── lib/                  # Data, SEO helpers, SVG icons, and video utilities
├── public/               # Static assets, favicons, og-preview.jpg, Prime Video assets
├── scripts/              # Media transcoding scripts (transcode-multi-res.mjs)
├── .env.example          # Environment variable template
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Murlikumar99/Panchayat-Free.git
cd Panchayat-Free
```

### 2. Install dependencies

```bash
npm install
# or
bun install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Update `APP_URL` in `.env` with your deployment or local URL.

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run clean` | Clean Next.js build cache |
