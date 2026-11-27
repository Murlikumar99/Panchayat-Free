import {
  CAST_NAMES,
  DIRECTORS,
  PRODUCERS,
  SEASONS_DATA,
  SEASON_5_TRAILER_URL,
  TRAILERS_DATA,
} from '@/lib/panchayat-data';

export const SEO_SITE_NAME = 'Panchayat Seasons 1–5';
export const SEO_TITLE = 'Panchayat Seasons 1–5 Free Watch & Download | Prime Video';
export const SEO_DESCRIPTION =
  'Watch and download all 40 episodes of Panchayat Seasons 1 to 5 free of cost in HD & 4K UHD with Hindi audio, subtitles, and trailers.';
export const SEO_OG_IMAGE = '/og-preview.jpg';
export const SEO_OG_IMAGE_WIDTH = 1200;
export const SEO_OG_IMAGE_HEIGHT = 630;
export const SEO_OG_IMAGE_ALT =
  'Panchayat Seasons 1 to 5 streaming and episode catalog preview';

export const SEO_KEYWORDS = [
  'Panchayat',
  'Panchayat Season 1',
  'Panchayat Season 2',
  'Panchayat Season 3',
  'Panchayat Season 4',
  'Panchayat Season 5',
  'Watch Panchayat free',
  'Panchayat S1 to S5 free download',
  'Panchayat all episodes',
  'Panchayat 1080p download',
  'Panchayat official trailer',
  'Panchayat Phulera',
  'Jitendra Kumar Panchayat',
  'Prime Video Panchayat',
];

export const DEFAULT_SITE_URL = 'https://panchayat-free.vercel.app';

