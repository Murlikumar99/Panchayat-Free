'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Image from 'next/image';
import { Play, Download, Check, Share2, MoreVertical, ExternalLink, Clock } from 'lucide-react';
import {
  DEFAULT_VIDEO_URL,
  DIRECTORS,
  PRODUCERS,
  CAST_NAMES,
  RELATED_TITLES,
  TRAILERS_DATA,
  SEASONS_DATA,
  SHOW_TITLE_LOGO,
  type SeasonData,
  type EpisodeItem,
  type RelatedTitle,
  type TrailerItem,
} from '@/lib/panchayat-data';
import { PrimeVectorIcon } from '@/components/PrimeVectorIcon';

export type DetailSectionTab = 'episodes' | 'related' | 'details';

interface ContentTabsSectionProps {
  currentSeason: SeasonData;
  searchQuery: string;
  watchedEpisodeIds: string[];
  downloadedEpisodeIds: string[];
  onToggleDownloadEpisode: (episodeId: string) => void;
  onPlayEpisode: (episode: EpisodeItem) => void;
  onPlayTrailerItem: (trailer: TrailerItem) => void;
  onSelectRelatedTitle: (title: RelatedTitle) => void;
  onShareEpisode: (episode: EpisodeItem) => void;
  onOpenFeedback: () => void;
  onOpenHelp: () => void;
  onOpenTerms: () => void;
}

const STICKY_TABS: Array<{ id: DetailSectionTab; label: string }> = [
  { id: 'episodes', label: 'Episodes' },
  { id: 'related', label: 'Related' },
  { id: 'details', label: 'Details' },
];

