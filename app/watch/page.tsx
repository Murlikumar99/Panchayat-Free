import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { WatchPageClient } from '@/components/WatchPageClient';
import { SEASONS_DATA, SEASON_5_TRAILER_URL } from '@/lib/panchayat-data';
import { formatIsoDuration, getSiteUrl } from '@/lib/seo';

interface WatchPageProps {
  searchParams: Promise<{
    season?: string;
    ep?: string;
    trailer?: string;
  }>;
}

export async function generateMetadata({
  searchParams,
}: WatchPageProps): Promise<Metadata> {
  const resolved = await searchParams;
  const isTrailer = resolved.trailer === '1';
  const seasonNum = Number(resolved.season || '5');
  const epNum = Number(resolved.ep || '1');

  const season =
    SEASONS_DATA.find((s) => s.seasonNumber === seasonNum) ?? SEASONS_DATA[0];
  const episode =
    season.episodes.find((ep) => ep.number === epNum) ?? season.episodes[0];

  const title = isTrailer
    ? 'Panchayat Season 5 Official Trailer Free Watch'
    : `Watch Panchayat S${season.seasonNumber} E${episode.number} – ${episode.title} Free`;

  const description = isTrailer
    ? 'Stream the official Panchayat Season 5 trailer free in HD directly in the Prime Video player.'
    : `Stream and download Panchayat Season ${season.seasonNumber} Episode ${episode.number} (${episode.title}) free in 1080p HD & 4K UHD with Hindi audio and subtitles.`;

  const canonicalPath = isTrailer
    ? '/watch?trailer=1'
    : `/watch?season=${season.seasonNumber}&ep=${episode.number}`;

  const ogImage = `/assets/primevideo/s${season.seasonNumber}-hero.jpg`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: 'video.episode',
      title,
      description,
      url: canonicalPath,
      images: [
        {
          url: ogImage,
          width: 1920,
          height: 1080,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function WatchPage({ searchParams }: WatchPageProps) {
  const resolved = await searchParams;
  const isTrailer = resolved.trailer === '1';
  const seasonNum = Number(resolved.season || '5');
  const epNum = Number(resolved.ep || '1');
  const season =
    SEASONS_DATA.find((s) => s.seasonNumber === seasonNum) ?? SEASONS_DATA[0];
  const episode =
    season.episodes.find((ep) => ep.number === epNum) ?? season.episodes[0];
  const siteUrl = getSiteUrl();

  const videoJsonLd = {
    '@context': 'https://schema.org',
    '@type': isTrailer ? 'VideoObject' : 'TVEpisode',
    name: isTrailer
      ? 'Panchayat - Season 5 Official Trailer'
      : `S${season.seasonNumber} E${episode.number}: ${episode.title}`,
    description: isTrailer ? season.synopsis : episode.synopsis,
    thumbnailUrl: `${siteUrl}/assets/primevideo/s${season.seasonNumber}-hero.jpg`,
    ...(isTrailer
      ? {
          uploadDate: '2026-11-26',
          duration: formatIsoDuration(102),
          contentUrl: SEASON_5_TRAILER_URL,
          embedUrl: 'https://www.youtube.com/embed/36a-E7A35F8',
        }
      : {
          episodeNumber: episode.number,
          partOfSeason: {
            '@type': 'TVSeason',
            seasonNumber: season.seasonNumber,
          },
          partOfSeries: {
            '@type': 'TVSeries',
            name: 'Panchayat',
          },
          timeRequired: formatIsoDuration(episode.durationSeconds),
        }),
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
    },
  };

  return (
    <>
      <script type="application/ld+json">
        {JSON.stringify(videoJsonLd).replace(/</g, '\\u003c')}
      </script>
      <Suspense
        fallback={
          <div
            role="status"
            aria-label="Loading video player"
            className="flex min-h-screen flex-col items-center justify-center gap-3.5 bg-[#00050d]"
          >
            <div className="relative flex h-16 w-16 items-center justify-center">
              <span
                aria-hidden="true"
                className="absolute inset-1.5 rounded-full border-[3.5px] border-white/15"
              />
              <span
                aria-hidden="true"
                className="absolute inset-1.5 animate-spin rounded-full border-[3.5px] border-transparent border-t-[#2294ff] border-r-[#66b8ff]"
              />
            </div>
            <span className="text-xs font-medium tracking-wide text-white/85">
              Loading video...
            </span>
          </div>
        }
      >
        <WatchPageClient />
      </Suspense>
    </>
  );
}