export function getSiteUrl(): string {
  const candidates = [
    process.env.APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    DEFAULT_SITE_URL,
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    const trimmed = candidate.trim().replace(/\/+$/, '');
    if (!trimmed || trimmed === 'MY_APP_URL') continue;
    try {
      const normalized = /^https?:\/\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`;
      return new URL(normalized).origin;
    } catch {
      continue;
    }
  }

  return DEFAULT_SITE_URL;
}

export function formatIsoDuration(totalSeconds: number): string {
  const safe = Math.max(1, Math.round(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  let result = 'PT';
  if (hours > 0) result += `${hours}H`;
  if (minutes > 0) result += `${minutes}M`;
  if (seconds > 0 || result === 'PT') result += `${seconds}S`;
  return result;
}

export function buildPanchayatJsonLd(siteUrl: string) {
  const ogPreviewUrl = `${siteUrl}${SEO_OG_IMAGE}`;
  const heroImageUrl = `${siteUrl}/assets/primevideo/s5-hero.jpg`;
  const logoUrl = `${siteUrl}/assets/primevideo/panchayat-title-logo.png`;
  const trailerMeta = TRAILERS_DATA[0];

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: siteUrl,
        name: SEO_SITE_NAME,
        description: SEO_DESCRIPTION,
        inLanguage: ['en', 'hi'],
        potentialAction: {
          '@type': 'WatchAction',
          target: `${siteUrl}/watch?season=1&ep=1`,
        },
      },
      {
        '@type': 'WebApplication',
        '@id': `${siteUrl}/#webapp`,
        name: SEO_TITLE,
        url: siteUrl,
        applicationCategory: 'EntertainmentApplication',
        operatingSystem: 'All',
        description: SEO_DESCRIPTION,
        image: ogPreviewUrl,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
          availability: 'https://schema.org/InStock',
        },
      },
      {
        '@type': 'TVSeries',
        '@id': `${siteUrl}/#series`,
        name: 'Panchayat',
        alternateName: 'Panchayat Seasons 1 to 5',
        url: siteUrl,
        image: [
          heroImageUrl,
          `${siteUrl}/assets/primevideo/s4-hero.jpg`,
          `${siteUrl}/assets/primevideo/s3-hero.jpg`,
          `${siteUrl}/assets/primevideo/s2-hero.jpg`,
          `${siteUrl}/assets/primevideo/s1-hero.jpg`,
        ],
        thumbnailUrl: logoUrl,
        description: SEO_DESCRIPTION,
        genre: ['Comedy', 'Drama'],
        inLanguage: 'hi',
        countryOfOrigin: {
          '@type': 'Country',
          name: 'India',
        },
        numberOfSeasons: SEASONS_DATA.length,
        numberOfEpisodes: SEASONS_DATA.reduce(
          (total, season) => total + season.episodes.length,
          0
        ),
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: '9.0',
          bestRating: '10',
          ratingCount: '125000',
        },
        director: DIRECTORS.map((name) => ({
          '@type': 'Person',
          name,
        })),
        producer: PRODUCERS.map((name) => ({
          '@type': 'Person',
          name,
        })),
        actor: CAST_NAMES.map((name) => ({
          '@type': 'Person',
          name,
        })),
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'INR',
          availability: 'https://schema.org/InStock',
          category: 'Free Streaming & 1080p Download',
        },
        trailer: {
          '@type': 'VideoObject',
          name: trailerMeta?.title ?? 'Panchayat - Season 5 Official Trailer',
          description:
            'Watch the official Panchayat Season 5 trailer free in HD.',
          thumbnailUrl: heroImageUrl,
          uploadDate: '2026-11-26',
          duration: formatIsoDuration(trailerMeta?.durationSeconds ?? 102),
          embedUrl: 'https://www.youtube.com/embed/36a-E7A35F8',
          contentUrl: SEASON_5_TRAILER_URL,
          url: `${siteUrl}/watch?trailer=1`,
        },
        containsSeason: SEASONS_DATA.map((season) => ({
          '@type': 'TVSeason',
          name: `Panchayat Season ${season.seasonNumber}`,
          seasonNumber: season.seasonNumber,
          numberOfEpisodes: season.episodes.length,
          datePublished: `${season.year}-01-01`,
          image: `${siteUrl}/assets/primevideo/s${season.seasonNumber}-hero.jpg`,
          episode: season.episodes.map((ep) => ({
            '@type': 'TVEpisode',
            episodeNumber: ep.number,
            name: ep.title,
            description: ep.synopsis,
            timeRequired: formatIsoDuration(ep.durationSeconds),
            url: `${siteUrl}/watch?season=${season.seasonNumber}&ep=${ep.number}`,
            potentialAction: {
              '@type': 'WatchAction',
              target: `${siteUrl}/watch?season=${season.seasonNumber}&ep=${ep.number}`,
            },
          })),
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${siteUrl}/#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: siteUrl,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Panchayat Seasons 1–5',
            item: siteUrl,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: 'Watch & Download',
            item: `${siteUrl}/watch`,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${siteUrl}/#faq`,
        mainEntity: [
          {
            '@type': 'Question',
            name: 'Can I watch and download Panchayat Seasons 1 to 5 for free?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. All 40 episodes across Panchayat Seasons 1, 2, 3, 4, and 5 are available to stream and download free of cost in 1080p HD and 4K UHD.',
            },
          },
          {
            '@type': 'Question',
            name: 'How many episodes are included in Panchayat S1 to S5?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Each of the 5 seasons contains 8 complete episodes, giving 40 full episodes plus official trailers.',
            },
          },
          {
            '@type': 'Question',
            name: 'What audio tracks and subtitles are supported?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Episodes support Hindi 5.1 audio, Hindi Audio Descriptions, Dialogue Boost, and Closed Captions in English, Hindi, Tamil, Telugu, and additional languages.',
            },
          },
          {
            '@type': 'Question',
            name: 'Can I watch the Panchayat Season 5 Official Trailer directly?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. Select Watch trailer from the Season 5 hero banner or Trailers section to play the official Season 5 trailer inline or in the standalone player.',
            },
          },
        ],
      },
    ],
  };
}
