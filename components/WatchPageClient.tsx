'use client';

import React, { useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  SEASONS_DATA,
  DEFAULT_VIDEO_URL,
  SEASON_5_TRAILER_URL,
  isEpisodePlayable,
  getEpisodePrimaryStreamUrl,
} from '@/lib/panchayat-data';
import { PlaybackModal } from '@/components/PlaybackModal';

export function WatchPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const seasonParam = Number(searchParams.get('season') || '5');
  const epParam = Number(searchParams.get('ep') || '1');
  const isTrailer = searchParams.get('trailer') === '1';
  const urlParam = searchParams.get('url') || undefined;

  const episode = useMemo(() => {
    const season =
      SEASONS_DATA.find((s) => s.seasonNumber === seasonParam) ?? SEASONS_DATA[0];
    return (
      season.episodes.find((ep) => ep.number === epParam) ?? season.episodes[0]
    );
  }, [seasonParam, epParam]);

  const effectiveIsTrailer = isTrailer || (!urlParam && !isEpisodePlayable(episode));

  const resolvedInitialUrl =
    urlParam ||
    (effectiveIsTrailer
      ? SEASON_5_TRAILER_URL
      : (getEpisodePrimaryStreamUrl(episode) || DEFAULT_VIDEO_URL));

  return (
    <PlaybackModal
      key={effectiveIsTrailer ? 'trailer-player' : 'episode-player'}
      episode={effectiveIsTrailer ? null : episode}
      isTrailer={effectiveIsTrailer}
      trailerTitle={
        effectiveIsTrailer
          ? 'Season 5 (Coming Soon, Dec 3, 2026) - Official Trailer'
          : undefined
      }
      initialUrl={resolvedInitialUrl}
      standalone
      onSelectEpisode={(nextEp) => {
        const params = new URLSearchParams();
        params.set('season', String(nextEp.season));
        params.set('ep', String(nextEp.number));
        const nextStreamUrl = getEpisodePrimaryStreamUrl(nextEp) || DEFAULT_VIDEO_URL;
        if (nextStreamUrl) {
          params.set('url', nextStreamUrl);
        }
        router.replace(`/watch?${params.toString()}`);
      }}
      onClose={() => router.push('/')}
    />
  );
}
