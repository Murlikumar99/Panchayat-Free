import type { StaticImageData } from 'next/image';
import { buildSeason5HlsProxyUrl } from '@/lib/video-url';

// Official Extracted Prime Video Title Logos & Season Banners
import panchayatTitleLogo from '@/public/assets/primevideo/panchayat-title-logo.png';
import s3TitleLogo from '@/public/assets/primevideo/s3-title-logo.png';
import s1TitleLogo from '@/public/assets/primevideo/s1-title-logo.png';

import s5HeroBanner from '@/public/assets/primevideo/s5-hero.jpg';
import s5CoverBanner from '@/public/assets/primevideo/s5-cover.jpg';
import s5Packshot from '@/public/assets/primevideo/s5-packshot.jpg';

import s4HeroBanner from '@/public/assets/primevideo/s4-hero.jpg';
import s4CoverBanner from '@/public/assets/primevideo/s4-cover.jpg';
import s4Packshot from '@/public/assets/primevideo/s4-packshot.jpg';

import s3HeroBanner from '@/public/assets/primevideo/s3-hero.jpg';
import s3CoverBanner from '@/public/assets/primevideo/s3-cover.jpg';
import s3Packshot from '@/public/assets/primevideo/s3-packshot.jpg';

import s2HeroBanner from '@/public/assets/primevideo/s2-hero.jpg';
import s2CoverBanner from '@/public/assets/primevideo/s2-cover.jpg';
import s2Packshot from '@/public/assets/primevideo/s2-packshot.jpg';

import s1HeroBanner from '@/public/assets/primevideo/s1-hero.jpg';
import s1CoverBanner from '@/public/assets/primevideo/s1-cover.jpg';
import s1Packshot from '@/public/assets/primevideo/s1-packshot.jpg';

// Season 5 Official Extracted Episode Thumbnails (s5-e1 .. s5-e8)
import s5e1Thumb from '@/public/assets/primevideo/s5-e1.jpg';
import s5e2Thumb from '@/public/assets/primevideo/s5-e2.jpg';
import s5e3Thumb from '@/public/assets/primevideo/s5-e3.jpg';
import s5e4Thumb from '@/public/assets/primevideo/s5-e4.jpg';
import s5e5Thumb from '@/public/assets/primevideo/s5-e5.jpg';
import s5e6Thumb from '@/public/assets/primevideo/s5-e6.jpg';
import s5e7Thumb from '@/public/assets/primevideo/s5-e7.jpg';
import s5e8Thumb from '@/public/assets/primevideo/s5-e8.jpg';

// Season 4 Official Extracted Episode Thumbnails (s4-e1 .. s4-e8)
import s4e1Thumb from '@/public/assets/primevideo/s4-e1.jpg';
import s4e2Thumb from '@/public/assets/primevideo/s4-e2.jpg';
import s4e3Thumb from '@/public/assets/primevideo/s4-e3.jpg';
import s4e4Thumb from '@/public/assets/primevideo/s4-e4.jpg';
import s4e5Thumb from '@/public/assets/primevideo/s4-e5.jpg';
import s4e6Thumb from '@/public/assets/primevideo/s4-e6.jpg';
import s4e7Thumb from '@/public/assets/primevideo/s4-e7.jpg';
import s4e8Thumb from '@/public/assets/primevideo/s4-e8.jpg';

// Season 3 Official Extracted Episode Thumbnails (s3-e1 .. s3-e8)
import s3e1Thumb from '@/public/assets/primevideo/s3-e1.jpg';
import s3e2Thumb from '@/public/assets/primevideo/s3-e2.jpg';
import s3e3Thumb from '@/public/assets/primevideo/s3-e3.jpg';
import s3e4Thumb from '@/public/assets/primevideo/s3-e4.jpg';
import s3e5Thumb from '@/public/assets/primevideo/s3-e5.jpg';
import s3e6Thumb from '@/public/assets/primevideo/s3-e6.jpg';
import s3e7Thumb from '@/public/assets/primevideo/s3-e7.jpg';
import s3e8Thumb from '@/public/assets/primevideo/s3-e8.jpg';

// Season 2 Official Extracted Episode Thumbnails (s2-e1 .. s2-e8)
import s2e1Thumb from '@/public/assets/primevideo/s2-e1.jpg';
import s2e2Thumb from '@/public/assets/primevideo/s2-e2.jpg';
import s2e3Thumb from '@/public/assets/primevideo/s2-e3.jpg';
import s2e4Thumb from '@/public/assets/primevideo/s2-e4.jpg';
import s2e5Thumb from '@/public/assets/primevideo/s2-e5.jpg';
import s2e6Thumb from '@/public/assets/primevideo/s2-e6.jpg';
import s2e7Thumb from '@/public/assets/primevideo/s2-e7.jpg';
import s2e8Thumb from '@/public/assets/primevideo/s2-e8.jpg';

// Season 1 Official Extracted Episode Thumbnails (s1-e1 .. s1-e8)
import s1e1Thumb from '@/public/assets/primevideo/s1-e1.jpg';
import s1e2Thumb from '@/public/assets/primevideo/s1-e2.jpg';
import s1e3Thumb from '@/public/assets/primevideo/s1-e3.jpg';
import s1e4Thumb from '@/public/assets/primevideo/s1-e4.jpg';
import s1e5Thumb from '@/public/assets/primevideo/s1-e5.jpg';
import s1e6Thumb from '@/public/assets/primevideo/s1-e6.jpg';
import s1e7Thumb from '@/public/assets/primevideo/s1-e7.jpg';
import s1e8Thumb from '@/public/assets/primevideo/s1-e8.jpg';

