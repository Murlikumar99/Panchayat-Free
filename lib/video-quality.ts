import { sanitizeHttpUrl } from '@/lib/video-url';

export type VideoResolutionKey = '1080p' | '720p' | '480p' | '360p' | '240p';

export type VideoSourcesMap = Partial<Record<VideoResolutionKey, string>>;

export interface CustomEpisodeQualityConfig {
  hlsUrl?: string;
  sources?: VideoSourcesMap;
}

export interface HlsLevelSummary {
  index: number;
  height: number;
  width: number;
  bitrate: number;
}

export interface QualityOptionItem {
  id: string;
  key: 'auto' | VideoResolutionKey | `hls-${number}`;
  label: string;
  shortLabel: string;
  badge: '4K' | 'HD' | 'SD';
  subtitle?: string;
  height?: number;
  url?: string;
  hlsLevel?: number;
  available: boolean;
  isAuto?: boolean;
}

export const RESOLUTION_LADDER: ReadonlyArray<{
  key: VideoResolutionKey;
  height: number;
  label: string;
  shortLabel: string;
  badge: 'HD' | 'SD';
  targetBitrate: string;
}> = [
  {
    key: '1080p',
    height: 1080,
    label: '1080p Full HD',
    shortLabel: '1080p',
    badge: 'HD',
    targetBitrate: '4.5 Mbps',
  },
  {
    key: '720p',
    height: 720,
    label: '720p HD',
    shortLabel: '720p',
    badge: 'HD',
    targetBitrate: '2.4 Mbps',
  },
  {
    key: '480p',
    height: 480,
    label: '480p SD',
    shortLabel: '480p',
    badge: 'SD',
    targetBitrate: '1.1 Mbps',
  },
  {
    key: '360p',
    height: 360,
    label: '360p Data Saver',
    shortLabel: '360p',
    badge: 'SD',
    targetBitrate: '600 Kbps',
  },
  {
    key: '240p',
    height: 240,
    label: '240p Low Data',
    shortLabel: '240p',
    badge: 'SD',
    targetBitrate: '400 Kbps',
  },
];

const CUSTOM_QUALITY_STORAGE_KEY = 'panchayat_custom_quality_sources_v1';

export function formatBitrate(bps?: number): string | undefined {
  if (!bps || !Number.isFinite(bps) || bps <= 0) return undefined;
  if (bps >= 1_000_000) {
    return `${(bps / 1_000_000).toFixed(1)} Mbps`;
  }
  return `${Math.round(bps / 1000)} Kbps`;
}

export function getBadgeForHeight(height?: number | null): '4K' | 'HD' | 'SD' {
  if (!height || height <= 0) return 'HD';
  if (height >= 2160) return '4K';
  if (height >= 720) return 'HD';
  return 'SD';
}

export function getResolutionKeyForHeight(height?: number | null): VideoResolutionKey {
  if (!height || height >= 960) return '1080p';
  if (height >= 600) return '720p';
  if (height >= 420) return '480p';
  if (height >= 300) return '360p';
  return '240p';
}

export function pickAutoResolution(
  availableKeys: VideoResolutionKey[]
): VideoResolutionKey {
  if (availableKeys.length === 0) return '1080p';
  if (availableKeys.length === 1) return availableKeys[0];

  let desired: VideoResolutionKey = '1080p';

  if (typeof navigator !== 'undefined') {
    const nav = navigator as Navigator & {
      connection?: {
        downlink?: number;
        effectiveType?: string;
        saveData?: boolean;
      };
    };
    const conn = nav.connection;
    if (conn?.saveData) {
      desired = '240p';
    } else if (typeof conn?.downlink === 'number' && conn.downlink > 0) {
      if (conn.downlink >= 5) desired = '1080p';
      else if (conn.downlink >= 2.2) desired = '720p';
      else if (conn.downlink >= 1.0) desired = '480p';
      else if (conn.downlink >= 0.5) desired = '360p';
      else desired = '240p';
    } else if (conn?.effectiveType === 'slow-2g') {
      desired = '240p';
    } else if (conn?.effectiveType === '2g') {
      desired = '360p';
    } else if (conn?.effectiveType === '3g') {
      desired = '480p';
    }
  }

  if (availableKeys.includes(desired)) return desired;

  const ladderOrder: VideoResolutionKey[] = ['1080p', '720p', '480p', '360p', '240p'];
  const desiredIdx = ladderOrder.indexOf(desired);

  for (let i = desiredIdx; i < ladderOrder.length; i += 1) {
    if (availableKeys.includes(ladderOrder[i])) return ladderOrder[i];
  }
  for (let i = desiredIdx - 1; i >= 0; i -= 1) {
    if (availableKeys.includes(ladderOrder[i])) return ladderOrder[i];
  }
  return availableKeys[0];
}

