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

  const parsed = new URL(safeUrl);
  const fileName = extractFilenameFromUrl(parsed);
  const disposition = (parsed.searchParams.get('response-content-disposition') ?? '').toLowerCase();
  const isAttachment = disposition.includes('attachment');

  if (ARCHIVE_EXT.test(parsed.pathname) || (fileName && ARCHIVE_EXT.test(fileName))) {
    return {
      rawUrl: input,
      safeUrl,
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
      safeUrl,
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
      safeUrl,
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
      safeUrl,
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
      safeUrl,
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
      safeUrl,
      kind: 'hls',
      providerLabel: 'HLS Stream (.m3u8)',
      fileName,
      isDownloadAttachment: false,
    };
  }

  if (DIRECT_VIDEO_EXT.test(parsed.pathname) || (fileName && DIRECT_VIDEO_EXT.test(fileName))) {
    return {
      rawUrl: input,
      safeUrl,
      kind: 'direct',
      providerLabel: 'Direct Video Stream',
      fileName,
      isDownloadAttachment: isAttachment,
    };
  }

  if (isAttachment) {
    return {
      rawUrl: input,
      safeUrl,
      kind: 'external',
      providerLabel: 'External Download URL',
      fileName,
      isDownloadAttachment: true,
    };
  }

  // Recognize direct file-stream endpoints (e.g., filestreamiibot /dl/ streams)
  if (
    parsed.hostname.includes('filestreamiibot') ||
    parsed.hostname.includes('filetolink') ||
    parsed.pathname.startsWith('/dl/')
  ) {
    return {
      rawUrl: input,
      safeUrl,
      kind: 'direct',
      providerLabel: '1080p Direct Video Stream',
      fileName: fileName ?? '1080p Stream',
      isDownloadAttachment: false,
    };
  }

  // Attempt direct HTML5 playback for generic presigned cloud video links (R2/S3/CDN)
  return {
    rawUrl: input,
    safeUrl,
    kind: 'direct',
    providerLabel: parsed.hostname.replace(/^www\./, ''),
    fileName,
    isDownloadAttachment: false,
  };
}
