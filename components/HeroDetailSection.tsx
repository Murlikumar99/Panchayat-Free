'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'motion/react';
import {
  Play,
  Plus,
  Check,
  ThumbsUp,
  ThumbsDown,
  Share2,
} from 'lucide-react';
import {
  SHOW_HERO_IMAGE,
  SHOW_TITLE_LOGO,
  SEASONS_DATA,
  type SeasonData,
  type EpisodeItem,
} from '@/lib/panchayat-data';
import { PrimeVectorIcon } from '@/components/PrimeVectorIcon';

interface HeroDetailSectionProps {
  currentSeason: SeasonData;
  onSelectSeason: (seasonNumber: number) => void;
  inWatchlist: boolean;
  onToggleWatchlist: () => void;
  reaction: 'like' | 'dislike' | null;
  onToggleReaction: (value: 'like' | 'dislike') => void;
  onPlayEpisode: (episode: EpisodeItem) => void;
  onPlayTrailer: () => void;
  onOpenShare: () => void;
  onJumpToCast: () => void;
}

export function HeroDetailSection({
  currentSeason,
  onSelectSeason,
  inWatchlist,
  onToggleWatchlist,
  reaction,
  onToggleReaction,
  onPlayEpisode,
  onPlayTrailer,
  onOpenShare,
  onJumpToCast,
}: HeroDetailSectionProps) {
  const [seasonDropdownOpen, setSeasonDropdownOpen] = useState(false);
  const [synopsisExpanded, setSynopsisExpanded] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setSeasonDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const firstEpisode = currentSeason.episodes[0];
  const isComingSoon = currentSeason.statusTag === 'COMING SOON';

  const handlePrimaryAction = () => {
    if (currentSeason.isTrailerOnlyCta) {
      onPlayTrailer();
    } else if (firstEpisode) {
      onPlayEpisode(firstEpisode);
    }
  };

  return (
    <section
      className={`ott-hero-section relative w-full bg-[#00050d] lg:flex lg:min-h-[clamp(500px,66dvh,680px)] lg:items-center ${
        seasonDropdownOpen ? 'z-30' : 'z-10'
      }`}
    >
      {/* Desktop Right-Biased Cinematic Background Artwork with Seamless Left & Bottom Vignettes */}
      <div className="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block">
        <div className="absolute inset-y-0 left-[22%] right-0 xl:left-[24%] 2xl:left-[28%]">
          <Image
            src={currentSeason.heroBanner ?? SHOW_HERO_IMAGE}
            alt={`Panchayat Season ${currentSeason.seasonNumber} - Hero Banner`}
            fill
            priority
            sizes="(min-width: 1536px) 72vw, (min-width: 1280px) 76vw, 78vw"
            referrerPolicy="no-referrer"
            className="object-cover object-[72%_top] transition-all duration-500 xl:object-[76%_top]"
          />
          {/* Left Seam Feather Over Artwork Edge */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(90deg,#00050d_0%,rgba(0,5,13,0.92)_14%,rgba(0,5,13,0.48)_34%,rgba(0,5,13,0.08)_56%,rgba(0,5,13,0)_100%)]"
          />
        </div>
        {/* Full-Width Left Readability Wash */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(90deg,#00050d_0%,#00050d_24%,rgba(0,5,13,0.72)_42%,rgba(0,5,13,0)_62%)]"
        />
        {/* Seamless Bottom Gradient Blending into Sticky Tabs & Episode Section */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,5,13,0.18)_0%,rgba(0,5,13,0)_20%,rgba(0,5,13,0.58)_82%,#00050d_100%)]"
        />
      </div>

      {/* Mobile & Tablet Edge-to-Edge Top Poster Artwork */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0b131d] lg:hidden">
        <Image
          src={currentSeason.heroBanner ?? SHOW_HERO_IMAGE}
          alt={`Panchayat Season ${currentSeason.seasonNumber}`}
          fill
          priority
          sizes="100vw"
          referrerPolicy="no-referrer"
          className="object-cover object-[72%_top] transition-all duration-500"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#00050d] via-[#00050d]/60 to-transparent"
        />
      </div>

      {/* Vertically Centered Hero Content Container */}
      <div className="ott-hero-inner relative mx-auto w-full max-w-[1920px] px-4 pb-5 pt-2 sm:px-6 lg:px-[clamp(28px,3.5vw,64px)] lg:py-[clamp(28px,4dvh,48px)]">
        <div className="max-w-xl lg:w-[44vw] lg:max-w-[600px] lg:min-w-[420px]">
          {/* Official Extracted Prime Video Panchayat Title Logo Lockup + Accessible Heading */}
          <div className="flex flex-col items-start">
            <div className="ott-hero-logo relative h-[54px] w-[clamp(220px,22vw,380px)] sm:h-[66px] lg:h-[clamp(54px,7.8dvh,84px)]">
              <Image
                src={currentSeason.titleLogo ?? SHOW_TITLE_LOGO}
                alt="Panchayat"
                fill
                priority
                sizes="(max-width: 640px) 220px, (max-width: 1024px) 280px, 380px"
                referrerPolicy="no-referrer"
                className="object-contain object-left"
              />
            </div>
            <h1 className="sr-only">
              Panchayat - Season {currentSeason.seasonNumber}
            </h1>
          </div>

          {/* Primary Action (44px-52px height, 8px radius) + 4-Button Utility Bar */}
          <div className="ott-hero-block-gap mt-3.5 lg:mt-4 lg:flex lg:flex-wrap lg:items-center lg:gap-3.5">
            {/* Solid White Primary CTA */}
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="ott-hero-primary-btn flex h-[clamp(44px,5.6dvh,50px)] w-full items-center justify-center gap-2.5 rounded-[8px] bg-white px-6 text-[15px] font-bold text-[#00050d] transition-all duration-150 hover:bg-[#e8eff7] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:w-auto lg:min-w-[200px]"
            >
              {currentSeason.isTrailerOnlyCta ? (
                <PrimeVectorIcon iconId="trailer-reel" size={20} color="#00050d" />
              ) : (
                <Play className="h-[19px] w-[19px] fill-current" strokeWidth={2} />
              )}
              <span>{currentSeason.primaryCtaLabel}</span>
            </button>

            {/* 4-Column Icon Action Row (Watchlist, Like, Not for me, Share) */}
            <div className="mt-3.5 grid grid-cols-4 gap-1.5 lg:mt-0 lg:flex lg:items-center lg:gap-2.5 xl:gap-3.5">
              <button
                type="button"
                onClick={onToggleWatchlist}
                className="ott-hero-action-btn flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-[8px] px-2.5 py-1 text-white transition-all duration-150 hover:bg-white/10 active:scale-95 focus-visible:outline-2 focus-visible:outline-white"
              >
                {inWatchlist ? (
                  <Check className="h-[21px] w-[21px] text-[#2de08d] xl:h-[22px] xl:w-[22px]" strokeWidth={2.2} />
                ) : (
                  <Plus className="h-[21px] w-[21px] xl:h-[22px] xl:w-[22px]" strokeWidth={2} />
                )}
                <span className="whitespace-nowrap text-[12px] font-medium leading-tight text-[#e4eaf0]">
                  Watchlist
                </span>
              </button>

              <button
                type="button"
                onClick={() => onToggleReaction('like')}
                className={`ott-hero-action-btn flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-[8px] px-2.5 py-1 text-white transition-all duration-150 hover:bg-white/10 active:scale-95 focus-visible:outline-2 focus-visible:outline-white ${
                  reaction === 'like' ? 'bg-white/15' : ''
                }`}
              >
                <ThumbsUp
                  className={`h-[21px] w-[21px] text-white xl:h-[22px] xl:w-[22px] ${
                    reaction === 'like' ? 'fill-white' : ''
                  }`}
                  strokeWidth={2}
                />
                <span className="whitespace-nowrap text-[12px] font-medium leading-tight text-[#e4eaf0]">
                  Like
                </span>
              </button>

              <button
                type="button"
                onClick={() => onToggleReaction('dislike')}
                className={`ott-hero-action-btn flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-[8px] px-2.5 py-1 text-white transition-all duration-150 hover:bg-white/10 active:scale-95 focus-visible:outline-2 focus-visible:outline-white ${
                  reaction === 'dislike' ? 'bg-white/15' : ''
                }`}
              >
                <ThumbsDown
                  className={`h-[21px] w-[21px] text-white xl:h-[22px] xl:w-[22px] ${
                    reaction === 'dislike' ? 'fill-white' : ''
                  }`}
                  strokeWidth={2}
                />
                <span className="whitespace-nowrap text-[12px] font-medium leading-tight text-[#e4eaf0]">
                  Not for me
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenShare}
                className="ott-hero-action-btn flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-[8px] px-2.5 py-1 text-white transition-all duration-150 hover:bg-white/10 active:scale-95 focus-visible:outline-2 focus-visible:outline-white"
              >
                <Share2 className="h-[21px] w-[21px] xl:h-[22px] xl:w-[22px]" strokeWidth={2} />
                <span className="whitespace-nowrap text-[12px] font-medium leading-tight text-[#e4eaf0]">
                  Share
                </span>
              </button>
            </div>
          </div>

          {/* Status Banner Row: COMING SOON + Megaphone (Season 5) / TRENDING + Chart (Season 4) */}
          <div className="ott-hero-block-gap mt-3 flex items-center gap-2">
            <span
              className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-extrabold tracking-wide ${
                isComingSoon
                  ? 'bg-[#2a333e] text-white'
                  : 'bg-white text-[#00050d]'
              }`}
            >
              {currentSeason.statusTag}
            </span>
            {isComingSoon ? (
              <PrimeVectorIcon
                iconId="megaphone-coming-soon"
                size={18}
                className="shrink-0"
              />
            ) : (
              <PrimeVectorIcon
                iconId="trending-up-circle"
                size={18}
                className="shrink-0"
              />
            )}
            <span className="text-[14px] font-bold leading-snug text-[#2de08d] xl:text-[15px]">
              {currentSeason.statusText}
            </span>
          </div>

          {/* Year, Seasons, IMDb, Underlined Genres & Age/Media Badges on a Compact Responsive Row */}
          <div className="ott-hero-block-gap mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[13.5px] text-[#9aa5b1] tabular-nums">
            {!isComingSoon && (
              <span className="font-semibold text-[#b3bec9]">
                IMDb {currentSeason.imdbRating}
              </span>
            )}
            <span>{currentSeason.year}</span>
            <span>5 seasons</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {currentSeason.genres.map((genre, idx) => (
                <React.Fragment key={genre}>
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[#9aa5b1]">
                      •
                    </span>
                  )}
                  <span className="font-bold text-white underline decoration-white/80 underline-offset-4">
                    {genre}
                  </span>
                </React.Fragment>
              ))}
              {!isComingSoon && currentSeason.moodTag && (
                <>
                  <span aria-hidden="true" className="text-[#9aa5b1]">
                    •
                  </span>
                  <span className="font-medium text-[#9aa5b1]">
                    {currentSeason.moodTag}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 pl-1">
              <span className="rounded bg-[#2a333e] px-1.5 py-0.5 text-[11px] font-bold text-white">
                {currentSeason.ageRating}
              </span>
              <span
                title="Subtitles available"
                className="inline-flex h-[20px] items-center justify-center rounded bg-[#2a333e] px-1.5 text-white"
              >
                <PrimeVectorIcon iconId="subtitles-box" size={14} />
              </span>
              <span
                title="Audio Descriptions"
                className="inline-flex h-[20px] items-center justify-center rounded bg-[#2a333e] px-1.5 text-white"
              >
                <PrimeVectorIcon
                  iconId="audio-description"
                  size={24}
                  className="h-[10px] w-[24px] text-white"
                />
              </span>
              <span className="rounded bg-[#2a333e] px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-white">
                UHD
              </span>
            </div>
          </div>

          {/* Synopsis Limited to Three Lines with Expandable More Button */}
          <div className="ott-hero-block-gap mt-2.5">
            <p
              className={`text-[14.5px] font-medium leading-[1.45] text-[#f2f5f9] xl:text-[15.5px] ${
                synopsisExpanded ? '' : 'line-clamp-3'
              }`}
            >
              {currentSeason.synopsis}
            </p>
            <button
              type="button"
              onClick={() => setSynopsisExpanded((prev) => !prev)}
              className="mt-1 text-[13px] font-semibold text-[#9aa5b1] underline underline-offset-4 transition-colors hover:text-white"
            >
              {synopsisExpanded ? 'Less' : 'More'}
            </button>
          </div>

          {/* Cast Preview Line */}
          <div className="ott-hero-block-gap mt-2 text-[13.5px] leading-snug">
            <span className="mr-1.5 text-[#9aa5b1]">Cast:</span>
            {['Jitendra Kumar', 'Neena Gupta', 'Raghubir Yadav'].map((actor, index, arr) => (
              <React.Fragment key={actor}>
                <button
                  type="button"
                  onClick={onJumpToCast}
                  className="font-semibold text-white underline decoration-white/80 underline-offset-4 hover:text-white/80"
                >
                  {actor}
                </button>
                {index < arr.length - 1 && <span className="text-white">, </span>}
              </React.Fragment>
            ))}
          </div>

          {/* Translucent Glass Season Selector (clamp(240px, 22vw, 320px), 44px height, blur(16px), 10px radius) */}
          <div
            ref={dropdownRef}
            className="ott-hero-block-gap relative z-40 mt-3.5 w-full sm:w-[clamp(240px,22vw,320px)]"
          >
            <button
              type="button"
              onClick={() => setSeasonDropdownOpen((prev) => !prev)}
              aria-expanded={seasonDropdownOpen}
              aria-haspopup="listbox"
              className="flex h-[44px] w-full items-center justify-between rounded-[10px] border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.10)] px-3.5 text-left text-[15px] font-bold text-white backdrop-blur-[16px] transition-colors hover:bg-[rgba(255,255,255,0.15)] focus-visible:outline-2 focus-visible:outline-white"
            >
              <span className="flex items-center gap-2">
                {currentSeason.hasPrimeBag && (
                  <PrimeVectorIcon iconId="prime-gold-bag" size={16} />
                )}
                <span>Season {currentSeason.seasonNumber}</span>
              </span>
              <PrimeVectorIcon
                iconId="caret-down"
                size={19}
                className={`text-white transition-transform duration-150 ${
                  seasonDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {seasonDropdownOpen && (
                <motion.ul
                  role="listbox"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 right-0 z-50 mt-1.5 overflow-hidden rounded-[10px] border border-[rgba(255,255,255,0.12)] bg-[#141b24]/95 p-1.5 shadow-2xl backdrop-blur-[16px]"
                >
                  {SEASONS_DATA.map((season) => {
                    const active = season.seasonNumber === currentSeason.seasonNumber;
                    return (
                      <li key={season.seasonNumber} role="option" aria-selected={active}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSeason(season.seasonNumber);
                            setSeasonDropdownOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-[8px] px-3 py-2.5 text-[13.5px] transition-colors ${
                            active
                              ? 'bg-[#2a3441] font-bold text-white'
                              : 'text-[#d2dbe4] hover:bg-white/8 hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            {season.hasPrimeBag && (
                              <PrimeVectorIcon iconId="prime-gold-bag" size={15} />
                            )}
                            <span>Season {season.seasonNumber}</span>
                            {season.seasonNumber === 5 && (
                              <span className="rounded bg-[#2de08d]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#2de08d]">
                                NEW
                              </span>
                            )}
                          </span>
                          <span className="font-mono text-xs text-[#9aa5b1] tabular-nums">
                            {season.year} · {season.episodeCount} ep
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