export interface EpisodeItem {
  id: string;
  season: number;
  number: number;
  title: string;
  duration: string;
  durationSeconds: number;
  releaseDate: string;
  synopsis: string;
  rating: string;
  thumbnail: StaticImageData;
  audio: string;
  hasPrimeBag?: boolean;
  videoUrl?: string;
  hlsUrl?: string;
  videoSources?: Partial<Record<'1080p' | '720p' | '480p' | '360p' | '240p', string>>;
  downloadUrl?: string;
  fileSize?: string;
}

export function isEpisodePlayable(ep?: EpisodeItem | null): boolean {
  return Boolean(ep && (ep.hlsUrl || ep.videoUrl));
}

export function getEpisodePrimaryStreamUrl(ep?: EpisodeItem | null): string | undefined {
  if (!ep) return undefined;
  return ep.hlsUrl || ep.videoUrl;
}

export interface SeasonData {
  seasonNumber: number;
  year: number;
  episodeCount: number;
  imdbRating: string;
  ageRating: string;
  statusTag: 'COMING SOON' | 'TRENDING';
  statusText: string;
  primaryCtaLabel: string;
  isTrailerOnlyCta?: boolean;
  hasPrimeBag?: boolean;
  heroBanner: StaticImageData;
  coverBanner: StaticImageData;
  packshotBanner: StaticImageData;
  titleLogo?: StaticImageData;
  primeVideoUrl: string;
  genres: string[];
  moodTag?: string;
  synopsis: string;
  contentAdvisory: string;
  audioLanguages: string;
  subtitlesShort: string;
  subtitlesFull: string;
  episodes: EpisodeItem[];
}

export interface CastMember {
  name: string;
  role: string;
  character: string;
}

export interface RelatedTitle {
  id: string;
  title: string;
  badge?: string;
  year: number;
  seasons: string;
  rating: string;
  genre: string;
  synopsis: string;
  thumbnail: StaticImageData;
}

export interface TrailerItem {
  id: string;
  title: string;
  ageRating: string;
  duration: string;
  durationSeconds: number;
  thumbnail: StaticImageData;
  videoUrl?: string;
}

export const SHOW_HERO_IMAGE = s5HeroBanner;
export const SHOW_TITLE_LOGO = panchayatTitleLogo;

export const DEFAULT_VIDEO_URL =
  'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S04%20E01_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv';

export const SEASON_5_TRAILER_URL = '';

export const DIRECTORS = ['Akshat Vijaywargiya', 'Deepak Kumar Mishra'];

export const PRODUCERS = [
  'Syed Zaid Ali',
  'Zohaib Ali',
  'Vijay Koshy',
  'Pankaj Kothawade',
  'Arunabh Kumar',
  'Deepak Kumar Mishra',
  'Prajesh Mishra',
  'Shreyansh Pandey',
];

export const CAST_NAMES = [
  'Jitendra Kumar',
  'Neena Gupta',
  'Raghubir Yadav',
  'Faisal Malik',
  'Chandan Roy',
  'Sanvikaa',
  'Durgesh Kumar',
  'Sunita Rajwar',
  'Ashok Pathak',
  'Bulloo Kumar',
  'Pankaj Jha',
];

export const CAST_AND_CREW: CastMember[] = [
  { name: 'Jitendra Kumar', role: 'Starring', character: 'Abhishek Tripathi (Sachiv Ji)' },
  { name: 'Neena Gupta', role: 'Starring', character: 'Manju Devi' },
  { name: 'Raghubir Yadav', role: 'Starring', character: 'Brij Bhushan Dubey (Pradhan Ji)' },
  { name: 'Faisal Malik', role: 'Starring', character: 'Prahladcha Pandey' },
  { name: 'Chandan Roy', role: 'Starring', character: 'Vikas Shukla' },
  { name: 'Sanvikaa', role: 'Starring', character: 'Rinki' },
  { name: 'Durgesh Kumar', role: 'Starring', character: 'Bhushan (Banrakas)' },
  { name: 'Ashok Pathak', role: 'Starring', character: 'Binod' },
  { name: 'Sunita Rajwar', role: 'Starring', character: 'Kranti Devi' },
];

export const TRAILERS_DATA: TrailerItem[] = [
  {
    id: 's5-trailer',
    title: 'Panchayat - Season 5 Official Trailer',
    ageRating: 'U/A 13+',
    duration: '1min 42sec',
    durationSeconds: 102,
    thumbnail: s5HeroBanner,
  },
  {
    id: 's4-teaser',
    title: 'Panchayat - Season 4 Official Trailer',
    ageRating: 'U/A 16+',
    duration: '2min 18sec',
    durationSeconds: 138,
    thumbnail: s4HeroBanner,
  },
  {
    id: 's3-trailer',
    title: 'Panchayat - Season 3 Official Trailer',
    ageRating: 'U/A 16+',
    duration: '2min 05sec',
    durationSeconds: 125,
    thumbnail: s3HeroBanner,
  },
];

