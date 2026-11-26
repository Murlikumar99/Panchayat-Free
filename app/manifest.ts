import type { MetadataRoute } from 'next';
import { SEO_DESCRIPTION, SEO_TITLE } from '@/lib/seo';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SEO_TITLE,
    short_name: 'Panchayat S1–S5',
    description: SEO_DESCRIPTION,
    start_url: '/',
    display: 'standalone',
    background_color: '#00050d',
    theme_color: '#00050d',
    icons: [
      {
        src: '/assets/primevideo/s5-packshot.jpg',
        sizes: '512x512',
        type: 'image/jpeg',
      },
    ],
  };
}
