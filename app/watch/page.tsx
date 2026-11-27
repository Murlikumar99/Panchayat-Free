import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { X } from 'lucide-react';
import { WatchPageClient } from '@/components/WatchPageClient';
import { PrimeLoadingSpinner } from '@/components/PrimeLoadingSpinner';
import { SEASONS_DATA, SEASON_5_TRAILER_URL } from '@/lib/panchayat-data';
import {
  SEO_OG_IMAGE,
  SEO_OG_IMAGE_HEIGHT,
  SEO_OG_IMAGE_WIDTH,
  SEO_SITE_NAME,
  formatIsoDuration,
  getSiteUrl,
} from '@/lib/seo';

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

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: 'video.episode',
      siteName: SEO_SITE_NAME,
      title,
      description,
      url: canonicalPath,
      images: [
        {
          url: SEO_OG_IMAGE,
          width: SEO_OG_IMAGE_WIDTH,
          height: SEO_OG_IMAGE_HEIGHT,
          alt: title,
          type: 'image/jpeg',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [
        {
          url: SEO_OG_IMAGE,
          width: SEO_OG_IMAGE_WIDTH,
          height: SEO_OG_IMAGE_HEIGHT,
          alt: title,
        },
      ],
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
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#00050d]"
          >
            <div className="absolute left-4 top-4 sm:left-6 sm:top-6">
              <Link
                href="/"
                aria-label="Close video player"
                className="flex h-10 w-10 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-6 w-6" strokeWidth={1.9} />
              </Link>
            </div>
            <div className="flex w-full items-center justify-center bg-black py-24">
              <PrimeLoadingSpinner size={56} strokeWidth={4.5} label="Loading video player" />
            </div>
          </div>
        }
      >
        <WatchPageClient />
      </Suspense>
    </>
  );
}