export const SEASONS_DATA: SeasonData[] = [
  {
    seasonNumber: 5,
    year: 2026,
    episodeCount: 8,
    imdbRating: '9.0/10',
    ageRating: 'U/A 13+',
    statusTag: 'TRENDING',
    statusText: '#1 in India · All 8 episodes streaming now',
    primaryCtaLabel: 'Watch S5 E1',
    isTrailerOnlyCta: false,
    hasPrimeBag: true,
    heroBanner: s5HeroBanner,
    coverBanner: s5CoverBanner,
    packshotBanner: s5Packshot,
    titleLogo: panchayatTitleLogo,
    primeVideoUrl: 'https://panchayat-free.vercel.app/',
    genres: ['Comedy', 'Drama'],
    moodTag: 'Humorous',
    synopsis:
      'Facing a hostile work environment under the new leadership, Abhishek prepares to move on with his MBA plans, but first he must tie up loose ends in Phulera.',
    contentAdvisory:
      'violence, foul language, alcohol use, tobacco depictions, Fighting, Flashing lights and strobing patterns might affect photosensitive viewers.',
    audioLanguages:
      'हिन्दी, हिन्दी Dialogue Boost: Medium, हिन्दी Dialogue Boost: High',
    subtitlesShort:
      'English, हिन्दी [CC], Español (España) [autom.], Español (Latinoamérica) [autom.], Français [auto], Italiano [autom.]',
    subtitlesFull:
      'English, हिन्दी [CC], Español (España) [autom.], Español (Latinoamérica) [autom.], Français [auto], Italiano [autom.]',
    episodes: [
      {
        id: 's5-e1',
        season: 5,
        number: 1,
        title: 'Ghaayal Sher',
        duration: '37min',
        durationSeconds: 2203,
        releaseDate: 'Dec 3, 2026',
        synopsis:
          'Kranti Devi becomes Pradhan, but Bhushan and Madhav take charge, leaving Binod upset over being overlooked for Deputy Pradhan.',
        rating: 'U/A 13+',
        thumbnail: s5e1Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        hlsUrl: buildSeason5HlsProxyUrl(
          'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Panchayat.S05E02.Thetharai_1811/master.m3u8'
        ),
        videoUrl: buildSeason5HlsProxyUrl(
          'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Panchayat.S05E02.Thetharai_1811/master.m3u8'
        ),
        videoSources: {
          '720p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Panchayat.S05E02.Thetharai_1811/720p/index.m3u8'
          ),
          '480p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Panchayat.S05E02.Thetharai_1811/480p/index.m3u8'
          ),
          '360p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Panchayat.S05E02.Thetharai_1811/360p/index.m3u8'
          ),
          '240p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Panchayat.S05E02.Thetharai_1811/240p/index.m3u8'
          ),
        },
      },
      {
        id: 's5-e2',
        season: 5,
        number: 2,
        title: 'Thetharai',
        duration: '37min',
        durationSeconds: 2198,
        releaseDate: 'Dec 3, 2026',
        synopsis:
          "As Bhushan's camp tries to pacify Binod, an office-cleaning spat sparks an ego clash, while Abhishek schemes to derail Rinki's marriage proposal.",
        rating: 'U/A 13+',
        thumbnail: s5e2Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        hlsUrl: buildSeason5HlsProxyUrl(
          'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_534/master.m3u8'
        ),
        videoUrl: buildSeason5HlsProxyUrl(
          'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_534/master.m3u8'
        ),
        videoSources: {
          '720p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_534/720p/index.m3u8'
          ),
          '480p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_534/480p/index.m3u8'
          ),
          '360p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_534/360p/index.m3u8'
          ),
          '240p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_534/240p/index.m3u8'
          ),
        },
      },
      {
        id: 's5-e3',
        season: 5,
        number: 3,
        title: 'Rang Mein Bhang',
        duration: '42min',
        durationSeconds: 2539,
        releaseDate: 'Dec 3, 2026',
        synopsis:
          "Holi brings Abhishek and Rinki closer, while Bhushan's camp mends ties with him. At Saansad Ji's gathering, DSP Rakesh emerges as Rinki's potential match, unsettling them both.",
        rating: 'U/A 13+',
        thumbnail: s5e3Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        hlsUrl: buildSeason5HlsProxyUrl(
          'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1548/master.m3u8'
        ),
        videoUrl: buildSeason5HlsProxyUrl(
          'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1548/master.m3u8'
        ),
        videoSources: {
          '720p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1548/720p/index.m3u8'
          ),
          '480p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1548/480p/index.m3u8'
          ),
          '360p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1548/360p/index.m3u8'
          ),
          '240p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1548/240p/index.m3u8'
          ),
        },
      },
      {
        id: 's5-e4',
        season: 5,
        number: 4,
        title: 'Jaan-Pehchaan',
        duration: '41min',
        durationSeconds: 2438,
        releaseDate: 'Dec 3, 2026',
        synopsis:
          "As Abhishek fears losing Rinki to DSP Rakesh, friends urge him to confess, while Rinki is unsettled by Rakesh's status obsession and erratic behavior.",
        rating: 'U/A 13+',
        thumbnail: s5e4Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        hlsUrl: buildSeason5HlsProxyUrl(
          'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1728/master.m3u8'
        ),
        videoUrl: buildSeason5HlsProxyUrl(
          'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1728/master.m3u8'
        ),
        videoSources: {
          '720p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1728/720p/index.m3u8'
          ),
          '480p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1728/480p/index.m3u8'
          ),
          '360p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1728/360p/index.m3u8'
          ),
          '240p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1728/240p/index.m3u8'
          ),
        },
      },
      {
        id: 's5-e5',
        season: 5,
        number: 5,
        title: 'Dar',
        duration: '35min',
        durationSeconds: 2110,
        releaseDate: 'Dec 3, 2026',
        synopsis:
          "As Rinki's wedding pressure mounts, Abhishek spirals into drinking and self-doubt, prompting his friends to intervene, while Rinki rebels against her family's plans.",
        rating: 'U/A 13+',
        thumbnail: s5e5Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        hlsUrl: buildSeason5HlsProxyUrl(
          'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_537/master.m3u8'
        ),
        videoUrl: buildSeason5HlsProxyUrl(
          'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_537/master.m3u8'
        ),
        videoSources: {
          '720p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_537/720p/index.m3u8'
          ),
          '480p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_537/480p/index.m3u8'
          ),
          '360p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_537/360p/index.m3u8'
          ),
          '240p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_537/240p/index.m3u8'
          ),
        },
      },
      {
        id: 's5-e6',
        season: 5,
        number: 6,
        title: 'Luchha',
        duration: '35min',
        durationSeconds: 2070,
        releaseDate: 'Dec 3, 2026',
        synopsis:
          "As Abhishek prepares for his MBA interview, a public clash deepens his rift with Pradhan Ji, while Bhushan's camp exploits the fallout and friends strive to reconcile the families.",
        rating: 'U/A 13+',
        thumbnail: s5e6Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        hlsUrl: buildSeason5HlsProxyUrl(
          'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/From_Google_Drive_1727/master.m3u8'
        ),
        videoUrl: buildSeason5HlsProxyUrl(
          'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/From_Google_Drive_1727/master.m3u8'
        ),
        videoSources: {
          '1080p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/From_Google_Drive_1727/1080p/index.m3u8'
          ),
          '720p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/From_Google_Drive_1727/720p/index.m3u8'
          ),
          '480p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/From_Google_Drive_1727/480p/index.m3u8'
          ),
          '360p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/From_Google_Drive_1727/360p/index.m3u8'
          ),
          '240p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/From_Google_Drive_1727/240p/index.m3u8'
          ),
        },
      },
      {
        id: 's5-e7',
        season: 5,
        number: 7,
        title: 'Papa Ji',
        duration: '32min',
        durationSeconds: 1920,
        releaseDate: 'Dec 3, 2026',
        synopsis:
          "Abhishek's father's visit sparks tension as ego clashes and status differences strain relations between both families.",
        rating: 'U/A 13+',
        thumbnail: s5e7Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        hlsUrl: buildSeason5HlsProxyUrl(
          'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1729/master.m3u8'
        ),
        videoUrl: buildSeason5HlsProxyUrl(
          'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1729/master.m3u8'
        ),
        videoSources: {
          '720p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1729/720p/index.m3u8'
          ),
          '480p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1729/480p/index.m3u8'
          ),
          '360p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1729/360p/index.m3u8'
          ),
          '240p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1729/240p/index.m3u8'
          ),
        },
      },
      {
        id: 's5-e8',
        season: 5,
        number: 8,
        title: 'Dil Dil Dil',
        duration: '47min',
        durationSeconds: 2791,
        releaseDate: 'Dec 3, 2026',
        synopsis:
          "Bhushan's camp uses Abhishek's secret to pressure Pradhan Ji, while a family crisis brings buried emotions and fears to the surface.",
        rating: 'U/A 13+',
        thumbnail: s5e8Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        hlsUrl: buildSeason5HlsProxyUrl(
          'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1730/master.m3u8'
        ),
        videoUrl: buildSeason5HlsProxyUrl(
          'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1730/master.m3u8'
        ),
        videoSources: {
          '720p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1730/720p/index.m3u8'
          ),
          '480p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1730/480p/index.m3u8'
          ),
          '360p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1730/360p/index.m3u8'
          ),
          '240p': buildSeason5HlsProxyUrl(
            'https://huggingface.co/datasets/FileDrop/videos2/resolve/main/hls/Download_completed_1730/240p/index.m3u8'
          ),
        },
      },
    ],
  },
  {
    seasonNumber: 4,
    year: 2025,
    episodeCount: 8,
    imdbRating: '9.0/10',
    ageRating: 'U/A 16+',
    statusTag: 'TRENDING',
    statusText: '#2 in drama TV shows',
    primaryCtaLabel: 'Watch S4 E1',
    isTrailerOnlyCta: false,
    hasPrimeBag: true,
    heroBanner: s4HeroBanner,
    coverBanner: s4CoverBanner,
    packshotBanner: s4Packshot,
    titleLogo: panchayatTitleLogo,
    primeVideoUrl: 'https://panchayat-free.vercel.app/',
    genres: ['Comedy', 'Drama'],
    moodTag: 'Humorous',
    synopsis:
      'Amidst the much-awaited village panchayat elections, Pradhan’s and Bhushan’s camps battle tooth and nail to maintain the upper hand. The future of everyone, including Abhishek, hangs in the balance.',
    contentAdvisory:
      'violence, foul language, alcohol use, tobacco depictions, Fighting, Flashing lights and strobing patterns might affect photosensitive viewers.',
    audioLanguages:
      'हिन्दी, हिन्दी [ऑडियो विवरण], हिन्दी Dialogue Boost: Medium, हिन्दी Dialogue Boost: High',
    subtitlesShort:
      'English, English [CC], हिन्दी [CC], Dansk [auto], Deutsch [automatisch], Español (España) [autom.], Español...',
    subtitlesFull:
      'English, English [CC], हिन्दी [CC], Dansk [auto], Deutsch [automatisch], Español (España) [autom.], Español (Latinoamérica) [autom.], Français [auto], Italiano [auto], Português [auto]',
    episodes: [
      {
        id: 's4-e1',
        season: 4,
        number: 1,
        title: 'Case-Mukadma',
        duration: '38min',
        durationSeconds: 2280,
        releaseDate: 'Jun 24, 2025',
        synopsis:
          'Abhishek fears the police case for slapping Bhushan could ruin his career. Drunk and frustrated, he vents and tries to apologise, hoping Bhushan will drop the case. But Bhushan has other plans because he wants Abhishek’s help to clear his name in the Pradhan shooting.',
        rating: 'U/A 16+',
        thumbnail: s4e1Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S04%20E01_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S04%20E01_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '777.76MB',
      },
      {
        id: 's4-e2',
        season: 4,
        number: 2,
        title: 'Zakhm',
        duration: '33min',
        durationSeconds: 1980,
        releaseDate: 'Jun 24, 2025',
        synopsis:
          'Pradhan, a survivor of an "assassination" attempt, tries to leverage sympathy as he kicks off his election campaign. His team organises a public event where he cleans a dirty village spot despite being wounded.',
        rating: 'U/A 16+',
        thumbnail: s4e2Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S04%20E02_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S04%20E02_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '667.04MB',
      },
      {
        id: 's4-e3',
        season: 4,
        number: 3,
        title: 'Vachan',
        duration: '31min',
        durationSeconds: 1860,
        releaseDate: 'Jun 24, 2025',
        synopsis:
          'After noticing a crack in Bhushan’s camp, Pradhan sees an opportunity to weaken his rival. Following his instructions, his team tries to break the unity of Bhushan’s camp by targeting one of his key loyalists.',
        rating: 'U/A 16+',
        thumbnail: s4e3Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S04%20E03_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S04%20E03_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '640.19MB',
      },
      {
        id: 's4-e4',
        season: 4,
        number: 4,
        title: 'Shakti Pradarshan',
        duration: '36min',
        durationSeconds: 2160,
        releaseDate: 'Jun 24, 2025',
        synopsis:
          'While Pradhan and Manju Devi prepare for a grand nomination, Bhushan and the MLA hatch a plan to humiliate Pradhan’s family in front of the villagers. Acting on a secret tip, a team of government officials pays a surprise visit.',
        rating: 'U/A 16+',
        thumbnail: s4e4Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S04%20E04_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S04%20E04_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '740.15MB',
      },
      {
        id: 's4-e5',
        season: 4,
        number: 5,
        title: 'Ashirvaad',
        duration: '34min',
        durationSeconds: 2040,
        releaseDate: 'Jun 24, 2025',
        synopsis:
          'A few days before the election, Manju Devi’s father visits Phulera to bless his daughter. During a door-to-door campaign, a physical altercation breaks out between rival camps after Kranti Devi insults Khushbu.',
        rating: 'U/A 16+',
        thumbnail: s4e5Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S04%20E05_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S04%20E05_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '686.49MB',
      },
      {
        id: 's4-e6',
        season: 4,
        number: 6,
        title: 'Sanjeevani',
        duration: '34min',
        durationSeconds: 2040,
        releaseDate: 'Jun 24, 2025',
        synopsis:
          'Jealous of Bhushan gaining strong support in the village, Pradhan’s camp grows anxious. A temporary reprieve comes when the local MP, the MLA’s superior, offers a chance to solve their problems.',
        rating: 'U/A 16+',
        thumbnail: s4e6Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S04%20E06_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S04%20E06_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '697.52MB',
      },
      {
        id: 's4-e7',
        season: 4,
        number: 7,
        title: 'Dramabaaz',
        duration: '46min',
        durationSeconds: 2760,
        releaseDate: 'Jun 24, 2025',
        synopsis:
          'Just before election day, the local electricity transformer malfunctions, causing a power outage across the village. Pradhan’s camp scrambles to get it repaired while Bhushan’s camp prepares a final blow.',
        rating: 'U/A 16+',
        thumbnail: s4e7Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S04%20E07_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S04%20E07_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '933.00MB',
      },
      {
        id: 's4-e8',
        season: 4,
        number: 8,
        title: 'Dabdaba',
        duration: '46min',
        durationSeconds: 2760,
        releaseDate: 'Jun 24, 2025',
        synopsis:
          'As Abhishek plans his next move after receiving his CAT results, Pradhan’s family anxiously awaits the election outcome. The advance order of sweets becomes both a topic of conversation and a display of confidence.',
        rating: 'U/A 16+',
        thumbnail: s4e8Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S04%20E08_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S04%20E08_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '937.17MB',
      },
    ],
  },
  {
    seasonNumber: 3,
    year: 2024,
    episodeCount: 8,
    imdbRating: '9.0/10',
    ageRating: 'U/A 16+',
    statusTag: 'TRENDING',
    statusText: 'Fan favorite season',
    primaryCtaLabel: 'Watch S3 E1',
    isTrailerOnlyCta: false,
    hasPrimeBag: true,
    heroBanner: s3HeroBanner,
    coverBanner: s3CoverBanner,
    packshotBanner: s3Packshot,
    titleLogo: s3TitleLogo,
    primeVideoUrl: 'https://panchayat-free.vercel.app/',
    genres: ['Comedy', 'Drama'],
    moodTag: 'Humorous',
    synopsis:
      'As the Panchayat elections approach, both Pradhan and Bhushan gangs engage in a fierce battle to uplift their public image. Navigating the murky waters of Phulera politics, Abhishek does his best to maintain his objectivity.',
    contentAdvisory:
      'violence, foul language, alcohol use, tobacco depictions.',
    audioLanguages:
      'हिन्दी, हिन्दी [ऑडियो विवरण], हिन्दी Dialogue Boost: Medium, हिन्दी Dialogue Boost: High',
    subtitlesShort: 'English, English [CC], हिन्दी [CC], தமிழ், తెలుగు',
    subtitlesFull: 'English, English [CC], हिन्दी [CC], தமிழ், తెలుగు, മലയാളം',
    episodes: [
      {
        id: 's3-e1',
        season: 3,
        number: 1,
        title: 'Rangbaazi',
        duration: '48min',
        durationSeconds: 2880,
        releaseDate: 'May 28, 2024',
        synopsis:
          'Pradhan’s desperate attempt to prevent Abhishek’s impending transfer intensifies the conflict between the Pradhan gang and the MLA. Prahlad finds it difficult to make peace with his new reality.',
        rating: 'U/A 16+',
        thumbnail: s3e1Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S03%20E01_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S03%20E01_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '810.27MB',
      },
      {
        id: 's3-e2',
        season: 3,
        number: 2,
        title: 'Gaddha',
        duration: '41min',
        durationSeconds: 2460,
        releaseDate: 'May 28, 2024',
        synopsis:
          'Abhishek returns with the resolve of staying away from the village politics. Fearing the loss of public reputation, Pradhan and Manju Devi need Abhishek’s help to handle a rebel.',
        rating: 'U/A 16+',
        thumbnail: s3e2Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S03%20E02_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S03%20E02_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '671.28MB',
      },
      {
        id: 's3-e3',
        season: 3,
        number: 3,
        title: 'Ghar Ya Eent-Patthar?',
        duration: '35min',
        durationSeconds: 2100,
        releaseDate: 'May 28, 2024',
        synopsis:
          'After Bhushan senses an opportunity to attack Pradhan, Abhishek jumps into damage control mode. Prahlad doesn’t like the way Pradhan uses Abhishek for political benefit.',
        rating: 'U/A 16+',
        thumbnail: s3e3Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S03%20E03_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S03%20E03_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '576.47MB',
      },
      {
        id: 's3-e4',
        season: 3,
        number: 4,
        title: 'Atma Manthan',
        duration: '34min',
        durationSeconds: 2040,
        releaseDate: 'May 28, 2024',
        synopsis:
          'The final blow to Pradhan’s reputation comes after he gets accused of partiality in a welfare scheme implementation. Meanwhile to topple Pradhan’s rule, Bhushan allies with the MLA.',
        rating: 'U/A 16+',
        thumbnail: s3e4Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S03%20E04_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S03%20E04_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '530.13MB',
      },
      {
        id: 's3-e5',
        season: 3,
        number: 5,
        title: 'Shanti Samjhauta',
        duration: '36min',
        durationSeconds: 2160,
        releaseDate: 'May 28, 2024',
        synopsis:
          'Manju Devi reluctantly agrees to Bhushan’s proposal of entering into a peace agreement with the MLA. Abhishek too gives his nod as it’s impossible to get the road built without MLA’s support.',
        rating: 'U/A 16+',
        thumbnail: s3e5Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S03%20E05_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S03%20E05_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '704.12MB',
      },
      {
        id: 's3-e6',
        season: 3,
        number: 6,
        title: 'Chingaari',
        duration: '35min',
        durationSeconds: 2100,
        releaseDate: 'May 28, 2024',
        synopsis:
          'To fix their dented image, the Pradhan gang sets a trap to capitalize on a lethal mistake committed by the MLA. Amidst all the political chaos an unexpected news brings joy to the Pradhan gang.',
        rating: 'U/A 16+',
        thumbnail: s3e6Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S03%20E06_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S03%20E06_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '587.79MB',
      },
      {
        id: 's3-e7',
        season: 3,
        number: 7,
        title: 'Shola',
        duration: '35min',
        durationSeconds: 2100,
        releaseDate: 'May 28, 2024',
        synopsis:
          'Fully aware of his actions, MLA not only walks into the trap but also raises the stakes. Pradhan gang needs to walk the talk or it’s all over.',
        rating: 'U/A 16+',
        thumbnail: s3e7Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S03%20E07_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S03%20E07_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '668.42MB',
      },
      {
        id: 's3-e8',
        season: 3,
        number: 8,
        title: 'Hamla',
        duration: '50min',
        durationSeconds: 3000,
        releaseDate: 'May 28, 2024',
        synopsis:
          'Finally, Pradhan rallies the whole Phulera behind him to fight one last battle for glory. Abhishek finds himself too deep into the murky waters of village politics and loses his objectivity.',
        rating: 'U/A 16+',
        thumbnail: s3e8Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S03%20E08_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S03%20E08_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '1.01GB',
      },
    ],
  },
  {
    seasonNumber: 2,
    year: 2022,
    episodeCount: 8,
    imdbRating: '9.0/10',
    ageRating: 'U/A 16+',
    statusTag: 'TRENDING',
    statusText: 'Award-winning season',
    primaryCtaLabel: 'Watch S2 E1',
    isTrailerOnlyCta: false,
    hasPrimeBag: true,
    heroBanner: s2HeroBanner,
    coverBanner: s2CoverBanner,
    packshotBanner: s2Packshot,
    titleLogo: panchayatTitleLogo,
    primeVideoUrl: 'https://panchayat-free.vercel.app/',
    genres: ['Comedy', 'Drama'],
    moodTag: 'Humorous',
    synopsis:
      'With the rise of an opponent against Pradhan Ji, village politics of Phulera heats up. Unable to stay neutral, Abhishek sticks his neck out for Pradhan’s family.',
    contentAdvisory: 'foul language, alcohol use, tobacco depictions.',
    audioLanguages: 'हिन्दी, हिन्दी [ऑडियो विवरण], हिन्दी Dialogue Boost: Medium',
    subtitlesShort: 'English, English [CC], हिन्दी [CC]',
    subtitlesFull: 'English, English [CC], हिन्दी [CC], தமிழ், తెలుగు',
    episodes: [
      {
        id: 's2-e1',
        season: 2,
        number: 1,
        title: 'Naach',
        duration: '43min',
        durationSeconds: 2580,
        releaseDate: 'May 18, 2022',
        synopsis:
          'Abhishek tries to save a deal derailed by an overenthusiastic Manju Devi. Prahlad and Vikas struggle with their doubts about Abhishek and Rinki.',
        rating: 'U/A 16+',
        thumbnail: s2e1Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S02%20E01_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S02%20E01_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '771.74MB',
      },
      {
        id: 's2-e2',
        season: 2,
        number: 2,
        title: 'Bol Chaal Band',
        duration: '36min',
        durationSeconds: 2160,
        releaseDate: 'May 18, 2022',
        synopsis:
          'Due to lagging village development work, a political opposition starts to emerge against Pradhan Ji. Abhishek’s loyalty gets tested.',
        rating: 'U/A 16+',
        thumbnail: s2e2Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S02%20E02_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S02%20E02_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '712.85MB',
      },
      {
        id: 's2-e3',
        season: 2,
        number: 3,
        title: 'Kranti',
        duration: '31min',
        durationSeconds: 1860,
        releaseDate: 'May 18, 2022',
        synopsis:
          'Abhishek gives pace to the village development work. But not without hindrance.',
        rating: 'U/A 16+',
        thumbnail: s2e3Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S02%20E03_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S02%20E03_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '629.36MB',
      },
      {
        id: 's2-e4',
        season: 2,
        number: 4,
        title: 'Tension',
        duration: '36min',
        durationSeconds: 2160,
        releaseDate: 'May 18, 2022',
        synopsis:
          'On a slow office day Abhishek and Vikas find themselves in an unusual situation. It’s a big day for Pradhan’s family.',
        rating: 'U/A 16+',
        thumbnail: s2e4Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S02%20E04_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S02%20E04_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '721.07MB',
      },
      {
        id: 's2-e5',
        season: 2,
        number: 5,
        title: 'Jaise Ko Taisa',
        duration: '29min',
        durationSeconds: 1740,
        releaseDate: 'May 18, 2022',
        synopsis:
          'Political opposition against Pradhan’s family takes its final shape. Abhishek picks a side, loud and clear.',
        rating: 'U/A 16+',
        thumbnail: s2e5Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S02%20E05_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S02%20E05_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '570.63MB',
      },
      {
        id: 's2-e6',
        season: 2,
        number: 6,
        title: 'Aukaat',
        duration: '35min',
        durationSeconds: 2100,
        releaseDate: 'May 18, 2022',
        synopsis:
          'A desperate Pradhan Ji makes an attempt to fulfill his biggest election promise. Abhishek gets a reality check, but in a harsh way.',
        rating: 'U/A 16+',
        thumbnail: s2e6Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S02%20E06_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S02%20E06_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '699.34MB',
      },
      {
        id: 's2-e7',
        season: 2,
        number: 7,
        title: 'Dost Yaar',
        duration: '35min',
        durationSeconds: 2100,
        releaseDate: 'May 18, 2022',
        synopsis:
          'Abhishek questions his importance in Pradhan’s team. Pradhan Ji and Manju Devi have their own dilemmas.',
        rating: 'U/A 16+',
        thumbnail: s2e7Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S02%20E07_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S02%20E07_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '691.81MB',
      },
      {
        id: 's2-e8',
        season: 2,
        number: 8,
        title: 'Parivaar',
        duration: '46min',
        durationSeconds: 2760,
        releaseDate: 'May 18, 2022',
        synopsis:
          'Afraid of losing the perception battle to his political opponent Pradhan Ji makes a tough call. An upset Abhishek tries to emotionally detach himself from the people around.',
        rating: 'U/A 16+',
        thumbnail: s2e8Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S02%20E08_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S02%20E08_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '912.01MB',
      },
    ],
  },
  {
    seasonNumber: 1,
    year: 2020,
    episodeCount: 8,
    imdbRating: '8.9/10',
    ageRating: 'U/A 16+',
    statusTag: 'TRENDING',
    statusText: 'Where the Phulera story began',
    primaryCtaLabel: 'Watch S1 E1',
    isTrailerOnlyCta: false,
    hasPrimeBag: true,
    heroBanner: s1HeroBanner,
    coverBanner: s1CoverBanner,
    packshotBanner: s1Packshot,
    titleLogo: s1TitleLogo,
    primeVideoUrl: 'https://panchayat-free.vercel.app/',
    genres: ['Comedy', 'Drama'],
    moodTag: 'Humorous',
    synopsis:
      'Panchayat is a comedy-drama, which captures the journey of an engineering graduate Abhishek, who for lack of a better job option joins as secretary of a panchayat office in a remote village of Uttar Pradesh.',
    contentAdvisory: 'mild language, alcohol use.',
    audioLanguages: 'हिन्दी, हिन्दी [ऑडियो विवरण]',
    subtitlesShort: 'English, English [CC], हिन्दी [CC]',
    subtitlesFull: 'English, English [CC], हिन्दी [CC], தமிழ், తెలుగు',
    episodes: [
      {
        id: 's1-e1',
        season: 1,
        number: 1,
        title: 'Gram Panchayat Phulera',
        duration: '35min',
        durationSeconds: 2100,
        releaseDate: 'Apr 2, 2020',
        synopsis:
          'An unwilling Abhishek Tripathi reaches Phulera to join as panchayat secretary of the village panchayat office. However, his first day at work turns out to be far worse than what he imagined.',
        rating: 'U/A 16+',
        thumbnail: s1e1Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S01%20E01_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S01%20E01_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '705.40MB',
      },
      {
        id: 's1-e2',
        season: 1,
        number: 2,
        title: 'Bhootha Ped',
        duration: '33min',
        durationSeconds: 1980,
        releaseDate: 'Mar 6, 2020',
        synopsis:
          'As frequent power cuts hamper Abhishek’s CAT preparation, he decides to take the matter in his own hands. Little did he know what he’s up against.',
        rating: 'U/A 16+',
        thumbnail: s1e2Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S01%20E02_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S01%20E02_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '658.90MB',
      },
      {
        id: 's1-e3',
        season: 1,
        number: 3,
        title: 'Chakke Wali Kursi',
        duration: '30min',
        durationSeconds: 1800,
        releaseDate: 'Mar 6, 2020',
        synopsis:
          'To make his life easier Abhishek buys a new comfortable chair, which has "wheels". In the process, he unknowingly ends up disrupting the panchayat office’s power balance.',
        rating: 'U/A 16+',
        thumbnail: s1e3Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S01%20E03_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S01%20E03_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '604.00MB',
      },
      {
        id: 's1-e4',
        season: 1,
        number: 4,
        title: 'Hamara Neta Kaisa Ho?',
        duration: '25min',
        durationSeconds: 1500,
        releaseDate: 'Mar 6, 2020',
        synopsis:
          'Under severe pressure to implement a government scheme, Abhishek pushes Pradhan Ji to make an extremely unpopular move. Will Pradhan Ji bow?',
        rating: 'U/A 16+',
        thumbnail: s1e4Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S01%20E04_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S01%20E04_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '494.56MB',
      },
      {
        id: 's1-e5',
        season: 1,
        number: 5,
        title: 'Computer Nahi Monitor',
        duration: '33min',
        durationSeconds: 1980,
        releaseDate: 'Mar 6, 2020',
        synopsis:
          'Bored with his mundane life, Abhishek decides to have a little bit of fun. But sometimes with great fun comes grave consequence.',
        rating: 'U/A 16+',
        thumbnail: s1e5Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S01%20E05_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S01%20E05_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '662.93MB',
      },
      {
        id: 's1-e6',
        season: 1,
        number: 6,
        title: 'Bahot Hua Samman',
        duration: '23min',
        durationSeconds: 1380,
        releaseDate: 'Mar 5, 2020',
        synopsis:
          'To focus on his studies, Abhishek decides to put aside his ego. But for how long?',
        rating: 'U/A 16+',
        thumbnail: s1e6Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S01%20E06_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S01%20E06_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '463.99MB',
      },
      {
        id: 's1-e7',
        season: 1,
        number: 7,
        title: 'Ladka Tez Hai Lekin..',
        duration: '30min',
        durationSeconds: 1800,
        releaseDate: 'Apr 3, 2020',
        synopsis:
          'Finally, the much-awaited CAT exam is around the corner. As Abhishek juggles between his work and studies, Pradhan Ji sees him as a potential groom for his daughter. Is he the right choice?',
        rating: 'U/A 16+',
        thumbnail: s1e7Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S01%20E07_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S01%20E07_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '603.92MB',
      },
      {
        id: 's1-e8',
        season: 1,
        number: 8,
        title: 'Jab Jaago Tabhi Savera',
        duration: '36min',
        durationSeconds: 2160,
        releaseDate: 'Mar 6, 2020',
        synopsis:
          'Demotivated by his performance in CAT, Abhishek tries to come at peace with his reality. However, motivation comes to him in the most unexpected way.',
        rating: 'U/A 16+',
        thumbnail: s1e8Thumb,
        audio: 'Hindi · 5.1',
        hasPrimeBag: true,
        videoUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S01%20E08_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        downloadUrl:
          'https://huggingface.co/datasets/shivamfun/ipm/resolve/main/_S01%20E08_%20Panchayat%20_1080p_%20_Org%20Hindi_.mkv',
        fileSize: '714.77MB',
      },
    ],
  },
];

