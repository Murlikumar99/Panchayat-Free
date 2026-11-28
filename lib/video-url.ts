export type VideoSourceKind = 'direct' | 'hls' | 'embed' | 'external';

export interface ParsedVideoSource {
  rawUrl: string;
  safeUrl: string | null;
  kind: VideoSourceKind;
  embedUrl?: string;
  providerLabel: string;
  fileName?: string;
  isDownloadAttachment: boolean;
}

const DIRECT_VIDEO_EXT = /\.(mp4|webm|ogg|ogv|mov|m4v|mkv|avi)(\?|#|$)/i;
const HLS_EXT = /\.m3u8(\?|#|$)/i;
const ARCHIVE_EXT = /\.(zip|rar|7z|tar|gz)(\?|#|$)/i;

export function sanitizeHttpUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function extractFilenameFromUrl(parsed: URL): string | undefined {
  const disposition = parsed.searchParams.get('response-content-disposition');
  if (disposition) {
    const match = disposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i);
    if (match?.[1]) {
      try {
        return decodeURIComponent(match[1]);
      } catch {
        return match[1];
      }
    }
  }
  const segments = parsed.pathname.split('/').filter(Boolean);
  const last = segments[segments.length - 1];
  if (last && last.includes('.')) {
    try {
      return decodeURIComponent(last);
    } catch {
      return last;
    }
  }
  return undefined;
}

function getYouTubeEmbedUrl(parsed: URL): string | null {
  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  let videoId: string | null = null;

  if (host === 'youtu.be') {
    videoId = parsed.pathname.split('/').filter(Boolean)[0] ?? null;
  } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    if (parsed.pathname === '/watch') {
      videoId = parsed.searchParams.get('v');
    } else if (parsed.pathname.startsWith('/embed/')) {
      videoId = parsed.pathname.split('/')[2] ?? null;
    } else if (parsed.pathname.startsWith('/shorts/')) {
      videoId = parsed.pathname.split('/')[2] ?? null;
    }
  }

  if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
    return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1`;
  }
  return null;
}

function getVimeoEmbedUrl(parsed: URL): string | null {
  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  if (host === 'vimeo.com') {
    const id = parsed.pathname.split('/').filter(Boolean)[0];
    if (id && /^\d+$/.test(id)) {
      return `https://player.vimeo.com/video/${id}?autoplay=1`;
    }
  }
  if (host === 'player.vimeo.com' && parsed.pathname.startsWith('/video/')) {
    return parsed.toString();
  }
  return null;
}

function getGoogleDriveEmbedUrl(parsed: URL): string | null {
  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  if (host === 'drive.google.com') {
    const match = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (match?.[1]) {
      return `https://drive.google.com/file/d/${match[1]}/preview`;
    }
  }
  return null;
}

function getDailymotionEmbedUrl(parsed: URL): string | null {
  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  if (host === 'dailymotion.com' || host === 'dai.ly') {
    const id =
      host === 'dai.ly'
        ? parsed.pathname.split('/').filter(Boolean)[0]
        : parsed.pathname.match(/\/video\/([a-zA-Z0-9]+)/)?.[1];
    if (id) {
      return `https://www.dailymotion.com/embed/video/${id}?autoplay=1`;
    }
  }
  return null;
}

export const SIGN_STREAM_ENDPOINT = 'https://yl.edustream.indevs.in/sign';

export interface SignedStreamResponse {
  success?: boolean;
  original_url?: string;
  signed_url?: string;
  signedUrl?: string;
  stream_url?: string;
  playable_url?: string;
  url?: string;
  status?: number;
}

/**
 * If a URL is already wrapped in `https://yl.edustream.indevs.in/sign?url=...`,
 * extract the underlying target video URL if present.
 */
