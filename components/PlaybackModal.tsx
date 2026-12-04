'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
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
  ChevronDown,
  FastForward,
  MonitorPlay,
  Captions,
  SkipForward,
  ListVideo,
  Lock,
  Unlock,
  PictureInPicture2,
  RefreshCw,
} from 'lucide-react';
import {
  DEFAULT_VIDEO_URL,
  SEASON_5_TRAILER_URL,
  SHOW_HERO_IMAGE,
  SEASONS_DATA,
  isEpisodePlayable,
  getEpisodePrimaryStreamUrl,
  type EpisodeItem,
} from '@/lib/panchayat-data';
import { parseVideoUrl, resolvePlayableStreamUrl } from '@/lib/video-url';
import {
  buildHlsQualityOptions,
  buildMultiSourceQualityOptions,
  getBadgeForHeight,
  type HlsLevelSummary,
  type QualityOptionItem,
} from '@/lib/video-quality';
import {
  buildEpisodeDownloadFilename,
  downloadDirectVideo,
  downloadHlsVideo,
} from '@/lib/video-download';
import { PrimeVectorIcon } from '@/components/PrimeVectorIcon';
import { PrimeLoadingSpinner } from '@/components/PrimeLoadingSpinner';

interface PlaybackModalProps {
  episode: EpisodeItem | null;
  isTrailer: boolean;
  trailerTitle?: string;
  initialUrl?: string;
  standalone?: boolean;
  onSelectEpisode?: (episode: EpisodeItem) => void;
  onClose: () => void;
}

const PROGRESS_STORAGE_KEY = 'panchayat_playback_progress_v1';
const PREFS_STORAGE_KEY = 'panchayat_player_prefs_v1';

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

function getSceneChapterLabel(seconds: number, totalDuration: number): string {
  if (seconds < 40) return 'Recap';
  if (seconds < 90) return 'Opening Credits';
  if (totalDuration > 0 && totalDuration - seconds <= 60) return 'End Credits';
  const part = Math.min(4, Math.floor((seconds / Math.max(1, totalDuration)) * 4) + 1);
  return `Act ${part}`;
}