export const RELATED_TITLES: RelatedTitle[] = [
  {
    id: 'bhay-mystery',
    title: 'Bhay: The Gaurav Tiwari Mystery',
    badge: 'TOP HORROR',
    year: 2025,
    seasons: '1 Season',
    rating: 'IMDb 8.5',
    genre: 'Horror · Mystery',
    synopsis:
      'Inspired by true paranormal investigations across India as a fearless researcher confronts unexplained phenomena.',
    thumbnail: s4CoverBanner,
  },
  {
    id: 'gram-chikitsalay',
    title: 'Gram Chikitsalay',
    badge: 'TOP COMEDY',
    year: 2025,
    seasons: '1 Season',
    rating: 'IMDb 8.4',
    genre: 'Comedy · Drama',
    synopsis:
      'An idealistic city doctor arrives to revive a forgotten rural health center, navigating local skepticism with warmth and humor.',
    thumbnail: s3CoverBanner,
  },
  {
    id: 'dupahiya',
    title: 'Dupahiya',
    badge: 'TRENDING',
    year: 2025,
    seasons: '1 Season',
    rating: 'IMDb 8.2',
    genre: 'Comedy · Slice of Life',
    synopsis:
      'When a prized wedding motorbike vanishes in a crime-free village, a frantic search uncovers decades of neighborhood secrets.',
    thumbnail: s2CoverBanner,
  },
  {
    id: 'gullak',
    title: 'Gullak',
    badge: 'FAN FAVORITE',
    year: 2024,
    seasons: '4 Seasons',
    rating: 'IMDb 9.1',
    genre: 'Family · Comedy',
    synopsis:
      'Everyday anecdotes and heartfelt banter from the Mishra household in a lively North Indian small town.',
    thumbnail: s1CoverBanner,
  },
];
