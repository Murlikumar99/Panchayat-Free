import type { MetadataRoute } from 'next';
import { SEASONS_DATA } from '@/lib/panchayat-data';
import { getSiteUrl } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${siteUrl}/watch`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/watch?trailer=1`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
  ];

  for (const season of SEASONS_DATA) {
    for (const episode of season.episodes) {
      entries.push({
        url: `${siteUrl}/watch?season=${season.seasonNumber}&ep=${episode.number}`,
        lastModified: now,
        changeFrequency: 'monthly',
        priority: season.seasonNumber === 5 ? 0.8 : 0.7,
      });
    }
  }

  return entries;
}
