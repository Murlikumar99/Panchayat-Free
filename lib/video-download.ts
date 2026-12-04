import { resolvePlayableStreamUrl, sanitizeHttpUrl } from '@/lib/video-url';

function sanitizeFileSegment(value: string): string {
  return value
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
}

export function buildEpisodeDownloadFilename(
  season: number,
  episodeNumber: number,
  title: string,
  qualityLabel: string,
  extension: string
): string {
  const safeTitle = sanitizeFileSegment(title || 'Episode');
  const safeQuality = sanitizeFileSegment(qualityLabel || 'HD');
  return `Panchayat_S${season}E${episodeNumber}_${safeTitle}_${safeQuality}.${extension}`;
}

export async function downloadDirectVideo(
  rawUrl: string,
  filename: string,
  signal?: AbortSignal
): Promise<void> {
  const resolvedUrl = await resolvePlayableStreamUrl(rawUrl, signal);
  const safe = sanitizeHttpUrl(resolvedUrl) ?? sanitizeHttpUrl(rawUrl);
  if (!safe) {
    throw new Error('Invalid download URL');
  }

  const anchor = document.createElement('a');
  anchor.href = safe;
  anchor.download = filename;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

function extractUrlsFromHlsManifest(manifestText: string, baseUrl: string): string[] {
  const urls: string[] = [];
  const normalized = manifestText
    .replace(/\r\n/g, '\n')
    .replace(/(#EXT[^\n#]*?)(https?:\/\/)/g, '$1\n$2')
    .replace(/(https?:\/\/[^\s#]+)(#EXT)/g, '$1\n$2');

  const lines = normalized.split('\n');
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    try {
      const resolved = new URL(line, baseUrl).toString();
      urls.push(resolved);
    } catch {
      // Ignore malformed playlist entry
    }
  }

  return urls;
}

export async function downloadHlsVideo(
  playlistUrl: string,
  filename: string,
  onProgress?: (percent: number, completedSegments: number, totalSegments: number) => void,
  signal?: AbortSignal
): Promise<void> {
  const safePlaylistUrl = sanitizeHttpUrl(playlistUrl);
  if (!safePlaylistUrl) {
    throw new Error('Invalid HLS playlist URL');
  }

  const initialResp = await fetch(safePlaylistUrl, { cache: 'no-store', signal });
  if (!initialResp.ok) {
    throw new Error(`Playlist request failed (${initialResp.status})`);
  }

  let manifestText = await initialResp.text();
  let mediaPlaylistUrl = safePlaylistUrl;

  if (manifestText.includes('#EXT-X-STREAM-INF')) {
    const variantUrls = extractUrlsFromHlsManifest(manifestText, safePlaylistUrl);
    if (variantUrls.length === 0) {
      throw new Error('No playable variants found in HLS master playlist');
    }
    mediaPlaylistUrl = variantUrls[0];
    const variantResp = await fetch(mediaPlaylistUrl, { cache: 'no-store', signal });
    if (!variantResp.ok) {
      throw new Error(`Variant playlist request failed (${variantResp.status})`);
    }
    manifestText = await variantResp.text();
  }

  const segmentUrls = extractUrlsFromHlsManifest(manifestText, mediaPlaylistUrl);
  if (segmentUrls.length === 0) {
    throw new Error('No media segments found in HLS playlist');
  }

  const total = segmentUrls.length;
  const buffers: ArrayBuffer[] = new Array(total);
  let completed = 0;
  let nextIndex = 0;
  const concurrency = 4;

  const worker = async () => {
    while (nextIndex < total) {
      if (signal?.aborted) {
        throw new DOMException('Download cancelled', 'AbortError');
      }
      const currentIdx = nextIndex;
      nextIndex += 1;

      const resp = await fetch(segmentUrls[currentIdx], { cache: 'no-store', signal });
      if (!resp.ok) {
        throw new Error(`Segment ${currentIdx + 1} failed (${resp.status})`);
      }
      buffers[currentIdx] = await resp.arrayBuffer();
      completed += 1;
      onProgress?.(Math.min(99, Math.round((completed / total) * 100)), completed, total);
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(concurrency, total) }, () => worker())
  );

  if (signal?.aborted) {
    throw new DOMException('Download cancelled', 'AbortError');
  }

  const blob = new Blob(buffers, { type: 'video/mp2t' });
  const objectUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    onProgress?.(100, total, total);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 15000);
  }
}
