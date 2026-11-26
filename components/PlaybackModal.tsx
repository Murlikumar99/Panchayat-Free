'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Settings,
  Cast,
  Maximize2,
  Minimize2,
  Search,
  Download,
  User,
  ExternalLink,
  Link2,
  Check,
  X,
  Gauge,
  MessageSquareText,
  AudioLines,
  ChevronRight,
  ChevronLeft,
  FastForward,
} from 'lucide-react';
import {
  DEFAULT_VIDEO_URL,
  SEASON_5_TRAILER_URL,
  SHOW_HERO_IMAGE,
  SEASONS_DATA,
  type EpisodeItem,
} from '@/lib/panchayat-data';
import { parseVideoUrl } from '@/lib/video-url';
import { PrimeVectorIcon } from '@/components/PrimeVectorIcon';

interface PlaybackModalProps {
  episode: EpisodeItem | null;
  isTrailer: boolean;
  trailerTitle?: string;
  initialUrl?: string;
  standalone?: boolean;
  onSelectEpisode?: (episode: EpisodeItem) => void;
  onClose: () => void;
}

const SUBTITLE_OPTIONS = ['Off', 'English', 'English [CC]', 'Hindi [CC]', 'Tamil', 'Telugu'] as const;
const AUDIO_OPTIONS = [
  'Hindi (Original)',
  'Hindi [Audio Description]',
  'Hindi Dialogue Boost: Medium',
  'Hindi Dialogue Boost: High',
] as const;
const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
const QUALITY_MENU_OPTIONS = [
  { label: 'Auto (1080p)', badge: 'HD' },
  { label: '1080p Full HD', badge: 'HD' },
  { label: '4K Ultra HD', badge: '4K' },
  { label: '720p HD', badge: 'HD' },
  { label: '480p Data Saver', badge: 'SD' },
] as const;
const TOP_NAV_LINKS = ['Home', 'Movies', 'TV Shows', 'Sports', 'Live TV'] as const;

function formatTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '0:00';
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = Math.floor(totalSeconds % 60);
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function PlaybackModal({
  episode,
  isTrailer,
  trailerTitle,
  initialUrl,
  standalone = false,
  onSelectEpisode,
  onClose,
}: PlaybackModalProps) {
  const defaultDuration = isTrailer ? 148 : (episode?.durationSeconds ?? 2301);
  const initialStart = isTrailer ? 0 : (episode?.season === 5 && episode?.number === 1 ? 754 : 84);
  const resolvedInitialUrl =
    initialUrl ||
    (isTrailer ? SEASON_5_TRAILER_URL : (episode?.videoUrl || DEFAULT_VIDEO_URL));

  const [activeUrl, setActiveUrl] = useState(resolvedInitialUrl);
  const [urlInput, setUrlInput] = useState(resolvedInitialUrl);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [mediaLoadError, setMediaLoadError] = useState(false);

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(initialStart);
  const [duration, setDuration] = useState(defaultDuration);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [qualityLabel, setQualityLabel] = useState<string>('Auto (1080p)');
  const [qualityBadge, setQualityBadge] = useState<'4K' | 'HD' | 'SD'>('HD');
  const [subtitle, setSubtitle] = useState<(typeof SUBTITLE_OPTIONS)[number]>('Off');
  const [audioTrack, setAudioTrack] = useState<(typeof AUDIO_OPTIONS)[number]>('Hindi (Original)');
  const [autoPlayNext, setAutoPlayNext] = useState<boolean>(true);
  const [settingsView, setSettingsView] = useState<
    'main' | 'quality' | 'speed' | 'subtitles' | 'audio'
  >('main');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [openPanel, setOpenPanel] = useState<'url' | 'subtitles' | 'settings' | 'cast' | null>(null);
  const [showControls, setShowControls] = useState(true);
  const [isBuffering, setIsBuffering] = useState(true);
  const [bufferedPct, setBufferedPct] = useState(0);
  const [isHolding2x, setIsHolding2x] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const bufferTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const didHold2xRef = useRef(false);

  const effectiveSpeed = isHolding2x ? 2 : speed;

  const parsedSource = useMemo(() => parseVideoUrl(activeUrl), [activeUrl]);
  const isNativeVideo =
    (parsedSource.kind === 'direct' || parsedSource.kind === 'hls') &&
    Boolean(parsedSource.safeUrl) &&
    !mediaLoadError;
  const isEmbedVideo = parsedSource.kind === 'embed' && Boolean(parsedSource.embedUrl);

  const episodeLabel = isTrailer
    ? (trailerTitle || 'Season 5 · Official Trailer')
    : `S${episode?.season ?? 5} E${episode?.number ?? 1} · ${episode?.title ?? 'Nayi Shuruaat'}`;

  const watchStandaloneHref = useMemo(() => {
    const params = new URLSearchParams();
    if (isTrailer) {
      params.set('trailer', '1');
    } else {
      params.set('season', String(episode?.season ?? 5));
      params.set('ep', String(episode?.number ?? 1));
    }
    if (parsedSource.safeUrl) {
      params.set('url', parsedSource.safeUrl);
    }
    return `/watch?${params.toString()}`;
  }, [episode?.number, episode?.season, isTrailer, parsedSource.safeUrl]);

  // Attach HLS or direct HTML5 video stream when applicable
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !parsedSource.safeUrl || mediaLoadError) return;
    if (parsedSource.kind !== 'direct' && parsedSource.kind !== 'hls') return;

    let hlsInstance: { destroy: () => void } | null = null;
    let cancelled = false;

    const attachSource = async () => {
      if (parsedSource.kind === 'hls') {
        if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
          videoEl.src = parsedSource.safeUrl!;
        } else {
          try {
            const mod = await import('hls.js');
            const Hls = mod.default;
            if (cancelled) return;
            if (Hls.isSupported()) {
              const hls = new Hls({ enableWorker: true });
              hls.loadSource(parsedSource.safeUrl!);
              hls.attachMedia(videoEl);
              hls.on(Hls.Events.ERROR, (_evt, data) => {
                if (data.fatal) {
                  setMediaLoadError(true);
                }
              });
              hlsInstance = hls;
            } else {
              setMediaLoadError(true);
            }
          } catch {
            if (!cancelled) setMediaLoadError(true);
          }
        }
      } else {
        videoEl.src = parsedSource.safeUrl!;
      }

      if (!cancelled) {
        videoEl.play().catch(() => {
          // Autoplay may be blocked by browser policy; user can click play
        });
      }
    };

    attachSource();

    return () => {
      cancelled = true;
      if (hlsInstance) {
        hlsInstance.destroy();
      }
      videoEl.removeAttribute('src');
      videoEl.load();
    };
  }, [parsedSource.kind, parsedSource.safeUrl, mediaLoadError]);

  // Sync HTML5 video volume, mute, and playback rate (including hold-to-2x)
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !isNativeVideo) return;
    videoEl.volume = volume;
    videoEl.muted = muted;
    videoEl.playbackRate = effectiveSpeed;
  }, [volume, muted, effectiveSpeed, isNativeVideo]);

  // Initial & preview/embed loading transition so the Prime Video loader appears cleanly
  useEffect(() => {
    if (isNativeVideo) return;
    if (bufferTimerRef.current) {
      window.clearTimeout(bufferTimerRef.current);
    }
    const delay = isEmbedVideo ? 1600 : 750;
    bufferTimerRef.current = window.setTimeout(() => {
      setIsBuffering(false);
    }, delay);
    return () => {
      if (bufferTimerRef.current) {
        window.clearTimeout(bufferTimerRef.current);
      }
    };
  }, [isNativeVideo, isEmbedVideo, activeUrl]);

  const nextEpisode = useMemo(() => {
    if (isTrailer || !episode) return null;
    const seasonObj = SEASONS_DATA.find((s) => s.seasonNumber === episode.season);
    if (!seasonObj) return null;
    return seasonObj.episodes.find((ep) => ep.number === episode.number + 1) ?? null;
  }, [episode, isTrailer]);

  // Simulated timer when displaying poster / external download URL
  useEffect(() => {
    if (isNativeVideo || isEmbedVideo || !isPlaying || isBuffering) return;
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        if (prev + effectiveSpeed >= duration) {
          if (autoPlayNext && nextEpisode && onSelectEpisode) {
            onSelectEpisode(nextEpisode);
          }
          return 0;
        }
        return prev + effectiveSpeed;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [
    isNativeVideo,
    isEmbedVideo,
    isPlaying,
    isBuffering,
    effectiveSpeed,
    duration,
    autoPlayNext,
    nextEpisode,
    onSelectEpisode,
  ]);

  const triggerPreviewBuffer = (ms = 420) => {
    if (isNativeVideo || isEmbedVideo) return;
    setIsBuffering(true);
    if (bufferTimerRef.current) {
      window.clearTimeout(bufferTimerRef.current);
    }
    bufferTimerRef.current = window.setTimeout(() => {
      setIsBuffering(false);
    }, ms);
  };

  const togglePlayPause = () => {
    if (isNativeVideo && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const startHold2x = (e: React.PointerEvent<HTMLElement>) => {
    if (isEmbedVideo || openPanel) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, [role="switch"]')) return;

    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
    }
    didHold2xRef.current = false;
    holdTimerRef.current = window.setTimeout(() => {
      didHold2xRef.current = true;
      setIsHolding2x(true);
      if (isNativeVideo && videoRef.current) {
        videoRef.current.playbackRate = 2;
        if (videoRef.current.paused) {
          videoRef.current.play().catch(() => {});
        }
      }
      setIsPlaying(true);
    }, 280);
  };

  const endHold2x = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setIsHolding2x((prev) => {
      if (prev && isNativeVideo && videoRef.current) {
        videoRef.current.playbackRate = speed;
      }
      return false;
    });
  };

  const handleVideoSurfaceClick = () => {
    if (didHold2xRef.current) {
      didHold2xRef.current = false;
      return;
    }
    togglePlayPause();
  };

  useEffect(() => {
    const onGlobalRelease = () => {
      if (holdTimerRef.current) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      setIsHolding2x(false);
    };
    window.addEventListener('pointerup', onGlobalRelease);
    window.addEventListener('pointercancel', onGlobalRelease);
    window.addEventListener('touchend', onGlobalRelease);
    return () => {
      window.removeEventListener('pointerup', onGlobalRelease);
      window.removeEventListener('pointercancel', onGlobalRelease);
      window.removeEventListener('touchend', onGlobalRelease);
      if (holdTimerRef.current) {
        window.clearTimeout(holdTimerRef.current);
      }
    };
  }, []);

  const seekTo = (nextTime: number) => {
    const clamped = Math.max(0, Math.min(duration, nextTime));
    setCurrentTime(clamped);
    if (isNativeVideo && videoRef.current) {
      setIsBuffering(true);
      videoRef.current.currentTime = clamped;
    } else {
      triggerPreviewBuffer(360);
    }
  };

  const seekBy = (delta: number) => {
    seekTo(currentTime + delta);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'Escape') {
        if (openPanel) {
          setOpenPanel(null);
        } else if (!standalone) {
          onClose();
        }
      }
      if (e.key === ' ') {
        e.preventDefault();
        togglePlayPause();
      }
      if (e.key === 'ArrowLeft') {
        seekBy(-10);
      }
      if (e.key === 'ArrowRight') {
        seekBy(10);
      }
      if (e.key.toLowerCase() === 'm') {
        setMuted((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  // Fullscreen state listener (standard + WebKit / iOS Safari)
  useEffect(() => {
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
      setIsFullscreen(active);
      if (!active) {
        try {
          const orientation = screen.orientation as ScreenOrientation & {
            unlock?: () => void;
          };
          orientation?.unlock?.();
        } catch {
          // Orientation unlock may not be supported
        }
      }
    };
    const onIosBegin = () => setIsFullscreen(true);
    const onIosEnd = () => setIsFullscreen(false);

    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    const videoEl = videoRef.current;
    videoEl?.addEventListener('webkitbeginfullscreen', onIosBegin);
    videoEl?.addEventListener('webkitendfullscreen', onIosEnd);

    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
      videoEl?.removeEventListener('webkitbeginfullscreen', onIosBegin);
      videoEl?.removeEventListener('webkitendfullscreen', onIosEnd);
    };
  }, [isNativeVideo]);

  const revealControls = () => {
    setShowControls(true);
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
    }
    if (isPlaying && !openPanel) {
      hideTimerRef.current = window.setTimeout(() => {
        setShowControls(false);
      }, 3600);
    }
  };

  const toggleFullscreen = async () => {
    const stageEl = stageRef.current as (HTMLDivElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    }) | null;
    const videoEl = videoRef.current as (HTMLVideoElement & {
      webkitEnterFullscreen?: () => void;
      webkitExitFullscreen?: () => void;
      webkitDisplayingFullscreen?: boolean;
    }) | null;
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };

    try {
      const currentlyFullscreen = Boolean(
        document.fullscreenElement ||
          doc.webkitFullscreenElement ||
          videoEl?.webkitDisplayingFullscreen
      );

      if (!currentlyFullscreen) {
        if (stageEl?.requestFullscreen) {
          await stageEl.requestFullscreen();
        } else if (stageEl?.webkitRequestFullscreen) {
          await stageEl.webkitRequestFullscreen();
        } else if (videoEl?.webkitEnterFullscreen) {
          videoEl.webkitEnterFullscreen();
          return;
        }
        try {
          const orientation = screen.orientation as ScreenOrientation & {
            lock?: (orientation: string) => Promise<void>;
          };
          await orientation?.lock?.('landscape');
        } catch {
          // Orientation lock is optional and only supported on some mobile browsers
        }
      } else {
        if (document.exitFullscreen && document.fullscreenElement) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen && doc.webkitFullscreenElement) {
          await doc.webkitExitFullscreen();
        } else if (videoEl?.webkitExitFullscreen && videoEl.webkitDisplayingFullscreen) {
          videoEl.webkitExitFullscreen();
        }
        try {
          const orientation = screen.orientation as ScreenOrientation & {
            unlock?: () => void;
          };
          orientation?.unlock?.();
        } catch {
          // Ignore unlock errors
        }
      }
    } catch {
      // Fallback to native iOS video fullscreen if container fullscreen is restricted
      try {
        videoEl?.webkitEnterFullscreen?.();
      } catch {
        // Fullscreen may be restricted inside nested iframes
      }
    }
  };

  const handleLoadCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const check = parseVideoUrl(urlInput);
    if (!check.safeUrl) {
      setUrlError('Enter a valid http:// or https:// video URL');
      return;
    }
    setUrlError(null);
    setMediaLoadError(false);
    setIsBuffering(true);
    setBufferedPct(0);
    setActiveUrl(check.safeUrl);
    setCurrentTime(0);
    setDuration(defaultDuration);
    setIsPlaying(true);
    setOpenPanel(null);
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const effectiveBufferedPct = isNativeVideo
    ? Math.max(progressPct, bufferedPct)
    : Math.min(100, progressPct + 14);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      role={standalone ? undefined : 'dialog'}
      aria-modal={standalone ? undefined : true}
      aria-label={`Panchayat - ${episodeLabel}`}
      className="fixed inset-0 z-50 flex flex-col bg-[#00050d] text-white"
    >
      {/* Top Prime Video Player Navigation Header */}
      <header className="relative z-30 flex h-14 shrink-0 items-center justify-between border-b border-white/8 bg-[#05080f] px-4 sm:h-16 sm:px-7">
        <div className="flex items-center gap-7">
          {/* "amazon prime" Brand Lockup */}
          <button
            type="button"
            onClick={onClose}
            className="flex items-baseline gap-1.5 focus-visible:outline-2 focus-visible:outline-[#1a98ff]"
          >
            <span className="relative inline-flex flex-col items-center leading-none">
              <span className="font-display text-[19px] font-bold tracking-tight text-white sm:text-[21px]">
                amazon
              </span>
              <PrimeVectorIcon
                iconId="prime-smile-arc"
                size={46}
                color="#00a8e1"
                className="mt-0.5 h-[11px] w-[46px]"
              />
            </span>
            <span className="font-display text-[19px] font-bold tracking-tight text-[#1a98ff] sm:text-[21px]">
              prime
            </span>
          </button>

          {/* Desktop Navigation Links */}
          <nav aria-label="Player Navigation" className="hidden items-center gap-6 md:flex">
            {TOP_NAV_LINKS.map((label) => (
              <button
                key={label}
                type="button"
                onClick={onClose}
                className={`whitespace-nowrap text-[14px] font-medium transition-colors ${
                  label === 'TV Shows'
                    ? 'font-semibold text-white'
                    : 'text-[#cfd8e3] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Right Utility Icons: Search/URL, Download/Open Video URL in New Tab, Profile */}
        <div className="flex items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => setOpenPanel((prev) => (prev === 'url' ? null : 'url'))}
            aria-label="Load any video URL"
            title="Load any video URL (MP4, M3U8, YouTube, Vimeo, Drive, R2)"
            className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
              openPanel === 'url'
                ? 'bg-white/15 text-[#1a98ff]'
                : 'text-white hover:bg-white/10'
            }`}
          >
            <Search className="h-5 w-5" strokeWidth={2} />
          </button>

          {(episode?.downloadUrl || parsedSource.safeUrl) && (
            <a
              href={episode?.downloadUrl || parsedSource.safeUrl!}
              target="_blank"
              rel="noopener noreferrer"
              download
              aria-label="Download episode video"
              title={
                episode?.fileSize
                  ? `Download 1080p (${episode.fileSize})`
                  : parsedSource.fileName
                    ? `Download ${parsedSource.fileName}`
                    : 'Download video'
              }
              className="flex h-10 w-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 hover:text-[#66b8ff]"
            >
              <Download className="h-5 w-5" strokeWidth={2} />
            </a>
          )}

          <button
            type="button"
            onClick={() => setOpenPanel((prev) => (prev === 'settings' ? null : 'settings'))}
            aria-label="Player settings and profile"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-b from-[#6e7f91] to-[#34404e] text-[#dbe5f0] ring-1 ring-white/20 transition-opacity hover:opacity-90"
          >
            <User className="h-5 w-5 fill-current" strokeWidth={1.8} />
          </button>
        </div>
      </header>

      {/* Expandable Universal Video URL Loader Bar */}
      {openPanel === 'url' && (
        <div className="relative z-30 border-b border-white/10 bg-[#0d141d] px-4 py-3 sm:px-7">
          <form
            onSubmit={handleLoadCustomUrl}
            className="mx-auto flex max-w-5xl flex-col gap-2.5 sm:flex-row sm:items-center"
          >
            <div className="flex flex-1 items-center gap-2.5 rounded-lg border border-white/15 bg-[#050910] px-3 py-2 focus-within:border-[#1a98ff]">
              <Link2 className="h-4 w-4 shrink-0 text-[#66b8ff]" strokeWidth={2} />
              <input
                type="url"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  setUrlError(null);
                }}
                placeholder="Paste any video URL (MP4, WebM, MKV, M3U8, YouTube, Vimeo, Drive, Cloudflare R2)..."
                className="w-full bg-transparent text-xs text-white placeholder-[#7d8d9e] focus:outline-none sm:text-sm"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="rounded-lg bg-[#1a98ff] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0f84e5] sm:text-sm"
              >
                Load URL
              </button>

              {parsedSource.safeUrl && (
                <a
                  href={parsedSource.safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/8 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/15 sm:text-sm"
                >
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Open in new tab</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setOpenPanel(null)}
                aria-label="Close URL bar"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9aa5b1] hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          </form>
          {urlError && (
            <p className="mx-auto mt-1.5 max-w-5xl text-xs text-red-400">{urlError}</p>
          )}
        </div>
      )}

      {/* Main Full-Bleed Video Theater Canvas */}
      <div
        ref={stageRef}
        onMouseMove={revealControls}
        onTouchStart={revealControls}
        onPointerDown={startHold2x}
        onPointerUp={endHold2x}
        onPointerCancel={endHold2x}
        onPointerLeave={endHold2x}
        onContextMenu={(e) => {
          if (!isEmbedVideo) e.preventDefault();
        }}
        className="relative flex-1 overflow-hidden bg-black select-none"
      >
        {/* LAYER 1: Real Video / Embed / Poster Frame */}
        {isEmbedVideo && parsedSource.embedUrl ? (
          <iframe
            src={parsedSource.embedUrl}
            title={`Panchayat - ${episodeLabel}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => setIsBuffering(false)}
            className="h-full w-full border-0"
          />
        ) : isNativeVideo ? (
          <video
            ref={videoRef}
            playsInline
            onClick={handleVideoSurfaceClick}
            onLoadStart={() => setIsBuffering(true)}
            onWaiting={() => setIsBuffering(true)}
            onStalled={() => setIsBuffering(true)}
            onSeeking={() => setIsBuffering(true)}
            onCanPlay={() => setIsBuffering(false)}
            onSeeked={() => setIsBuffering(false)}
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (Number.isFinite(v.duration) && v.duration > 0) {
                setDuration(v.duration);
              }
            }}
            onProgress={(e) => {
              const v = e.currentTarget;
              if (v.duration > 0 && v.buffered.length > 0) {
                const end = v.buffered.end(v.buffered.length - 1);
                setBufferedPct(Math.min(100, (end / v.duration) * 100));
              }
            }}
            onTimeUpdate={(e) => {
              setCurrentTime(e.currentTarget.currentTime);
            }}
            onPlay={() => setIsPlaying(true)}
            onPlaying={() => {
              setIsPlaying(true);
              setIsBuffering(false);
            }}
            onPause={() => {
              setIsPlaying(false);
              setIsBuffering(false);
            }}
            onEnded={() => {
              setIsBuffering(false);
              setIsPlaying(false);
              if (autoPlayNext && nextEpisode && onSelectEpisode) {
                onSelectEpisode(nextEpisode);
              }
            }}
            onError={() => {
              setIsBuffering(false);
              setMediaLoadError(true);
            }}
            className="h-full w-full object-contain bg-black"
          />
        ) : (
          <div
            onClick={handleVideoSurfaceClick}
            className="relative h-full w-full cursor-pointer"
          >
            <Image
              src={isTrailer ? SHOW_HERO_IMAGE : (episode?.thumbnail ?? SHOW_HERO_IMAGE)}
              alt={`Panchayat - ${episodeLabel}`}
              fill
              priority
              sizes="100vw"
              referrerPolicy="no-referrer"
              className={`object-cover object-center transition-all duration-700 ${
                isBuffering
                  ? 'scale-100 brightness-75'
                  : isPlaying
                    ? 'scale-[1.02] brightness-100'
                    : 'scale-100 brightness-100'
              }`}
            />
            {mediaLoadError && (episode?.downloadUrl || parsedSource.safeUrl) && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute inset-x-4 bottom-24 z-30 mx-auto flex max-w-md flex-col items-center gap-2.5 rounded-2xl border border-white/15 bg-black/80 px-5 py-4 text-center backdrop-blur-md"
              >
                <p className="text-xs font-medium text-[#dce5ef] sm:text-sm">
                  This browser could not decode the stream inline. You can play or download the 1080p file directly:
                </p>
                <a
                  href={episode?.downloadUrl || parsedSource.safeUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1a98ff] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0f84e5] sm:text-sm"
                >
                  <Download className="h-4 w-4" strokeWidth={2} />
                  <span>
                    {episode?.fileSize
                      ? `Download 1080p (${episode.fileSize})`
                      : 'Download / Open Video'}
                  </span>
                </a>
              </div>
            )}
          </div>
        )}

        {/* Top Indeterminate Prime Blue Loading Progress Bar */}
        <AnimatePresence>
          {isBuffering && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[3px] overflow-hidden bg-white/10"
            >
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '250%' }}
                transition={{
                  repeat: Infinity,
                  duration: 1.15,
                  ease: [0.4, 0, 0.2, 1],
                }}
                className="h-full w-2/5 rounded-full bg-[#2294ff] shadow-[0_0_12px_rgba(34,148,255,0.9)]"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top & Bottom Soft Theater Vignettes (skipped on third-party iframe so native controls stay unobstructed) */}
        {!isEmbedVideo && (
          <>
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/75 via-black/30 to-transparent transition-opacity duration-200 ${
                showControls || !isPlaying || openPanel ? 'opacity-100' : 'opacity-0'
              }`}
            />
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/85 via-black/40 to-transparent transition-opacity duration-200 ${
                showControls || !isPlaying || openPanel ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </>
        )}

        {/* Click-away backdrop for Settings / Subtitles / Cast popovers */}
        {(openPanel === 'settings' || openPanel === 'subtitles' || openPanel === 'cast') && (
          <div
            aria-hidden="true"
            onClick={() => setOpenPanel(null)}
            className="absolute inset-0 z-20 bg-black/25"
          />
        )}

        {/* LAYER 2: Top-Left Back + Title & Top-Right Action Icons */}
        <div
          className={`absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 px-3 pt-3 transition-opacity duration-200 sm:gap-4 sm:px-7 sm:pt-6 ${
            showControls || !isPlaying || openPanel || isEmbedVideo
              ? 'opacity-100'
              : 'pointer-events-none opacity-0'
          }`}
        >
          {/* Top-Left: Back Arrow + Panchayat + Episode Subtitle */}
          <div className="flex min-w-0 flex-1 items-start gap-2 sm:gap-4">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to Panchayat details"
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#1a98ff]"
            >
              <ArrowLeft className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.2} />
            </button>
            <div className="min-w-0 flex-1 drop-shadow-[0_1px_8px_rgba(0,0,0,0.75)]">
              <h1 className="truncate font-display text-base font-bold leading-tight tracking-tight text-white sm:text-2xl">
                Panchayat
              </h1>
              <p className="mt-0.5 truncate text-xs font-medium text-[#e6edf5] sm:text-[15px]">
                {episodeLabel}
              </p>
            </div>
          </div>

          {/* Top-Right: Subtitles, Settings, Cast, Fullscreen */}
          <div className="relative flex shrink-0 items-center gap-0.5 sm:gap-3">
            {/* Subtitles / CC */}
            <button
              type="button"
              onClick={() =>
                setOpenPanel((prev) => (prev === 'subtitles' ? null : 'subtitles'))
              }
              aria-label="Subtitles and Audio"
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors sm:h-10 sm:w-10 ${
                openPanel === 'subtitles'
                  ? 'bg-white/20 text-[#1a98ff]'
                  : 'text-white hover:bg-white/15'
              }`}
            >
              <PrimeVectorIcon iconId="subtitles-box" size={21} />
            </button>

            {/* Settings Button */}
            <button
              type="button"
              onClick={() => {
                setSettingsView('main');
                setOpenPanel((prev) => (prev === 'settings' ? null : 'settings'));
              }}
              aria-label="Playback settings"
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors sm:h-10 sm:w-10 ${
                openPanel === 'settings'
                  ? 'bg-white/20 text-white'
                  : 'text-white hover:bg-white/15'
              }`}
            >
              <Settings className="h-5 w-5 sm:h-[22px] sm:w-[22px]" strokeWidth={2} />
            </button>

            {/* Cast / External Open */}
            <button
              type="button"
              onClick={() => setOpenPanel((prev) => (prev === 'cast' ? null : 'cast'))}
              aria-label="Cast or open video in new tab"
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors sm:h-10 sm:w-10 ${
                openPanel === 'cast'
                  ? 'bg-white/20 text-[#1a98ff]'
                  : 'text-white hover:bg-white/15'
              }`}
            >
              <Cast className="h-5 w-5 sm:h-[22px] sm:w-[22px]" strokeWidth={2} />
            </button>

            {/* Fullscreen Toggle */}
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="flex h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 sm:h-10 sm:w-10"
            >
              {isFullscreen ? (
                <Minimize2 className="h-5 w-5 sm:h-[21px] sm:w-[21px]" strokeWidth={2} />
              ) : (
                <Maximize2 className="h-5 w-5 sm:h-[21px] sm:w-[21px]" strokeWidth={2} />
              )}
            </button>

            {/* Subtitles Quick Popover */}
            {openPanel === 'subtitles' && (
              <div className="absolute right-0 top-11 z-40 max-h-[calc(100dvh-5.5rem)] w-56 overflow-y-auto overscroll-contain rounded-2xl border border-white/12 bg-[#13171d]/96 p-2 shadow-2xl backdrop-blur-xl sm:top-12">
                <p className="px-3 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-[#9aa5b1]">
                  Subtitles (CC)
                </p>
                {SUBTITLE_OPTIONS.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      setSubtitle(lang);
                      setOpenPanel(null);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-white hover:bg-white/10"
                  >
                    <span>{lang}</span>
                    {subtitle === lang && (
                      <Check className="h-3.5 w-3.5 text-[#1a98ff]" strokeWidth={2.4} />
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Settings Popover */}
            {openPanel === 'settings' && (
              <div className="absolute right-0 top-11 z-40 max-h-[calc(100dvh-5.5rem)] w-[308px] max-w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain rounded-2xl border border-white/12 bg-[#13171d]/96 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:top-[54px] sm:w-[332px]">
                {settingsView === 'main' && (
                  <div className="divide-y divide-white/10 px-4 py-1">
                    {/* Row 1: Video Quality */}
                    <button
                      type="button"
                      onClick={() => setSettingsView('quality')}
                      className="flex w-full items-center justify-between py-2.5 text-left transition-colors hover:text-white sm:py-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-5 items-center justify-center rounded-[4px] border-[1.7px] border-[#d5dde6] px-1.5 text-[10px] font-extrabold leading-none tracking-tight text-[#e6edf5]">
                          HD
                        </span>
                        <span className="text-[14px] font-medium text-[#f2f5f9] sm:text-[15px]">
                          Video Quality
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[#cfd8e3]">
                        <span className="text-[13px] sm:text-[14px]">{qualityLabel}</span>
                        <ChevronRight className="h-4 w-4 text-[#9aa5b1]" strokeWidth={2.2} />
                      </div>
                    </button>

                    {/* Row 2: Playback Speed */}
                    <button
                      type="button"
                      onClick={() => setSettingsView('speed')}
                      className="flex w-full items-center justify-between py-2.5 text-left transition-colors hover:text-white sm:py-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <Gauge className="h-5 w-5 text-[#d5dde6]" strokeWidth={1.9} />
                        <span className="text-[14px] font-medium text-[#f2f5f9] sm:text-[15px]">
                          Playback Speed
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[#cfd8e3]">
                        <span className="text-[13px] tabular-nums sm:text-[14px]">
                          {speed.toFixed(speed % 1 === 0 ? 1 : 2)}x
                        </span>
                        <ChevronRight className="h-4 w-4 text-[#9aa5b1]" strokeWidth={2.2} />
                      </div>
                    </button>

                    {/* Row 3: Subtitles (CC) */}
                    <button
                      type="button"
                      onClick={() => setSettingsView('subtitles')}
                      className="flex w-full items-center justify-between py-2.5 text-left transition-colors hover:text-white sm:py-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <MessageSquareText className="h-5 w-5 text-[#d5dde6]" strokeWidth={1.9} />
                        <span className="text-[14px] font-medium text-[#f2f5f9] sm:text-[15px]">
                          Subtitles (CC)
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[#cfd8e3]">
                        <span className="text-[13px] sm:text-[14px]">{subtitle}</span>
                        <ChevronRight className="h-4 w-4 text-[#9aa5b1]" strokeWidth={2.2} />
                      </div>
                    </button>

                    {/* Row 4: Audio */}
                    <button
                      type="button"
                      onClick={() => setSettingsView('audio')}
                      className="flex w-full items-center justify-between py-2.5 text-left transition-colors hover:text-white sm:py-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <AudioLines className="h-5 w-5 text-[#d5dde6]" strokeWidth={1.9} />
                        <span className="text-[14px] font-medium text-[#f2f5f9] sm:text-[15px]">
                          Audio
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[#cfd8e3]">
                        <span className="max-w-[130px] truncate text-[13px] sm:max-w-[140px] sm:text-[14px]">
                          {audioTrack}
                        </span>
                        <ChevronRight className="h-4 w-4 text-[#9aa5b1]" strokeWidth={2.2} />
                      </div>
                    </button>

                    {/* Row 5: Auto Play Next Episode */}
                    <div className="flex items-center justify-between py-2.5 sm:py-3.5">
                      <div className="pr-3">
                        <p className="text-[14px] font-medium text-[#f2f5f9] sm:text-[15px]">
                          Auto Play Next Episode
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#9aa5b1] sm:text-[12.5px]">
                          Automatically play the next episode
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={autoPlayNext}
                        aria-label="Auto Play Next Episode"
                        onClick={() => setAutoPlayNext((prev) => !prev)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ${
                          autoPlayNext ? 'bg-[#1a98ff]' : 'bg-white/20'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-200 ${
                            autoPlayNext ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                )}

                {/* Submenu: Video Quality */}
                {settingsView === 'quality' && (
                  <div className="p-3">
                    <button
                      type="button"
                      onClick={() => setSettingsView('main')}
                      className="mb-2 flex items-center gap-2 border-b border-white/10 pb-2.5 text-sm font-semibold text-white w-full"
                    >
                      <ChevronLeft className="h-4 w-4 text-[#9aa5b1]" strokeWidth={2.2} />
                      <span>Video Quality</span>
                    </button>
                    <div className="space-y-1">
                      {QUALITY_MENU_OPTIONS.map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => {
                            setQualityLabel(opt.label);
                            setQualityBadge(opt.badge);
                            triggerPreviewBuffer(420);
                            setSettingsView('main');
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-white hover:bg-white/10"
                        >
                          <span>{opt.label}</span>
                          {qualityLabel === opt.label && (
                            <Check className="h-4 w-4 text-[#1a98ff]" strokeWidth={2.4} />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Submenu: Playback Speed */}
                {settingsView === 'speed' && (
                  <div className="p-3">
                    <button
                      type="button"
                      onClick={() => setSettingsView('main')}
                      className="mb-2 flex items-center gap-2 border-b border-white/10 pb-2.5 text-sm font-semibold text-white w-full"
                    >
                      <ChevronLeft className="h-4 w-4 text-[#9aa5b1]" strokeWidth={2.2} />
                      <span>Playback Speed</span>
                    </button>
                    <div className="space-y-1">
                      {SPEED_OPTIONS.map((sp) => (
                        <button
                          key={sp}
                          type="button"
                          onClick={() => {
                            setSpeed(sp);
                            setSettingsView('main');
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-white hover:bg-white/10"
                        >
                          <span>{sp === 1 ? '1.0x (Normal)' : `${sp}x`}</span>
                          {speed === sp && (
                            <Check className="h-4 w-4 text-[#1a98ff]" strokeWidth={2.4} />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Submenu: Subtitles (CC) */}
                {settingsView === 'subtitles' && (
                  <div className="p-3">
                    <button
                      type="button"
                      onClick={() => setSettingsView('main')}
                      className="mb-2 flex items-center gap-2 border-b border-white/10 pb-2.5 text-sm font-semibold text-white w-full"
                    >
                      <ChevronLeft className="h-4 w-4 text-[#9aa5b1]" strokeWidth={2.2} />
                      <span>Subtitles (CC)</span>
                    </button>
                    <div className="space-y-1">
                      {SUBTITLE_OPTIONS.map((lang) => (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => {
                            setSubtitle(lang);
                            setSettingsView('main');
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-white hover:bg-white/10"
                        >
                          <span>{lang}</span>
                          {subtitle === lang && (
                            <Check className="h-4 w-4 text-[#1a98ff]" strokeWidth={2.4} />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Submenu: Audio */}
                {settingsView === 'audio' && (
                  <div className="p-3">
                    <button
                      type="button"
                      onClick={() => setSettingsView('main')}
                      className="mb-2 flex items-center gap-2 border-b border-white/10 pb-2.5 text-sm font-semibold text-white w-full"
                    >
                      <ChevronLeft className="h-4 w-4 text-[#9aa5b1]" strokeWidth={2.2} />
                      <span>Audio</span>
                    </button>
                    <div className="space-y-1">
                      {AUDIO_OPTIONS.map((track) => (
                        <button
                          key={track}
                          type="button"
                          onClick={() => {
                            setAudioTrack(track);
                            setSettingsView('main');
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-white hover:bg-white/10"
                        >
                          <span>{track}</span>
                          {audioTrack === track && (
                            <Check className="h-4 w-4 text-[#1a98ff]" strokeWidth={2.4} />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Cast / Open Player in New Tab Popover */}
            {openPanel === 'cast' && (
              <div className="absolute right-0 top-11 z-40 max-h-[calc(100dvh-5.5rem)] w-64 overflow-y-auto overscroll-contain rounded-xl border border-white/15 bg-[#0f1722]/96 p-3 shadow-2xl backdrop-blur-md sm:top-12">
                <p className="px-1 pb-2 text-xs font-bold text-white">External Playback</p>
                <div className="space-y-1.5">
                  {parsedSource.safeUrl && (
                    <a
                      href={parsedSource.safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center gap-2.5 rounded-lg bg-white/8 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15"
                    >
                      <ExternalLink className="h-4 w-4 text-[#1a98ff]" strokeWidth={2} />
                      <span>Open video URL in new tab</span>
                    </a>
                  )}
                  {!standalone && (
                    <a
                      href={watchStandaloneHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center gap-2.5 rounded-lg bg-white/8 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15"
                    >
                      <Cast className="h-4 w-4 text-[#2de08d]" strokeWidth={2} />
                      <span>Open player in new tab</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* LAYER 3A: Amazon Prime Video Buffering Spinner (44px, 3px border, #0095ff accent, 800ms linear) */}
        <AnimatePresence>
          {isBuffering && (
            <motion.div
              key="player-loader"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              role="status"
              aria-live="polite"
              aria-label="Buffering video"
              className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/15"
            >
              <motion.div
                aria-hidden="true"
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
                className="h-[44px] w-[44px] rounded-full border-[3px] border-white/15 border-t-[#0095ff] border-r-[#0095ff]"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hold-to-2x Fast Forward Indicator Pill */}
        <AnimatePresence>
          {isHolding2x && !isEmbedVideo && (
            <motion.div
              key="hold-2x-pill"
              initial={{ opacity: 0, y: -8, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.94 }}
              transition={{ duration: 0.14 }}
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute left-1/2 top-14 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/20 bg-black/75 px-3.5 py-1.5 text-xs font-bold tracking-wide text-white shadow-xl backdrop-blur-md sm:top-16 sm:text-sm"
            >
              <span className="tabular-nums">2x</span>
              <FastForward className="h-3.5 w-3.5 fill-current text-[#2294ff] sm:h-4 sm:w-4" strokeWidth={2.2} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* LAYER 3B: Center Transport Controls (-10s | Translucent Circle Pause/Play | +10s) */}
        {!isEmbedVideo && (
          <div
            className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-10 transition-opacity duration-200 sm:gap-16 ${
              !isBuffering && !openPanel && !isHolding2x && (showControls || !isPlaying)
                ? 'opacity-100'
                : 'opacity-0'
            }`}
          >
            {/* Rewind 10s */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                seekBy(-10);
              }}
              aria-label="Rewind 10 seconds"
              className="pointer-events-auto relative flex h-12 w-12 items-center justify-center rounded-full text-white transition-transform hover:scale-110 hover:bg-white/10 active:scale-95 focus-visible:outline-2 focus-visible:outline-[#1a98ff] sm:h-14 sm:w-14"
            >
              <RotateCcw className="h-9 w-9 sm:h-10 sm:w-10" strokeWidth={1.7} />
              <span className="pointer-events-none absolute mt-0.5 font-sans text-[10px] font-bold tracking-tight text-white sm:text-[11px]">
                10
              </span>
            </button>

            {/* Large Translucent Circular Pause / Play Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                togglePlayPause();
              }}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="pointer-events-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/40 bg-black/35 text-white shadow-2xl backdrop-blur-[2px] transition-transform hover:scale-105 hover:bg-black/50 active:scale-95 focus-visible:outline-2 focus-visible:outline-[#1a98ff] sm:h-[74px] sm:w-[74px]"
            >
              {isPlaying ? (
                <Pause className="h-8 w-8 fill-current sm:h-9 sm:w-9" strokeWidth={1.6} />
              ) : (
                <Play className="ml-1 h-8 w-8 fill-current sm:h-9 sm:w-9" strokeWidth={1.6} />
              )}
            </button>

            {/* Forward 10s */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                seekBy(10);
              }}
              aria-label="Forward 10 seconds"
              className="pointer-events-auto relative flex h-12 w-12 items-center justify-center rounded-full text-white transition-transform hover:scale-110 hover:bg-white/10 active:scale-95 focus-visible:outline-2 focus-visible:outline-[#1a98ff] sm:h-14 sm:w-14"
            >
              <RotateCw className="h-9 w-9 sm:h-10 sm:w-10" strokeWidth={1.7} />
              <span className="pointer-events-none absolute mt-0.5 font-sans text-[10px] font-bold tracking-tight text-white sm:text-[11px]">
                10
              </span>
            </button>
          </div>
        )}

        {/* Simulated Closed Captions */}
        {!isEmbedVideo && subtitle !== 'Off' && (
          <div className="pointer-events-none absolute inset-x-4 bottom-24 z-10 flex justify-center">
            <p className="rounded bg-black/75 px-3.5 py-1.5 text-center text-xs font-medium text-white sm:text-sm">
              {subtitle.startsWith('Hindi')
                ? 'अभिषेक: “फुलेरा में हर नई शुरुआत का अपना हिसाब होता है।”'
                : 'Abhishek: "Every new beginning in Phulera comes with its own test."'}
            </p>
          </div>
        )}

        {/* LAYER 4: Bottom Scrubber & Transport Footer */}
        {!isEmbedVideo && (
          <div
            className={`absolute inset-x-0 bottom-0 z-10 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6 transition-opacity duration-200 sm:px-8 sm:pb-6 ${
              openPanel && openPanel !== 'url'
                ? 'pointer-events-none opacity-0'
                : showControls || !isPlaying
                  ? 'opacity-100'
                  : 'pointer-events-none opacity-0'
            }`}
          >
            {/* Full-Width Prime Blue Scrubber Track + Buffer Bar + Glowing Circular Thumb */}
            <div className="group relative flex h-5 items-center">
              <div className="relative h-[4px] w-full rounded-full bg-white/30">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-white/45 transition-all duration-300"
                  style={{ width: `${effectiveBufferedPct}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-[#2294ff]"
                  style={{ width: `${progressPct}%` }}
                />
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2294ff] shadow-[0_0_10px_rgba(34,148,255,0.8)] transition-transform group-hover:scale-115"
                  style={{ left: `${progressPct}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={duration}
                step={0.5}
                value={currentTime}
                onChange={(e) => seekTo(Number(e.target.value))}
                aria-label="Seek video timeline"
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </div>

            {/* Bottom Timestamp (Left) + Speed / HD / Volume (Right) */}
            <div className="mt-2.5 flex items-center justify-between gap-3">
              {/* Left: Elapsed / Total Timestamp */}
              <div className="flex min-w-0 items-center gap-3">
                <span className="whitespace-nowrap font-sans text-sm font-medium text-white tabular-nums sm:text-[15px]">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              {/* Right: [1.0x]  [HD]  [Volume] */}
              <div className="flex shrink-0 items-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => {
                    const idx = SPEED_OPTIONS.indexOf(
                      speed as (typeof SPEED_OPTIONS)[number]
                    );
                    setSpeed(SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length]);
                  }}
                  aria-label={`Playback speed ${effectiveSpeed}x`}
                  className={`rounded border px-2.5 py-0.5 font-sans text-xs font-semibold tabular-nums transition-colors sm:text-[13px] ${
                    isHolding2x
                      ? 'border-[#2294ff] bg-[#2294ff]/20 text-[#66b8ff]'
                      : 'border-white/65 text-white hover:border-white hover:bg-white/12'
                  }`}
                >
                  {effectiveSpeed.toFixed(effectiveSpeed % 1 === 0 ? 1 : 2)}x
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSettingsView('quality');
                    setOpenPanel('settings');
                  }}
                  aria-label={`Video quality ${qualityLabel}`}
                  className="rounded border border-white/80 px-2 py-0.5 font-sans text-xs font-bold tracking-wide text-white transition-colors hover:bg-white/12 sm:text-[13px]"
                >
                  {qualityBadge}
                </button>

                <div className="group/vol flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setVolume(next);
                      setMuted(next === 0);
                    }}
                    aria-label="Volume"
                    className="hidden h-1 w-16 cursor-pointer accent-[#2294ff] sm:group-hover/vol:block"
                  />
                  <button
                    type="button"
                    onClick={() => setMuted((prev) => !prev)}
                    aria-label={muted ? 'Unmute' : 'Mute'}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
                  >
                    {muted || volume === 0 ? (
                      <VolumeX className="h-5 w-5" strokeWidth={2} />
                    ) : (
                      <Volume2 className="h-5 w-5" strokeWidth={2} />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