function readAllSavedEpisodeProgress(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function readSavedEpisodeProgress(episodeId?: string): number | null {
  if (!episodeId || typeof window === 'undefined') return null;
  const map = readAllSavedEpisodeProgress();
  const saved = map[episodeId];
  return typeof saved === 'number' && Number.isFinite(saved) && saved > 5 ? saved : null;
}

function writeSavedEpisodeProgress(
  episodeId: string,
  timeSeconds: number,
  durationSeconds: number
): Record<string, number> {
  if (typeof window === 'undefined' || !episodeId) return {};
  try {
    const map = readAllSavedEpisodeProgress();
    if (durationSeconds > 0 && durationSeconds - timeSeconds <= 15) {
      map[episodeId] = -1;
    } else if (timeSeconds > 5) {
      map[episodeId] = Math.floor(timeSeconds);
    }
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(map));
    return map;
  } catch {
    return {};
  }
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
  const defaultStart = 0;
  const resolvedInitialUrl =
    initialUrl ||
    (isTrailer
      ? SEASON_5_TRAILER_URL
      : (getEpisodePrimaryStreamUrl(episode) || DEFAULT_VIDEO_URL));

  const [activeUrl, setActiveUrl] = useState(resolvedInitialUrl);
  const [urlInput, setUrlInput] = useState(resolvedInitialUrl);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [mediaLoadError, setMediaLoadError] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const [autoRetryCount, setAutoRetryCount] = useState(0);

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(defaultStart);
  const [duration, setDuration] = useState(defaultDuration);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [qualityLabel, setQualityLabel] = useState<string>('Auto (1080p)');
  const [qualityBadge, setQualityBadge] = useState<'4K' | 'HD' | 'SD'>('HD');
  const [selectedQualityId, setSelectedQualityId] = useState<string>('auto');
  const [hlsLevels, setHlsLevels] = useState<HlsLevelSummary[]>([]);
  const [activeHlsLevel, setActiveHlsLevel] = useState<number>(-1);
  const [subtitle, setSubtitle] = useState<string>('Off');
  const [audioTrack, setAudioTrack] = useState<string>('Hindi (Original)');
  const [autoPlayNext, setAutoPlayNext] = useState<boolean>(true);
  const [settingsView, setSettingsView] = useState<
    'main' | 'quality' | 'speed' | 'subtitles' | 'audio'
  >('main');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isCssFullscreen, setIsCssFullscreen] = useState(false);
  const [isPip, setIsPip] = useState(false);
  const [isScreenLocked, setIsScreenLocked] = useState(false);
  const [openPanel, setOpenPanel] = useState<
    'url' | 'subtitles' | 'settings' | 'cast' | 'episodes' | 'download' | null
  >(null);
  const [downloadState, setDownloadState] = useState<{
    active: boolean;
    quality: string;
    progress: number;
    statusText: string;
    error: string | null;
  }>({
    active: false,
    quality: '',
    progress: 0,
    statusText: '',
    error: null,
  });
  const [downloadRequest, setDownloadRequest] = useState<{
    url: string;
    quality: string;
  } | null>(null);
  const [selectorSeason, setSelectorSeason] = useState<number>(episode?.season ?? 1);
  const [seasonDropdownOpen, setSeasonDropdownOpen] = useState(false);
  const [savedProgressMap, setSavedProgressMap] = useState<Record<string, number>>({});
  const [comingSoonNotice, setComingSoonNotice] = useState<string | null>(null);
  const [showControls, setShowControls] = useState(true);
  const [isBuffering, setIsBuffering] = useState(true);
  const [bufferedPct, setBufferedPct] = useState(0);
  const [isHolding2x, setIsHolding2x] = useState(false);

  const [detectedVideoHeight, setDetectedVideoHeight] = useState<number | null>(null);
  const [detectedAudioList, setDetectedAudioList] = useState<string[] | null>(null);
  const [detectedSubtitleList, setDetectedSubtitleList] = useState<string[] | null>(null);

  // Timeline hover / scrubbing preview state
  const [isSeeking, setIsSeeking] = useState(false);
  const [seekPreviewTime, setSeekPreviewTime] = useState<number | null>(null);
  const [seekPreviewPct, setSeekPreviewPct] = useState<number>(0);

  // Next Episode & 10-second autoplay countdown state
  const [autoPlayCountdown, setAutoPlayCountdown] = useState<number | null>(null);
  const [autoPlayCancelled, setAutoPlayCancelled] = useState(false);
  const [isSwitchingEpisode, setIsSwitchingEpisode] = useState(false);
  const [switchingEpisodeId, setSwitchingEpisodeId] = useState<string | null>(null);

  // Resume playback banner state
  const [resumedFromTime, setResumedFromTime] = useState<number | null>(null);

  // Gesture feedback indicator state (horizontal swipe seek)
  const [gestureFeedback, setGestureFeedback] = useState<{
    side: 'left' | 'right' | 'center';
    label: string;
  } | null>(null);

  // 10-second backward & forward OTT button click animations & cumulative seek feedback
  const prefersReducedMotion = useReducedMotion();
  const [backwardSeekAnim, setBackwardSeekAnim] = useState<{
    seq: number;
    totalSeconds: number;
    active: boolean;
  }>({ seq: 0, totalSeconds: 0, active: false });
  const [forwardSeekAnim, setForwardSeekAnim] = useState<{
    seq: number;
    totalSeconds: number;
    active: boolean;
  }>({ seq: 0, totalSeconds: 0, active: false });

  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<{
    destroy: () => void;
    currentLevel: number;
    nextLevel: number;
  } | null>(null);
  const timelineTrackRef = useRef<HTMLDivElement>(null);
  const currentEpisodeCardRef = useRef<HTMLButtonElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const bufferTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const gestureTimerRef = useRef<number | null>(null);
  const backwardSeekTimerRef = useRef<number | null>(null);
  const forwardSeekTimerRef = useRef<number | null>(null);
  const latestTimeRef = useRef<number>(defaultStart);
  const resumeBannerTimerRef = useRef<number | null>(null);
  const pendingResumeTimeRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ time: number; x: number } | null>(null);
  const touchSwipeRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    swiping: boolean;
  } | null>(null);
  const didHold2xRef = useRef(false);
  const prevEpisodeKeyRef = useRef<string>(
    `${isTrailer ? 'trailer' : (episode?.id ?? 'default')}-${resolvedInitialUrl}`
  );

  const effectiveSpeed = isHolding2x ? 2 : speed;

  useEffect(() => {
    latestTimeRef.current = currentTime;
  }, [currentTime]);

  // Restore persisted user preferences and saved progress map on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = window.setTimeout(() => {
      setSavedProgressMap(readAllSavedEpisodeProgress());
      try {
        const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
        if (!raw) return;
        const prefs = JSON.parse(raw) as {
          speed?: number;
          qualityLabel?: string;
          qualityBadge?: '4K' | 'HD' | 'SD';
          subtitle?: string;
          audioTrack?: string;
          autoPlayNext?: boolean;
          volume?: number;
          muted?: boolean;
        };
        if (typeof prefs.speed === 'number') setSpeed(prefs.speed);
        if (typeof prefs.qualityLabel === 'string') setQualityLabel(prefs.qualityLabel);
        if (
          prefs.qualityBadge === '4K' ||
          prefs.qualityBadge === 'HD' ||
          prefs.qualityBadge === 'SD'
        ) {
          setQualityBadge(prefs.qualityBadge);
        }
        if (typeof prefs.subtitle === 'string') setSubtitle(prefs.subtitle);
        if (typeof prefs.audioTrack === 'string') setAudioTrack(prefs.audioTrack);
        if (typeof prefs.autoPlayNext === 'boolean') setAutoPlayNext(prefs.autoPlayNext);
        if (typeof prefs.volume === 'number') setVolume(prefs.volume);
        if (typeof prefs.muted === 'boolean') setMuted(prefs.muted);
      } catch {
        // Ignore storage read errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Automatically scroll the currently playing episode into view when opening the episode drawer
  useEffect(() => {
    if (openPanel !== 'episodes') return;
    const timer = window.setTimeout(() => {
      currentEpisodeCardRef.current?.scrollIntoView({
        block: 'nearest',
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [openPanel, selectorSeason, prefersReducedMotion]);

  // Persist user playback preferences across episode switches and sessions
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify({
          speed,
          qualityLabel,
          qualityBadge,
          subtitle,
          audioTrack,
          autoPlayNext,
          volume,
          muted,
        })
      );
    } catch {
      // Ignore storage write errors
    }
  }, [speed, qualityLabel, qualityBadge, subtitle, audioTrack, autoPlayNext, volume, muted]);

  // Load saved resume position on initial episode mount
  useEffect(() => {
    if (isTrailer || !episode?.id) return;
    const saved = readSavedEpisodeProgress(episode.id);
    if (!saved || saved <= 5 || saved >= (episode.durationSeconds ?? 2301) - 15) return;
    const timer = window.setTimeout(() => {
      pendingResumeTimeRef.current = saved;
      latestTimeRef.current = saved;
      setCurrentTime(saved);
      setResumedFromTime(saved);
      if (resumeBannerTimerRef.current) window.clearTimeout(resumeBannerTimerRef.current);
      resumeBannerTimerRef.current = window.setTimeout(() => {
        setResumedFromTime(null);
      }, 5000);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      if (resumeBannerTimerRef.current) window.clearTimeout(resumeBannerTimerRef.current);
    };
  }, [episode?.durationSeconds, episode?.id, isTrailer]);

  // Synchronize in-place episode switches without refreshing the page or resetting preferences
  useEffect(() => {
    const nextKey = `${isTrailer ? 'trailer' : (episode?.id ?? 'default')}-${resolvedInitialUrl}`;
    if (prevEpisodeKeyRef.current === nextKey) return;
    prevEpisodeKeyRef.current = nextKey;

    const nextDuration = isTrailer ? 148 : (episode?.durationSeconds ?? 2301);
    const saved = !isTrailer && episode?.id ? readSavedEpisodeProgress(episode.id) : null;
    const resumeTarget =
      saved && saved > 5 && saved < nextDuration - 15 ? saved : 0;

    const timer = window.setTimeout(() => {
      pendingResumeTimeRef.current = resumeTarget > 0 ? resumeTarget : null;
      latestTimeRef.current = resumeTarget;
      setActiveUrl(resolvedInitialUrl);
      setUrlInput(resolvedInitialUrl);
      setUrlError(null);
      setMediaLoadError(false);
      setAutoRetryCount(0);
      setDuration(nextDuration);
      setCurrentTime(resumeTarget);
      setBufferedPct(0);
      setIsBuffering(true);
      setIsPlaying(true);
      setAutoPlayCountdown(null);
      setAutoPlayCancelled(false);
      setIsSwitchingEpisode(false);
      setSwitchingEpisodeId(null);
      setDetectedVideoHeight(null);
      setDetectedAudioList(null);
      setDetectedSubtitleList(null);
      setHlsLevels([]);
      setActiveHlsLevel(-1);
      setSelectedQualityId('auto');
      setSavedProgressMap(readAllSavedEpisodeProgress());
      if (episode?.season) {
        setSelectorSeason(episode.season);
      }
      if (resumeTarget > 0) {
        setResumedFromTime(resumeTarget);
        if (resumeBannerTimerRef.current) window.clearTimeout(resumeBannerTimerRef.current);
        resumeBannerTimerRef.current = window.setTimeout(() => {
          setResumedFromTime(null);
        }, 5000);
      } else {
        setResumedFromTime(null);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [episode?.durationSeconds, episode?.id, episode?.season, isTrailer, resolvedInitialUrl]);

  // Persist current playback timestamp periodically for Resume Playback
  useEffect(() => {
    if (isTrailer || !episode?.id || currentTime <= 5) return;
    const timer = window.setTimeout(() => {
      const updated = writeSavedEpisodeProgress(episode.id, currentTime, duration);
      setSavedProgressMap(updated);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [currentTime, duration, episode?.id, isTrailer]);

  const parsedSource = useMemo(() => parseVideoUrl(activeUrl), [activeUrl]);
  const isNativeVideo =
    (parsedSource.kind === 'direct' || parsedSource.kind === 'hls') &&
    Boolean(parsedSource.safeUrl) &&
    !mediaLoadError;
  const isEmbedVideo = parsedSource.kind === 'embed' && Boolean(parsedSource.embedUrl);

  // Filter quality levels, audio tracks, and subtitles to those available in the active source
  const episodeVideoSources = episode?.videoSources;
  const availableQualityOptions = useMemo<QualityOptionItem[]>(() => {
    if (parsedSource.kind === 'hls' && hlsLevels.length > 0) {
      return buildHlsQualityOptions(hlsLevels, activeHlsLevel);
    }

    if (episodeVideoSources && Object.keys(episodeVideoSources).length > 0) {
      const { options } = buildMultiSourceQualityOptions(
        episodeVideoSources,
        parsedSource.safeUrl,
        detectedVideoHeight
      );
      const available = options.filter((opt) => opt.available);
      if (available.length > 0) {
        return available;
      }
    }

    if (!isNativeVideo) {
      return QUALITY_MENU_OPTIONS.map((opt, idx) => ({
        id: idx === 0 ? 'auto' : `preset-${idx}`,
        key: idx === 0 ? 'auto' : '1080p',
        label: opt.label,
        shortLabel: opt.label,
        badge: opt.badge,
        available: true,
        isAuto: idx === 0,
      }));
    }

    if (detectedVideoHeight && detectedVideoHeight >= 2160) {
      return QUALITY_MENU_OPTIONS.map((opt, idx) => ({
        id: idx === 0 ? 'auto' : `preset-${idx}`,
        key: idx === 0 ? 'auto' : '1080p',
        label: opt.label,
        shortLabel: opt.label,
        badge: opt.badge,
        available: true,
        isAuto: idx === 0,
      }));
    }

    if (detectedVideoHeight && detectedVideoHeight > 0 && detectedVideoHeight <= 720) {
      return [
        {
          id: 'auto',
          key: 'auto',
          label: `Auto (${detectedVideoHeight}p)`,
          shortLabel: `${detectedVideoHeight}p`,
          badge: getBadgeForHeight(detectedVideoHeight),
          available: true,
          isAuto: true,
        },
        {
          id: '720p',
          key: '720p',
          label: '720p HD',
          shortLabel: '720p',
          badge: 'HD',
          available: true,
        },
        {
          id: '480p',
          key: '480p',
          label: '480p SD',
          shortLabel: '480p',
          badge: 'SD',
          available: true,
        },
      ];
    }

    if (parsedSource.kind === 'direct') {
      return [
        {
          id: 'auto',
          key: 'auto',
          label: 'Auto (1080p)',
          shortLabel: '1080p',
          badge: 'HD',
          available: true,
          isAuto: true,
        },
        {
          id: '1080p',
          key: '1080p',
          label: '1080p Full HD',
          shortLabel: '1080p',
          badge: 'HD',
          available: true,
        },
      ];
    }

    return QUALITY_MENU_OPTIONS.filter((opt) => opt.badge !== '4K').map((opt, idx) => ({
      id: idx === 0 ? 'auto' : `preset-${idx}`,
      key: idx === 0 ? 'auto' : '1080p',
      label: opt.label,
      shortLabel: opt.label,
      badge: opt.badge,
      available: true,
      isAuto: idx === 0,
    }));
  }, [
    parsedSource.kind,
    parsedSource.safeUrl,
    hlsLevels,
    activeHlsLevel,
    episodeVideoSources,
    isNativeVideo,
    detectedVideoHeight,
  ]);

  const activeQualityOption = useMemo(() => {
    return (
      availableQualityOptions.find((opt) => opt.id === selectedQualityId) ??
      availableQualityOptions.find((opt) => opt.label === qualityLabel) ??
      availableQualityOptions[0]
    );
  }, [availableQualityOptions, selectedQualityId, qualityLabel]);

  const displayedQualityLabel = activeQualityOption?.label ?? qualityLabel;

  const handleSelectQualityOption = (opt: QualityOptionItem) => {
    setSelectedQualityId(opt.id);
    setQualityLabel(opt.label);
    setQualityBadge(opt.badge);

    if (hlsRef.current && typeof opt.hlsLevel === 'number') {
      hlsRef.current.currentLevel = opt.hlsLevel;
      hlsRef.current.nextLevel = opt.hlsLevel;
      if (opt.hlsLevel >= 0) {
        setActiveHlsLevel(opt.hlsLevel);
      }
      setSettingsView('main');
      return;
    }

    if (opt.isAuto && episode?.hlsUrl && activeUrl !== episode.hlsUrl) {
      pendingResumeTimeRef.current = latestTimeRef.current;
      setMediaLoadError(false);
      setIsBuffering(true);
      setActiveUrl(episode.hlsUrl);
      setSettingsView('main');
      return;
    }

    if (opt.url && opt.url !== activeUrl) {
      pendingResumeTimeRef.current = latestTimeRef.current;
      setMediaLoadError(false);
      setIsBuffering(true);
      setActiveUrl(opt.url);
      setSettingsView('main');
      return;
    }

    triggerPreviewBuffer(420);
    setSettingsView('main');
  };

  const availableAudioOptions = useMemo(() => {
    if (detectedAudioList && detectedAudioList.length > 0) {
      return detectedAudioList;
    }
    if (isNativeVideo && parsedSource.kind === 'direct') {
      return ['Hindi (Original)'];
    }
    return [...AUDIO_OPTIONS];
  }, [detectedAudioList, isNativeVideo, parsedSource.kind]);

  const availableSubtitleOptions = useMemo(() => {
    if (detectedSubtitleList && detectedSubtitleList.length > 0) {
      return detectedSubtitleList;
    }
    if (isNativeVideo && parsedSource.kind === 'direct') {
      return ['Off', 'English [CC]', 'Hindi [CC]'];
    }
    return [...SUBTITLE_OPTIONS];
  }, [detectedSubtitleList, isNativeVideo, parsedSource.kind]);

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
          videoEl?.webkitDisplayingFullscreen ||
          isCssFullscreen
      );

      if (!currentlyFullscreen) {
        if (stageEl?.requestFullscreen) {
          await stageEl.requestFullscreen();
        } else if (stageEl?.webkitRequestFullscreen) {
          await stageEl.webkitRequestFullscreen();
        } else if (videoEl?.webkitEnterFullscreen) {
          videoEl.webkitEnterFullscreen();
          return;
        } else {
          setIsCssFullscreen(true);
          setIsFullscreen(true);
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
        } else {
          setIsCssFullscreen(false);
          setIsFullscreen(false);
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
      // Fallback to native iOS video fullscreen or CSS container fullscreen if restricted
      try {
        if (videoEl?.webkitEnterFullscreen) {
          videoEl.webkitEnterFullscreen();
        } else {
          setIsCssFullscreen((prev) => {
            const next = !prev;
            setIsFullscreen(next);
            return next;
          });
        }
      } catch {
        setIsCssFullscreen((prev) => {
          const next = !prev;
          setIsFullscreen(next);
          return next;
        });
      }
    }
  };

  // Attach HLS or direct HTML5 video stream when applicable
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !parsedSource.safeUrl || mediaLoadError) return;
    if (parsedSource.kind !== 'direct' && parsedSource.kind !== 'hls') return;

    let hlsInstance: { destroy: () => void; currentLevel: number; nextLevel: number } | null = null;
    let cancelled = false;
    const abortController = new AbortController();

    const attachSource = async () => {
      if (parsedSource.kind === 'hls') {
        setHlsLevels([]);
        setActiveHlsLevel(-1);
        let attachedWithHlsJs = false;

        try {
          const mod = await import('hls.js');
          const Hls = mod.default;
          if (cancelled) return;

          if (Hls.isSupported()) {
            attachedWithHlsJs = true;
            let networkRecoveryAttempts = 0;
            let mediaRecoveryAttempts = 0;

            const hls = new Hls({
              enableWorker: true,
              lowLatencyMode: false,
              backBufferLength: 60,
            });
            hls.loadSource(parsedSource.safeUrl!);
            hls.attachMedia(videoEl);

            hls.on(Hls.Events.MANIFEST_PARSED, () => {
              if (cancelled) return;
              const levels: HlsLevelSummary[] = hls.levels.map((lvl, index) => ({
                index,
                height: lvl.height || 0,
                width: lvl.width || 0,
                bitrate: lvl.bitrate || 0,
              }));
              setHlsLevels(levels);
              setActiveHlsLevel(hls.currentLevel);

              const bestHeight = levels.reduce((max, item) => Math.max(max, item.height), 0);
              if (bestHeight > 0) {
                setDetectedVideoHeight(bestHeight);
                setQualityBadge(getBadgeForHeight(bestHeight));
              }

              videoEl.play().catch(() => {
                // Autoplay may be blocked by browser policy; user can click play
              });
            });

            hls.on(Hls.Events.LEVEL_SWITCHED, (_evt, data) => {
              if (cancelled) return;
              setActiveHlsLevel(data.level);
              const switched = hls.levels[data.level];
              if (switched?.height) {
                setDetectedVideoHeight(switched.height);
                setQualityBadge(getBadgeForHeight(switched.height));
              }
            });

            hls.on(Hls.Events.ERROR, (_evt, data) => {
              if (cancelled || !data.fatal) return;
              if (data.type === Hls.ErrorTypes.NETWORK_ERROR && networkRecoveryAttempts < 2) {
                networkRecoveryAttempts += 1;
                hls.startLoad();
                return;
              }
              if (data.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRecoveryAttempts < 2) {
                mediaRecoveryAttempts += 1;
                hls.recoverMediaError();
                return;
              }
              hls.destroy();
              hlsRef.current = null;
              setMediaLoadError(true);
            });

            hlsInstance = hls;
            hlsRef.current = hls;
          }
        } catch {
          if (cancelled) return;
        }

        if (!attachedWithHlsJs) {
          if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
            videoEl.src = parsedSource.safeUrl!;
          } else {
            setMediaLoadError(true);
            return;
          }
        }
      } else {
        setHlsLevels([]);
        setActiveHlsLevel(-1);
        let playableUrl = parsedSource.safeUrl!;
        try {
          playableUrl = await resolvePlayableStreamUrl(
            parsedSource.safeUrl!,
            abortController.signal
          );
        } catch (err) {
          if (
            cancelled ||
            abortController.signal.aborted ||
            (err instanceof DOMException && err.name === 'AbortError')
          ) {
            return;
          }
        }
        if (cancelled) return;
        videoEl.src = playableUrl;
      }

      if (!cancelled) {
        videoEl.volume = volume;
        videoEl.muted = muted;
        videoEl.playbackRate = effectiveSpeed;
        videoEl.play().catch(() => {
          // Autoplay may be blocked by browser policy; user can click play
        });
      }
    };

    attachSource();

    return () => {
      cancelled = true;
      abortController.abort();
      if (hlsInstance) {
        hlsInstance.destroy();
      }
      hlsRef.current = null;
      videoEl.removeAttribute('src');
      videoEl.load();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parsedSource.kind, parsedSource.safeUrl, mediaLoadError, retryNonce]);

  // Sync HTML5 video volume, mute, and playback rate (including hold-to-2x)
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !isNativeVideo) return;
    videoEl.volume = volume;
    videoEl.muted = muted;
    videoEl.playbackRate = effectiveSpeed;
  }, [volume, muted, effectiveSpeed, isNativeVideo]);

  // Picture-in-Picture event synchronization
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    const onEnterPip = () => setIsPip(true);
    const onLeavePip = () => setIsPip(false);
    videoEl.addEventListener('enterpictureinpicture', onEnterPip);
    videoEl.addEventListener('leavepictureinpicture', onLeavePip);
    return () => {
      videoEl.removeEventListener('enterpictureinpicture', onEnterPip);
      videoEl.removeEventListener('leavepictureinpicture', onLeavePip);
    };
  }, [isNativeVideo]);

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

  // Next available playable episode across current season or next season
  const nextEpisode = useMemo(() => {
    if (isTrailer || !episode) return null;
    const seasonObj = SEASONS_DATA.find((s) => s.seasonNumber === episode.season);
    if (!seasonObj) return null;
    const sameSeasonNext = seasonObj.episodes.find((ep) => ep.number === episode.number + 1);
    if (isEpisodePlayable(sameSeasonNext)) {
      return sameSeasonNext ?? null;
    }
    const nextSeasonObj = SEASONS_DATA.find(
      (s) => s.seasonNumber === episode.season + 1
    );
    const firstPlayableOfNextSeason =
      nextSeasonObj?.episodes.find((ep) => isEpisodePlayable(ep)) ?? null;
    return firstPlayableOfNextSeason;
  }, [episode, isTrailer]);

  const handleGoToNextEpisode = () => {
    if (!nextEpisode || !isEpisodePlayable(nextEpisode) || !onSelectEpisode || isSwitchingEpisode) {
      return;
    }
    if (episode?.id && !isTrailer) {
      const updated = writeSavedEpisodeProgress(episode.id, duration, duration);
      setSavedProgressMap(updated);
    }
    setIsSwitchingEpisode(true);
    setSwitchingEpisodeId(nextEpisode.id);
    setAutoPlayCountdown(null);
    setAutoPlayCancelled(false);
    onSelectEpisode(nextEpisode);
  };

  const handleSelectEpisodeFromMenu = (targetEp: EpisodeItem) => {
    if (!isEpisodePlayable(targetEp)) {
      setComingSoonNotice('Coming Soon - Season 5 releases December 3, 2026');
      window.setTimeout(() => setComingSoonNotice(null), 3200);
      return;
    }
    if (!onSelectEpisode || isSwitchingEpisode) return;
    if (episode?.id && targetEp.id === episode.id) {
      setSeasonDropdownOpen(false);
      setOpenPanel(null);
      return;
    }
    if (episode?.id && !isTrailer && latestTimeRef.current > 5) {
      const updated = writeSavedEpisodeProgress(episode.id, latestTimeRef.current, duration);
      setSavedProgressMap(updated);
    }
    setIsSwitchingEpisode(true);
    setSwitchingEpisodeId(targetEp.id);
    setAutoPlayCountdown(null);
    setAutoPlayCancelled(false);
    setSeasonDropdownOpen(false);
    setOpenPanel(null);
    onSelectEpisode(targetEp);
  };

  // 10-second countdown timer after playback ends when autoplay is enabled
  useEffect(() => {
    if (autoPlayCountdown === null || autoPlayCancelled) return;
    const delay = autoPlayCountdown <= 0 ? 0 : 1000;
    const timer = window.setTimeout(() => {
      if (autoPlayCountdown <= 1) {
        handleGoToNextEpisode();
      } else {
        setAutoPlayCountdown((prev) => (prev !== null ? prev - 1 : null));
      }
    }, delay);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlayCountdown, autoPlayCancelled]);

  // Simulated timer when displaying poster / external download URL
  useEffect(() => {
    if (isNativeVideo || isEmbedVideo || !isPlaying || isBuffering) return;
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        if (prev + effectiveSpeed >= duration) {
          setIsPlaying(false);
          if (nextEpisode && onSelectEpisode && autoPlayNext && !autoPlayCancelled) {
            setAutoPlayCountdown(10);
          }
          return duration;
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
    autoPlayCancelled,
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

  const showGesturePill = (side: 'left' | 'right' | 'center', label: string) => {
    setGestureFeedback({ side, label });
    if (gestureTimerRef.current) {
      window.clearTimeout(gestureTimerRef.current);
    }
    gestureTimerRef.current = window.setTimeout(() => {
      setGestureFeedback(null);
    }, 650);
  };

  const togglePlayPause = () => {
    if (isScreenLocked) {
      revealControls();
      return;
    }
    if (autoPlayCountdown !== null) {
      setAutoPlayCountdown(null);
    }
    if (isNativeVideo && videoRef.current) {
      if (videoRef.current.paused) {
        if (videoRef.current.currentTime >= duration - 0.5) {
          videoRef.current.currentTime = 0;
          setCurrentTime(0);
        }
        videoRef.current.play().catch(() => {});
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }
    if (!isPlaying && currentTime >= duration - 0.5) {
      setCurrentTime(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const startHold2x = (e: React.PointerEvent<HTMLElement>) => {
    if (isEmbedVideo || openPanel || isScreenLocked) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, [role="switch"], [data-timeline="true"]')) return;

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

  const seekTo = (nextTime: number) => {
    const clamped = Math.max(0, Math.min(duration, nextTime));
    latestTimeRef.current = clamped;
    setCurrentTime(clamped);
    if (clamped < duration - 1) {
      setAutoPlayCountdown(null);
      setAutoPlayCancelled(false);
    }
    if (isNativeVideo && videoRef.current) {
      setIsBuffering(true);
      videoRef.current.currentTime = clamped;
    } else {
      triggerPreviewBuffer(360);
    }
  };

  const seekBy = (delta: number) => {
    seekTo(latestTimeRef.current + delta);
  };

  const triggerTenSecondSeek = (direction: 'backward' | 'forward') => {
    const delta = direction === 'forward' ? 10 : -10;
    revealControls();
    seekTo(latestTimeRef.current + delta);

    if (direction === 'backward') {
      if (forwardSeekTimerRef.current) {
        window.clearTimeout(forwardSeekTimerRef.current);
        forwardSeekTimerRef.current = null;
      }
      setForwardSeekAnim((prev) => (prev.active ? { ...prev, active: false, totalSeconds: 0 } : prev));
      setBackwardSeekAnim((prev) => ({
        seq: prev.seq + 1,
        totalSeconds: prev.active ? prev.totalSeconds - 10 : -10,
        active: true,
      }));
      if (backwardSeekTimerRef.current) {
        window.clearTimeout(backwardSeekTimerRef.current);
      }
      backwardSeekTimerRef.current = window.setTimeout(() => {
        setBackwardSeekAnim((prev) => ({ ...prev, active: false, totalSeconds: 0 }));
      }, 900);
    } else {
      if (backwardSeekTimerRef.current) {
        window.clearTimeout(backwardSeekTimerRef.current);
        backwardSeekTimerRef.current = null;
      }
      setBackwardSeekAnim((prev) => (prev.active ? { ...prev, active: false, totalSeconds: 0 } : prev));
      setForwardSeekAnim((prev) => ({
        seq: prev.seq + 1,
        totalSeconds: prev.active ? prev.totalSeconds + 10 : 10,
        active: true,
      }));
      if (forwardSeekTimerRef.current) {
        window.clearTimeout(forwardSeekTimerRef.current);
      }
      forwardSeekTimerRef.current = window.setTimeout(() => {
        setForwardSeekAnim((prev) => ({ ...prev, active: false, totalSeconds: 0 }));
      }, 900);
    }
  };

  useEffect(() => {
    return () => {
      if (backwardSeekTimerRef.current) window.clearTimeout(backwardSeekTimerRef.current);
      if (forwardSeekTimerRef.current) window.clearTimeout(forwardSeekTimerRef.current);
    };
  }, []);

  const handleCancelDownload = useCallback(() => {
    setDownloadRequest(null);
    setDownloadState({
      active: false,
      quality: '',
      progress: 0,
      statusText: '',
      error: null,
    });
  }, []);

  const handleStartEpisodeDownload = useCallback(
    (targetUrl: string, qualityKey: string) => {
      if (downloadRequest) return;
      setDownloadRequest({ url: targetUrl, quality: qualityKey });
    },
    [downloadRequest]
  );

  useEffect(() => {
    if (!downloadRequest) return;
    const { url: targetUrl, quality: qualityKey } = downloadRequest;
    const controller = new AbortController();
    let cancelled = false;

    const epSeason = episode?.season ?? 5;
    const epNumber = episode?.number ?? 1;
    const epTitle = isTrailer ? (trailerTitle || 'Trailer') : (episode?.title ?? 'Episode');
    const targetParsed = parseVideoUrl(targetUrl);

    const runDownload = async () => {
      setDownloadState({
        active: true,
        quality: qualityKey,
        progress: 0,
        statusText:
          targetParsed.kind === 'hls'
            ? `Preparing ${qualityKey} stream...`
            : `Resolving ${qualityKey} download link...`,
        error: null,
      });

      try {
        if (targetParsed.kind === 'hls') {
          const filename = buildEpisodeDownloadFilename(
            epSeason,
            epNumber,
            epTitle,
            qualityKey,
            'ts'
          );
          await downloadHlsVideo(
            targetParsed.safeUrl || targetUrl,
            filename,
            (pct, done, total) => {
              if (cancelled) return;
              setDownloadState((prev) => ({
                ...prev,
                progress: pct,
                statusText: `Downloading ${qualityKey} (${done}/${total}) · ${pct}%`,
              }));
            },
            controller.signal
          );
          if (!cancelled) {
            setDownloadState({
              active: false,
              quality: qualityKey,
              progress: 100,
              statusText: `${qualityKey} download saved`,
              error: null,
            });
          }
        } else {
          const filename = buildEpisodeDownloadFilename(
            epSeason,
            epNumber,
            epTitle,
            qualityKey,
            'mkv'
          );
          await downloadDirectVideo(
            targetParsed.safeUrl || targetUrl,
            filename,
            controller.signal
          );
          if (!cancelled) {
            setDownloadState({
              active: false,
              quality: qualityKey,
              progress: 100,
              statusText: `${qualityKey} download started`,
              error: null,
            });
          }
        }
      } catch (err) {
        if (
          cancelled ||
          controller.signal.aborted ||
          (err instanceof DOMException && err.name === 'AbortError')
        ) {
          return;
        }
        setDownloadState({
          active: false,
          quality: '',
          progress: 0,
          statusText: '',
          error: 'Download could not complete. Please try again or pick another quality.',
        });
      } finally {
        if (!cancelled) {
          setDownloadRequest(null);
        }
      }
    };

    runDownload();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [downloadRequest, episode?.number, episode?.season, episode?.title, isTrailer, trailerTitle]);

  const handleVideoSurfaceClick = (e: React.MouseEvent<HTMLElement>) => {
    if (didHold2xRef.current) {
      didHold2xRef.current = false;
      return;
    }
    if (isScreenLocked) {
      revealControls();
      return;
    }
    if (openPanel) {
      setSeasonDropdownOpen(false);
      setOpenPanel(null);
      return;
    }
    // Double-tap / double-click gesture on left 34% (-10s) or right 34% (+10s)
    const rect = stageRef.current?.getBoundingClientRect();
    const now = e.timeStamp;
    if (rect && rect.width > 0) {
      const relX = (e.clientX - rect.left) / rect.width;
      const last = lastTapRef.current;
      if (last && now - last.time < 300 && Math.abs(e.clientX - last.x) < 80) {
        lastTapRef.current = null;
        if (relX < 0.34) {
          triggerTenSecondSeek('backward');
          return;
        }
        if (relX > 0.66) {
          triggerTenSecondSeek('forward');
          return;
        }
      }
      lastTapRef.current = { time: now, x: e.clientX };
    }

    // Tapping anywhere on the video toggles overlay visibility instead of pausing playback
    if (showControls && isPlaying) {
      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
      }
      setShowControls(false);
    } else {
      revealControls();
    }
  };

  const handleStageTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, [role="switch"], [data-timeline="true"]')) {
      revealControls();
      return;
    }
    if (isScreenLocked || openPanel || isEmbedVideo || e.touches.length !== 1) return;
    const touch = e.touches[0];
    touchSwipeRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: currentTime,
      swiping: false,
    };
  };

  const handleStageTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const swipe = touchSwipeRef.current;
    if (!swipe || isScreenLocked || isHolding2x || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - swipe.startX;
    const dy = touch.clientY - swipe.startY;
    if (!swipe.swiping) {
      if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        swipe.swiping = true;
        if (holdTimerRef.current) {
          window.clearTimeout(holdTimerRef.current);
          holdTimerRef.current = null;
        }
      } else {
        return;
      }
    }
    const stageWidth = stageRef.current?.clientWidth || 360;
    const deltaSeconds = Math.round((dx / stageWidth) * 90);
    const targetTime = Math.max(0, Math.min(duration, swipe.startTime + deltaSeconds));
    showGesturePill(
      'center',
      `${deltaSeconds >= 0 ? '+' : ''}${deltaSeconds}s · ${formatTime(targetTime)}`
    );
  };

  const handleStageTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const swipe = touchSwipeRef.current;
    touchSwipeRef.current = null;
    if (!swipe || !swipe.swiping || e.changedTouches.length === 0) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - swipe.startX;
    const stageWidth = stageRef.current?.clientWidth || 360;
    const deltaSeconds = Math.round((dx / stageWidth) * 90);
    if (Math.abs(deltaSeconds) >= 2) {
      didHold2xRef.current = true;
      seekTo(swipe.startTime + deltaSeconds);
    }
  };

  useEffect(() => {
    const onGlobalRelease = () => {
      if (holdTimerRef.current) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      setIsHolding2x(false);
      setIsSeeking(false);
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

  const handleTimelinePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const trackEl = timelineTrackRef.current;
    if (!trackEl || duration <= 0) return;
    const rect = trackEl.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setSeekPreviewPct(ratio * 100);
    setSeekPreviewTime(ratio * duration);
  };

  const handleRetryStream = () => {
    setMediaLoadError(false);
    setIsBuffering(true);
    setRetryNonce((prev) => prev + 1);
  };

  const togglePictureInPicture = async () => {
    const videoEl = videoRef.current as (HTMLVideoElement & {
      requestPictureInPicture?: () => Promise<PictureInPictureWindow>;
      webkitSetPresentationMode?: (mode: 'inline' | 'picture-in-picture') => void;
      webkitPresentationMode?: string;
    }) | null;
    const doc = document as Document & {
      pictureInPictureElement?: Element | null;
      exitPictureInPicture?: () => Promise<void>;
    };
    if (!videoEl || !isNativeVideo) return;
    try {
      if (doc.pictureInPictureElement) {
        await doc.exitPictureInPicture?.();
        setIsPip(false);
      } else if (videoEl.requestPictureInPicture) {
        await videoEl.requestPictureInPicture();
        setIsPip(true);
      } else if (videoEl.webkitSetPresentationMode) {
        const nextMode =
          videoEl.webkitPresentationMode === 'picture-in-picture'
            ? 'inline'
            : 'picture-in-picture';
        videoEl.webkitSetPresentationMode(nextMode);
        setIsPip(nextMode === 'picture-in-picture');
      }
    } catch {
      // Picture-in-Picture may not be supported on some embedded browsers
    }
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
        } else if (isCssFullscreen) {
          setIsCssFullscreen(false);
          setIsFullscreen(false);
        } else if (!standalone) {
          onClose();
        }
      }
      if (isScreenLocked) return;
      if (e.key === ' ') {
        e.preventDefault();
        togglePlayPause();
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        triggerTenSecondSeek('backward');
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        triggerTenSecondSeek('forward');
      }
      if (e.key.toLowerCase() === 'm') {
        setMuted((prev) => !prev);
      }
      if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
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
        setIsCssFullscreen(false);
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

  const handleLoadCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const check = parseVideoUrl(urlInput);
    if (!check.safeUrl) {
      setUrlError('Enter a valid http:// or https:// video URL');
      return;
    }
    setUrlError(null);
    setMediaLoadError(false);
    setAutoRetryCount(0);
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

  // Contextual Skip Recap / Skip Intro windows
  const skipCue = useMemo<{ label: 'Skip Recap' | 'Skip Intro'; targetTime: number } | null>(() => {
    if (isTrailer || !episode) return null;
    const epNum = episode.number;
    if (epNum > 1 && currentTime >= 5 && currentTime <= 38) {
      return { label: 'Skip Recap', targetTime: 40 };
    }
    if (epNum === 1 && currentTime >= 8 && currentTime <= 55) {
      return { label: 'Skip Intro', targetTime: 56 };
    }
    if (epNum > 1 && currentTime >= 42 && currentTime <= 88) {
      return { label: 'Skip Intro', targetTime: 90 };
    }
    return null;
  }, [currentTime, episode, isTrailer]);

  // Show Next Episode button during the final 60 seconds or during post-playback countdown
  const showNextEpisodeButton = Boolean(
    !isTrailer &&
      nextEpisode &&
      isEpisodePlayable(nextEpisode) &&
      onSelectEpisode &&
      !isScreenLocked &&
      ((duration > 0 && duration - currentTime <= 60 && currentTime > 0) ||
        autoPlayCountdown !== null ||
        (duration > 0 && currentTime >= duration - 0.5))
  );

  const activeSelectorSeasonObj = useMemo(
    () =>
      SEASONS_DATA.find((s) => s.seasonNumber === selectorSeason) ?? SEASONS_DATA[0],
    [selectorSeason]
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      role={standalone ? undefined : 'dialog'}
      aria-modal={standalone ? undefined : true}
      aria-label={`Panchayat - ${episodeLabel}`}
      className="fixed inset-0 z-50 flex flex-col bg-black text-[#F5F5F5]"
    >
      {/* Top Prime Video Player Navigation Header (hidden in fullscreen so video fills 100% viewport) */}
      {!isFullscreen && !isCssFullscreen && (
      <header className="relative z-30 flex h-14 shrink-0 items-center justify-between border-b border-white/[0.08] bg-black px-4 sm:h-16 sm:px-7 max-lg:landscape:hidden">
        <div className="flex items-center gap-7">
          {/* "amazon prime" Brand Lockup */}
          <button
            type="button"
            onClick={onClose}
            className="flex items-baseline gap-1.5 focus-visible:outline-2 focus-visible:outline-white"
          >
            <span className="relative inline-flex flex-col items-center leading-none">
              <span className="font-display text-[19px] font-bold tracking-tight text-white sm:text-[21px]">
                amazon
              </span>
              <PrimeVectorIcon
                iconId="prime-smile-arc"
                size={46}
                color="#FFFFFF"
                className="mt-0.5 h-[11px] w-[46px]"
              />
            </span>
            <span className="font-display text-[19px] font-bold tracking-tight text-white sm:text-[21px]">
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
                ? 'bg-white/20 text-white'
                : 'text-white hover:bg-white/10'
            }`}
          >
            <Search className="h-5 w-5" strokeWidth={2} />
          </button>

          {(episode?.downloadUrl || episode?.videoSources || parsedSource.safeUrl) && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setSeasonDropdownOpen(false);
                  setOpenPanel((prev) => (prev === 'download' ? null : 'download'));
                }}
                aria-label="Download episode video"
                aria-expanded={openPanel === 'download'}
                title={
                  episode?.fileSize
                    ? `Download 1080p (${episode.fileSize})`
                    : 'Download video'
                }
                className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                  openPanel === 'download' || downloadState.active
                    ? 'bg-white/20 text-white'
                    : 'text-white hover:bg-white/10'
                }`}
              >
                <Download className="h-5 w-5" strokeWidth={2} />
                {downloadState.active && (
                  <span className="absolute -bottom-0.5 right-0.5 rounded bg-white px-1 text-[9px] font-bold leading-tight text-black tabular-nums">
                    {downloadState.progress}%
                  </span>
                )}
              </button>

              <AnimatePresence>
                {openPanel === 'download' && (
                  <motion.div
                    key="download-popover"
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    role="dialog"
                    aria-label="Download episode"
                    className="ott-glass-surface ott-thin-scrollbar absolute right-0 top-[calc(100%+8px)] z-50 w-[290px] max-w-[calc(100vw-24px)] origin-top-right overflow-hidden rounded-[14px] p-3 text-[#F5F5F5]"
                  >
                    <div className="mb-2 flex items-center justify-between border-b border-white/[0.08] pb-2">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[#F5F5F5]">
                          Download Episode
                        </p>
                        <p className="mt-0.5 break-words text-[11px] text-[#A1A1AA]">
                          {episodeLabel}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setOpenPanel(null)}
                        aria-label="Close download menu"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#A1A1AA] hover:bg-white/[0.08] hover:text-white"
                      >
                        <X className="h-4 w-4" strokeWidth={2} />
                      </button>
                    </div>

                    {downloadState.active ? (
                      <div className="space-y-2.5 py-1">
                        <p className="text-[12px] font-medium text-[#F5F5F5] tabular-nums">
                          {downloadState.statusText}
                        </p>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                          <div
                            className="h-full bg-white transition-all duration-150"
                            style={{ width: `${Math.max(4, downloadState.progress)}%` }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleCancelDownload}
                          className="w-full rounded-[8px] border border-white/[0.14] bg-white/[0.06] py-1.5 text-[12px] font-semibold text-[#F5F5F5] transition-colors hover:bg-white/[0.12]"
                        >
                          Cancel Download
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {episode?.downloadUrl ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleStartEpisodeDownload(episode.downloadUrl!, '1080p')
                            }
                            className="flex h-[40px] w-full items-center justify-between rounded-[8px] bg-white px-3 text-left text-[13px] font-semibold text-black transition-colors hover:bg-white/90"
                          >
                            <span className="flex items-center gap-2">
                              <Download className="h-4 w-4" strokeWidth={2} />
                              <span>1080p Full HD</span>
                            </span>
                            {episode.fileSize && (
                              <span className="text-[11px] font-medium text-black/70 tabular-nums">
                                {episode.fileSize}
                              </span>
                            )}
                          </button>
                        ) : episode?.videoSources && Object.keys(episode.videoSources).length > 0 ? (
                          (['1080p', '720p', '480p', '360p', '240p'] as const)
                            .filter((q) => Boolean(episode.videoSources?.[q]))
                            .map((q) => (
                              <button
                                key={q}
                                type="button"
                                onClick={() =>
                                  handleStartEpisodeDownload(episode.videoSources![q]!, q)
                                }
                                className="flex h-[38px] w-full items-center justify-between rounded-[8px] px-2.5 text-left text-[13px] font-medium text-[#F5F5F5] transition-colors hover:bg-white/[0.08]"
                              >
                                <span className="flex items-center gap-2">
                                  <Download className="h-3.5 w-3.5 text-white" strokeWidth={2} />
                                  <span>
                                    {q === '1080p'
                                      ? '1080p Full HD'
                                      : q === '720p'
                                        ? '720p HD'
                                        : q === '480p'
                                          ? '480p SD'
                                          : q === '360p'
                                            ? '360p Data Saver'
                                            : '240p Low Data'}
                                  </span>
                                </span>
                                <span className="rounded bg-white/[0.1] px-1.5 py-0.5 text-[10px] font-semibold text-[#F5F5F5]">
                                  {q}
                                </span>
                              </button>
                            ))
                        ) : parsedSource.safeUrl ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleStartEpisodeDownload(parsedSource.safeUrl!, qualityBadge)
                            }
                            className="flex h-[40px] w-full items-center justify-center gap-2 rounded-[8px] bg-white px-3 text-[13px] font-semibold text-black transition-colors hover:bg-white/90"
                          >
                            <Download className="h-4 w-4" strokeWidth={2} />
                            <span>Download Video</span>
                          </button>
                        ) : null}

                        {downloadState.statusText && !downloadState.error && (
                          <p className="pt-1 text-[11.5px] font-medium text-[#2de08d]">
                            {downloadState.statusText}
                          </p>
                        )}
                        {downloadState.error && (
                          <p className="pt-1 text-[11.5px] text-red-400">
                            {downloadState.error}
                          </p>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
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
      )}

      {/* Expandable Universal Video URL Loader Bar */}
      {openPanel === 'url' && !isScreenLocked && (
        <div className="relative z-30 border-b border-white/[0.08] bg-[#14171c] px-4 py-3 sm:px-7">
          <form
            onSubmit={handleLoadCustomUrl}
            className="mx-auto flex max-w-5xl flex-col gap-2.5 sm:flex-row sm:items-center"
          >
            <div className="flex flex-1 items-center gap-2.5 rounded-[10px] border border-white/[0.12] bg-black px-3 py-2 focus-within:border-white">
              <Link2 className="h-4 w-4 shrink-0 text-white" strokeWidth={2} />
              <input
                type="url"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  setUrlError(null);
                }}
                placeholder="Paste any video URL (MP4, WebM, MKV, M3U8, YouTube, Vimeo, Drive, Cloudflare R2)..."
                className="w-full bg-transparent text-xs text-[#F5F5F5] placeholder-[#A1A1AA] focus:outline-none sm:text-sm"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="rounded-[8px] bg-white px-4 py-2 text-xs font-semibold text-black transition-colors hover:bg-white/90 sm:text-sm"
              >
                Load URL
              </button>

              {parsedSource.safeUrl && (
                <a
                  href={parsedSource.safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-white/[0.12] bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-[#F5F5F5] transition-colors hover:bg-white/[0.12] sm:text-sm"
                >
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Open in new tab</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setOpenPanel(null)}
                aria-label="Close URL bar"
                className="flex h-9 w-9 items-center justify-center rounded-[8px] text-[#A1A1AA] hover:bg-white/10 hover:text-white"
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
        onTouchStart={handleStageTouchStart}
        onTouchMove={handleStageTouchMove}
        onTouchEnd={handleStageTouchEnd}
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
              const v = e.currentTarget as HTMLVideoElement & {
                audioTracks?: ArrayLike<{ label?: string; language?: string }>;
              };
              if (Number.isFinite(v.duration) && v.duration > 0) {
                setDuration(v.duration);
              }
              if (
                pendingResumeTimeRef.current !== null &&
                pendingResumeTimeRef.current > 0 &&
                (!Number.isFinite(v.duration) || pendingResumeTimeRef.current < v.duration - 10)
              ) {
                try {
                  v.currentTime = pendingResumeTimeRef.current;
                  setCurrentTime(pendingResumeTimeRef.current);
                } catch {
                  // Ignore early seek restriction
                }
                pendingResumeTimeRef.current = null;
              }
              if (v.videoHeight > 0) {
                setDetectedVideoHeight(v.videoHeight);
              }
              if (v.audioTracks && v.audioTracks.length > 0) {
                const tracks: string[] = [];
                for (let i = 0; i < v.audioTracks.length; i += 1) {
                  const t = v.audioTracks[i];
                  const label =
                    t?.label || t?.language || (i === 0 ? 'Hindi (Original)' : `Track ${i + 1}`);
                  if (!tracks.includes(label)) tracks.push(label);
                }
                if (tracks.length > 0) setDetectedAudioList(tracks);
              } else {
                setDetectedAudioList(null);
              }
              if (v.textTracks && v.textTracks.length > 0) {
                const subs: string[] = ['Off'];
                for (let i = 0; i < v.textTracks.length; i += 1) {
                  const t = v.textTracks[i];
                  const label = t?.label || t?.language;
                  if (label && !subs.includes(label)) subs.push(label);
                }
                if (subs.length > 1) setDetectedSubtitleList(subs);
              } else {
                setDetectedSubtitleList(null);
              }
            }}
            onProgress={(e) => {
              const v = e.currentTarget;
              if (v.duration > 0 && v.buffered.length > 0) {
                let maxEnd = 0;
                for (let i = 0; i < v.buffered.length; i += 1) {
                  const end = v.buffered.end(i);
                  if (end > maxEnd) maxEnd = end;
                }
                setBufferedPct(Math.min(100, (maxEnd / v.duration) * 100));
              }
            }}
            onTimeUpdate={(e) => {
              if (!isSeeking) {
                setCurrentTime(e.currentTarget.currentTime);
              }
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
              if (episode?.id) {
                writeSavedEpisodeProgress(episode.id, duration, duration);
              }
              if (nextEpisode && isEpisodePlayable(nextEpisode) && onSelectEpisode) {
                if (autoPlayNext && !autoPlayCancelled) {
                  setAutoPlayCountdown(10);
                }
              }
            }}
            onError={() => {
              if (autoRetryCount < 1) {
                setAutoRetryCount((c) => c + 1);
                setRetryNonce((n) => n + 1);
                return;
              }
              setIsBuffering(false);
              setMediaLoadError(true);
            }}
            className="h-full w-full bg-black object-contain"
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
                    ? 'scale-[1.01] brightness-100'
                    : 'scale-100 brightness-100'
              }`}
            />
            {mediaLoadError && (episode?.downloadUrl || parsedSource.safeUrl) && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute inset-x-4 bottom-24 z-30 mx-auto flex max-w-md flex-col items-center gap-3 rounded-[14px] border border-[rgba(255,255,255,0.08)] bg-[rgba(20,23,28,0.94)] px-5 py-4 text-center backdrop-blur-[20px]"
              >
                <p className="text-[13px] font-medium text-[#F5F5F5]">
                  Stream playback encountered a network or codec interruption. You can retry the stream or open the stream URL directly.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleRetryStream}
                    className="inline-flex h-[36px] items-center gap-2 rounded-[8px] border border-white/[0.12] bg-white/[0.06] px-3.5 text-[13px] font-semibold text-[#F5F5F5] transition-colors hover:bg-white/[0.12]"
                  >
                    <RefreshCw className="h-4 w-4 text-white" strokeWidth={2} />
                    <span>Retry Playback</span>
                  </button>
                  {episode?.downloadUrl ? (
                    <a
                      href={episode.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="inline-flex h-[36px] items-center gap-2 rounded-[8px] bg-white px-4 text-[13px] font-semibold text-black transition-colors hover:bg-white/90"
                    >
                      <Download className="h-4 w-4" strokeWidth={2} />
                      <span>
                        {episode.fileSize
                          ? `Download 1080p (${episode.fileSize})`
                          : 'Open 1080p Video'}
                      </span>
                    </a>
                  ) : parsedSource.safeUrl ? (
                    <a
                      href={parsedSource.safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-[36px] items-center gap-2 rounded-[8px] bg-white px-4 text-[13px] font-semibold text-black transition-colors hover:bg-white/90"
                    >
                      <ExternalLink className="h-4 w-4" strokeWidth={2} />
                      <span>Open Stream URL</span>
                    </a>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Top Indeterminate Loading Progress Bar (White) */}
        <AnimatePresence>
          {isBuffering && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[2px] overflow-hidden bg-white/10"
            >
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '250%' }}
                transition={{
                  repeat: Infinity,
                  duration: 1.15,
                  ease: [0.4, 0, 0.2, 1],
                }}
                className="h-full w-2/5 rounded-full bg-white"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Subtle Top & Bottom Overlays for Control Legibility */}
        {!isEmbedVideo && !isScreenLocked && (
          <>
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-black/45 transition-opacity duration-150 ${
                showControls || !isPlaying || openPanel ? 'opacity-100' : 'opacity-0'
              }`}
            />
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-black/55 transition-opacity duration-150 ${
                showControls || !isPlaying || openPanel ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </>
        )}

        {/* Click-away transparent backdrop for Settings / Subtitles / Cast / Episodes / Download panels */}
        {(openPanel === 'settings' ||
          openPanel === 'subtitles' ||
          openPanel === 'cast' ||
          openPanel === 'episodes' ||
          openPanel === 'download') && (
          <div
            aria-hidden="true"
            onClick={() => {
              setSeasonDropdownOpen(false);
              setOpenPanel(null);
            }}
            className="absolute inset-0 z-20 bg-transparent"
          />
        )}

        {/* Screen Lock Floating Unlock Pill */}
        <AnimatePresence>
          {isScreenLocked && showControls && (
            <motion.div
              key="screen-lock-pill"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className="absolute inset-x-0 top-6 z-40 flex justify-center px-4"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsScreenLocked(false);
                  revealControls();
                }}
                className="ott-glass-surface inline-flex h-[40px] items-center gap-2 rounded-[12px] px-4 text-[13px] font-semibold text-[#F5F5F5] transition-colors hover:border-white"
              >
                <Unlock className="h-[16px] w-[16px] text-white" strokeWidth={2} />
                <span>Unlock Controls</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Resume Playback Floating Pill */}
        <AnimatePresence>
          {resumedFromTime !== null && !isScreenLocked && (
            <motion.div
              key="resume-banner"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className="ott-glass-surface absolute left-4 top-16 z-30 flex items-center gap-2.5 rounded-[10px] px-3 py-1.5 text-[12px] text-[#F5F5F5] sm:left-7 sm:top-20"
            >
              <span className="text-[#A1A1AA]">
                Resumed at <strong className="font-semibold text-[#F5F5F5] tabular-nums">{formatTime(resumedFromTime)}</strong>
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  seekTo(0);
                  setResumedFromTime(null);
                }}
                className="rounded-[6px] bg-white/[0.12] px-2 py-0.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-white/[0.2]"
              >
                Start Over
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact Episode Switching Loading Indicator */}
        <AnimatePresence>
          {isSwitchingEpisode && (
            <motion.div
              key="episode-switch-indicator"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              role="status"
              aria-live="polite"
              className="ott-glass-surface pointer-events-none absolute left-1/2 top-16 z-50 flex -translate-x-1/2 items-center gap-2 rounded-[10px] px-3.5 py-2 text-[12.5px] font-semibold text-[#F5F5F5]"
            >
              <PrimeLoadingSpinner size={16} strokeWidth={5} label="Loading episode" />
              <span>Loading episode...</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Season 5 Coming Soon Notice Inside Player Episode Selector */}
        <AnimatePresence>
          {comingSoonNotice && (
            <motion.div
              key="coming-soon-notice"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              role="status"
              aria-live="polite"
              className="ott-glass-surface pointer-events-none absolute left-1/2 top-16 z-50 -translate-x-1/2 rounded-[10px] px-4 py-2 text-[12.5px] font-semibold text-[#F5F5F5]"
            >
              {comingSoonNotice}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Double-Tap / Horizontal Swipe Gesture Feedback Pill */}
        <AnimatePresence>
          {gestureFeedback && (
            <motion.div
              key={`${gestureFeedback.side}-${gestureFeedback.label}`}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className={`ott-glass-surface pointer-events-none absolute top-1/2 z-30 -translate-y-1/2 rounded-[10px] px-3.5 py-2 text-[13px] font-semibold text-[#F5F5F5] tabular-nums ${
                gestureFeedback.side === 'left'
                  ? 'left-8 sm:left-16'
                  : gestureFeedback.side === 'right'
                    ? 'right-8 sm:right-16'
                    : 'left-1/2 -translate-x-1/2'
              }`}
            >
              {gestureFeedback.label}
            </motion.div>
          )}
        </AnimatePresence>

        {/* LAYER 2: Top-Left Back + Title & Top-Right Action Icons */}
        {!isScreenLocked && (
          <div
            className={`absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 px-[max(12px,env(safe-area-inset-left))] pr-[max(12px,env(safe-area-inset-right))] pt-[max(12px,env(safe-area-inset-top))] transition-opacity duration-150 sm:gap-4 sm:px-7 sm:pt-5 ${
              showControls || !isPlaying || openPanel || isEmbedVideo
                ? 'opacity-100'
                : 'pointer-events-none opacity-0'
            }`}
          >
            {/* Top-Left: Back Arrow + Panchayat + Episode Subtitle */}
            <div className="flex min-w-0 flex-1 items-start gap-2 sm:gap-3.5">
              <button
                type="button"
                onClick={onClose}
                aria-label="Back to Panchayat details"
                className="relative flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-transparent text-[#FFFFFF] transition-[background-color,color,transform] duration-150 ease-out after:absolute after:-inset-[2px] after:content-[''] hover:bg-[rgba(255,255,255,0.08)] active:scale-[0.90] focus-visible:outline-2 focus-visible:outline-white max-lg:landscape:h-[36px] max-lg:landscape:w-[36px] max-lg:landscape:after:-inset-[4px]"
              >
                <ArrowLeft
                  className="h-[22px] w-[22px] max-lg:landscape:h-[20px] max-lg:landscape:w-[20px]"
                  strokeWidth={2}
                />
              </button>
              <div className="min-w-0 flex-1 pr-1">
                <h1 className="whitespace-normal break-words font-display text-[15px] font-bold leading-snug tracking-tight text-[#F5F5F5] sm:text-2xl max-lg:landscape:text-[17px]">
                  Panchayat
                </h1>
                <p className="mt-0.5 whitespace-normal break-words text-[12px] font-medium leading-snug text-[#A1A1AA] sm:text-[14px] max-lg:landscape:text-[12px]">
                  {episodeLabel}
                </p>
              </div>
            </div>

            {/* Top-Right Toolbar: Compact essentials in vertical portrait (Episodes, Settings, Fullscreen); all 6 icons in horizontal landscape & desktop */}
            <div className="flex shrink-0 items-center gap-[12px] max-lg:landscape:gap-[8px] max-md:portrait:gap-[6px]">
              {/* 1. Episode Selector Button (Opens Right-Aligned Side Drawer) */}
              {!isTrailer && onSelectEpisode && (
                <button
                  type="button"
                  onClick={() => {
                    if (episode?.season) setSelectorSeason(episode.season);
                    setSeasonDropdownOpen(false);
                    setSavedProgressMap(readAllSavedEpisodeProgress());
                    setOpenPanel((prev) => (prev === 'episodes' ? null : 'episodes'));
                  }}
                  aria-label="Episode selector"
                  aria-expanded={openPanel === 'episodes'}
                  className={`relative flex h-[40px] w-[40px] items-center justify-center rounded-full transition-[background-color,color,transform] duration-150 ease-out after:absolute after:-inset-[2px] after:content-[''] active:scale-[0.90] focus-visible:outline-2 focus-visible:outline-white max-lg:landscape:h-[36px] max-lg:landscape:w-[36px] max-lg:landscape:after:-inset-[4px] max-md:portrait:h-[36px] max-md:portrait:w-[36px] ${
                    openPanel === 'episodes'
                      ? 'bg-[rgba(255,255,255,0.18)] text-[#FFFFFF]'
                      : 'bg-transparent text-[#FFFFFF] hover:bg-[rgba(255,255,255,0.08)]'
                  }`}
                >
                  <ListVideo
                    className="h-[22px] w-[22px] max-lg:landscape:h-[20px] max-lg:landscape:w-[20px] max-md:portrait:h-[20px] max-md:portrait:w-[20px]"
                    strokeWidth={1.9}
                  />
                </button>
              )}

              {/* 2. Closed Captions (Subtitles) Button — shown in horizontal/landscape & desktop (also accessible inside Settings in vertical portrait) */}
              <div className="relative max-md:portrait:hidden">
                <button
                  type="button"
                  onClick={() => {
                    setSeasonDropdownOpen(false);
                    setOpenPanel((prev) => (prev === 'subtitles' ? null : 'subtitles'));
                  }}
                  aria-label="Closed captions"
                  aria-expanded={openPanel === 'subtitles'}
                  className={`relative flex h-[40px] w-[40px] items-center justify-center rounded-full transition-[background-color,color,transform] duration-150 ease-out after:absolute after:-inset-[2px] after:content-[''] active:scale-[0.90] focus-visible:outline-2 focus-visible:outline-white max-lg:landscape:h-[36px] max-lg:landscape:w-[36px] max-lg:landscape:after:-inset-[4px] ${
                    openPanel === 'subtitles' || subtitle !== 'Off'
                      ? 'bg-[rgba(255,255,255,0.18)] text-[#FFFFFF]'
                      : 'bg-transparent text-[#FFFFFF] hover:bg-[rgba(255,255,255,0.08)]'
                  }`}
                >
                  <Captions
                    className="h-[22px] w-[22px] max-lg:landscape:h-[20px] max-lg:landscape:w-[20px]"
                    strokeWidth={1.9}
                  />
                </button>

                <AnimatePresence>
                  {openPanel === 'subtitles' && (
                    <motion.div
                      key="subtitles-popover"
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ duration: 0.15, ease: 'easeOut' }}
                      role="menu"
                      aria-label="Subtitles (CC)"
                      className="ott-glass-surface ott-thin-scrollbar absolute right-0 top-[calc(100%+8px)] z-40 max-h-[min(75dvh,calc(100dvh-76px))] w-[240px] max-w-[calc(100vw-24px)] origin-top-right overflow-y-auto overscroll-contain rounded-[14px] p-[10px] text-[#F5F5F5] max-lg:landscape:w-[220px] max-sm:portrait:fixed max-sm:portrait:inset-x-3 max-sm:portrait:bottom-[max(12px,env(safe-area-inset-bottom))] max-sm:portrait:top-auto max-sm:portrait:w-auto max-sm:portrait:max-w-none max-sm:portrait:origin-bottom"
                    >
                      <div className="mb-1.5 flex items-center justify-between border-b border-white/[0.08] px-1.5 pb-2">
                        <span className="text-[13px] font-semibold text-[#F5F5F5] max-lg:landscape:text-[12px]">
                          Subtitles (CC)
                        </span>
                      </div>
                      <div className="space-y-0.5">
                        {availableSubtitleOptions.map((lang) => {
                          const selected = subtitle === lang;
                          return (
                            <button
                              key={lang}
                              type="button"
                              role="menuitemradio"
                              aria-checked={selected}
                              onClick={() => {
                                setSubtitle(lang);
                                setOpenPanel(null);
                              }}
                              className="flex h-[40px] w-full items-center justify-between rounded-[8px] px-2.5 text-left text-[13px] font-medium text-[#F5F5F5] transition-colors hover:bg-white/[0.08] max-lg:landscape:h-[36px] max-lg:landscape:text-[12px]"
                            >
                              <span className="truncate">{lang}</span>
                              {selected && (
                                <Check
                                  className="h-[16px] w-[16px] shrink-0 text-[#FFFFFF]"
                                  strokeWidth={2.2}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* 3. Settings Button + Anchored Glassmorphism Settings Popup */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setSettingsView('main');
                    setSeasonDropdownOpen(false);
                    setOpenPanel((prev) => (prev === 'settings' ? null : 'settings'));
                  }}
                  aria-label="Settings"
                  aria-expanded={openPanel === 'settings'}
                  className={`relative flex h-[40px] w-[40px] items-center justify-center rounded-full transition-[background-color,color,transform] duration-150 ease-out after:absolute after:-inset-[2px] after:content-[''] active:scale-[0.90] focus-visible:outline-2 focus-visible:outline-white max-lg:landscape:h-[36px] max-lg:landscape:w-[36px] max-lg:landscape:after:-inset-[4px] max-md:portrait:h-[36px] max-md:portrait:w-[36px] ${
                    openPanel === 'settings'
                      ? 'bg-[rgba(255,255,255,0.18)] text-[#FFFFFF]'
                      : 'bg-transparent text-[#FFFFFF] hover:bg-[rgba(255,255,255,0.08)]'
                  }`}
                >
                  <Settings
                    className="h-[22px] w-[22px] max-lg:landscape:h-[20px] max-lg:landscape:w-[20px] max-md:portrait:h-[20px] max-md:portrait:w-[20px]"
                    strokeWidth={1.9}
                  />
                </button>

                <AnimatePresence>
                  {openPanel === 'settings' && (
                    <motion.div
                      key="settings-popover"
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ duration: 0.15, ease: 'easeOut' }}
                      role="dialog"
                      aria-label="Video Settings"
                      className="ott-glass-surface ott-thin-scrollbar absolute right-0 top-[calc(100%+8px)] z-40 max-h-[min(75dvh,calc(100dvh-76px))] w-[320px] max-w-[min(360px,calc(100vw-24px))] origin-top-right overflow-y-auto overscroll-contain rounded-[14px] p-[10px] text-[#F5F5F5] max-lg:landscape:w-[260px] max-sm:portrait:fixed max-sm:portrait:inset-x-3 max-sm:portrait:bottom-[max(12px,env(safe-area-inset-bottom))] max-sm:portrait:top-auto max-sm:portrait:w-auto max-sm:portrait:max-w-none max-sm:portrait:origin-bottom"
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        {settingsView === 'main' && (
                          <motion.div
                            key="settings-main"
                            initial={{ opacity: 0, scale: 0.97 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.97 }}
                            transition={{ duration: 0.15, ease: 'easeOut' }}
                            className="divide-y divide-white/[0.08]"
                          >
                            {/* Row 1: Video Quality */}
                            <button
                              type="button"
                              onClick={() => setSettingsView('quality')}
                              className="flex h-[42px] w-full items-center justify-between gap-2 rounded-[8px] px-2 text-left transition-colors hover:bg-white/[0.06] max-lg:landscape:h-[40px]"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <MonitorPlay
                                  className="h-[18px] w-[18px] shrink-0 text-[#A1A1AA] max-lg:landscape:h-[16px] max-lg:landscape:w-[16px]"
                                  strokeWidth={1.85}
                                />
                                <span className="whitespace-nowrap text-[13px] font-medium text-[#F5F5F5] max-lg:landscape:text-[12.5px]">
                                  Video Quality
                                </span>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5 text-[#A1A1AA]">
                                <span className="whitespace-nowrap text-[13px] max-lg:landscape:text-[12px]">
                                  {displayedQualityLabel}
                                </span>
                                <ChevronRight
                                  className="h-[14px] w-[14px] text-[#A1A1AA]"
                                  strokeWidth={2}
                                />
                              </div>
                            </button>

                            {/* Row 2: Playback Speed */}
                            <button
                              type="button"
                              onClick={() => setSettingsView('speed')}
                              className="flex h-[42px] w-full items-center justify-between gap-2 rounded-[8px] px-2 text-left transition-colors hover:bg-white/[0.06] max-lg:landscape:h-[40px]"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <Gauge
                                  className="h-[18px] w-[18px] shrink-0 text-[#A1A1AA] max-lg:landscape:h-[16px] max-lg:landscape:w-[16px]"
                                  strokeWidth={1.85}
                                />
                                <span className="whitespace-nowrap text-[13px] font-medium text-[#F5F5F5] max-lg:landscape:text-[12.5px]">
                                  Playback Speed
                                </span>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5 text-[#A1A1AA]">
                                <span className="whitespace-nowrap text-[13px] tabular-nums max-lg:landscape:text-[12px]">
                                  {speed.toFixed(speed % 1 === 0 ? 1 : 2)}x
                                </span>
                                <ChevronRight
                                  className="h-[14px] w-[14px] text-[#A1A1AA]"
                                  strokeWidth={2}
                                />
                              </div>
                            </button>

                            {/* Row 3: Subtitles (CC) */}
                            <button
                              type="button"
                              onClick={() => setSettingsView('subtitles')}
                              className="flex h-[42px] w-full items-center justify-between gap-2 rounded-[8px] px-2 text-left transition-colors hover:bg-white/[0.06] max-lg:landscape:h-[40px]"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <MessageSquareText
                                  className="h-[18px] w-[18px] shrink-0 text-[#A1A1AA] max-lg:landscape:h-[16px] max-lg:landscape:w-[16px]"
                                  strokeWidth={1.85}
                                />
                                <span className="whitespace-nowrap text-[13px] font-medium text-[#F5F5F5] max-lg:landscape:text-[12.5px]">
                                  Subtitles (CC)
                                </span>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5 text-[#A1A1AA]">
                                <span className="whitespace-nowrap text-[13px] max-lg:landscape:text-[12px]">
                                  {subtitle}
                                </span>
                                <ChevronRight
                                  className="h-[14px] w-[14px] text-[#A1A1AA]"
                                  strokeWidth={2}
                                />
                              </div>
                            </button>

                            {/* Row 4: Audio */}
                            <button
                              type="button"
                              onClick={() => setSettingsView('audio')}
                              className="flex h-[42px] w-full items-center justify-between gap-2 rounded-[8px] px-2 text-left transition-colors hover:bg-white/[0.06] max-lg:landscape:h-[40px]"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <AudioLines
                                  className="h-[18px] w-[18px] shrink-0 text-[#A1A1AA] max-lg:landscape:h-[16px] max-lg:landscape:w-[16px]"
                                  strokeWidth={1.85}
                                />
                                <span className="whitespace-nowrap text-[13px] font-medium text-[#F5F5F5] max-lg:landscape:text-[12.5px]">
                                  Audio
                                </span>
                              </div>
                              <div className="flex min-w-0 items-center gap-1.5 text-[#A1A1AA]">
                                <span className="truncate text-[13px] max-lg:landscape:text-[12px]">
                                  {audioTrack}
                                </span>
                                <ChevronRight
                                  className="h-[14px] w-[14px] shrink-0 text-[#A1A1AA]"
                                  strokeWidth={2}
                                />
                              </div>
                            </button>

                            {/* Row 5: Auto Play Next Episode (Compact 36x20px toggle) */}
                            <div className="flex min-h-[44px] items-center justify-between gap-3 px-2 py-1.5 max-lg:landscape:min-h-[40px]">
                              <div className="min-w-0 flex-1">
                                <p className="text-[13px] font-medium text-[#F5F5F5] max-lg:landscape:text-[12.5px]">
                                  Auto Play Next Episode
                                </p>
                                <p className="mt-0.5 text-[11px] leading-tight text-[#A1A1AA] max-lg:landscape:text-[10.5px]">
                                  Automatically play the next episode
                                </p>
                              </div>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={autoPlayNext}
                                aria-label="Auto Play Next Episode"
                                onClick={() => setAutoPlayNext((prev) => !prev)}
                                className={`relative inline-flex h-[20px] w-[36px] shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 ${
                                  autoPlayNext ? 'bg-white' : 'bg-white/20'
                                }`}
                              >
                                <span
                                  className={`inline-block h-[16px] w-[16px] transform rounded-full transition-transform duration-150 ${
                                    autoPlayNext
                                      ? 'translate-x-[18px] bg-black'
                                      : 'translate-x-[2px] bg-white'
                                  }`}
                                />
                              </button>
                            </div>
                          </motion.div>
                        )}

                        {/* Submenu: Video Quality */}
                        {settingsView === 'quality' && (
                          <motion.div
                            key="settings-quality"
                            initial={{ opacity: 0, scale: 0.97 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.97 }}
                            transition={{ duration: 0.15, ease: 'easeOut' }}
                          >
                            <button
                              type="button"
                              onClick={() => setSettingsView('main')}
                              className="mb-1 flex h-[38px] w-full items-center gap-2 border-b border-white/[0.08] px-1.5 pb-1.5 text-left text-[13px] font-semibold text-[#F5F5F5] transition-colors hover:text-white max-lg:landscape:h-[34px] max-lg:landscape:text-[12.5px]"
                            >
                              <ChevronLeft
                                className="h-[16px] w-[16px] shrink-0 text-[#A1A1AA]"
                                strokeWidth={2}
                              />
                              <span>Video Quality</span>
                            </button>
                            <div className="space-y-0.5">
                              {availableQualityOptions.map((opt) => {
                                const selected = activeQualityOption?.id === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => handleSelectQualityOption(opt)}
                                    className="flex h-[40px] w-full items-center justify-between gap-2 rounded-[8px] px-2.5 text-left text-[13px] font-medium text-[#F5F5F5] transition-colors hover:bg-white/[0.07] max-lg:landscape:h-[36px] max-lg:landscape:text-[12px]"
                                  >
                                    <div className="flex min-w-0 items-center gap-2">
                                      <span className="truncate">{opt.label}</span>
                                      {opt.subtitle && (
                                        <span className="shrink-0 text-[11px] font-normal text-[#A1A1AA]">
                                          {opt.subtitle}
                                        </span>
                                      )}
                                    </div>
                                    {selected && (
                                      <Check
                                        className="h-[16px] w-[16px] shrink-0 text-[#FFFFFF]"
                                        strokeWidth={2.2}
                                      />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}

                        {/* Submenu: Playback Speed */}
                        {settingsView === 'speed' && (
                          <motion.div
                            key="settings-speed"
                            initial={{ opacity: 0, scale: 0.97 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.97 }}
                            transition={{ duration: 0.15, ease: 'easeOut' }}
                          >
                            <button
                              type="button"
                              onClick={() => setSettingsView('main')}
                              className="mb-1 flex h-[38px] w-full items-center gap-2 border-b border-white/[0.08] px-1.5 pb-1.5 text-left text-[13px] font-semibold text-[#F5F5F5] transition-colors hover:text-white max-lg:landscape:h-[34px] max-lg:landscape:text-[12.5px]"
                            >
                              <ChevronLeft
                                className="h-[16px] w-[16px] shrink-0 text-[#A1A1AA]"
                                strokeWidth={2}
                              />
                              <span>Playback Speed</span>
                            </button>
                            <div className="space-y-0.5">
                              {SPEED_OPTIONS.map((sp) => {
                                const selected = speed === sp;
                                return (
                                  <button
                                    key={sp}
                                    type="button"
                                    onClick={() => {
                                      setSpeed(sp);
                                      setSettingsView('main');
                                    }}
                                    className="flex h-[40px] w-full items-center justify-between rounded-[8px] px-2.5 text-left text-[13px] font-medium text-[#F5F5F5] tabular-nums transition-colors hover:bg-white/[0.07] max-lg:landscape:h-[36px] max-lg:landscape:text-[12px]"
                                  >
                                    <span>{sp === 1 ? '1.0x (Normal)' : `${sp}x`}</span>
                                    {selected && (
                                      <Check
                                        className="h-[16px] w-[16px] shrink-0 text-[#FFFFFF]"
                                        strokeWidth={2.2}
                                      />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}

                        {/* Submenu: Subtitles (CC) */}
                        {settingsView === 'subtitles' && (
                          <motion.div
                            key="settings-subtitles"
                            initial={{ opacity: 0, scale: 0.97 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.97 }}
                            transition={{ duration: 0.15, ease: 'easeOut' }}
                          >
                            <button
                              type="button"
                              onClick={() => setSettingsView('main')}
                              className="mb-1 flex h-[38px] w-full items-center gap-2 border-b border-white/[0.08] px-1.5 pb-1.5 text-left text-[13px] font-semibold text-[#F5F5F5] transition-colors hover:text-white max-lg:landscape:h-[34px] max-lg:landscape:text-[12.5px]"
                            >
                              <ChevronLeft
                                className="h-[16px] w-[16px] shrink-0 text-[#A1A1AA]"
                                strokeWidth={2}
                              />
                              <span>Subtitles (CC)</span>
                            </button>
                            <div className="space-y-0.5">
                              {availableSubtitleOptions.map((lang) => {
                                const selected = subtitle === lang;
                                return (
                                  <button
                                    key={lang}
                                    type="button"
                                    onClick={() => {
                                      setSubtitle(lang);
                                      setSettingsView('main');
                                    }}
                                    className="flex h-[40px] w-full items-center justify-between rounded-[8px] px-2.5 text-left text-[13px] font-medium text-[#F5F5F5] transition-colors hover:bg-white/[0.07] max-lg:landscape:h-[36px] max-lg:landscape:text-[12px]"
                                  >
                                    <span>{lang}</span>
                                    {selected && (
                                      <Check
                                        className="h-[16px] w-[16px] shrink-0 text-[#FFFFFF]"
                                        strokeWidth={2.2}
                                      />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}

                        {/* Submenu: Audio */}
                        {settingsView === 'audio' && (
                          <motion.div
                            key="settings-audio"
                            initial={{ opacity: 0, scale: 0.97 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.97 }}
                            transition={{ duration: 0.15, ease: 'easeOut' }}
                          >
                            <button
                              type="button"
                              onClick={() => setSettingsView('main')}
                              className="mb-1 flex h-[38px] w-full items-center gap-2 border-b border-white/[0.08] px-1.5 pb-1.5 text-left text-[13px] font-semibold text-[#F5F5F5] transition-colors hover:text-white max-lg:landscape:h-[34px] max-lg:landscape:text-[12.5px]"
                            >
                              <ChevronLeft
                                className="h-[16px] w-[16px] shrink-0 text-[#A1A1AA]"
                                strokeWidth={2}
                              />
                              <span>Audio</span>
                            </button>
                            <div className="space-y-0.5">
                              {availableAudioOptions.map((track) => {
                                const selected = audioTrack === track;
                                return (
                                  <button
                                    key={track}
                                    type="button"
                                    onClick={() => {
                                      setAudioTrack(track);
                                      setSettingsView('main');
                                    }}
                                    className="flex h-[40px] w-full items-center justify-between rounded-[8px] px-2.5 text-left text-[13px] font-medium text-[#F5F5F5] transition-colors hover:bg-white/[0.07] max-lg:landscape:h-[36px] max-lg:landscape:text-[12px]"
                                  >
                                    <span>{track}</span>
                                    {selected && (
                                      <Check
                                        className="h-[16px] w-[16px] shrink-0 text-[#FFFFFF]"
                                        strokeWidth={2.2}
                                      />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* 4. Picture-in-Picture Toggle — shown in horizontal/landscape & desktop */}
              <button
                type="button"
                onClick={togglePictureInPicture}
                aria-label="Picture in Picture"
                aria-pressed={isPip}
                className={`relative flex h-[40px] w-[40px] items-center justify-center rounded-full transition-[background-color,color,transform] duration-150 ease-out after:absolute after:-inset-[2px] after:content-[''] active:scale-[0.90] focus-visible:outline-2 focus-visible:outline-white max-lg:landscape:h-[36px] max-lg:landscape:w-[36px] max-lg:landscape:after:-inset-[4px] max-md:portrait:hidden ${
                  isPip
                    ? 'bg-[rgba(255,255,255,0.18)] text-[#FFFFFF]'
                    : 'bg-transparent text-[#FFFFFF] hover:bg-[rgba(255,255,255,0.08)]'
                }`}
              >
                <PictureInPicture2
                  className="h-[22px] w-[22px] max-lg:landscape:h-[20px] max-lg:landscape:w-[20px]"
                  strokeWidth={1.9}
                />
              </button>

              {/* 5. External Playback (Cast) Button — shown in horizontal/landscape & desktop */}
              <div className="relative max-md:portrait:hidden">
                <button
                  type="button"
                  onClick={() => {
                    setSeasonDropdownOpen(false);
                    setOpenPanel((prev) => (prev === 'cast' ? null : 'cast'));
                  }}
                  aria-label="External playback"
                  aria-expanded={openPanel === 'cast'}
                  className={`relative flex h-[40px] w-[40px] items-center justify-center rounded-full transition-[background-color,color,transform] duration-150 ease-out after:absolute after:-inset-[2px] after:content-[''] active:scale-[0.90] focus-visible:outline-2 focus-visible:outline-white max-lg:landscape:h-[36px] max-lg:landscape:w-[36px] max-lg:landscape:after:-inset-[4px] ${
                    openPanel === 'cast'
                      ? 'bg-[rgba(255,255,255,0.18)] text-[#FFFFFF]'
                      : 'bg-transparent text-[#FFFFFF] hover:bg-[rgba(255,255,255,0.08)]'
                  }`}
                >
                  <Cast
                    className="h-[22px] w-[22px] max-lg:landscape:h-[20px] max-lg:landscape:w-[20px]"
                    strokeWidth={1.9}
                  />
                </button>

                <AnimatePresence>
                  {openPanel === 'cast' && (
                    <motion.div
                      key="external-playback-popover"
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ duration: 0.15, ease: 'easeOut' }}
                      role="menu"
                      aria-label="External Playback"
                      className="ott-glass-surface ott-thin-scrollbar absolute right-0 top-[calc(100%+8px)] z-40 max-h-[min(75dvh,calc(100dvh-76px))] w-[280px] max-w-[calc(100vw-24px)] origin-top-right overflow-y-auto overscroll-contain rounded-[14px] p-[10px] text-[#F5F5F5] max-lg:landscape:w-[240px] max-lg:landscape:p-[8px] max-sm:portrait:fixed max-sm:portrait:inset-x-3 max-sm:portrait:bottom-[max(12px,env(safe-area-inset-bottom))] max-sm:portrait:top-auto max-sm:portrait:w-auto max-sm:portrait:max-w-none max-sm:portrait:origin-bottom"
                    >
                      <p className="mb-1 border-b border-white/[0.08] px-2 pb-1.5 text-[13px] font-semibold text-[#A1A1AA] max-lg:landscape:text-[12px]">
                        External Playback
                      </p>
                      <div className="space-y-0.5">
                        <a
                          href={parsedSource.safeUrl || activeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          role="menuitem"
                          onClick={() => setOpenPanel(null)}
                          className="flex h-[40px] w-full items-center gap-2.5 rounded-[8px] px-2 text-[13px] font-medium text-[#F5F5F5] transition-colors hover:bg-white/[0.07] active:bg-white/[0.1] max-lg:landscape:h-[36px] max-lg:landscape:text-[12px]"
                        >
                          <ExternalLink
                            className="h-[17px] w-[17px] shrink-0 text-[#FFFFFF] max-lg:landscape:h-[16px] max-lg:landscape:w-[16px]"
                            strokeWidth={1.9}
                          />
                          <span className="truncate">Open video URL in new tab</span>
                        </a>
                        <a
                          href={watchStandaloneHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          role="menuitem"
                          onClick={() => setOpenPanel(null)}
                          className="flex h-[40px] w-full items-center gap-2.5 rounded-[8px] px-2 text-[13px] font-medium text-[#F5F5F5] transition-colors hover:bg-white/[0.07] active:bg-white/[0.1] max-lg:landscape:h-[36px] max-lg:landscape:text-[12px]"
                        >
                          <Cast
                            className="h-[17px] w-[17px] shrink-0 text-[#FFFFFF] max-lg:landscape:h-[16px] max-lg:landscape:w-[16px]"
                            strokeWidth={1.9}
                          />
                          <span className="truncate">Open player in new tab</span>
                        </a>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* 6. Fullscreen Toggle */}
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                aria-pressed={isFullscreen}
                className={`relative flex h-[40px] w-[40px] items-center justify-center rounded-full transition-[background-color,color,transform] duration-150 ease-out after:absolute after:-inset-[2px] after:content-[''] active:scale-[0.90] focus-visible:outline-2 focus-visible:outline-white max-lg:landscape:h-[36px] max-lg:landscape:w-[36px] max-lg:landscape:after:-inset-[4px] max-md:portrait:h-[36px] max-md:portrait:w-[36px] ${
                  isFullscreen
                    ? 'bg-[rgba(255,255,255,0.18)] text-[#FFFFFF]'
                    : 'bg-transparent text-[#FFFFFF] hover:bg-[rgba(255,255,255,0.08)]'
                }`}
              >
                {isFullscreen ? (
                  <Minimize2
                    className="h-[22px] w-[22px] max-lg:landscape:h-[20px] max-lg:landscape:w-[20px] max-md:portrait:h-[20px] max-md:portrait:w-[20px]"
                    strokeWidth={1.9}
                  />
                ) : (
                  <Maximize2
                    className="h-[22px] w-[22px] max-lg:landscape:h-[20px] max-lg:landscape:w-[20px] max-md:portrait:h-[20px] max-md:portrait:w-[20px]"
                    strokeWidth={1.9}
                  />
                )}
              </button>
            </div>
          </div>
        )}

        {/* Right-Aligned Episode Selector Side Drawer (Desktop & Mobile Landscape) / Portrait Bottom Sheet */}
        <AnimatePresence>
          {openPanel === 'episodes' && !isTrailer && onSelectEpisode && !isScreenLocked && (
            <motion.aside
              key="episodes-side-drawer"
              role="dialog"
              aria-label="Episodes"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { x: '100%', opacity: 0 }
              }
              animate={{
                x: 0,
                opacity: 1,
                transition: {
                  duration: prefersReducedMotion ? 0.12 : 0.25,
                  ease: [0.22, 1, 0.36, 1],
                },
              }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0, transition: { duration: 0.12 } }
                  : {
                      x: '100%',
                      opacity: 0,
                      transition: {
                        duration: 0.18,
                        ease: [0.22, 1, 0.36, 1],
                      },
                    }
              }
              onClick={(e) => e.stopPropagation()}
              className="ott-glass-surface absolute bottom-[max(12px,env(safe-area-inset-bottom))] right-[max(12px,env(safe-area-inset-right))] top-[64px] z-40 flex w-[clamp(340px,30vw,420px)] flex-col overflow-hidden rounded-[16px] text-[#F5F5F5] will-change-[transform,opacity] max-lg:landscape:bottom-[max(8px,env(safe-area-inset-bottom))] max-lg:landscape:right-[max(8px,env(safe-area-inset-right))] max-lg:landscape:top-[52px] max-lg:landscape:w-[clamp(260px,38vw,340px)] max-sm:portrait:inset-x-0 max-sm:portrait:bottom-0 max-sm:portrait:right-0 max-sm:portrait:top-auto max-sm:portrait:h-[75dvh] max-sm:portrait:max-h-[75dvh] max-sm:portrait:w-full max-sm:portrait:rounded-b-none max-sm:portrait:rounded-t-[16px]"
            >
              {/* Sticky Episode Drawer Header */}
              <div className="sticky top-0 z-10 shrink-0 border-b border-white/[0.08] px-3.5 pb-2.5 pt-3 max-lg:landscape:px-3 max-lg:landscape:pb-2 max-lg:landscape:pt-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-medium uppercase tracking-wider text-[#A1A1AA]">
                      Panchayat
                    </p>
                    <h2 className="text-[15px] font-semibold leading-tight text-[#F5F5F5] max-lg:landscape:text-[14px]">
                      Episodes
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSeasonDropdownOpen(false);
                      setOpenPanel(null);
                    }}
                    aria-label="Close episodes drawer"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#A1A1AA] transition-colors hover:bg-white/[0.08] hover:text-[#F5F5F5] active:scale-[0.90]"
                  >
                    <X className="h-[18px] w-[18px]" strokeWidth={2} />
                  </button>
                </div>

                {/* Compact Season Selector Dropdown & Total Episode Count */}
                <div className="mt-2.5 flex items-center justify-between gap-2 max-lg:landscape:mt-2">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setSeasonDropdownOpen((prev) => !prev)}
                      aria-haspopup="listbox"
                      aria-expanded={seasonDropdownOpen}
                      className="inline-flex h-[32px] items-center gap-2 rounded-[8px] border border-white/[0.12] bg-white/[0.06] px-2.5 text-[12.5px] font-semibold text-[#F5F5F5] transition-colors hover:border-white/[0.22] hover:bg-white/[0.1] max-lg:landscape:h-[28px] max-lg:landscape:text-[12px]"
                    >
                      <span>Season {selectorSeason}</span>
                      <ChevronDown
                        className={`h-[14px] w-[14px] text-[#A1A1AA] transition-transform duration-150 ${
                          seasonDropdownOpen ? 'rotate-180 text-[#FFFFFF]' : ''
                        }`}
                        strokeWidth={2}
                      />
                    </button>

                    <AnimatePresence>
                      {seasonDropdownOpen && (
                        <motion.div
                          key="season-dropdown-list"
                          initial={{ opacity: 0, scale: 0.97 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.97 }}
                          transition={{ duration: 0.14, ease: 'easeOut' }}
                          role="listbox"
                          aria-label="Select Season"
                          className="ott-glass-surface absolute left-0 top-[calc(100%+6px)] z-30 min-w-[148px] overflow-hidden rounded-[10px] p-1"
                        >
                          {SEASONS_DATA.map((s) => {
                            const active = selectorSeason === s.seasonNumber;
                            return (
                              <button
                                key={s.seasonNumber}
                                type="button"
                                role="option"
                                aria-selected={active}
                                onClick={() => {
                                  setSelectorSeason(s.seasonNumber);
                                  setSeasonDropdownOpen(false);
                                }}
                                className={`flex h-[32px] w-full items-center justify-between gap-2 rounded-[6px] px-2.5 text-left text-[12.5px] font-medium transition-colors max-lg:landscape:h-[28px] max-lg:landscape:text-[12px] ${
                                  active
                                    ? 'bg-white/[0.16] text-[#FFFFFF]'
                                    : 'text-[#F5F5F5] hover:bg-white/[0.08]'
                                }`}
                              >
                                <span>Season {s.seasonNumber}</span>
                                {active && (
                                  <Check className="h-3.5 w-3.5 shrink-0 text-[#FFFFFF]" strokeWidth={2.2} />
                                )}
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <span className="text-[12px] font-medium text-[#A1A1AA] tabular-nums max-lg:landscape:text-[11.5px]">
                    {activeSelectorSeasonObj.episodes.length} Episodes
                  </span>
                </div>
              </div>

              {/* Scrollable Episode Cards List */}
              <div
                onClick={() => {
                  if (seasonDropdownOpen) setSeasonDropdownOpen(false);
                }}
                className="ott-thin-scrollbar flex-1 space-y-1.5 overflow-y-auto overscroll-contain p-2.5 pb-[max(12px,env(safe-area-inset-bottom))] max-lg:landscape:p-2"
              >
                {activeSelectorSeasonObj.episodes.map((ep) => {
                  const isCurrent = !isTrailer && episode?.id === ep.id;
                  const savedValue = savedProgressMap[ep.id];
                  const isCompleted = !isCurrent && savedValue === -1;
                  const savedSeconds =
                    !isCurrent && typeof savedValue === 'number' && savedValue > 5
                      ? savedValue
                      : null;
                  const cardProgressPct = isCurrent
                    ? Math.max(2, progressPct)
                    : isCompleted
                      ? 100
                      : savedSeconds
                        ? Math.min(98, Math.max(4, (savedSeconds / Math.max(1, ep.durationSeconds)) * 100))
                        : 0;
                  const isLoadingThisCard = switchingEpisodeId === ep.id;

                  return (
                    <button
                      key={ep.id}
                      ref={isCurrent ? currentEpisodeCardRef : undefined}
                      type="button"
                      disabled={isSwitchingEpisode}
                      onClick={() => handleSelectEpisodeFromMenu(ep)}
                      className={`group/epcard flex w-full items-start gap-[8px] rounded-[10px] border p-[8px] text-left transition-colors duration-150 ${
                        isCurrent
                          ? 'border-white/35 bg-white/[0.10]'
                          : 'border-transparent bg-transparent hover:border-white/[0.07] hover:bg-white/[0.06]'
                      }`}
                    >
                      {/* Left Landscape 16:9 Episode Thumbnail (128px desktop / 100px mobile landscape) */}
                      <div className="relative aspect-video w-[128px] shrink-0 overflow-hidden rounded-[6px] bg-black/60 max-lg:landscape:w-[100px]">
                        <Image
                          src={ep.thumbnail}
                          alt={`E${ep.number} ${ep.title}`}
                          fill
                          loading="lazy"
                          sizes="130px"
                          referrerPolicy="no-referrer"
                          className="object-cover transition-transform duration-200 group-hover/epcard:scale-[1.03]"
                        />

                        {/* Subtle Dark Vignette for Badge & Progress Bar Contrast */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-black/20"
                        />

                        {/* Episode Number Chip on Top-Left of Thumbnail */}
                        <span className="absolute left-1.5 top-1.5 rounded-[4px] bg-black/75 px-1.5 py-0.5 font-sans text-[10px] font-semibold leading-none text-[#F5F5F5] tabular-nums">
                          E{ep.number}
                        </span>

                        {/* Completed Checkmark Badge or Switching Spinner */}
                        {isLoadingThisCard ? (
                          <span className="absolute inset-0 flex items-center justify-center bg-black/55">
                            <PrimeLoadingSpinner size={20} strokeWidth={5} label="Loading episode" />
                          </span>
                        ) : isCompleted ? (
                          <span
                            title="Completed"
                            className="absolute right-1.5 top-1.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-white text-black"
                          >
                            <Check className="h-[11px] w-[11px]" strokeWidth={2.6} />
                          </span>
                        ) : null}

                        {/* White Watch Progress Bar at Bottom of Thumbnail */}
                        {cardProgressPct > 0 && (
                          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/25">
                            <div
                              className="h-full bg-[#FFFFFF]"
                              style={{ width: `${cardProgressPct}%` }}
                            />
                          </div>
                        )}
                      </div>

                      {/* Right Episode Metadata Column */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-1.5">
                          <p
                            className={`break-words text-[13.5px] font-semibold leading-snug max-lg:landscape:text-[13px] ${
                              isCurrent ? 'text-[#FFFFFF]' : 'text-[#F5F5F5]'
                            }`}
                          >
                            {ep.number}. {ep.title}
                          </p>
                        </div>

                        {/* Duration + Currently Playing / Watched Status */}
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#A1A1AA] max-lg:landscape:text-[11px]">
                          {isCurrent ? (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#FFFFFF]">
                              {/* Small Animated Playing Indicator */}
                              <span
                                aria-hidden="true"
                                className="inline-flex h-[10px] items-end gap-[1.5px]"
                              >
                                <span className="h-[5px] w-[2px] animate-pulse rounded-full bg-[#FFFFFF]" />
                                <span className="h-[10px] w-[2px] animate-pulse rounded-full bg-[#FFFFFF]" />
                                <span className="h-[7px] w-[2px] animate-pulse rounded-full bg-[#FFFFFF]" />
                              </span>
                              <span>Now Playing</span>
                            </span>
                          ) : isCompleted ? (
                            <span className="inline-flex items-center gap-1 font-medium text-[#FFFFFF]">
                              <Check className="h-3 w-3" strokeWidth={2.4} />
                              <span>Watched</span>
                            </span>
                          ) : savedSeconds ? (
                            <span className="font-medium text-[#F5F5F5] tabular-nums">
                              {formatTime(savedSeconds)} / {ep.duration}
                            </span>
                          ) : null}

                          {(!savedSeconds || isCurrent || isCompleted) && (
                            <span className="tabular-nums">
                              {!isEpisodePlayable(ep) ? `${ep.duration} · Coming Soon` : ep.duration}
                            </span>
                          )}
                        </div>

                        {/* Short Episode Description */}
                        {ep.synopsis && (
                          <p className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-[#A1A1AA] max-lg:landscape:line-clamp-1 max-lg:landscape:text-[11px]">
                            {ep.synopsis}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* LAYER 3A: Prime Video Circular Gradient Ring Loading Animation */}
        <AnimatePresence>
          {isBuffering && (
            <motion.div
              key="player-loader"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/25"
            >
              <PrimeLoadingSpinner size={56} strokeWidth={4.5} label="Buffering video" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hold-to-2x Fast Forward Indicator Pill */}
        <AnimatePresence>
          {isHolding2x && !isEmbedVideo && (
            <motion.div
              key="hold-2x-pill"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              role="status"
              aria-live="polite"
              className="ott-glass-surface pointer-events-none absolute left-1/2 top-14 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold tracking-wide text-[#F5F5F5] sm:top-16 sm:text-sm"
            >
              <span className="tabular-nums">2x</span>
              <FastForward className="h-3.5 w-3.5 fill-current text-[#FFFFFF] sm:h-4 sm:w-4" strokeWidth={2.2} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* LAYER 3B: Center Transport Controls (-10s | Translucent Circle Pause/Play | +10s) */}
        {!isEmbedVideo && !isScreenLocked && (() => {
          const isCenterControlsVisible =
            (!isBuffering || backwardSeekAnim.active || forwardSeekAnim.active) &&
            !isHolding2x &&
            (showControls ||
              !isPlaying ||
              Boolean(openPanel) ||
              backwardSeekAnim.active ||
              forwardSeekAnim.active);
          const centerBtnPointerClass = isCenterControlsVisible
            ? 'pointer-events-auto'
            : 'pointer-events-none';
          return (
          <div
            className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-10 transition-opacity duration-150 sm:gap-16 ${
              isCenterControlsVisible ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {/* Rewind 10s Button + Ripple + Cumulative Feedback */}
            <div className="relative flex items-center justify-center">
              {/* Subtle Circular White Ripple Behind Backward Button */}
              <AnimatePresence>
                {backwardSeekAnim.seq > 0 && backwardSeekAnim.active && !prefersReducedMotion && (
                  <motion.span
                    key={`backward-ripple-${backwardSeekAnim.seq}`}
                    aria-hidden="true"
                    initial={{ scale: 0.72, opacity: 0.38 }}
                    animate={{ scale: 1.48, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.34, ease: 'easeOut' }}
                    className="pointer-events-none absolute inset-0 rounded-full border border-white/35 bg-white/25 will-change-[transform,opacity]"
                  />
                )}
              </AnimatePresence>

              {/* Floating "-10 seconds" / "-20s" Cumulative Label */}
              <AnimatePresence mode="wait">
                {backwardSeekAnim.active && backwardSeekAnim.totalSeconds < 0 && (
                  <motion.span
                    key={`backward-label-${backwardSeekAnim.seq}`}
                    role="status"
                    aria-live="polite"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 4, scale: 0.96 }
                    }
                    animate={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 1, y: 0, scale: 1 }
                    }
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/15 bg-black/75 px-2.5 py-0.5 font-sans text-[11.5px] font-semibold tracking-tight text-white tabular-nums backdrop-blur-md sm:-top-10 sm:text-[12px]"
                  >
                    {backwardSeekAnim.totalSeconds === -10
                      ? '-10 seconds'
                      : `${backwardSeekAnim.totalSeconds}s`}
                  </motion.span>
                )}
              </AnimatePresence>

              <button
                type="button"
                tabIndex={isCenterControlsVisible ? 0 : -1}
                onClick={(e) => {
                  e.stopPropagation();
                  triggerTenSecondSeek('backward');
                }}
                aria-label="Rewind 10 seconds"
                className={`${centerBtnPointerClass} relative flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur-[2px] transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white sm:h-14 sm:w-14`}
              >
                <motion.span
                  key={`backward-press-${backwardSeekAnim.seq}`}
                  initial={false}
                  animate={
                    backwardSeekAnim.seq > 0 && !prefersReducedMotion
                      ? { scale: [1, 0.88, 1.06, 1] }
                      : { scale: 1 }
                  }
                  transition={{ duration: 0.26, ease: 'easeOut' }}
                  className="relative flex h-full w-full items-center justify-center will-change-transform"
                >
                  <motion.span
                    key={`backward-rot-${backwardSeekAnim.seq}`}
                    initial={false}
                    animate={
                      backwardSeekAnim.seq > 0 && !prefersReducedMotion
                        ? { rotate: [0, -45, 0] }
                        : { rotate: 0 }
                    }
                    transition={{ duration: 0.26, ease: 'easeOut' }}
                    className="flex items-center justify-center will-change-transform"
                  >
                    <RotateCcw className="h-8 w-8 sm:h-9 sm:w-9" strokeWidth={1.75} />
                  </motion.span>
                  <span className="pointer-events-none absolute mt-0.5 font-sans text-[10px] font-bold tracking-tight text-white tabular-nums sm:text-[11px]">
                    10
                  </span>
                </motion.span>
              </button>
            </div>

            {/* Translucent Circular Pause / Play Button */}
            <button
              type="button"
              tabIndex={isCenterControlsVisible ? 0 : -1}
              onClick={(e) => {
                e.stopPropagation();
                togglePlayPause();
              }}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className={`${centerBtnPointerClass} flex h-16 w-16 items-center justify-center rounded-full border border-white/35 bg-black/45 text-[#F5F5F5] backdrop-blur-[4px] transition-transform hover:scale-105 hover:bg-black/60 active:scale-95 focus-visible:outline-2 focus-visible:outline-white sm:h-[72px] sm:w-[72px]`}
            >
              {isPlaying ? (
                <Pause className="h-8 w-8 fill-current sm:h-9 sm:w-9" strokeWidth={1.6} />
              ) : (
                <Play className="ml-1 h-8 w-8 fill-current sm:h-9 sm:w-9" strokeWidth={1.6} />
              )}
            </button>

            {/* Forward 10s Button + Ripple + Cumulative Feedback */}
            <div className="relative flex items-center justify-center">
              {/* Subtle Circular White Ripple Behind Forward Button */}
              <AnimatePresence>
                {forwardSeekAnim.seq > 0 && forwardSeekAnim.active && !prefersReducedMotion && (
                  <motion.span
                    key={`forward-ripple-${forwardSeekAnim.seq}`}
                    aria-hidden="true"
                    initial={{ scale: 0.72, opacity: 0.38 }}
                    animate={{ scale: 1.48, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.34, ease: 'easeOut' }}
                    className="pointer-events-none absolute inset-0 rounded-full border border-white/35 bg-white/25 will-change-[transform,opacity]"
                  />
                )}
              </AnimatePresence>

              {/* Floating "+10 seconds" / "+20s" Cumulative Label */}
              <AnimatePresence mode="wait">
                {forwardSeekAnim.active && forwardSeekAnim.totalSeconds > 0 && (
                  <motion.span
                    key={`forward-label-${forwardSeekAnim.seq}`}
                    role="status"
                    aria-live="polite"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 4, scale: 0.96 }
                    }
                    animate={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 1, y: 0, scale: 1 }
                    }
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/15 bg-black/75 px-2.5 py-0.5 font-sans text-[11.5px] font-semibold tracking-tight text-white tabular-nums backdrop-blur-md sm:-top-10 sm:text-[12px]"
                  >
                    {forwardSeekAnim.totalSeconds === 10
                      ? '+10 seconds'
                      : `+${forwardSeekAnim.totalSeconds}s`}
                  </motion.span>
                )}
              </AnimatePresence>

              <button
                type="button"
                tabIndex={isCenterControlsVisible ? 0 : -1}
                onClick={(e) => {
                  e.stopPropagation();
                  triggerTenSecondSeek('forward');
                }}
                aria-label="Forward 10 seconds"
                className={`${centerBtnPointerClass} relative flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur-[2px] transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white sm:h-14 sm:w-14`}
              >
                <motion.span
                  key={`forward-press-${forwardSeekAnim.seq}`}
                  initial={false}
                  animate={
                    forwardSeekAnim.seq > 0 && !prefersReducedMotion
                      ? { scale: [1, 0.88, 1.06, 1] }
                      : { scale: 1 }
                  }
                  transition={{ duration: 0.26, ease: 'easeOut' }}
                  className="relative flex h-full w-full items-center justify-center will-change-transform"
                >
                  <motion.span
                    key={`forward-rot-${forwardSeekAnim.seq}`}
                    initial={false}
                    animate={
                      forwardSeekAnim.seq > 0 && !prefersReducedMotion
                        ? { rotate: [0, 45, 0] }
                        : { rotate: 0 }
                    }
                    transition={{ duration: 0.26, ease: 'easeOut' }}
                    className="flex items-center justify-center will-change-transform"
                  >
                    <RotateCw className="h-8 w-8 sm:h-9 sm:w-9" strokeWidth={1.75} />
                  </motion.span>
                  <span className="pointer-events-none absolute mt-0.5 font-sans text-[10px] font-bold tracking-tight text-white tabular-nums sm:text-[11px]">
                    10
                  </span>
                </motion.span>
              </button>
            </div>
          </div>
          );
        })()}

        {/* Simulated Closed Captions */}
        {!isEmbedVideo && subtitle !== 'Off' && (
          <div className="pointer-events-none absolute inset-x-4 bottom-24 z-10 flex justify-center">
            <p className="rounded-[6px] bg-black/80 px-3.5 py-1.5 text-center text-xs font-medium text-[#F5F5F5] sm:text-sm">
              {subtitle.startsWith('Hindi')
                ? 'अभिषेक: “फुलेरा में हर नई शुरुआत का अपना हिसाब होता है।”'
                : 'Abhishek: "Every new beginning in Phulera comes with its own test."'}
            </p>
          </div>
        )}

        {/* LAYER 4: Bottom Scrubber & Transport Footer (kept visible while a panel is open) */}
        {!isEmbedVideo && !isScreenLocked && (
          <div
            className={`absolute inset-x-0 bottom-0 z-10 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-2 transition-opacity duration-150 sm:px-8 sm:pb-5 ${
              showControls || !isPlaying || Boolean(openPanel)
                ? 'opacity-100'
                : 'pointer-events-none opacity-0'
            }`}
          >
            {/* Contextual Skip Recap / Skip Intro Button (Bottom-Left, 16px above playback control area) */}
            <AnimatePresence>
              {skipCue && (
                <motion.div
                  key={skipCue.label}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  className="pointer-events-auto absolute bottom-[calc(100%+16px)] left-4 z-30 sm:left-8"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      seekTo(skipCue.targetTime);
                    }}
                    className="inline-flex h-[36px] items-center gap-2 rounded-[8px] border border-[rgba(255,255,255,0.14)] bg-[rgba(20,23,28,0.94)] px-3.5 text-[13px] font-semibold text-[#F5F5F5] backdrop-blur-[20px] transition-colors hover:border-white hover:text-white max-lg:landscape:h-[32px] max-lg:landscape:px-3 max-lg:landscape:text-[12px]"
                  >
                    <SkipForward className="h-[15px] w-[15px] shrink-0 text-[#FFFFFF]" strokeWidth={2} />
                    <span>{skipCue.label}</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Premium Next Episode Button (Bottom-Right, 16px above playback control area) */}
            <AnimatePresence>
              {showNextEpisodeButton && nextEpisode && (
                <motion.div
                  key="next-episode-bar"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  className="pointer-events-auto absolute bottom-[calc(100%+16px)] right-4 z-30 flex items-center gap-2 sm:right-8"
                >
                  {autoPlayCountdown !== null && !autoPlayCancelled && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAutoPlayCancelled(true);
                        setAutoPlayCountdown(null);
                      }}
                      className="inline-flex h-[36px] items-center rounded-[8px] border border-[rgba(255,255,255,0.12)] bg-[rgba(20,23,28,0.94)] px-3 text-[12.5px] font-medium text-[#F5F5F5] backdrop-blur-[20px] transition-colors hover:bg-white/[0.08] max-lg:landscape:h-[32px] max-lg:landscape:px-2.5 max-lg:landscape:text-[12px]"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isSwitchingEpisode}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleGoToNextEpisode();
                    }}
                    aria-label={`Next Episode: S${nextEpisode.season} E${nextEpisode.number} ${nextEpisode.title}`}
                    className="inline-flex h-[36px] items-center gap-2 rounded-[8px] bg-white px-3.5 text-[13px] font-semibold text-black transition-colors hover:bg-white/90 active:bg-white/80 disabled:cursor-not-allowed disabled:opacity-60 max-lg:landscape:h-[32px] max-lg:landscape:px-3 max-lg:landscape:text-[12px]"
                  >
                    <SkipForward className="h-[15px] w-[15px] shrink-0 text-black" strokeWidth={2.1} />
                    <span className="whitespace-nowrap tabular-nums">
                      {autoPlayCountdown !== null && !autoPlayCancelled
                        ? `Next Episode in ${autoPlayCountdown}s`
                        : 'Next Episode'}
                    </span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Prime Video-Inspired Timeline Progress Bar (44px touch interaction area, 4px -> 6px track, 12px thumb) */}
            <div
              data-timeline="true"
              onPointerMove={handleTimelinePointerMove}
              onPointerEnter={handleTimelinePointerMove}
              onPointerLeave={() => {
                if (!isSeeking) setSeekPreviewTime(null);
              }}
              className="group/timeline relative flex h-[44px] cursor-pointer items-center select-none"
            >
              {/* Compact Thumbnail & Timestamp Preview While Seeking / Hovering */}
              <AnimatePresence>
                {seekPreviewTime !== null && (
                  <motion.div
                    key="timeline-preview"
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    style={{
                      left: `clamp(64px, ${seekPreviewPct}%, calc(100% - 64px))`,
                    }}
                    className="pointer-events-none absolute bottom-[calc(100%+4px)] z-30 flex -translate-x-1/2 flex-col items-center rounded-[8px] border border-[rgba(255,255,255,0.08)] bg-[rgba(20,23,28,0.94)] p-1.5 backdrop-blur-[20px]"
                  >
                    <div className="relative h-[54px] w-[96px] overflow-hidden rounded-[5px] bg-black max-lg:landscape:h-[44px] max-lg:landscape:w-[78px]">
                      <Image
                        src={isTrailer ? SHOW_HERO_IMAGE : (episode?.thumbnail ?? SHOW_HERO_IMAGE)}
                        alt="Timeline preview"
                        fill
                        sizes="100px"
                        referrerPolicy="no-referrer"
                        className="object-cover"
                      />
                      <span className="absolute bottom-1 left-1 rounded-[4px] bg-black/75 px-1.5 py-0.5 text-[10px] font-medium text-[#A1A1AA]">
                        {getSceneChapterLabel(seekPreviewTime, duration)}
                      </span>
                    </div>
                    <span className="mt-1 font-sans text-[12px] font-semibold text-[#F5F5F5] tabular-nums">
                      {formatTime(seekPreviewTime)}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Track (4px default, 6px on hover or seeking, #35383E unplayed, #777B83 buffered, #FFFFFF played, no glow) */}
              <div
                ref={timelineTrackRef}
                className={`relative w-full rounded-[4px] bg-[#35383E] shadow-none transition-[height] duration-150 ease-out ${
                  isSeeking || seekPreviewTime !== null
                    ? 'h-[6px]'
                    : 'h-[4px] group-hover/timeline:h-[6px]'
                }`}
              >
                {/* Buffered Progress (#777B83) */}
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 rounded-[4px] bg-[#777B83] shadow-none"
                  style={{ width: `${effectiveBufferedPct}%` }}
                />

                {/* Played Progress (#FFFFFF) - responsive without animation delay or glow */}
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 rounded-[4px] bg-[#FFFFFF] shadow-none"
                  style={{ width: `${progressPct}%` }}
                />

                {/* Seek Thumb (12px diameter, #FFFFFF, no glow or shadow) */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 h-[12px] w-[12px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFFFFF] shadow-none transition-transform duration-150 ease-out"
                  style={{ left: `${progressPct}%` }}
                />
              </div>

              <input
                type="range"
                min={0}
                max={duration}
                step={0.1}
                value={currentTime}
                onPointerDown={() => setIsSeeking(true)}
                onPointerUp={() => {
                  setIsSeeking(false);
                  setSeekPreviewTime(null);
                }}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setSeekPreviewTime(val);
                  if (duration > 0) {
                    setSeekPreviewPct((val / duration) * 100);
                  }
                  seekTo(val);
                }}
                aria-label="Seek video timeline"
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </div>

            {/* Bottom Timestamp (12px font size, Left) + Lock / Speed / Quality / Volume (Right) */}
            <div className="mt-0.5 flex items-center justify-between gap-3">
              {/* Left: Elapsed / Total Timestamp (12px) */}
              <div className="flex min-w-0 items-center gap-3">
                <span className="whitespace-nowrap font-sans text-[12px] font-medium text-[#F5F5F5] tabular-nums">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              {/* Right: [Lock] [1.0x] [HD] [Volume] — compact in vertical portrait, all controls in horizontal landscape & desktop */}
              <div className="flex shrink-0 items-center gap-2.5 sm:gap-3.5">
                <button
                  type="button"
                  onClick={() => {
                    setOpenPanel(null);
                    setIsScreenLocked(true);
                  }}
                  aria-label="Lock player controls"
                  title="Lock screen controls"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#A1A1AA] transition-colors hover:bg-white/10 hover:text-[#F5F5F5] max-md:portrait:hidden"
                >
                  <Lock className="h-[16px] w-[16px]" strokeWidth={1.9} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const idx = SPEED_OPTIONS.indexOf(
                      speed as (typeof SPEED_OPTIONS)[number]
                    );
                    setSpeed(SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length]);
                  }}
                  aria-label={`Playback speed ${effectiveSpeed}x`}
                  className={`rounded-[6px] border px-2 py-0.5 font-sans text-[12px] font-semibold tabular-nums transition-colors max-md:portrait:hidden ${
                    isHolding2x
                      ? 'border-white bg-white/20 text-white'
                      : 'border-white/40 text-[#F5F5F5] hover:border-white/75 hover:bg-white/[0.08]'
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
                  className="rounded-[6px] border border-white/40 px-2 py-0.5 font-sans text-[12px] font-bold tracking-wide text-[#F5F5F5] transition-colors hover:border-white/75 hover:bg-white/[0.08]"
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
                    className="hidden h-1 w-16 cursor-pointer accent-white sm:group-hover/vol:block"
                  />
                  <button
                    type="button"
                    onClick={() => setMuted((prev) => !prev)}
                    aria-label={muted ? 'Unmute' : 'Mute'}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#F5F5F5] transition-colors hover:bg-white/10"
                  >
                    {muted || volume === 0 ? (
                      <VolumeX className="h-[18px] w-[18px]" strokeWidth={1.9} />
                    ) : (
                      <Volume2 className="h-[18px] w-[18px]" strokeWidth={1.9} />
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
