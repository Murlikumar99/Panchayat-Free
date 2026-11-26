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
      className={`relative w-full bg-[#00050d] ${
        seasonDropdownOpen ? 'z-30' : 'z-10'
      }`}
    >
      {/* Desktop Full-Bleed Background Artwork */}
      <div className="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block">
        <Image
          src={currentSeason.heroBanner ?? SHOW_HERO_IMAGE}
          alt={`Panchayat Season ${currentSeason.seasonNumber} — Hero Banner`}
          fill
          priority
          sizes="100vw"
          referrerPolicy="no-referrer"
          className="object-cover object-[70%_center] transition-all duration-500"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#00050d] via-[#00050d]/88 to-[#00050d]/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#00050d] via-transparent to-[#00050d]/35"
        />
      </div>

      {/* Mobile & Tablet Edge-to-Edge Top Poster Artwork (Exact Screenshot 3 Layout) */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0b131d] lg:hidden">
        <Image
          src={currentSeason.heroBanner ?? SHOW_HERO_IMAGE}
          alt={`Panchayat Season ${currentSeason.seasonNumber}`}
          fill
          priority
          sizes="100vw"
          referrerPolicy="no-referrer"
          className="object-cover object-center transition-all duration-500"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#00050d] via-[#00050d]/60 to-transparent"
        />
      </div>

      {/* Main Detail Content Container */}
      <div className="relative mx-auto max-w-[1400px] px-4 pb-6 pt-2 sm:px-6 lg:px-10 lg:pb-12 lg:pt-14">
        <div className="max-w-xl lg:max-w-2xl">
          {/* Official Extracted Prime Video Panchayat Title Logo Lockup + Accessible Heading */}
          <div className="flex flex-col items-start">
            <div className="relative h-[58px] w-[220px] sm:h-[72px] sm:w-[275px] lg:h-[88px] lg:w-[340px]">
              <Image
                src={currentSeason.titleLogo ?? SHOW_TITLE_LOGO}
                alt="Panchayat"
                fill
                priority
                sizes="(max-width: 640px) 220px, (max-width: 1024px) 275px, 340px"
                referrerPolicy="no-referrer"
                className="object-contain object-left"
              />
            </div>
            <h1 className="sr-only">
              Panchayat — Season {currentSeason.seasonNumber}
            </h1>
          </div>

          {/* Primary Action + 4-Button Utility Bar */}
          <div className="mt-4 lg:mt-6 lg:flex lg:flex-wrap lg:items-center lg:gap-4">
            {/* Solid White Full-Width CTA (Exact Screenshot 3 "Watch trailer" CTA) */}
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="flex h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-white px-7 text-[16px] font-bold text-[#00050d] transition-colors hover:bg-[#e8eff7] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a98ff] lg:w-auto lg:min-w-[230px]"
            >
              {currentSeason.isTrailerOnlyCta ? (
                <PrimeVectorIcon iconId="trailer-reel" size={22} color="#00050d" />
              ) : (
                <Play className="h-5 w-5 fill-current" strokeWidth={2} />
              )}
              <span>{currentSeason.primaryCtaLabel}</span>
            </button>

            {/* 4-Column Icon Action Row (Watchlist, Like, Not for me, Share) */}
            <div className="mt-5 grid grid-cols-4 gap-2 lg:mt-0 lg:flex lg:items-center lg:gap-5">
              <button
                type="button"
                onClick={onToggleWatchlist}
                className="flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-white transition-colors hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-[#1a98ff]"
              >
                {inWatchlist ? (
                  <Check className="h-6 w-6 text-[#2de08d]" strokeWidth={2.2} />
                ) : (
                  <Plus className="h-6 w-6" strokeWidth={2} />
                )}
                <span className="whitespace-nowrap text-[13px] font-medium text-[#e4eaf0]">
                  Watchlist
                </span>
              </button>

              <button
                type="button"
                onClick={() => onToggleReaction('like')}
                className="flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-white transition-colors hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-[#1a98ff]"
              >
                <ThumbsUp
                  className={`h-6 w-6 ${
                    reaction === 'like' ? 'text-[#1a98ff]' : 'text-white'
                  }`}
                  strokeWidth={2}
                />
                <span className="whitespace-nowrap text-[13px] font-medium text-[#e4eaf0]">
                  Like
                </span>
              </button>

              <button
                type="button"
                onClick={() => onToggleReaction('dislike')}
                className="flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-white transition-colors hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-[#1a98ff]"
              >
                <ThumbsDown
                  className={`h-6 w-6 ${
                    reaction === 'dislike' ? 'text-[#1a98ff]' : 'text-white'
                  }`}
                  strokeWidth={2}
                />
                <span className="whitespace-nowrap text-[13px] font-medium text-[#e4eaf0]">
                  Not for me
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenShare}
                className="flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-white transition-colors hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-[#1a98ff]"
              >
                <Share2 className="h-6 w-6" strokeWidth={2} />
                <span className="whitespace-nowrap text-[13px] font-medium text-[#e4eaf0]">
                  Share
                </span>
              </button>
            </div>
          </div>

          {/* Status Banner Row: COMING SOON + Megaphone (Season 5) / TRENDING + Chart (Season 4) */}
          <div className="mt-5 flex items-center gap-2.5">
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
                size={20}
                className="shrink-0"
              />
            ) : (
              <PrimeVectorIcon
                iconId="trending-up-circle"
                size={20}
                className="shrink-0"
              />
            )}
            <span className="text-[15px] font-bold leading-snug text-[#2de08d]">
              {currentSeason.statusText}
            </span>
          </div>

          {/* Year, Seasons, IMDb & Underlined Genres Line */}
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-[#9aa5b1] tabular-nums">
            {!isComingSoon && (
              <span className="font-semibold text-[#b3bec9]">
                IMDb {currentSeason.imdbRating}
              </span>
            )}
            <span>{currentSeason.year}</span>
            <span>5 seasons</span>
            <div className="flex items-center gap-2">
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
          </div>

          {/* Synopsis with Tap-to-Expand */}
          <div className="mt-3.5">
            <p
              className={`text-[15px] font-semibold leading-[1.45] text-white sm:text-[16px] ${
                synopsisExpanded ? '' : 'line-clamp-3'
              }`}
            >
              {currentSeason.synopsis}
            </p>
            <button
              type="button"
              onClick={() => setSynopsisExpanded((prev) => !prev)}
              className="mt-1 text-sm font-medium text-[#9aa5b1] underline underline-offset-4 hover:text-white"
            >
              {synopsisExpanded ? 'Less' : 'More'}
            </button>
          </div>

          {/* Cast Preview Line */}
          <div className="mt-3.5 text-[14px] leading-relaxed">
            <span className="mr-1.5 text-[#9aa5b1]">Cast:</span>
            {['Jitendra Kumar', 'Neena Gupta', 'Raghubir Yadav'].map((actor, index, arr) => (
              <React.Fragment key={actor}>
                <button
                  type="button"
                  onClick={onJumpToCast}
                  className="font-semibold text-white underline decoration-white/80 underline-offset-4 hover:text-[#66b8ff]"
                >
                  {actor}
                </button>
                {index < arr.length - 1 && <span className="text-white">, </span>}
              </React.Fragment>
            ))}
          </div>

          {/* Age Rating & Media Accessibility Row (U/A 13+ / U/A 16+, CC, AD)))) */}
          <div className="mt-3 flex items-center gap-2">
            <span className="rounded bg-[#2a333e] px-2 py-0.5 text-[12px] font-bold text-white">
              {currentSeason.ageRating}
            </span>
            <span
              title="Subtitles available"
              className="inline-flex h-[22px] items-center justify-center rounded bg-[#2a333e] px-1.5 text-white"
            >
              <PrimeVectorIcon iconId="subtitles-box" size={15} />
            </span>
            <span
              title="Audio Descriptions"
              className="inline-flex h-[22px] items-center justify-center rounded bg-[#2a333e] px-1.5 text-white"
            >
              <PrimeVectorIcon
                iconId="audio-description"
                size={26}
                className="h-[11px] w-[26px] text-white"
              />
            </span>
            <span className="rounded bg-[#2a333e] px-1.5 py-0.5 font-mono text-[11px] font-bold text-white">
              UHD
            </span>
          </div>

          {/* Full-Width Season Selector Box (Exact Screenshot 3 & 4 Control) */}
          <div ref={dropdownRef} className="relative z-30 mt-6 lg:max-w-sm">
            <button
              type="button"
              onClick={() => setSeasonDropdownOpen((prev) => !prev)}
              aria-expanded={seasonDropdownOpen}
              aria-haspopup="listbox"
              className="flex h-[54px] w-full items-center justify-between rounded-xl bg-[#242c35] px-4 text-left text-[17px] font-bold text-white transition-colors hover:bg-[#2d3642] focus-visible:outline-2 focus-visible:outline-[#1a98ff]"
            >
              <span className="flex items-center gap-2.5">
                {currentSeason.hasPrimeBag && (
                  <PrimeVectorIcon iconId="prime-gold-bag" size={18} />
                )}
                <span>Season {currentSeason.seasonNumber}</span>
              </span>
              <PrimeVectorIcon
                iconId="caret-down"
                size={22}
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
                  className="absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-xl border border-white/14 bg-[#171f29] p-1.5 shadow-2xl"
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
                          className={`flex w-full items-center justify-between rounded-lg px-3.5 py-3 text-sm transition-colors ${
                            active
                              ? 'bg-[#2a3441] font-bold text-white'
                              : 'text-[#d2dbe4] hover:bg-white/8 hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            {season.hasPrimeBag && (
                              <PrimeVectorIcon iconId="prime-gold-bag" size={16} />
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