export function ContentTabsSection({
  currentSeason,
  searchQuery,
  watchedEpisodeIds,
  downloadedEpisodeIds,
  onToggleDownloadEpisode,
  onPlayEpisode,
  onPlayTrailerItem,
  onSelectRelatedTitle,
  onShareEpisode,
  onOpenFeedback,
  onOpenHelp,
  onOpenTerms,
}: ContentTabsSectionProps) {
  const [activeTab, setActiveTab] = useState<DetailSectionTab>('episodes');
  const [openMenuEpisodeId, setOpenMenuEpisodeId] = useState<string | null>(null);
  const [expandedEpisodeIds, setExpandedEpisodeIds] = useState<string[]>([]);
  const [savedProgressMap, setSavedProgressMap] = useState<Record<string, number>>({});

  // Expandable "More" states inside Details cards
  const [showFullSummary, setShowFullSummary] = useState(false);
  const [showFullAdvisory, setShowFullAdvisory] = useState(false);
  const [showFullSubtitles, setShowFullSubtitles] = useState(false);
  const [showAllProducers, setShowAllProducers] = useState(false);
  const [showAllCast, setShowAllCast] = useState(false);

  // Sync saved playback progress from localStorage for watch progress indicators
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem('panchayat_playback_progress_v1');
        const map = raw ? (JSON.parse(raw) as Record<string, number>) : {};
        setSavedProgressMap(map);
      } catch {
        setSavedProgressMap({});
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [watchedEpisodeIds]);

  // Scroll-spy for Episodes / Related / Details sticky tabs
  useEffect(() => {
    const sections: Array<{ id: DetailSectionTab; el: HTMLElement | null }> = [
      { id: 'episodes', el: document.getElementById('section-episodes') },
      { id: 'related', el: document.getElementById('section-related') },
      { id: 'details', el: document.getElementById('section-details') },
    ];

    const handleScroll = () => {
      const offset = 135;
      let current: DetailSectionTab = 'episodes';
      for (const item of sections) {
        if (item.el) {
          const top = item.el.getBoundingClientRect().top;
          if (top <= offset) {
            current = item.id;
          }
        }
      }
      setActiveTab(current);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const visibleEpisodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return currentSeason.episodes;
    return currentSeason.episodes.filter(
      (ep) =>
        ep.title.toLowerCase().includes(q) ||
        ep.synopsis.toLowerCase().includes(q) ||
        `${ep.number}`.includes(q)
    );
  }, [currentSeason.episodes, searchQuery]);

  const scrollToSection = (tabId: DetailSectionTab) => {
    setActiveTab(tabId);
    const el = document.getElementById(`section-${tabId}`);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 108;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const toggleEpisodeExpand = (id: string) => {
    setExpandedEpisodeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="w-full">
      {/* Compact Sticky Section Tabs Bar (46px height, docked below responsive navbar) */}
      <div className="sticky top-[var(--ott-nav-height)] z-20 border-y border-white/[0.08] bg-[#0b1017]/90 backdrop-blur-[16px]">
        <div className="mx-auto flex h-[46px] max-w-[1920px] items-center gap-6 px-4 sm:px-6 lg:px-[clamp(24px,3vw,64px)]">
          {STICKY_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => scrollToSection(tab.id)}
                className={`relative flex h-full items-center whitespace-nowrap text-[14.5px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[#1a98ff] ${
                  active ? 'text-white' : 'text-[#9aa5b1] hover:text-[#dce3ea]'
                }`}
              >
                {tab.label}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-t bg-white" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Continuous Scroll Content (Episodes -> Related -> Details -> Legal/Feedback/Support) */}
      <div className="mx-auto max-w-[1920px] px-4 sm:px-6 lg:px-[clamp(24px,3vw,64px)]">
        {/* === SECTION 1: EPISODES === */}
        <section id="section-episodes" className="pt-3.5 pb-7">
          <div className="flex items-center justify-between">
            <p className="text-[14px] font-medium text-[#9aa5b1] tabular-nums">
              {visibleEpisodes.length} episodes
            </p>
          </div>

          {visibleEpisodes.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-[#2c3642] bg-[#0b0f16] p-8 text-center">
              <p className="text-sm font-semibold text-white">
                No episodes match &ldquo;{searchQuery}&rdquo;
              </p>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-x-[clamp(16px,1.8vw,24px)] lg:gap-y-[clamp(16px,1.5vw,20px)]">
              {visibleEpisodes.map((ep) => {
                const isSeason5 = ep.season === 5;
                const isWatched = watchedEpisodeIds.includes(ep.id);
                const isDownloaded = downloadedEpisodeIds.includes(ep.id);
                const isExpanded = expandedEpisodeIds.includes(ep.id);
                const menuOpen = openMenuEpisodeId === ep.id;

                const savedVal = savedProgressMap[ep.id];
                const isCompleted = !isSeason5 && (savedVal === -1 || isWatched);
                const hasPartial = !isSeason5 && typeof savedVal === 'number' && savedVal > 5;
                const progressPct = isCompleted
                  ? 100
                  : hasPartial && ep.durationSeconds
                  ? Math.min(96, Math.max(6, (savedVal / ep.durationSeconds) * 100))
                  : 0;

                return (
                  <article
                    key={ep.id}
                    onClick={isSeason5 ? () => onPlayEpisode(ep) : undefined}
                    className={`group/card relative flex flex-col justify-between rounded-[12px] border border-white/[0.06] bg-white/[0.015] p-3 transition-colors duration-150 hover:border-white/[0.12] hover:bg-white/[0.045] ${
                      isSeason5 ? 'cursor-pointer' : ''
                    }`}
                  >
                    {/* Top Row: 16:9 Landscape Thumbnail + Episode Meta + 3-Dot Action Menu */}
                    <div className="flex items-start gap-3.5 sm:gap-4">
                      <button
                        type="button"
                        onClick={(e) => {
                          if (isSeason5) e.stopPropagation();
                          onPlayEpisode(ep);
                        }}
                        aria-label={`${isSeason5 ? 'Coming soon: ' : 'Play '}${ep.number}. ${ep.title}`}
                        className="group relative aspect-video w-[144px] shrink-0 overflow-hidden rounded-[8px] bg-[#141c26] focus-visible:outline-2 focus-visible:outline-[#1a98ff] sm:w-[172px] lg:w-[clamp(156px,13.5vw,204px)]"
                      >
                        <Image
                          src={ep.thumbnail}
                          alt={`${ep.number}. ${ep.title}`}
                          fill
                          sizes="(max-width: 640px) 144px, (max-width: 1024px) 172px, 204px"
                          referrerPolicy="no-referrer"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-black/15 transition-colors group-hover:bg-black/35" />

                        {/* Bottom-left Golden Prime Bag Badge or Play Button */}
                        {ep.hasPrimeBag ? (
                          <span className="absolute bottom-2 left-2 flex h-5 w-5 items-center justify-center rounded bg-black/65">
                            <PrimeVectorIcon iconId="prime-gold-bag" size={13} />
                          </span>
                        ) : (
                          <span className="absolute bottom-2 left-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white transition-transform group-hover:scale-110">
                            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" strokeWidth={2} />
                          </span>
                        )}

                        {/* Watch Progress Indicator Bar */}
                        {progressPct > 0 && (
                          <span className="absolute inset-x-0 bottom-0 h-[3px] bg-white/20">
                            <span
                              className="block h-full bg-[#1998F5] transition-all duration-300"
                              style={{ width: `${progressPct}%` }}
                            />
                          </span>
                        )}
                      </button>

                      {/* Episode Title + Badges + Duration + Release Date */}
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            if (isSeason5) e.stopPropagation();
                            onPlayEpisode(ep);
                          }}
                          className="break-words text-left font-display text-[15.5px] font-bold leading-snug text-white transition-colors hover:text-[#66b8ff] sm:text-[16.5px]"
                        >
                          {ep.number}. {ep.title}
                        </button>

                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12.5px] text-[#9aa5b1] tabular-nums">
                          <span className="rounded bg-[#2a333e] px-1.5 py-0.5 text-[10.5px] font-bold text-white">
                            {ep.rating}
                          </span>
                          <span
                            title="Closed Captions"
                            className="inline-flex h-[18px] items-center justify-center rounded bg-[#2a333e] px-1 text-[#d6dee6]"
                          >
                            <PrimeVectorIcon iconId="subtitles-box" size={13} />
                          </span>
                          <span>{ep.duration}</span>
                          {isSeason5 ? (
                            <span className="rounded bg-[#2de08d]/15 px-1.5 py-0.5 text-[10.5px] font-bold text-[#2de08d]">
                              Coming Soon
                            </span>
                          ) : (
                            ep.fileSize && (
                              <span className="text-[11.5px] text-[#9aa5b1]">
                                · {ep.fileSize}
                              </span>
                            )
                          )}
                          {isDownloaded && !isSeason5 && (
                            <span className="text-[11.5px] font-semibold text-[#2de08d]">
                              · Saved
                            </span>
                          )}
                          {isCompleted && (
                            <span className="text-[11.5px] font-semibold text-[#1998F5]">
                              · Watched
                            </span>
                          )}
                          {!isCompleted && hasPartial && (
                            <span className="text-[11.5px] font-medium text-[#1998F5]">
                              · In progress
                            </span>
                          )}
                        </div>

                        <p className="mt-1 text-[12px] text-[#9aa5b1]">
                          {ep.releaseDate}
                        </p>
                      </div>

                      {/* Right Download Icon + 3-Dot More Options Trigger */}
                      <div
                        className="relative flex shrink-0 items-center gap-0.5 sm:gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isSeason5 ? (
                          <button
                            type="button"
                            onClick={() => onToggleDownloadEpisode(ep.id)}
                            aria-label={`Download ${ep.number}. ${ep.title} (Coming Soon)`}
                            title="Coming Soon - Releases Dec 3, 2026"
                            className="flex h-9 w-9 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#1a98ff]"
                          >
                            <Download className="h-[19px] w-[19px]" strokeWidth={2} />
                          </button>
                        ) : (
                          <a
                            href={ep.downloadUrl ?? ep.videoUrl ?? DEFAULT_VIDEO_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            download
                            onClick={() => {
                              if (!isDownloaded) {
                                onToggleDownloadEpisode(ep.id);
                              }
                            }}
                            aria-label={`Download ${ep.number}. ${ep.title}`}
                            title={
                              ep.fileSize
                                ? `Download 1080p (${ep.fileSize})`
                                : 'Download 1080p'
                            }
                            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#1a98ff] ${
                              isDownloaded ? 'text-[#2de08d]' : 'text-white'
                            }`}
                          >
                            <Download className="h-[19px] w-[19px]" strokeWidth={2} />
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuEpisodeId((prev) => (prev === ep.id ? null : ep.id))
                          }
                          aria-label={`Episode ${ep.number} options`}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#1a98ff]"
                        >
                          <MoreVertical className="h-[19px] w-[19px]" strokeWidth={2} />
                        </button>

                        {menuOpen && (
                          <div className="absolute right-0 top-9 z-30 w-52 rounded-xl border border-white/12 bg-[#161f2a] p-1.5 shadow-2xl">
                            {isSeason5 ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuEpisodeId(null);
                                    onPlayEpisode(ep);
                                  }}
                                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#2de08d] hover:bg-white/10"
                                >
                                  <Clock className="h-3.5 w-3.5" strokeWidth={2} />
                                  <span>Coming Soon (Dec 3)</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuEpisodeId(null);
                                    onPlayTrailerItem(TRAILERS_DATA[0]);
                                  }}
                                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-white hover:bg-white/10"
                                >
                                  <Play className="h-3.5 w-3.5 text-[#1a98ff]" strokeWidth={2} />
                                  <span>Watch Season 5 Trailer</span>
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuEpisodeId(null);
                                    onPlayEpisode(ep);
                                  }}
                                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-white hover:bg-white/10"
                                >
                                  <Play className="h-3.5 w-3.5" strokeWidth={2} />
                                  <span>Watch episode</span>
                                </button>
                                <a
                                  href={`/watch?season=${ep.season}&ep=${ep.number}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => setOpenMenuEpisodeId(null)}
                                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-white hover:bg-white/10"
                                >
                                  <ExternalLink className="h-3.5 w-3.5 text-[#1a98ff]" strokeWidth={2} />
                                  <span>Open player in new tab</span>
                                </a>
                                <a
                                  href={ep.downloadUrl ?? ep.videoUrl ?? DEFAULT_VIDEO_URL}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  download
                                  onClick={() => setOpenMenuEpisodeId(null)}
                                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-white hover:bg-white/10"
                                >
                                  <Download className="h-3.5 w-3.5 text-[#2de08d]" strokeWidth={2} />
                                  <span>
                                    {ep.fileSize
                                      ? `Download 1080p (${ep.fileSize})`
                                      : 'Download 1080p'}
                                  </span>
                                </a>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuEpisodeId(null);
                                    onToggleDownloadEpisode(ep.id);
                                  }}
                                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-white hover:bg-white/10"
                                >
                                  {isDownloaded ? (
                                    <Check className="h-3.5 w-3.5 text-[#2de08d]" strokeWidth={2} />
                                  ) : (
                                    <Download className="h-3.5 w-3.5" strokeWidth={2} />
                                  )}
                                  <span>{isDownloaded ? 'Remove offline save' : 'Save for offline'}</span>
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuEpisodeId(null);
                                onShareEpisode(ep);
                              }}
                              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-white hover:bg-white/10"
                            >
                              <Share2 className="h-3.5 w-3.5" strokeWidth={2} />
                              <span>Share episode</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Episode Description Below Thumbnail Row */}
                    <button
                      type="button"
                      onClick={(e) => {
                        if (isSeason5) {
                          e.stopPropagation();
                          onPlayEpisode(ep);
                        } else {
                          toggleEpisodeExpand(ep.id);
                        }
                      }}
                      className="mt-2 block w-full text-left"
                    >
                      <p
                        className={`text-[13.5px] leading-snug text-[#b4bec8] ${
                          isExpanded ? '' : 'line-clamp-2'
                        }`}
                      >
                        {ep.synopsis}
                      </p>
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* === SECTION 2: RELATED - Customers also watched & Trailers === */}
        <section id="section-related" className="border-t border-white/8 py-8 space-y-9">
          {/* Customers also watched Carousel */}
          <div>
            <h2 className="font-display text-[20px] font-bold text-white">
              Customers also watched
            </h2>

            <div className="mt-4 flex gap-3.5 overflow-x-auto pb-2 snap-x snap-mandatory lg:grid lg:grid-cols-4 lg:overflow-visible">
              {RELATED_TITLES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectRelatedTitle(item)}
                  className="group relative aspect-video w-[250px] shrink-0 snap-start overflow-hidden rounded-xl bg-[#111822] text-left focus-visible:outline-2 focus-visible:outline-[#1a98ff] sm:w-[280px] lg:w-full"
                >
                  <Image
                    src={item.thumbnail}
                    alt={item.title}
                    fill
                    sizes="(max-width: 1024px) 280px, 25vw"
                    referrerPolicy="no-referrer"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/20"
                  />
                  {item.badge && (
                    <span className="absolute right-2.5 top-2.5 rounded bg-white px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-[#00050d]">
                      {item.badge}
                    </span>
                  )}
                  <div className="absolute inset-x-3 bottom-3">
                    <p className="font-display text-sm font-bold leading-snug text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#c8d2dc] tabular-nums">
                      {item.year} · {item.rating}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Trailers Section */}
          <div>
            <h2 className="font-display text-[20px] font-bold text-white">Trailers</h2>

            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {TRAILERS_DATA.map((trailer) => (
                <div key={trailer.id} className="group">
                  <button
                    type="button"
                    onClick={() => onPlayTrailerItem(trailer)}
                    className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#111822] focus-visible:outline-2 focus-visible:outline-[#1a98ff]"
                  >
                    <Image
                      src={trailer.thumbnail}
                      alt={trailer.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      referrerPolicy="no-referrer"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/20 transition-colors group-hover:bg-black/35" />
                    <span className="absolute bottom-3 left-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white">
                      <Play className="ml-0.5 h-4 w-4 fill-current" strokeWidth={2} />
                    </span>
                  </button>

                  <p className="mt-2.5 text-[15px] font-bold text-white">
                    {trailer.title}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2 text-[13px] text-[#9aa5b1] tabular-nums">
                    <span className="rounded bg-[#2a333e] px-1.5 py-0.5 text-[11px] font-bold text-white">
                      {trailer.ageRating}
                    </span>
                    <span className="inline-flex h-[20px] items-center justify-center rounded bg-[#2a333e] px-1 text-[#d6dee6]">
                      <PrimeVectorIcon iconId="subtitles-box" size={14} />
                    </span>
                    <span>{trailer.duration}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* All Seasons Official Banners & Logos (Seasons 1–5) */}
          <div>
            <h2 className="font-display text-[20px] font-bold text-white">
              Official Season Banners &amp; Logos (Seasons 1–5)
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {SEASONS_DATA.map((season) => (
                <div
                  key={season.seasonNumber}
                  className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0b1017]"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-[#111822]">
                    <Image
                      src={season.coverBanner}
                      alt={`Panchayat Season ${season.seasonNumber} Banner`}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 20vw"
                      referrerPolicy="no-referrer"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent"
                    />
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                      <div className="relative h-7 w-24 shrink-0">
                        <Image
                          src={season.titleLogo ?? SHOW_TITLE_LOGO}
                          alt="Panchayat Logo"
                          fill
                          sizes="96px"
                          referrerPolicy="no-referrer"
                          className="object-contain object-left"
                        />
                      </div>
                      <span className="rounded bg-black/75 px-1.5 py-0.5 font-mono text-[11px] font-bold text-white tabular-nums">
                        S{season.seasonNumber} · {season.year}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-3">
                    <div>
                      <p className="font-display text-sm font-bold text-white">
                        Panchayat - Season {season.seasonNumber}
                      </p>
                      <p className="mt-0.5 text-xs text-[#9aa5b1] tabular-nums">
                        {season.episodeCount} episodes · {season.ageRating}
                      </p>
                    </div>

                    <a
                      href={season.primeVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#79b8f3] hover:text-white"
                    >
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                      <span className="truncate">Prime Video S{season.seasonNumber}</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* === SECTION 3: DETAILS - 5 Stacked Bordered Cards === */}
        <section id="section-details" className="py-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Card 1: Panchayat Summary */}
            <div className="rounded-2xl border border-[#2c3642] bg-[#080c13] p-5">
              <h2 className="font-display text-[21px] font-bold text-white">Panchayat</h2>

              <div className="mt-2 flex flex-wrap items-center gap-2 text-[14px]">
                {currentSeason.genres.map((genre, idx) => (
                  <React.Fragment key={genre}>
                    {idx > 0 && <span className="text-[#9aa5b1]">•</span>}
                    <span className="font-bold text-white underline decoration-white/80 underline-offset-4">
                      {genre}
                    </span>
                  </React.Fragment>
                ))}
                {currentSeason.moodTag && (
                  <>
                    <span className="text-[#9aa5b1]">•</span>
                    <span className="font-medium text-[#9aa5b1]">
                      {currentSeason.moodTag}
                    </span>
                  </>
                )}
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[14px] text-[#9aa5b1] tabular-nums">
                <span>IMDb {currentSeason.imdbRating}</span>
                <span>{currentSeason.year}</span>
                <span>5 seasons</span>
                <span className="rounded bg-[#2a333e] px-1.5 py-0.5 text-[11px] font-bold text-white">
                  UHD
                </span>
              </div>

              <p
                className={`mt-3.5 text-[15px] leading-relaxed text-[#b4bec8] ${
                  showFullSummary ? '' : 'line-clamp-3'
                }`}
              >
                {currentSeason.synopsis}
              </p>
              <button
                type="button"
                onClick={() => setShowFullSummary((prev) => !prev)}
                className="mt-2 text-[15px] font-medium text-[#9aa5b1] underline underline-offset-4 hover:text-white"
              >
                {showFullSummary ? 'Less' : 'More'}
              </button>

              <div className="mt-3.5 border-t border-white/8 pt-3">
                <a
                  href={currentSeason.primeVideoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#79b8f3] hover:text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span className="truncate">
                    Official Prime Video Season {currentSeason.seasonNumber} Page
                  </span>
                </a>
              </div>
            </div>

            {/* Card 2: Content advisory */}
            <div className="rounded-2xl border border-[#2c3642] bg-[#080c13] p-5">
              <h2 className="font-display text-[21px] font-bold text-white">
                Content advisory
              </h2>
              <div className="mt-3">
                <span className="rounded bg-[#2a333e] px-2 py-0.5 text-[12px] font-bold text-white">
                  {currentSeason.ageRating}
                </span>
              </div>
              <p
                className={`mt-3.5 text-[15px] leading-relaxed text-[#b4bec8] ${
                  showFullAdvisory ? '' : 'line-clamp-3'
                }`}
              >
                {currentSeason.contentAdvisory}
              </p>
              <button
                type="button"
                onClick={() => setShowFullAdvisory((prev) => !prev)}
                className="mt-2 text-[15px] font-medium text-[#9aa5b1] underline underline-offset-4 hover:text-white"
              >
                {showFullAdvisory ? 'Less' : 'More'}
              </button>
            </div>

            {/* Card 3: Audio languages */}
            <div className="rounded-2xl border border-[#2c3642] bg-[#080c13] p-5">
              <h2 className="font-display text-[21px] font-bold text-white">
                Audio languages
              </h2>
              <div className="mt-3 flex items-center gap-2">
                <span className="inline-flex h-[22px] items-center rounded bg-[#2a333e] px-2 font-mono text-[11px] font-bold text-white">
                  5.1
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
              </div>
              <p className="mt-3.5 text-[15px] leading-relaxed text-[#b4bec8]">
                {currentSeason.audioLanguages}
              </p>
            </div>

            {/* Card 4: Subtitles */}
            <div className="rounded-2xl border border-[#2c3642] bg-[#080c13] p-5">
              <h2 className="font-display text-[21px] font-bold text-white">
                Subtitles
              </h2>
              <div className="mt-3">
                <span className="inline-flex h-[22px] items-center justify-center rounded bg-[#2a333e] px-1.5 text-white">
                  <PrimeVectorIcon iconId="subtitles-box" size={15} />
                </span>
              </div>
              <p className="mt-3.5 text-[15px] leading-relaxed text-[#b4bec8]">
                {showFullSubtitles
                  ? currentSeason.subtitlesFull
                  : currentSeason.subtitlesShort}
              </p>
              <button
                type="button"
                onClick={() => setShowFullSubtitles((prev) => !prev)}
                className="mt-2 text-[15px] font-medium text-[#9aa5b1] underline underline-offset-4 hover:text-white"
              >
                {showFullSubtitles ? 'Less' : 'More'}
              </button>
            </div>

            {/* Card 5: Creators and Cast */}
            <div
              id="details-cast"
              className="rounded-2xl border border-[#2c3642] bg-[#080c13] p-5 lg:col-span-2"
            >
              <h2 className="font-display text-[21px] font-bold text-white">
                Creators and Cast
              </h2>

              <dl className="mt-5 grid grid-cols-[105px_1fr] gap-x-4 gap-y-5 text-[15px] sm:grid-cols-[140px_1fr]">
                <dt className="font-bold text-white">Directors</dt>
                <dd className="leading-relaxed text-white">
                  {DIRECTORS.map((name, idx) => (
                    <React.Fragment key={name}>
                      <span className="underline decoration-white/80 underline-offset-4">
                        {name}
                      </span>
                      {idx < DIRECTORS.length - 1 && ', '}
                    </React.Fragment>
                  ))}
                </dd>

                <dt className="font-bold text-white">Producers</dt>
                <dd className="leading-relaxed text-white">
                  <div>
                    {(showAllProducers ? PRODUCERS : PRODUCERS.slice(0, 4)).map(
                      (name, idx, arr) => (
                        <React.Fragment key={name}>
                          <span className="underline decoration-white/80 underline-offset-4">
                            {name}
                          </span>
                          {idx < arr.length - 1 && ', '}
                        </React.Fragment>
                      )
                    )}
                    {!showAllProducers && '...'}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAllProducers((prev) => !prev)}
                    className="mt-1 text-sm text-[#9aa5b1] underline underline-offset-4 hover:text-white"
                  >
                    {showAllProducers ? 'Less' : 'More'}
                  </button>
                </dd>

                <dt className="font-bold text-white">Cast</dt>
                <dd className="leading-relaxed text-white">
                  <div>
                    {(showAllCast ? CAST_NAMES : CAST_NAMES.slice(0, 5)).map(
                      (name, idx, arr) => (
                        <React.Fragment key={name}>
                          <span className="underline decoration-white/80 underline-offset-4">
                            {name}
                          </span>
                          {idx < arr.length - 1 && ', '}
                        </React.Fragment>
                      )
                    )}
                    {!showAllCast && '...'}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAllCast((prev) => !prev)}
                    className="mt-1 text-sm text-[#9aa5b1] underline underline-offset-4 hover:text-white"
                  >
                    {showAllCast ? 'Less' : 'More'}
                  </button>
                </dd>

                <dt className="font-bold text-white">Studio</dt>
                <dd className="text-[#9aa5b1]">The Viral Fever</dd>
              </dl>
            </div>
          </div>

          {/* Legal Terms, Feedback & Support Section */}
          <div className="mt-6 space-y-6">
            <div className="border-b border-[#2a333e] pb-4 text-[15px] text-[#b4bec8]">
              By clicking play, you agree to our{' '}
              <button
                type="button"
                onClick={onOpenTerms}
                className="font-medium text-white underline underline-offset-4 hover:text-[#66b8ff]"
              >
                Terms of Use
              </button>
              .
            </div>

            <div className="max-w-md space-y-3 pt-1">
              <h3 className="font-display text-[18px] font-bold text-white">Feedback</h3>
              <button
                type="button"
                onClick={onOpenFeedback}
                className="flex h-[52px] w-full items-center justify-center rounded-xl bg-[#2a323c] px-5 text-[15px] font-bold text-white transition-colors hover:bg-[#353f4b] focus-visible:outline-2 focus-visible:outline-[#1a98ff]"
              >
                Send us feedback
              </button>
            </div>

            <div className="space-y-2 pt-2">
              <h3 className="font-display text-[18px] font-bold text-white">Support</h3>
              <button
                type="button"
                onClick={onOpenHelp}
                className="text-[15px] font-bold text-white underline decoration-white/80 underline-offset-4 hover:text-[#66b8ff]"
              >
                Get Help
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
