'use client';

import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Copy,
  Check,
  Clock,
  Smartphone,
  ShieldCheck,
  ChevronUp,
} from 'lucide-react';
import {
  SEASONS_DATA,
  TRAILERS_DATA,
  SEASON_5_TRAILER_URL,
  type EpisodeItem,
  type RelatedTitle,
  type TrailerItem,
} from '@/lib/panchayat-data';
import { NavigationBar } from '@/components/NavigationBar';
import { HeroDetailSection } from '@/components/HeroDetailSection';
import { ContentTabsSection } from '@/components/ContentTabsSection';
import { PlaybackModal } from '@/components/PlaybackModal';
import { SvgIconStudio } from '@/components/SvgIconStudio';
import { PrimeVectorIcon } from '@/components/PrimeVectorIcon';

export function PrimeDetailApp() {
  const [activeNav, setActiveNav] = useState('tv');
  const [selectedSeasonNumber, setSelectedSeasonNumber] = useState(5);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProfile, setActiveProfile] = useState('Viewer');

  const [inWatchlist, setInWatchlist] = useState(false);
  const [reaction, setReaction] = useState<'like' | 'dislike' | null>(null);
  const [watchedEpisodeIds, setWatchedEpisodeIds] = useState<string[]>([]);
  const [downloadedEpisodeIds, setDownloadedEpisodeIds] = useState<string[]>([]);

  const [playingEpisode, setPlayingEpisode] = useState<EpisodeItem | null>(null);
  const [playingTrailerItem, setPlayingTrailerItem] = useState<TrailerItem | null>(null);

  const [shareOpen, setShareOpen] = useState(false);
  const [shareLabel, setShareLabel] = useState('Panchayat - Season 5');
  const [shareCopied, setShareCopied] = useState(false);
  const [infoModal, setInfoModal] = useState<'prime' | 'app' | 'help' | 'terms' | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [iconStudioOpen, setIconStudioOpen] = useState(false);
  const [previewRelated, setPreviewRelated] = useState<RelatedTitle | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [toast, setToast] = useState<{
    id: number;
    message: string;
    variant: 'default' | 'coming-soon';
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const currentSeason =
    SEASONS_DATA.find((s) => s.seasonNumber === selectedSeasonNumber) ??
    SEASONS_DATA[0];

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 360);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (
    message: string,
    variant: 'default' | 'coming-soon' = 'default'
  ) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    const id = Date.now();
    setToast({ id, message, variant });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, variant === 'coming-soon' ? 3000 : 2400);
  };

  const handlePlayEpisode = (episode: EpisodeItem) => {
    if (episode.season === 5) {
      showToast('Coming Soon - Season 5 releases December 3, 2026', 'coming-soon');
      return;
    }
    setPlayingTrailerItem(null);
    setPlayingEpisode(episode);
    setWatchedEpisodeIds((prev) =>
      prev.includes(episode.id) ? prev : [...prev, episode.id]
    );
  };

  const handlePlayTrailer = () => {
    setPlayingEpisode(null);
    setPlayingTrailerItem(TRAILERS_DATA[0]);
  };

  const handlePlayTrailerItem = (trailer: TrailerItem) => {
    setPlayingEpisode(null);
    setPlayingTrailerItem(trailer);
  };

  const handleToggleWatchlist = () => {
    setInWatchlist((prev) => {
      const next = !prev;
      showToast(
        next
          ? 'Added Panchayat to your Watchlist'
          : 'Removed Panchayat from your Watchlist'
      );
      return next;
    });
  };

  const handleToggleReaction = (value: 'like' | 'dislike') => {
    setReaction((prev) => {
      const next = prev === value ? null : value;
      if (next === 'like') showToast('Saved - we will recommend similar titles');
      if (next === 'dislike') showToast('Noted - we will tune your recommendations');
      return next;
    });
  };

  const handleToggleDownload = (episodeId: string) => {
    if (episodeId.startsWith('s5-')) {
      showToast('Coming Soon - Season 5 releases December 3, 2026', 'coming-soon');
      return;
    }
    setDownloadedEpisodeIds((prev) => {
      const exists = prev.includes(episodeId);
      showToast(exists ? 'Removed offline download' : 'Episode queued for download');
      return exists ? prev.filter((id) => id !== episodeId) : [...prev, episodeId];
    });
  };

  const handleJumpToCast = () => {
    const el = document.getElementById('details-cast');
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 120;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const handleCopyShareUrl = async () => {
    const shareUrl = currentSeason.primeVideoUrl;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 1800);
    } catch {
      setShareCopied(false);
    }
  };

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;
    setFeedbackText('');
    setFeedbackOpen(false);
    showToast('Thank you for your feedback');
  };

  return (
    <div className="min-h-screen bg-[#00050d] text-[#f2f5f9]">
      <NavigationBar
        activeNav={activeNav}
        onSelectNav={(nav) => {
          setActiveNav(nav);
          showToast(`Browsing ${nav === 'tv' ? 'TV shows' : nav}`);
        }}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        watchlistCount={inWatchlist ? 1 : 0}
        activeProfile={activeProfile}
        onProfileChange={(profile) => {
          setActiveProfile(profile);
          showToast(`Switched profile to ${profile}`);
        }}
        onOpenJoinPrime={() => setInfoModal('prime')}
        onOpenAppModal={() => setInfoModal('app')}
        onOpenIconStudio={() => setIconStudioOpen(true)}
      />

      <main>
        <HeroDetailSection
          currentSeason={currentSeason}
          onSelectSeason={(seasonNum) => setSelectedSeasonNumber(seasonNum)}
          inWatchlist={inWatchlist}
          onToggleWatchlist={handleToggleWatchlist}
          reaction={reaction}
          onToggleReaction={handleToggleReaction}
          onPlayEpisode={handlePlayEpisode}
          onPlayTrailer={handlePlayTrailer}
          onOpenShare={() => {
            setShareLabel(`Panchayat - Season ${currentSeason.seasonNumber}`);
            setShareOpen(true);
          }}
          onJumpToCast={handleJumpToCast}
        />

        <ContentTabsSection
          currentSeason={currentSeason}
          searchQuery={searchQuery}
          watchedEpisodeIds={watchedEpisodeIds}
          downloadedEpisodeIds={downloadedEpisodeIds}
          onToggleDownloadEpisode={handleToggleDownload}
          onPlayEpisode={handlePlayEpisode}
          onPlayTrailerItem={handlePlayTrailerItem}
          onSelectRelatedTitle={setPreviewRelated}
          onShareEpisode={(ep) => {
            setShareLabel(`Panchayat S${ep.season} E${ep.number}: ${ep.title}`);
            setShareOpen(true);
          }}
          onOpenFeedback={() => setFeedbackOpen(true)}
          onOpenHelp={() => setInfoModal('help')}
          onOpenTerms={() => setInfoModal('terms')}
        />
      </main>

      {/* Centered Prime Video Footer */}
      <footer className="mt-10 px-4 pb-12 pt-6 text-center">
        <div className="mx-auto flex max-w-xl flex-col items-center">
          <div className="flex flex-col items-center">
            <span className="font-display text-[21px] font-bold leading-none tracking-tight text-white">
              prime video
            </span>
            <PrimeVectorIcon
              iconId="prime-smile-arc"
              size={60}
              color="#ffffff"
              className="mt-1 h-[16px] w-[60px]"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[14px] text-[#79b8f3]">
            <button
              type="button"
              onClick={() => setInfoModal('terms')}
              className="hover:underline"
            >
              Terms and Privacy Notice
            </button>
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="hover:underline"
            >
              Send us feedback
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('help')}
              className="hover:underline"
            >
              Help
            </button>
          </div>

          <p className="mt-3 text-[13px] text-[#8c9baa]">
            © 1996-2026, Amazon.com, Inc. or its affiliates
          </p>
        </div>
      </footer>

      {/* Floating Scroll-to-Top Circular Button */}
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.16 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Back to top"
            className="fixed bottom-6 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#363e48]/95 text-white shadow-xl ring-1 ring-white/15 backdrop-blur-sm transition-colors hover:bg-[#46505c] focus-visible:outline-2 focus-visible:outline-[#1a98ff]"
          >
            <ChevronUp className="h-5 w-5" strokeWidth={2.3} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Video Player / Trailer Modal */}
      <AnimatePresence>
        {(playingEpisode || playingTrailerItem) && (
          <PlaybackModal
            key={
              playingTrailerItem
                ? `trailer-${playingTrailerItem.id}`
                : `ep-${playingEpisode?.id ?? 'default'}`
            }
            episode={playingEpisode}
            isTrailer={Boolean(playingTrailerItem)}
            trailerTitle={playingTrailerItem?.title}
            initialUrl={
              playingTrailerItem
                ? (playingTrailerItem.videoUrl ?? SEASON_5_TRAILER_URL)
                : undefined
            }
            onSelectEpisode={handlePlayEpisode}
            onClose={() => {
              setPlayingEpisode(null);
              setPlayingTrailerItem(null);
            }}
          />
        )}
      </AnimatePresence>

      {/* Full-Screen Interactive SVG Icon Studio Modal */}
      <AnimatePresence>
        {iconStudioOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="SVG Icon Library and Inspector"
            className="fixed inset-0 z-50 overflow-y-auto bg-[#00050d]/95 p-4 backdrop-blur-md sm:p-6 lg:p-10"
          >
            <div className="mx-auto max-w-[1360px]">
              <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <PrimeVectorIcon
                    iconId="prime-video-apptile"
                    size={28}
                    className="rounded-md"
                  />
                  <span className="font-display text-lg font-bold text-white">
                    Prime Video SVG Icon Studio
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIconStudioOpen(false)}
                  aria-label="Close SVG Icon Studio"
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-3.5 text-sm font-semibold text-white hover:bg-white/15"
                >
                  <X className="h-4 w-4" strokeWidth={2} />
                  <span>Close</span>
                </button>
              </div>
              <SvgIconStudio />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Share Modal */}
      <AnimatePresence>
        {shareOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="Share title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#121922] p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-white">
                  Share {shareLabel}
                </h3>
                <button
                  type="button"
                  onClick={() => setShareOpen(false)}
                  aria-label="Close share dialog"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9aa5b1] hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
              <p className="mt-2 text-xs text-[#9aa5b1]">
                Copy the canonical link to share this title page.
              </p>
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-white/12 bg-[#00050d] p-2">
                <span className="flex-1 truncate px-2 font-mono text-xs text-[#c8d2dc]">
                  {currentSeason.primeVideoUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopyShareUrl}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#1a98ff] px-3 text-xs font-semibold text-white hover:bg-[#0f84e5]"
                >
                  {shareCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Feedback Modal */}
      <AnimatePresence>
        {feedbackOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="Send us feedback"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <form
              onSubmit={handleSubmitFeedback}
              className="w-full max-w-md rounded-2xl border border-white/15 bg-[#121922] p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-white">
                  Send us feedback
                </h3>
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(false)}
                  aria-label="Close feedback modal"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9aa5b1] hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
              <p className="mt-2 text-xs text-[#9aa5b1]">
                Tell us how we can improve your Panchayat Season 5 viewing experience.
              </p>
              <textarea
                rows={4}
                required
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Write your feedback here..."
                className="mt-4 w-full rounded-xl border border-white/12 bg-[#00050d] p-3 text-sm text-white placeholder-[#7c8b99] focus:border-[#1a98ff] focus:outline-none"
              />
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(false)}
                  className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-[#d6dee6] hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#00050d] hover:bg-[#e6eef7]"
                >
                  Submit Feedback
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Info Modal (Join Prime / Open App / Help / Terms) */}
      <AnimatePresence>
        {infoModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#121922] p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <PrimeVectorIcon
                    iconId="prime-video-apptile"
                    size={38}
                    className="rounded-xl"
                  />
                  <div>
                    <h3 className="font-display text-lg font-bold text-white">
                      {infoModal === 'prime' && 'Join Prime Video'}
                      {infoModal === 'app' && 'Open the Prime Video app'}
                      {infoModal === 'help' && 'Prime Video Support'}
                      {infoModal === 'terms' && 'Terms of Use & Privacy'}
                    </h3>
                    <p className="text-xs text-[#9aa5b1]">
                      Panchayat - Season 5 (New season December 3)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInfoModal(null)}
                  aria-label="Close modal"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9aa5b1] hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>

              <div className="mt-5 space-y-3 text-sm leading-relaxed text-[#c8d2dc]">
                {infoModal === 'prime' && (
                  <>
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1a98ff]" strokeWidth={2} />
                      <span>Stream all 5 seasons of Panchayat in 4K UHD with 5.1 Audio &amp; AD.</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#1a98ff]" strokeWidth={2} />
                      <span>Download episodes for offline playback across mobile and tablet.</span>
                    </div>
                  </>
                )}
                {infoModal === 'app' && (
                  <p>
                    Continue in the Prime Video app for iOS, Android, and Smart TV with
                    profile <strong className="text-white">{activeProfile}</strong>.
                  </p>
                )}
                {infoModal === 'help' && (
                  <p>
                    Need help with subtitles, Dialogue Boost audio tracks, or playback
                    quality? Visit Prime Video Help or adjust settings directly in the
                    video player controls.
                  </p>
                )}
                {infoModal === 'terms' && (
                  <p>
                    Streaming access, offline downloads, and content availability are
                    governed by the Prime Video Terms of Use and Privacy Notice.
                  </p>
                )}
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInfoModal(null)}
                  className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-[#d6dee6] hover:bg-white/10"
                >
                  Close
                </button>
                {(infoModal === 'prime' || infoModal === 'app') && (
                  <button
                    type="button"
                    onClick={() => {
                      setInfoModal(null);
                      handlePlayTrailer();
                    }}
                    className="rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#00050d] hover:bg-[#e6eef7]"
                  >
                    Watch Trailer
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Related Title Preview Modal */}
      <AnimatePresence>
        {previewRelated && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#121922] p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#2de08d]">{previewRelated.genre}</p>
                  <h3 className="mt-1 font-display text-xl font-bold text-white">
                    {previewRelated.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#9aa5b1] tabular-nums">
                    {previewRelated.year} · {previewRelated.seasons} · {previewRelated.rating}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewRelated(null)}
                  aria-label="Close preview"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9aa5b1] hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[#d6dee6]">
                {previewRelated.synopsis}
              </p>
              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewRelated(null)}
                  className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-[#d6dee6] hover:bg-white/10"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    showToast(`Added ${previewRelated.title} to your Watchlist`);
                    setPreviewRelated(null);
                  }}
                  className="rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#00050d] hover:bg-[#e6eef7]"
                >
                  Add to Watchlist
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Non-intrusive Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            role="status"
            aria-live="polite"
            className={`fixed bottom-5 left-1/2 z-[100] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2.5 rounded-xl px-4 py-3 text-xs font-semibold shadow-2xl sm:text-sm ${
              toast.variant === 'coming-soon'
                ? 'border border-[#2de08d]/45 bg-[#0f1d19]/95 text-white shadow-[0_12px_36px_rgba(0,0,0,0.75)] backdrop-blur-md'
                : 'border border-white/15 bg-[#17202b] text-white'
            }`}
          >
            {toast.variant === 'coming-soon' && (
              <Clock className="h-4 w-4 shrink-0 text-[#2de08d]" strokeWidth={2.2} />
            )}
            <span className="leading-snug">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