export function buildHlsQualityOptions(
  levels: HlsLevelSummary[],
  activeLevelIndex: number
): QualityOptionItem[] {
  const byHeight = new Map<number, HlsLevelSummary>();
  for (const level of levels) {
    const normalizedHeight = level.height > 0 ? level.height : 720;
    const existing = byHeight.get(normalizedHeight);
    if (!existing || level.bitrate > existing.bitrate) {
      byHeight.set(normalizedHeight, level);
    }
  }

  const sorted = Array.from(byHeight.values()).sort((a, b) => b.height - a.height);
  const activeLevel =
    levels.find((lvl) => lvl.index === activeLevelIndex) ?? sorted[0];
  const activeHeightLabel = activeLevel?.height ? `${activeLevel.height}p` : 'Adaptive';

  const options: QualityOptionItem[] = [
    {
      id: 'auto',
      key: 'auto',
      label: `Auto (${activeHeightLabel})`,
      shortLabel: activeLevel?.height ? `${activeLevel.height}p` : 'Auto',
      badge: getBadgeForHeight(activeLevel?.height),
      subtitle: 'Adaptive bitrate',
      height: activeLevel?.height,
      hlsLevel: -1,
      available: true,
      isAuto: true,
    },
  ];

  for (const lvl of sorted) {
    const h = lvl.height;
    const descriptor =
      h >= 2160
        ? '4K Ultra HD'
        : h >= 1080
          ? '1080p Full HD'
          : h >= 720
            ? '720p HD'
            : h >= 480
              ? '480p SD'
              : h >= 360
                ? '360p Data Saver'
                : `${h}p Low Data`;

    options.push({
      id: `hls-${lvl.index}`,
      key: `hls-${lvl.index}`,
      label: descriptor,
      shortLabel: `${h}p`,
      badge: getBadgeForHeight(h),
      subtitle: formatBitrate(lvl.bitrate),
      height: h,
      hlsLevel: lvl.index,
      available: true,
    });
  }

  return options;
}

export function buildMultiSourceQualityOptions(
  sources: VideoSourcesMap,
  primaryUrl: string | null,
  detectedHeight: number | null
): {
  options: QualityOptionItem[];
  resolvedSources: VideoSourcesMap;
  hasMultipleSources: boolean;
} {
  const resolvedSources: VideoSourcesMap = {};
  for (const tier of RESOLUTION_LADDER) {
    const safe = sources[tier.key] ? sanitizeHttpUrl(sources[tier.key]!) : null;
    if (safe) {
      resolvedSources[tier.key] = safe;
    }
  }

  const primaryKey = getResolutionKeyForHeight(detectedHeight);
  if (primaryUrl && !resolvedSources[primaryKey]) {
    resolvedSources[primaryKey] = primaryUrl;
  }

  const availableKeys = RESOLUTION_LADDER.map((t) => t.key).filter((k) =>
    Boolean(resolvedSources[k])
  );
  const hasMultipleSources = availableKeys.length > 1;
  const autoKey = pickAutoResolution(availableKeys);
  const autoTier =
    RESOLUTION_LADDER.find((t) => t.key === autoKey) ?? RESOLUTION_LADDER[0];

  const options: QualityOptionItem[] = [
    {
      id: 'auto',
      key: 'auto',
      label: `Auto (${autoTier.shortLabel})`,
      shortLabel: autoTier.shortLabel,
      badge: autoTier.badge,
      subtitle: hasMultipleSources ? 'Best for your connection' : 'Source stream',
      height: autoTier.height,
      url: resolvedSources[autoKey] ?? primaryUrl ?? undefined,
      available: true,
      isAuto: true,
    },
    ...RESOLUTION_LADDER.map((tier): QualityOptionItem => {
      const url = resolvedSources[tier.key];
      const available = Boolean(url);
      return {
        id: tier.key,
        key: tier.key,
        label: tier.label,
        shortLabel: tier.shortLabel,
        badge: tier.badge,
        subtitle: available ? tier.targetBitrate : 'Not linked',
        height: tier.height,
        url,
        available,
      };
    }),
  ];

  return { options, resolvedSources, hasMultipleSources };
}

export function readCustomQualityConfigs(): Record<string, CustomEpisodeQualityConfig> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CUSTOM_QUALITY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CustomEpisodeQualityConfig>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCustomQualityConfig(
  episodeKey: string,
  config: CustomEpisodeQualityConfig
): Record<string, CustomEpisodeQualityConfig> {
  const existing = readCustomQualityConfigs();
  const cleanSources: VideoSourcesMap = {};
  if (config.sources) {
    for (const tier of RESOLUTION_LADDER) {
      const val = config.sources[tier.key]?.trim();
      const safe = val ? sanitizeHttpUrl(val) : null;
      if (safe) cleanSources[tier.key] = safe;
    }
  }
  const cleanHls = config.hlsUrl?.trim() ? sanitizeHttpUrl(config.hlsUrl.trim()) : null;

  const hasData = Boolean(cleanHls) || Object.keys(cleanSources).length > 0;
  const next: Record<string, CustomEpisodeQualityConfig> = { ...existing };
  if (hasData) {
    next[episodeKey] = {
      hlsUrl: cleanHls ?? undefined,
      sources: Object.keys(cleanSources).length > 0 ? cleanSources : undefined,
    };
  } else {
    delete next[episodeKey];
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CUSTOM_QUALITY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}