export function unwrapSignEndpointUrl(input: string): string {
  const safe = sanitizeHttpUrl(input);
  if (!safe) return input;
  try {
    const parsed = new URL(safe);
    if (
      parsed.hostname.toLowerCase() === 'yl.edustream.indevs.in' &&
      parsed.pathname.startsWith('/sign')
    ) {
      const inner = parsed.searchParams.get('url');
      if (inner && sanitizeHttpUrl(inner)) {
        return inner;
      }
    }
  } catch {
    // Ignore parse error
  }
  return safe;
}

/**
 * Build the `https://yl.edustream.indevs.in/sign?url=...` request URL for a direct video file URL.
 */
export function buildSignRequestUrl(directFileUrl: string): string {
  const trimmed = directFileUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith(`${SIGN_STREAM_ENDPOINT}?url=`)) {
    return trimmed;
  }
  const hasExtraQueryParams = trimmed.includes('&') || trimmed.includes('#');
  return hasExtraQueryParams
    ? `${SIGN_STREAM_ENDPOINT}?url=${encodeURIComponent(trimmed)}`
    : `${SIGN_STREAM_ENDPOINT}?url=${trimmed}`;
}

/**
 * Determine whether a direct video URL should be resolved through
 * `https://yl.edustream.indevs.in/sign?url=...` before playback.
 */
export function shouldSignVideoUrl(rawUrl: string): boolean {
  const safe = sanitizeHttpUrl(rawUrl);
  if (!safe) return false;
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase();

    // Already a sign endpoint request
    if (host === 'yl.edustream.indevs.in' && parsed.pathname.startsWith('/sign')) {
      return true;
    }

    // Already a signed CloudFront / HuggingFace Xet-Bridge CDN URL
    if (
      host.endsWith('.cdn.hf.co') ||
      parsed.searchParams.has('Signature') ||
      parsed.searchParams.has('Policy') ||
      parsed.searchParams.has('X-Amz-Signature')
    ) {
      return false;
    }

    // HuggingFace dataset / resolve URLs or direct MKV/MP4 episode URLs
    if (
      host === 'huggingface.co' ||
      host.endsWith('.huggingface.co') ||
      host === 'hf.co' ||
      DIRECT_VIDEO_EXT.test(parsed.pathname)
    ) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

/**
 * Request a playable signed video stream URL from `https://yl.edustream.indevs.in/sign?url=...`,
 * extract `signed_url` from the JSON response, and return the playable link.
 */
export async function resolvePlayableStreamUrl(
  inputUrl: string,
  signal?: AbortSignal
): Promise<string> {
  const safe = sanitizeHttpUrl(inputUrl);
  if (!safe) return inputUrl;

  if (!shouldSignVideoUrl(safe)) {
    return safe;
  }

  const targetVideoUrl = unwrapSignEndpointUrl(safe);
  const requestCandidates = [
    buildSignRequestUrl(targetVideoUrl),
    `${SIGN_STREAM_ENDPOINT}?url=${encodeURIComponent(targetVideoUrl)}`,
  ];

  for (const signRequestUrl of requestCandidates) {
    if (!signRequestUrl) continue;
    try {
      const response = await fetch(signRequestUrl, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        cache: 'no-store',
        signal,
      });

      if (!response.ok) continue;

      const data = (await response.json()) as SignedStreamResponse;
      const candidateUrl =
        data?.signed_url ||
        data?.signedUrl ||
        data?.playable_url ||
        data?.stream_url ||
        data?.url;

      const validSignedUrl = candidateUrl ? sanitizeHttpUrl(candidateUrl) : null;
      if (validSignedUrl) {
        return validSignedUrl;
      }
    } catch (err) {
      if (signal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
        throw err;
      }
      // Try next encoding candidate or fall back to direct target URL
    }
  }

  return targetVideoUrl;
}

