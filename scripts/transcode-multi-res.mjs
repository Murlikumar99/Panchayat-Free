#!/usr/bin/env node
/**
 * Multi-Resolution Video Converter (1080p, 720p, 480p, 360p + Adaptive HLS .m3u8)
 *
 * Converts any direct video URL (or episode IDs from lib/panchayat-data.ts) into:
 *   1. Progressive MP4 files: 1080p.mp4, 720p.mp4, 480p.mp4, 360p.mp4 (+faststart)
 *   2. Adaptive HLS package: hls/master.m3u8 + per-resolution playlists & segments
 *
 * Requirements:
 *   - Node.js 18+
 *   - ffmpeg installed on PATH (`ffmpeg -version`)
 *
 * Usage examples:
 *   node scripts/transcode-multi-res.mjs --url "https://filestreamiibot.vercel.app/dl/104551?hash=AgADyh" --id s4-e1
 *   node scripts/transcode-multi-res.mjs --episode s4-e1 --mode hls
 *   node scripts/transcode-multi-res.mjs --episode s4-e1 --mode mp4
 *   node scripts/transcode-multi-res.mjs --episode s4-e1 --mode both
 *
 * After generating the files, upload the output folder to Cloudflare R2, Bunny CDN,
 * AWS S3, or any static CDN, then set `hlsUrl` or `videoSources` on the episode
 * inside `lib/panchayat-data.ts`.
 */

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const RENDITIONS = [
  {
    key: '1080p',
    width: 1920,
    height: 1080,
    videoBitrate: '4500k',
    maxRate: '4950k',
    bufSize: '9000k',
    audioBitrate: '128k',
    bandwidth: 4650000,
    profile: 'high',
  },
  {
    key: '720p',
    width: 1280,
    height: 720,
    videoBitrate: '2400k',
    maxRate: '2640k',
    bufSize: '4800k',
    audioBitrate: '128k',
    bandwidth: 2550000,
    profile: 'main',
  },
  {
    key: '480p',
    width: 854,
    height: 480,
    videoBitrate: '1100k',
    maxRate: '1210k',
    bufSize: '2200k',
    audioBitrate: '96k',
    bandwidth: 1200000,
    profile: 'main',
  },
  {
    key: '360p',
    width: 640,
    height: 360,
    videoBitrate: '600k',
    maxRate: '660k',
    bufSize: '1200k',
    audioBitrate: '64k',
    bandwidth: 680000,
    profile: 'main',
  },
];

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        args[key] = next;
        i += 1;
      } else {
        args[key] = true;
      }
    }
  }
  return args;
}

function runFfmpeg(ffmpegArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn('ffmpeg', ffmpegArgs, { stdio: 'inherit' });
    child.on('error', (err) => reject(err));
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with status ${code}`));
    });
  });
}

function lookupEpisodeUrl(episodeId) {
  const dataPath = path.resolve(process.cwd(), 'lib/panchayat-data.ts');
  if (!existsSync(dataPath)) return null;
  const content = readFileSync(dataPath, 'utf8');
  const escapedId = episodeId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `id:\\s*'${escapedId}'[\\s\\S]{0,1200}?videoUrl:\\s*'([^']+)'`
  );
  const match = content.match(pattern);
  return match?.[1] ?? null;
}

async function generateMp4Renditions(inputUrl, outDir) {
  mkdirSync(outDir, { recursive: true });
  for (const r of RENDITIONS) {
    const outputFile = path.join(outDir, `${r.key}.mp4`);
    process.stdout.write(`\n[MP4] Encoding ${r.key} -> ${outputFile}\n`);
    await runFfmpeg([
      '-y',
      '-i',
      inputUrl,
      '-vf',
      `scale=-2:${r.height}:flags=lanczos`,
      '-c:v',
      'libx264',
      '-profile:v',
      r.profile,
      '-preset',
      'veryfast',
      '-b:v',
      r.videoBitrate,
      '-maxrate',
      r.maxRate,
      '-bufsize',
      r.bufSize,
      '-c:a',
      'aac',
      '-b:a',
      r.audioBitrate,
      '-ac',
      '2',
      '-movflags',
      '+faststart',
      outputFile,
    ]);
  }
}

async function generateHlsPackage(inputUrl, outDir) {
  const hlsRoot = path.join(outDir, 'hls');
  mkdirSync(hlsRoot, { recursive: true });

  for (const r of RENDITIONS) {
    const variantDir = path.join(hlsRoot, r.key);
    mkdirSync(variantDir, { recursive: true });
    const playlistPath = path.join(variantDir, 'index.m3u8');
    const segmentPattern = path.join(variantDir, 'seg_%04d.ts');

    process.stdout.write(`\n[HLS] Encoding ${r.key} -> ${playlistPath}\n`);
    await runFfmpeg([
      '-y',
      '-i',
      inputUrl,
      '-vf',
      `scale=-2:${r.height}:flags=lanczos`,
      '-c:v',
      'libx264',
      '-profile:v',
      r.profile,
      '-preset',
      'veryfast',
      '-g',
      '48',
      '-keyint_min',
      '48',
      '-sc_threshold',
      '0',
      '-b:v',
      r.videoBitrate,
      '-maxrate',
      r.maxRate,
      '-bufsize',
      r.bufSize,
      '-c:a',
      'aac',
      '-b:a',
      r.audioBitrate,
      '-ac',
      '2',
      '-f',
      'hls',
      '-hls_time',
      '6',
      '-hls_playlist_type',
      'vod',
      '-hls_segment_filename',
      segmentPattern,
      playlistPath,
    ]);
  }

  const masterLines = ['#EXTM3U', '#EXT-X-VERSION:3'];
  for (const r of RENDITIONS) {
    masterLines.push(
      `#EXT-X-STREAM-INF:BANDWIDTH=${r.bandwidth},RESOLUTION=${r.width}x${r.height}`,
      `${r.key}/index.m3u8`
    );
  }
  const masterPath = path.join(hlsRoot, 'master.m3u8');
  writeFileSync(masterPath, `${masterLines.join('\n')}\n`, 'utf8');
  process.stdout.write(`\n[HLS] Master playlist created: ${masterPath}\n`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const mode = typeof args.mode === 'string' ? args.mode : 'both';
  const episodeId = typeof args.episode === 'string' ? args.episode : undefined;
  const outputId =
    (typeof args.id === 'string' ? args.id : episodeId) || 'custom-video';

  let inputUrl = typeof args.url === 'string' ? args.url : null;
  if (!inputUrl && episodeId) {
    inputUrl = lookupEpisodeUrl(episodeId);
  }

  if (!inputUrl) {
    process.stderr.write(
      'Usage: node scripts/transcode-multi-res.mjs --url "<VIDEO_URL>" --id <name> [--mode mp4|hls|both]\n' +
        '   or: node scripts/transcode-multi-res.mjs --episode s4-e1 [--mode mp4|hls|both]\n'
    );
    process.exit(1);
  }

  const outDir = path.resolve(
    process.cwd(),
    typeof args.out === 'string' ? args.out : path.join('transcoded', outputId)
  );

  if (mode === 'mp4' || mode === 'both') {
    await generateMp4Renditions(inputUrl, outDir);
  }
  if (mode === 'hls' || mode === 'both') {
    await generateHlsPackage(inputUrl, outDir);
  }

  process.stdout.write(
    `\nDone. Upload "${outDir}" to your CDN (Cloudflare R2 / Bunny / S3) and add:\n` +
      `  hlsUrl: 'https://your-cdn.example.com/${outputId}/hls/master.m3u8',\n` +
      `  videoSources: {\n` +
      `    '1080p': 'https://your-cdn.example.com/${outputId}/1080p.mp4',\n` +
      `    '720p': 'https://your-cdn.example.com/${outputId}/720p.mp4',\n` +
      `    '480p': 'https://your-cdn.example.com/${outputId}/480p.mp4',\n` +
      `    '360p': 'https://your-cdn.example.com/${outputId}/360p.mp4',\n` +
      `  },\n`
  );
}

main().catch((err) => {
  process.stderr.write(`Transcode error: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