export function parseVideoUrl(input: string): ParsedVideoSource {
  const safeUrl = sanitizeHttpUrl(input);
  if (!safeUrl) {
    return {
      rawUrl: input,
      safeUrl: null,
      kind: 'external',
      providerLabel: 'Invalid URL',
      isDownloadAttachment: false,
    };
  }

  const effectiveTargetUrl = unwrapSignEndpointUrl(safeUrl);
  const parsed = new URL(effectiveTargetUrl);
  const fileName = extractFilenameFromUrl(parsed);
  const disposition = (parsed.searchParams.get('response-content-disposition') ?? '').toLowerCase();
  const isAttachment = disposition.includes('attachment');
  const isHuggingFaceSource =
    parsed.hostname.toLowerCase().includes('huggingface.co') ||
    parsed.hostname.toLowerCase().endsWith('.cdn.hf.co');

  if (ARCHIVE_EXT.test(parsed.pathname) || (fileName && ARCHIVE_EXT.test(fileName))) {
    return {
      rawUrl: input,
      safeUrl: effectiveTargetUrl,
      kind: 'external',
      providerLabel: 'Cloudflare R2 / Download Package',
      fileName,
      isDownloadAttachment: true,
    };
  }

  const ytEmbed = getYouTubeEmbedUrl(parsed);
  if (ytEmbed) {
    return {
      rawUrl: input,
      safeUrl: effectiveTargetUrl,
      kind: 'embed',
      embedUrl: ytEmbed,
      providerLabel: 'YouTube',
      fileName,
      isDownloadAttachment: false,
    };
  }

  const vimeoEmbed = getVimeoEmbedUrl(parsed);
  if (vimeoEmbed) {
    return {
      rawUrl: input,
      safeUrl: effectiveTargetUrl,
      kind: 'embed',
      embedUrl: vimeoEmbed,
      providerLabel: 'Vimeo',
      fileName,
      isDownloadAttachment: false,
    };
  }

  const driveEmbed = getGoogleDriveEmbedUrl(parsed);
  if (driveEmbed) {
    return {
      rawUrl: input,
      safeUrl: effectiveTargetUrl,
      kind: 'embed',
      embedUrl: driveEmbed,
      providerLabel: 'Google Drive',
      fileName,
      isDownloadAttachment: false,
    };
  }

  const dmEmbed = getDailymotionEmbedUrl(parsed);
  if (dmEmbed) {
    return {
      rawUrl: input,
      safeUrl: effectiveTargetUrl,
      kind: 'embed',
      embedUrl: dmEmbed,
      providerLabel: 'Dailymotion',
      fileName,
      isDownloadAttachment: false,
    };
  }

  if (HLS_EXT.test(parsed.pathname) || (fileName && HLS_EXT.test(fileName))) {
    return {
      rawUrl: input,
      safeUrl: effectiveTargetUrl,
      kind: 'hls',
      providerLabel: 'HLS Stream (.m3u8)',
      fileName,
      isDownloadAttachment: false,
    };
  }

  if (
    isHuggingFaceSource ||
    DIRECT_VIDEO_EXT.test(parsed.pathname) ||
    (fileName && DIRECT_VIDEO_EXT.test(fileName))
  ) {
    return {
      rawUrl: input,
      safeUrl: effectiveTargetUrl,
      kind: 'direct',
      providerLabel: isHuggingFaceSource ? 'Signed 1080p Stream' : 'Direct Video Stream',
      fileName,
      isDownloadAttachment: false,
    };
  }

  if (isAttachment) {
    return {
      rawUrl: input,
      safeUrl: effectiveTargetUrl,
      kind: 'external',
      providerLabel: 'External Download URL',
      fileName,
      isDownloadAttachment: true,
    };
  }

  // Attempt direct HTML5 playback for generic presigned cloud video links (R2/S3/CDN)
  return {
    rawUrl: input,
    safeUrl: effectiveTargetUrl,
    kind: 'direct',
    providerLabel: parsed.hostname.replace(/^www\./, ''),
    fileName,
    isDownloadAttachment: false,
  };
}

