'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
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
  Download,
  ExternalLink,
  Link2,
  Check,
  X,
  Gauge,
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
  Keyboard,
  Scan,
} from 'lucide-react';
import {
  DEFAULT_VIDEO_URL,
  SEASON_5_TRAILER_URL,
  SHOW_HERO_IMAGE,
  SEASONS_DATA,
  type EpisodeItem,
} from '@/lib/panchayat-data';
import {
  parseVideoUrl,
  resolvePlayableStreamUrl,
  sanitizeHttpUrl,
} from '@/lib/video-url';
import {
  RESOLUTION_LADDER,
  buildHlsQualityOptions,
  buildMultiSourceQualityOptions,
  readCustomQualityConfigs,
  saveCustomQualityConfig,
  type CustomEpisodeQualityConfig,
  type HlsLevelSummary,
  type QualityOptionItem,
  type VideoResolutionKey,
  type VideoSourcesMap,
} from '@/lib/video-quality';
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
const ASPECT_RATIO_OPTIONS = [
  'Fit (Default)',
  'Fill / Crop',
  '16:9 Widescreen',
  'Stretch',
] as const;
const SEEK_DURATION_OPTIONS = [5, 10, 15, 30] as const;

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
  const defaultStart = isTrailer ? 0 : (episode?.season === 5 && episode?.number === 1 ? 754 : 0);
  const episodeQualityKey = isTrailer ? 'trailer' : (episode?.id ?? 'default');
  const resolvedInitialUrl =
    initialUrl ||
    (isTrailer
      ? SEASON_5_TRAILER_URL
      : (episode?.hlsUrl ||
          episode?.videoSources?.['1080p'] ||
          episode?.videoUrl ||
          DEFAULT_VIDEO_URL));

  const [activeUrl, setActiveUrl] = useState(resolvedInitialUrl);
  const [resolvedPlayableUrl, setResolvedPlayableUrl] = useState<string | null>(null);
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
  const [selectedQualityId, setSelectedQualityId] = useState<string>('auto');
  const [qualityLabel, setQualityLabel] = useState<string>('Auto (1080p)');
  const [qualityBadge, setQualityBadge] = useState<'4K' | 'HD' | 'SD'>('HD');
  const [hlsLevels, setHlsLevels] = useState<HlsLevelSummary[]>([]);
  const [activeHlsLevelIndex, setActiveHlsLevelIndex] = useState<number>(-1);
  const [customQualityConfigs, setCustomQualityConfigs] = useState<
    Record<string, CustomEpisodeQualityConfig>
  >({});
  const [showQualitySourceEditor, setShowQualitySourceEditor] = useState(false);
  const [draftHlsUrl, setDraftHlsUrl] = useState('');
  const [draftSources, setDraftSources] = useState<Record<VideoResolutionKey, string>>({
    '1080p': '',
    '720p': '',
    '480p': '',
    '360p': '',
  });
  const [qualityEditorNotice, setQualityEditorNotice] = useState<string | null>(null);
  const [subtitle, setSubtitle] = useState<string>('Off');
  const [audioTrack, setAudioTrack] = useState<string>('Hindi (Original)');
  const [aspectRatio, setAspectRatio] =
    useState<(typeof ASPECT_RATIO_OPTIONS)[number]>('Fit (Default)');
  const [seekDuration, setSeekDuration] =
    useState<(typeof SEEK_DURATION_OPTIONS)[number]>(10);
  const [autoPlayNext, setAutoPlayNext] = useState<boolean>(true);
  const [settingsView, setSettingsView] = useState<
    | 'main'
    | 'speed'
    | 'quality'
    | 'audio'
    | 'subtitles'
    | 'aspectRatio'
    | 'autoplay'
    | 'seekDuration'
    | 'shortcuts'
  >('main');
  const [settingsSlideDir, setSettingsSlideDir] = useState<1 | -1>(1);
  const lastNonOffSubtitleRef = useRef<string>('English [CC]');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isCssFullscreen, setIsCssFullscreen] = useState(false);
  const [isLandscapeOrientation, setIsLandscapeOrientation] = useState(false);
  const [manualNormalMode, setManualNormalMode] = useState(false);
  const [isPip, setIsPip] = useState(false);
  const [isScreenLocked, setIsScreenLocked] = useState(false);
  const [openPanel, setOpenPanel] = useState<
    'url' | 'subtitles' | 'settings' | 'cast' | 'episodes' | null
  >(null);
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
  const timelineTrackRef = useRef<HTMLDivElement>(null);
  const currentEpisodeCardRef = useRef<HTMLButtonElement>(null);
  const episodeListScrollRef = useRef<HTMLDivElement>(null);
  const switchingLockRef = useRef(false);
  const switchUnlockTimerRef = useRef<number | null>(null);
  const drawerSwipeRef = useRef<{
    startX: number;
    startY: number;
    swiping: boolean;
  } | null>(null);
  const [drawerSwipeOffset, setDrawerSwipeOffset] = useState(0);
  const hideTimerRef = useRef<number | null>(null);
  const bufferTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const gestureTimerRef = useRef<number | null>(null);
  const backwardSeekTimerRef = useRef<number | null>(null);
  const forwardSeekTimerRef = useRef<number | null>(null);
  const latestTimeRef = useRef<number>(defaultStart);
  const resumeBannerTimerRef = useRef<number | null>(null);
  const pendingResumeTimeRef = useRef<number | null>(null);
  const pendingQualitySwitchRef = useRef<{ time: number; shouldPlay: boolean } | null>(null);
  const hlsInstanceRef = useRef<{
    currentLevel: number;
    nextLevel: number;
    destroy: () => void;
  } | null>(null);
  const lastTapRef = useRef<{ time: number; x: number } | null>(null);
  const touchSwipeRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    swiping: boolean;
  } | null>(null);
  const pinchZoomRef = useRef<{
    startDist: number;
    triggered: boolean;
  } | null>(null);
  const didHold2xRef = useRef(false);
  const prevEpisodeKeyRef = useRef<string>(
    `${isTrailer ? 'trailer' : (episode?.id ?? 'default')}-${resolvedInitialUrl}`
  );

  const effectiveSpeed = isHolding2x ? 2 : speed;

  useEffect(() => {
    latestTimeRef.current = currentTime;
  }, [currentTime]);

  // Restore persisted user preferences, custom multi-res mappings, and saved progress map on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = window.setTimeout(() => {
      setSavedProgressMap(readAllSavedEpisodeProgress());
      const savedQualityConfigs = readCustomQualityConfigs();
      setCustomQualityConfigs(savedQualityConfigs);
      const customForCurrent = savedQualityConfigs[episodeQualityKey];
      if (customForCurrent?.hlsUrl) {
        setActiveUrl(customForCurrent.hlsUrl);
        setUrlInput(customForCurrent.hlsUrl);
      }
      try {
        const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
        if (!raw) return;
        const prefs = JSON.parse(raw) as {
          speed?: number;
          qualityLabel?: string;
          qualityBadge?: '4K' | 'HD' | 'SD';
          subtitle?: string;
          audioTrack?: string;
          aspectRatio?: (typeof ASPECT_RATIO_OPTIONS)[number];
          seekDuration?: (typeof SEEK_DURATION_OPTIONS)[number];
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
        if (
          prefs.aspectRatio &&
          (ASPECT_RATIO_OPTIONS as readonly string[]).includes(prefs.aspectRatio)
        ) {
          setAspectRatio(prefs.aspectRatio);
        }
        if (
          typeof prefs.seekDuration === 'number' &&
          (SEEK_DURATION_OPTIONS as readonly number[]).includes(prefs.seekDuration)
        ) {
          setSeekDuration(prefs.seekDuration);
        }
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
    let rafId = 0;
    const timer = window.setTimeout(() => {
      rafId = window.requestAnimationFrame(() => {
        currentEpisodeCardRef.current?.scrollIntoView({
          block: 'center',
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
        });
      });
    }, 90);
    return () => {
      window.clearTimeout(timer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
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
          aspectRatio,
          seekDuration,
          autoPlayNext,
          volume,
          muted,
        })
      );
    } catch {
      // Ignore storage write errors
    }
  }, [
    speed,
    qualityLabel,
    qualityBadge,
    subtitle,
    audioTrack,
    aspectRatio,
    seekDuration,
    autoPlayNext,
    volume,
    muted,
  ]);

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
      switchingLockRef.current = false;
      if (switchUnlockTimerRef.current) {
        window.clearTimeout(switchUnlockTimerRef.current);
        switchUnlockTimerRef.current = null;
      }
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
      setActiveHlsLevelIndex(-1);
      setSelectedQualityId('auto');
      setShowQualitySourceEditor(false);
      setQualityEditorNotice(null);
      const savedConfigs = readCustomQualityConfigs();
      setCustomQualityConfigs(savedConfigs);
      const epCustom = savedConfigs[episodeQualityKey];
      if (epCustom?.hlsUrl) {
        setActiveUrl(epCustom.hlsUrl);
        setUrlInput(epCustom.hlsUrl);
      }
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

  const mergedEpisodeSources = useMemo<VideoSourcesMap>(() => {
    const custom = customQualityConfigs[episodeQualityKey];
    return {
      ...(episode?.videoSources ?? {}),
      ...(custom?.sources ?? {}),
    };
  }, [customQualityConfigs, episode?.videoSources, episodeQualityKey]);

  const multiSourceSummary = useMemo(
    () =>
      buildMultiSourceQualityOptions(
        mergedEpisodeSources,
        parsedSource.kind === 'direct' ? (episode?.videoUrl ?? parsedSource.safeUrl) : parsedSource.safeUrl,
        detectedVideoHeight
      ),
    [detectedVideoHeight, episode?.videoUrl, mergedEpisodeSources, parsedSource.kind, parsedSource.safeUrl]
  );

  // Build real Video Quality options from either live HLS manifest levels or per-resolution URLs (1080p/720p/480p/360p)
  const availableQualityOptions = useMemo<QualityOptionItem[]>(() => {
    if (parsedSource.kind === 'hls' && hlsLevels.length > 0) {
      return buildHlsQualityOptions(hlsLevels, activeHlsLevelIndex);
    }
    return multiSourceSummary.options;
  }, [activeHlsLevelIndex, hlsLevels, multiSourceSummary.options, parsedSource.kind]);

  const activeQualityOption = useMemo(() => {
    const byId = availableQualityOptions.find((opt) => opt.id === selectedQualityId && opt.available);
    if (byId) return byId;
    return availableQualityOptions[0];
  }, [availableQualityOptions, selectedQualityId]);

  const effectiveQualityLabel = activeQualityOption?.label ?? qualityLabel;
  const effectiveQualityShortLabel = activeQualityOption?.shortLabel ?? qualityBadge;
  const hasRealMultiResolution =
    (parsedSource.kind === 'hls' && hlsLevels.length > 1) ||
    multiSourceSummary.hasMultipleSources;

  const openQualitySourceEditor = () => {
    const custom = customQualityConfigs[episodeQualityKey];
    setDraftHlsUrl(custom?.hlsUrl ?? episode?.hlsUrl ?? '');
    setDraftSources({
      '1080p': custom?.sources?.['1080p'] ?? episode?.videoSources?.['1080p'] ?? (episode?.videoUrl ?? ''),
      '720p': custom?.sources?.['720p'] ?? episode?.videoSources?.['720p'] ?? '',
      '480p': custom?.sources?.['480p'] ?? episode?.videoSources?.['480p'] ?? '',
      '360p': custom?.sources?.['360p'] ?? episode?.videoSources?.['360p'] ?? '',
    });
    setQualityEditorNotice(null);
    setShowQualitySourceEditor(true);
  };

  const handleSelectQualityOption = (opt: QualityOptionItem) => {
    if (!opt.available) {
      openQualitySourceEditor();
      setQualityEditorNotice(
        `Add a ${opt.shortLabel} stream URL or an HLS (.m3u8) playlist below to enable ${opt.shortLabel}.`
      );
      return;
    }

    setSelectedQualityId(opt.id);
    setQualityLabel(opt.label);
    setQualityBadge(opt.badge);

    // 1. Live HLS adaptive bitrate switching via hls.js
    if (parsedSource.kind === 'hls' && typeof opt.hlsLevel === 'number') {
      const hls = hlsInstanceRef.current;
      if (hls) {
        hls.currentLevel = opt.hlsLevel;
      }
      showGesturePill('center', `Quality: ${opt.label}`);
      setSettingsSlideDir(-1);
      setSettingsView('main');
      return;
    }

    // 2. Seamless multi-resolution URL switching preserving exact playback position
    if (opt.url && opt.url !== activeUrl) {
      const videoEl = videoRef.current;
      const resumePos = videoEl && Number.isFinite(videoEl.currentTime)
        ? videoEl.currentTime
        : latestTimeRef.current;
      const shouldPlay = videoEl ? !videoEl.paused : isPlaying;
      pendingQualitySwitchRef.current = { time: resumePos, shouldPlay };
      setMediaLoadError(false);
      setIsBuffering(true);
      setActiveUrl(opt.url);
      setUrlInput(opt.url);
      showGesturePill('center', `Switching to ${opt.label}`);
    } else {
      showGesturePill('center', `Quality: ${opt.label}`);
    }

    setSettingsSlideDir(-1);
    setSettingsView('main');
  };

  const handleSaveQualitySources = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanHls = draftHlsUrl.trim() ? sanitizeHttpUrl(draftHlsUrl.trim()) : null;
    if (draftHlsUrl.trim() && !cleanHls) {
      setQualityEditorNotice('Enter a valid http:// or https:// HLS (.m3u8) URL.');
      return;
    }

    const nextSources: VideoSourcesMap = {};
    for (const tier of RESOLUTION_LADDER) {
      const raw = draftSources[tier.key]?.trim();
      if (!raw) continue;
      const safe = sanitizeHttpUrl(raw);
      if (!safe) {
        setQualityEditorNotice(`Invalid URL for ${tier.shortLabel}. Use a full https:// link.`);
        return;
      }
      nextSources[tier.key] = safe;
    }

    const updatedConfigs = saveCustomQualityConfig(episodeQualityKey, {
      hlsUrl: cleanHls ?? undefined,
      sources: nextSources,
    });
    setCustomQualityConfigs(updatedConfigs);
    setQualityEditorNotice(null);
    setShowQualitySourceEditor(false);

    const videoEl = videoRef.current;
    const resumePos = videoEl && Number.isFinite(videoEl.currentTime)
      ? videoEl.currentTime
      : latestTimeRef.current;
    const shouldPlay = videoEl ? !videoEl.paused : isPlaying;

    if (cleanHls && cleanHls !== activeUrl) {
      pendingQualitySwitchRef.current = { time: resumePos, shouldPlay };
      setSelectedQualityId('auto');
      setMediaLoadError(false);
      setIsBuffering(true);
      setActiveUrl(cleanHls);
      setUrlInput(cleanHls);
      showGesturePill('center', 'Adaptive HLS Stream Loaded');
      return;
    }

    const firstLinked = RESOLUTION_LADDER.find((t) => Boolean(nextSources[t.key]));
    if (firstLinked && nextSources[firstLinked.key] && nextSources[firstLinked.key] !== activeUrl) {
      pendingQualitySwitchRef.current = { time: resumePos, shouldPlay };
      setSelectedQualityId(firstLinked.key);
      setQualityLabel(firstLinked.label);
      setQualityBadge(firstLinked.badge);
      setMediaLoadError(false);
      setIsBuffering(true);
      setActiveUrl(nextSources[firstLinked.key]!);
      setUrlInput(nextSources[firstLinked.key]!);
      showGesturePill('center', `Multi-Resolution Sources Saved`);
    } else {
      showGesturePill('center', 'Resolution URLs Saved');
    }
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
      hideTimerRef.current = null;
    }
    if (isPlaying && !isSeeking && (!openPanel || openPanel === 'episodes')) {
      hideTimerRef.current = window.setTimeout(() => {
        setShowControls(false);
        hideTimerRef.current = null;
      }, 3000);
    }
  };

  // Automatically hide all controls and overlays after 3 seconds of inactivity during playback
  useEffect(() => {
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (
      !isEmbedVideo &&
      showControls &&
      isPlaying &&
      !isSeeking &&
      (!openPanel || openPanel === 'episodes')
    ) {
      hideTimerRef.current = window.setTimeout(() => {
        setShowControls(false);
        hideTimerRef.current = null;
      }, 3000);
    }
    return () => {
      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };
  }, [showControls, isPlaying, isSeeking, openPanel, isEmbedVideo]);

  const toggleZoomToFill = () => {
    setAspectRatio((prev) => {
      const next = prev === 'Fill / Crop' ? 'Fit (Default)' : 'Fill / Crop';
      showGesturePill('center', next === 'Fill / Crop' ? 'Zoomed to Fill' : 'Fit to Screen');
      return next;
    });
    revealControls();
  };

  const closeEpisodesDrawer = () => {
    setSeasonDropdownOpen(false);
    setDrawerSwipeOffset(0);
    setOpenPanel(null);
    revealControls();
  };

  const handleDrawerTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    drawerSwipeRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      swiping: false,
    };
  };

  const handleDrawerTouchMove = (e: React.TouchEvent<HTMLElement>) => {
    const swipe = drawerSwipeRef.current;
    if (!swipe || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - swipe.startX;
    const dy = touch.clientY - swipe.startY;

    if (!swipe.swiping) {
      if (dx > 14 && dx > Math.abs(dy) * 1.35) {
        swipe.swiping = true;
      } else if (Math.abs(dy) > 16) {
        drawerSwipeRef.current = null;
        return;
      } else {
        return;
      }
    }

    if (dx > 0) {
      setDrawerSwipeOffset(dx);
    }
  };

  const handleDrawerTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const swipe = drawerSwipeRef.current;
    drawerSwipeRef.current = null;
    if (!swipe || !swipe.swiping || e.changedTouches.length === 0) {
      setDrawerSwipeOffset(0);
      return;
    }
    const touch = e.changedTouches[0];
    const dx = touch.clientX - swipe.startX;
    if (dx > 64) {
      closeEpisodesDrawer();
    } else {
      setDrawerSwipeOffset(0);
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

    const currentlyExpanded = Boolean(
      document.fullscreenElement ||
        doc.webkitFullscreenElement ||
        videoEl?.webkitDisplayingFullscreen ||
        isFullscreen ||
        isCssFullscreen ||
        (isLandscapeOrientation && !manualNormalMode)
    );

    revealControls();

    if (!currentlyExpanded) {
      setManualNormalMode(false);
      setIsCssFullscreen(true);
      setIsFullscreen(true);
      try {
        if (stageEl?.requestFullscreen) {
          await stageEl.requestFullscreen();
        } else if (stageEl?.webkitRequestFullscreen) {
          await stageEl.webkitRequestFullscreen();
        }
      } catch {
        // Keep CSS fullscreen mode active when browser/iframe blocks native requestFullscreen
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
      if (isLandscapeOrientation) {
        setManualNormalMode(true);
      }
      if (
        openPanel === 'episodes' ||
        openPanel === 'subtitles' ||
        openPanel === 'cast'
      ) {
        setSeasonDropdownOpen(false);
        setDrawerSwipeOffset(0);
        setOpenPanel(null);
      }
      setIsCssFullscreen(false);
      setIsFullscreen(false);
      try {
        if (document.exitFullscreen && document.fullscreenElement) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen && doc.webkitFullscreenElement) {
          await doc.webkitExitFullscreen();
        } else if (videoEl?.webkitExitFullscreen && videoEl.webkitDisplayingFullscreen) {
          videoEl.webkitExitFullscreen();
        }
      } catch {
        // Ignore native fullscreen exit errors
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
  };

  // Attach HLS (with live multi-resolution ABR level control) or direct HTML5 video stream
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !parsedSource.safeUrl || mediaLoadError) return;
    if (parsedSource.kind !== 'direct' && parsedSource.kind !== 'hls') return;

    let hlsInstance: {
      currentLevel: number;
      nextLevel: number;
      destroy: () => void;
    } | null = null;
    let cancelled = false;
    const abortController = new AbortController();

    const attachSource = async () => {
      setHlsLevels([]);
      setActiveHlsLevelIndex(-1);
      setIsBuffering(true);

      if (parsedSource.kind === 'hls') {
        try {
          const mod = await import('hls.js');
          const Hls = mod.default;
          if (cancelled) return;
          if (Hls.isSupported()) {
            const hls = new Hls({
              enableWorker: true,
              capLevelToPlayerSize: false,
            });
            hls.loadSource(parsedSource.safeUrl!);
            hls.attachMedia(videoEl);
            hls.on(Hls.Events.MANIFEST_PARSED, (_evt, data) => {
              if (cancelled) return;
              const levels: HlsLevelSummary[] = (data.levels ?? []).map((lvl, idx) => ({
                index: idx,
                height: lvl.height || 0,
                width: lvl.width || 0,
                bitrate: lvl.bitrate || 0,
              }));
              setHlsLevels(levels);
              setActiveHlsLevelIndex(hls.currentLevel);
            });
            hls.on(Hls.Events.LEVEL_SWITCHED, (_evt, data) => {
              if (cancelled) return;
              setActiveHlsLevelIndex(data.level);
            });
            hls.on(Hls.Events.ERROR, (_evt, data) => {
              if (data.fatal) {
                setMediaLoadError(true);
              }
            });
            hlsInstance = hls;
            hlsInstanceRef.current = hls;
          } else if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
            videoEl.src = parsedSource.safeUrl!;
          } else {
            setMediaLoadError(true);
          }
        } catch {
          if (!cancelled) {
            if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
              videoEl.src = parsedSource.safeUrl!;
            } else {
              setMediaLoadError(true);
            }
          }
        }
      } else {
        hlsInstanceRef.current = null;
        try {
          const playableUrl = await resolvePlayableStreamUrl(
            parsedSource.safeUrl!,
            abortController.signal
          );
          if (cancelled) return;
          setResolvedPlayableUrl(playableUrl);
          videoEl.src = playableUrl;
        } catch {
          if (cancelled) return;
          setResolvedPlayableUrl(parsedSource.safeUrl!);
          videoEl.src = parsedSource.safeUrl!;
        }
      }

      if (!cancelled) {
        videoEl.volume = volume;
        videoEl.muted = muted;
        videoEl.playbackRate = effectiveSpeed;
        const shouldAutoPlay = pendingQualitySwitchRef.current
          ? pendingQualitySwitchRef.current.shouldPlay
          : true;
        if (shouldAutoPlay) {
          videoEl.play().catch(() => {
            // Autoplay may be blocked by browser policy; user can click play
          });
        }
      }
    };

    attachSource();

    return () => {
      cancelled = true;
      abortController.abort();
      if (hlsInstance) {
        hlsInstance.destroy();
      }
      if (hlsInstanceRef.current === hlsInstance) {
        hlsInstanceRef.current = null;
      }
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

  // Next available episode across current season or next playable season (Seasons 1-4)
  const nextEpisode = useMemo(() => {
    if (isTrailer || !episode) return null;
    const seasonObj = SEASONS_DATA.find((s) => s.seasonNumber === episode.season);
    if (!seasonObj) return null;
    const sameSeasonNext = seasonObj.episodes.find((ep) => ep.number === episode.number + 1);
    if (sameSeasonNext && sameSeasonNext.season !== 5 && sameSeasonNext.videoUrl) {
      return sameSeasonNext;
    }
    const nextSeasonObj = SEASONS_DATA.find(
      (s) => s.seasonNumber === episode.season + 1 && s.seasonNumber !== 5
    );
    const firstOfNextSeason = nextSeasonObj?.episodes[0] ?? null;
    return firstOfNextSeason && firstOfNextSeason.videoUrl ? firstOfNextSeason : null;
  }, [episode, isTrailer]);

  const handleGoToNextEpisode = () => {
    if (
      !nextEpisode ||
      nextEpisode.season === 5 ||
      !onSelectEpisode ||
      isSwitchingEpisode ||
      switchingLockRef.current
    ) {
      return;
    }
    switchingLockRef.current = true;
    if (episode?.id && !isTrailer) {
      const updated = writeSavedEpisodeProgress(episode.id, duration, duration);
      setSavedProgressMap(updated);
    }
    setIsSwitchingEpisode(true);
    setSwitchingEpisodeId(nextEpisode.id);
    setAutoPlayCountdown(null);
    setAutoPlayCancelled(false);
    if (switchUnlockTimerRef.current) {
      window.clearTimeout(switchUnlockTimerRef.current);
    }
    switchUnlockTimerRef.current = window.setTimeout(() => {
      switchingLockRef.current = false;
      setIsSwitchingEpisode(false);
      setSwitchingEpisodeId(null);
    }, 900);
    onSelectEpisode(nextEpisode);
  };

  const handleSelectEpisodeFromMenu = (targetEp: EpisodeItem) => {
    if (targetEp.season === 5) {
      setComingSoonNotice('Coming Soon - Season 5 releases December 3, 2026');
      window.setTimeout(() => setComingSoonNotice(null), 3200);
      return;
    }
    if (!onSelectEpisode || isSwitchingEpisode || switchingLockRef.current) return;
    if (!isTrailer && episode?.id && targetEp.id === episode.id) {
      closeEpisodesDrawer();
      return;
    }
    switchingLockRef.current = true;
    if (episode?.id && !isTrailer && latestTimeRef.current > 5) {
      const updated = writeSavedEpisodeProgress(episode.id, latestTimeRef.current, duration);
      setSavedProgressMap(updated);
    }
    setIsSwitchingEpisode(true);
    setSwitchingEpisodeId(targetEp.id);
    setAutoPlayCountdown(null);
    setAutoPlayCancelled(false);
    closeEpisodesDrawer();
    if (switchUnlockTimerRef.current) {
      window.clearTimeout(switchUnlockTimerRef.current);
    }
    switchUnlockTimerRef.current = window.setTimeout(() => {
      switchingLockRef.current = false;
      setIsSwitchingEpisode(false);
      setSwitchingEpisodeId(null);
    }, 900);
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
    const stepSeconds = seekDuration;
    const delta = direction === 'forward' ? stepSeconds : -stepSeconds;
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
        totalSeconds: prev.active ? prev.totalSeconds - stepSeconds : -stepSeconds,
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
        totalSeconds: prev.active ? prev.totalSeconds + stepSeconds : stepSeconds,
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
      revealControls();
      return;
    }
    // Double-tap / double-click gesture on left 34% (-seekDuration) or right 34% (+seekDuration)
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

    // Single click/tap on the video surface toggles controls visibility without pausing playback
    if (showControls && isPlaying) {
      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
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
    if (isScreenLocked) {
      revealControls();
      return;
    }
    if (openPanel || isEmbedVideo) return;

    // Two-finger pinch gesture toggles Zoom-to-Fill vs Original Aspect Ratio
    if (e.touches.length === 2) {
      touchSwipeRef.current = null;
      if (holdTimerRef.current) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchZoomRef.current = {
        startDist: Math.hypot(dx, dy),
        triggered: false,
      };
      return;
    }

    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    touchSwipeRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: currentTime,
      swiping: false,
    };
  };

  const handleStageTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchZoomRef.current && !pinchZoomRef.current.triggered) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const delta = dist - pinchZoomRef.current.startDist;
      if (Math.abs(delta) > 36) {
        pinchZoomRef.current.triggered = true;
        didHold2xRef.current = true;
        if (delta > 0) {
          setAspectRatio('Fill / Crop');
          showGesturePill('center', 'Zoomed to Fill');
        } else {
          setAspectRatio('Fit (Default)');
          showGesturePill('center', 'Fit to Screen');
        }
      }
      return;
    }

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
    if (e.touches.length < 2) {
      pinchZoomRef.current = null;
    }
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
      nextEpisode.season !== 5 &&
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

  const isFullscreenOrLandscape =
    isFullscreen || isCssFullscreen || (isLandscapeOrientation && !manualNormalMode);

  const isEpisodesDrawerOpen =
    isFullscreenOrLandscape &&
    openPanel === 'episodes' &&
    Boolean(onSelectEpisode) &&
    !isScreenLocked;

  const areControlsVisible =
    showControls || !isPlaying || (Boolean(openPanel) && openPanel !== 'episodes');

  const isCenterControlsVisible =
    (!isBuffering || backwardSeekAnim.active || forwardSeekAnim.active) &&
    !isHolding2x &&
    openPanel !== 'settings' &&
    (areControlsVisible || backwardSeekAnim.active || forwardSeekAnim.active);

  const controlsOffsetStyle: React.CSSProperties = {
    right: isEpisodesDrawerOpen ? 'var(--ott-controls-right-offset, 0px)' : '0px',
    transition: prefersReducedMotion
      ? 'none'
      : isEpisodesDrawerOpen
        ? 'right 350ms cubic-bezier(0.22, 1, 0.36, 1), opacity 250ms ease, transform 250ms cubic-bezier(0.22, 1, 0.36, 1)'
        : 'right 250ms cubic-bezier(0.22, 1, 0.36, 1), opacity 250ms ease, transform 250ms cubic-bezier(0.22, 1, 0.36, 1)',
  };

  // Remember last active non-Off subtitle track for the 'C' keyboard shortcut toggle
  useEffect(() => {
    if (subtitle && subtitle !== 'Off') {
      lastNonOffSubtitleRef.current = subtitle;
    }
  }, [subtitle]);

  // Global keyboard shortcuts for playback, volume, fullscreen, modals, and accessibility
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      // Do not intercept browser/OS shortcuts with Ctrl, Cmd, or Alt
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      const tagName = target?.tagName ?? '';
      const isTextInput =
        tagName === 'TEXTAREA' ||
        tagName === 'SELECT' ||
        target?.isContentEditable ||
        (tagName === 'INPUT' && (target as HTMLInputElement).type !== 'range');

      if (isTextInput) {
        if (e.key === 'Escape') {
          target?.blur();
        }
        return;
      }

      // 1. Escape key: hierarchical modal, submenu, drawer, fullscreen, and player exit
      if (e.key === 'Escape') {
        e.preventDefault();
        if (seasonDropdownOpen) {
          setSeasonDropdownOpen(false);
          return;
        }
        if (openPanel === 'settings' && settingsView !== 'main') {
          setSettingsSlideDir(-1);
          setSettingsView('main');
          return;
        }
        if (openPanel === 'episodes') {
          closeEpisodesDrawer();
          return;
        }
        if (openPanel !== null) {
          setOpenPanel(null);
          revealControls();
          return;
        }
        if (isScreenLocked) {
          revealControls();
          showGesturePill('center', 'Controls Locked · Press Shift+L to Unlock');
          return;
        }
        if (isFullscreenOrLandscape) {
          toggleFullscreen();
          return;
        }
        if (!standalone) {
          onClose();
        }
        return;
      }

      // Allow Shift+L to lock/unlock screen controls even while locked
      if (e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        setIsScreenLocked((prev) => {
          const next = !prev;
          if (next) {
            setOpenPanel(null);
            setSeasonDropdownOpen(false);
          }
          showGesturePill('center', next ? 'Controls Locked' : 'Controls Unlocked');
          return next;
        });
        revealControls();
        return;
      }

      if (isScreenLocked) {
        revealControls();
        return;
      }

      // When focus is on an interactive button/link inside a menu, let Space/Enter activate that button naturally
      const isInteractiveControlFocused = Boolean(
        target &&
          (tagName === 'BUTTON' ||
            tagName === 'A' ||
            target.getAttribute('role') === 'menuitem' ||
            target.getAttribute('role') === 'menuitemradio' ||
            target.getAttribute('role') === 'switch')
      );

      // 2. Space or K: Play / Pause
      if ((e.key === ' ' && !isInteractiveControlFocused) || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const willPlay = !isPlaying;
        togglePlayPause();
        revealControls();
        showGesturePill('center', willPlay ? 'Playing' : 'Paused');
        return;
      }

      // 3. ArrowLeft or J: Rewind by configured seekDuration
      if (e.key === 'ArrowLeft' || (!e.shiftKey && e.key.toLowerCase() === 'j')) {
        e.preventDefault();
        triggerTenSecondSeek('backward');
        return;
      }

      // 4. ArrowRight or L: Fast-forward by configured seekDuration
      if (e.key === 'ArrowRight' || (!e.shiftKey && e.key.toLowerCase() === 'l')) {
        e.preventDefault();
        triggerTenSecondSeek('forward');
        return;
      }

      // 5. ArrowUp / ArrowDown: Adjust volume by 5% when no modal/drawer list is open
      if (!openPanel && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        const delta = e.key === 'ArrowUp' ? 0.05 : -0.05;
        const baseVol = muted ? 0 : volume;
        const nextVol = Math.max(0, Math.min(1, Math.round((baseVol + delta) * 20) / 20));
        setVolume(nextVol);
        setMuted(nextVol === 0);
        revealControls();
        showGesturePill(
          'center',
          nextVol === 0 ? 'Muted' : `Volume ${Math.round(nextVol * 100)}%`
        );
        return;
      }

      // 6. M: Toggle Mute / Unmute
      if (!e.shiftKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        setMuted((prev) => {
          const nextMuted = !prev;
          if (!nextMuted && volume === 0) {
            setVolume(0.5);
          }
          showGesturePill(
            'center',
            nextMuted
              ? 'Muted'
              : `Volume ${Math.round((volume === 0 ? 0.5 : volume) * 100)}%`
          );
          return nextMuted;
        });
        revealControls();
        return;
      }

      // 7. F: Toggle Fullscreen
      if (!e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      // 7b. Z: Toggle Zoom-to-Fill vs Original Aspect Ratio
      if (!e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        toggleZoomToFill();
        return;
      }

      // 8. C: Toggle Subtitles / Closed Captions
      if (!e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        const fallbackSub =
          availableSubtitleOptions.find((opt) => opt === lastNonOffSubtitleRef.current) ||
          availableSubtitleOptions.find((opt) => opt !== 'Off') ||
          'English [CC]';
        const nextSub = subtitle === 'Off' ? fallbackSub : 'Off';
        setSubtitle(nextSub);
        revealControls();
        showGesturePill('center', `Subtitles: ${nextSub}`);
        return;
      }

      // 9. P or I: Toggle Picture-in-Picture
      if (!e.shiftKey && (e.key.toLowerCase() === 'p' || e.key.toLowerCase() === 'i')) {
        e.preventDefault();
        togglePictureInPicture();
        return;
      }

      // 10. S: Skip Intro/Recap if active, otherwise toggle Settings drawer
      if (!e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (skipCue && openPanel !== 'settings') {
          seekTo(skipCue.targetTime);
          showGesturePill('center', skipCue.label);
          return;
        }
        setSettingsSlideDir(1);
        setSettingsView('main');
        setSeasonDropdownOpen(false);
        setOpenPanel((prev) => (prev === 'settings' ? null : 'settings'));
        return;
      }

      // 11. E: Toggle Episodes drawer (in fullscreen / landscape mode)
      if (!e.shiftKey && e.key.toLowerCase() === 'e' && onSelectEpisode && isFullscreenOrLandscape) {
        e.preventDefault();
        if (episode?.season) setSelectorSeason(episode.season);
        setSeasonDropdownOpen(false);
        setDrawerSwipeOffset(0);
        setSavedProgressMap(readAllSavedEpisodeProgress());
        revealControls();
        setOpenPanel((prev) => (prev === 'episodes' ? null : 'episodes'));
        return;
      }

      // 12. N or Shift+N: Play Next Episode
      if (e.key.toLowerCase() === 'n' && nextEpisode && nextEpisode.season !== 5 && onSelectEpisode) {
        e.preventDefault();
        handleGoToNextEpisode();
        return;
      }

      // 13. < (Shift+,) and > (Shift+.): Decrease / Increase Playback Speed
      if (e.key === '<' || e.key === '>') {
        e.preventDefault();
        const idx = SPEED_OPTIONS.indexOf(speed as (typeof SPEED_OPTIONS)[number]);
        const currentIdx = idx >= 0 ? idx : 2;
        const nextIdx =
          e.key === '>'
            ? Math.min(SPEED_OPTIONS.length - 1, currentIdx + 1)
            : Math.max(0, currentIdx - 1);
        const nextSpeed = SPEED_OPTIONS[nextIdx];
        setSpeed(nextSpeed);
        revealControls();
        showGesturePill('center', `Speed: ${nextSpeed}x`);
        return;
      }

      // 14. ? (Shift+/): Open Keyboard Shortcuts guide inside Settings drawer
      if (e.key === '?') {
        e.preventDefault();
        setSettingsSlideDir(1);
        setSettingsView('shortcuts');
        setSeasonDropdownOpen(false);
        setOpenPanel('settings');
        return;
      }

      // 15. Home / End: Seek to beginning or end of video
      if (!isEmbedVideo && e.key === 'Home') {
        e.preventDefault();
        seekTo(0);
        revealControls();
        showGesturePill('left', '0:00');
        return;
      }
      if (!isEmbedVideo && e.key === 'End' && duration > 0) {
        e.preventDefault();
        seekTo(Math.max(0, duration - 2));
        revealControls();
        return;
      }

      // 16. Number keys 0-9: Jump to 0% - 90% of video duration
      if (!isEmbedVideo && !e.shiftKey && e.key >= '0' && e.key <= '9' && duration > 0) {
        e.preventDefault();
        const pct = Number(e.key) * 10;
        const targetTime = (pct / 100) * duration;
        seekTo(targetTime);
        revealControls();
        showGesturePill('center', `${pct}% · ${formatTime(targetTime)}`);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  // Dynamic Fullscreen & Screen Orientation listener (standard + WebKit / iOS Safari / Android WebView)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const doc = document as Document & { webkitFullscreenElement?: Element | null };

    const updateOrientationState = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const mqlLandscape = window.matchMedia?.('(orientation: landscape)');
      const isOrientationLandscape = mqlLandscape ? mqlLandscape.matches : width > height;
      const screenAngle = window.screen?.orientation?.type;
      const isScreenApiLandscape =
        typeof screenAngle === 'string' ? screenAngle.startsWith('landscape') : false;
      const isCoarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;

      const nextLandscape =
        (isOrientationLandscape || isScreenApiLandscape) &&
        width > height &&
        (height <= 600 || (isCoarse && width <= 1024));

      setIsLandscapeOrientation((prev) => {
        if (prev !== nextLandscape) {
          setManualNormalMode(false);
          if (!nextLandscape && !document.fullscreenElement && !doc.webkitFullscreenElement) {
            setOpenPanel((currentPanel) =>
              currentPanel === 'episodes' ||
              currentPanel === 'subtitles' ||
              currentPanel === 'cast'
                ? null
                : currentPanel
            );
            setSeasonDropdownOpen(false);
          }
        }
        return nextLandscape;
      });
    };

    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
      setIsFullscreen(active);
      if (!active) {
        setIsCssFullscreen(false);
        setOpenPanel((currentPanel) =>
          currentPanel === 'episodes' ||
          currentPanel === 'subtitles' ||
          currentPanel === 'cast'
            ? null
            : currentPanel
        );
        setSeasonDropdownOpen(false);
        try {
          const orientation = screen.orientation as ScreenOrientation & {
            unlock?: () => void;
          };
          orientation?.unlock?.();
        } catch {
          // Orientation unlock may not be supported
        }
      }
      updateOrientationState();
    };
    const onIosBegin = () => setIsFullscreen(true);
    const onIosEnd = () => setIsFullscreen(false);

    updateOrientationState();

    const mql = window.matchMedia?.('(orientation: landscape)');
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    window.addEventListener('resize', updateOrientationState, { passive: true });
    window.addEventListener('orientationchange', updateOrientationState);
    mql?.addEventListener?.('change', updateOrientationState);
    window.screen?.orientation?.addEventListener?.('change', updateOrientationState);
    const videoEl = videoRef.current;
    videoEl?.addEventListener('webkitbeginfullscreen', onIosBegin);
    videoEl?.addEventListener('webkitendfullscreen', onIosEnd);

    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
      window.removeEventListener('resize', updateOrientationState);
      window.removeEventListener('orientationchange', updateOrientationState);
      mql?.removeEventListener?.('change', updateOrientationState);
      window.screen?.orientation?.removeEventListener?.('change', updateOrientationState);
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

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      role={standalone ? undefined : 'dialog'}
      aria-modal={standalone ? undefined : true}
      aria-label={`Panchayat - ${episodeLabel}`}
      className="fixed inset-0 z-50 flex h-[100dvh] w-[100vw] flex-col overflow-hidden bg-black text-[#F5F5F5]"
    >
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
                  href={resolvedPlayableUrl || parsedSource.safeUrl}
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
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse') revealControls();
        }}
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
        className="relative flex h-full w-full flex-1 items-center justify-center overflow-hidden bg-black select-none"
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
              if (pendingQualitySwitchRef.current !== null) {
                const { time, shouldPlay } = pendingQualitySwitchRef.current;
                pendingQualitySwitchRef.current = null;
                if (time > 0 && (!Number.isFinite(v.duration) || time < v.duration - 2)) {
                  try {
                    v.currentTime = time;
                    setCurrentTime(time);
                  } catch {
                    // Ignore early seek restriction
                  }
                }
                v.playbackRate = effectiveSpeed;
                if (shouldPlay) {
                  v.play().catch(() => {});
                } else {
                  v.pause();
                }
              } else if (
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
              if (nextEpisode && nextEpisode.season !== 5 && onSelectEpisode) {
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
            className={`bg-black transition-all duration-250 ${
              aspectRatio === 'Fill / Crop'
                ? 'h-full w-full object-cover'
                : aspectRatio === '16:9 Widescreen'
                  ? 'm-auto aspect-video max-h-full max-w-full object-contain'
                  : aspectRatio === 'Stretch'
                    ? 'h-full w-full object-fill'
                    : 'h-full w-full object-contain'
            }`}
          />
        ) : (
          <div
            onClick={handleVideoSurfaceClick}
            className="relative flex h-full w-full cursor-pointer items-center justify-center bg-black"
          >
            <Image
              src={isTrailer ? SHOW_HERO_IMAGE : (episode?.thumbnail ?? SHOW_HERO_IMAGE)}
              alt={`Panchayat - ${episodeLabel}`}
              fill
              priority
              sizes="100vw"
              referrerPolicy="no-referrer"
              className={`object-center transition-all duration-700 ${
                aspectRatio === 'Fit (Default)' || aspectRatio === '16:9 Widescreen'
                  ? 'object-contain'
                  : aspectRatio === 'Stretch'
                    ? 'object-fill'
                    : 'object-cover'
              } ${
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
                  Stream playback encountered a network or codec interruption. You can retry the stream or open the 1080p file directly.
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
                  <a
                    href={resolvedPlayableUrl || episode?.downloadUrl || parsedSource.safeUrl!}
                    target="_blank"
                    rel="noopener noreferrer"
                    download
                    className="inline-flex h-[36px] items-center gap-2 rounded-[8px] bg-white px-4 text-[13px] font-semibold text-black transition-colors hover:bg-white/90"
                  >
                    <Download className="h-4 w-4" strokeWidth={2} />
                    <span>
                      {episode?.fileSize
                        ? `Download 1080p (${episode.fileSize})`
                        : 'Open 1080p Video'}
                    </span>
                  </a>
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

        {/* Seamless Transparent Top & Bottom Gradients (Zero Hard Rectangular Edges) */}
        {!isEmbedVideo && !isScreenLocked && (
          <>
            <div
              aria-hidden="true"
              style={controlsOffsetStyle}
              className={`pointer-events-none absolute left-0 top-0 h-28 bg-[linear-gradient(180deg,rgba(0,0,0,0.52)_0%,rgba(0,0,0,0.22)_46%,rgba(0,0,0,0.04)_78%,rgba(0,0,0,0)_100%)] transition-[opacity,right] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-36 ${
                areControlsVisible ? 'opacity-100' : 'opacity-0'
              }`}
            />
            <div
              aria-hidden="true"
              style={controlsOffsetStyle}
              className={`pointer-events-none absolute bottom-0 left-0 h-32 bg-[linear-gradient(0deg,rgba(0,0,0,0.62)_0%,rgba(0,0,0,0.28)_44%,rgba(0,0,0,0.06)_76%,rgba(0,0,0,0)_100%)] transition-[opacity,right] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-40 ${
                areControlsVisible ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </>
        )}

        {/* Click-away transparent backdrop for Subtitles / Cast anchored popovers */}
        {(openPanel === 'subtitles' || openPanel === 'cast') && (
          <div
            aria-hidden="true"
            onClick={() => {
              setSeasonDropdownOpen(false);
              setOpenPanel(null);
            }}
            className="absolute inset-0 z-20 bg-transparent"
          />
        )}

        {/* Subtle Dimming Overlay Behind the Full-Height Episode Drawer (350ms open / 250ms close) */}
        <AnimatePresence>
          {isEpisodesDrawerOpen && (
            <motion.div
              key="episodes-drawer-backdrop"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{
                opacity: 1,
                transition: {
                  duration: prefersReducedMotion ? 0.12 : 0.35,
                  ease: [0.22, 1, 0.36, 1],
                },
              }}
              exit={{
                opacity: 0,
                transition: {
                  duration: prefersReducedMotion ? 0.12 : 0.25,
                  ease: [0.22, 1, 0.36, 1],
                },
              }}
              onClick={closeEpisodesDrawer}
              className="fixed inset-0 z-[15] bg-black/40 will-change-[opacity]"
            />
          )}
        </AnimatePresence>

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

        {/* LAYER 2: Top-Left Back + Title & Top-Right Action Icons (Responsive to Fullscreen & Orientation) */}
        {!isScreenLocked && (
          <div
            style={controlsOffsetStyle}
            className={`absolute left-0 top-0 z-30 flex items-start justify-between transition-[opacity,transform,padding,right] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isFullscreenOrLandscape
                ? 'gap-3 pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] pt-[max(12px,env(safe-area-inset-top))] sm:gap-4 sm:pl-[max(24px,env(safe-area-inset-left))] sm:pr-[max(24px,env(safe-area-inset-right))] sm:pt-[max(18px,env(safe-area-inset-top))]'
                : 'gap-2.5 pl-[max(12px,env(safe-area-inset-left))] pr-[max(12px,env(safe-area-inset-right))] pt-[max(10px,env(safe-area-inset-top))] sm:gap-3.5 sm:pl-[max(20px,env(safe-area-inset-left))] sm:pr-[max(20px,env(safe-area-inset-right))] sm:pt-[max(14px,env(safe-area-inset-top))]'
            } ${
              areControlsVisible || isEmbedVideo
                ? 'translate-y-0 opacity-100'
                : 'pointer-events-none -translate-y-1.5 opacity-0'
            }`}
          >
            {/* Top-Left: Back Arrow + Panchayat + Episode Subtitle (Readable without unnecessary single-line truncation) */}
            <div
              className={`flex min-w-0 flex-1 items-start transition-[gap] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isFullscreenOrLandscape ? 'gap-2.5 sm:gap-3.5' : 'gap-2 sm:gap-2.5'
              }`}
            >
              <button
                type="button"
                onClick={onClose}
                aria-label="Back to Panchayat details"
                className={`relative flex shrink-0 items-center justify-center rounded-full border border-white/[0.10] bg-black/22 text-[#FFFFFF] backdrop-blur-md transition-[width,height,background-color,border-color,color,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] after:absolute after:-inset-[2px] after:content-[''] hover:border-white/25 hover:bg-white/[0.16] active:scale-[0.90] focus-visible:outline-2 focus-visible:outline-white ${
                  isFullscreenOrLandscape
                    ? 'h-[40px] w-[40px] max-lg:landscape:h-[36px] max-lg:landscape:w-[36px] max-lg:landscape:after:-inset-[4px]'
                    : 'h-[34px] w-[34px] sm:h-[36px] sm:w-[36px]'
                }`}
              >
                <ArrowLeft
                  className={`transition-[width,height] duration-250 ${
                    isFullscreenOrLandscape
                      ? 'h-[20px] w-[20px] max-lg:landscape:h-[18px] max-lg:landscape:w-[18px]'
                      : 'h-[18px] w-[18px] sm:h-[19px] sm:w-[19px]'
                  }`}
                  strokeWidth={2}
                />
              </button>
              <div className="min-w-0 flex-1 pr-1 [text-shadow:0_1px_6px_rgba(0,0,0,0.68)]">
                <h1
                  className={`break-words font-display font-bold leading-tight tracking-tight text-[#F5F5F5] transition-[font-size] duration-250 ${
                    isFullscreenOrLandscape
                      ? 'text-base sm:text-2xl max-lg:landscape:text-[17px]'
                      : 'text-[15px] sm:text-lg'
                  }`}
                >
                  Panchayat
                </h1>
                <p
                  className={`mt-0.5 break-words font-medium leading-snug text-white/80 transition-[font-size] duration-250 ${
                    isFullscreenOrLandscape
                      ? 'line-clamp-2 text-xs sm:line-clamp-1 sm:text-[14px] max-lg:landscape:line-clamp-1 max-lg:landscape:text-[12px]'
                      : 'line-clamp-2 text-[11.5px] sm:line-clamp-none sm:text-[13px]'
                  }`}
                >
                  {episodeLabel}
                </p>
              </div>
            </div>

            {/* Top-Right Toolbar: Normal mode shows only Settings & Fullscreen; Fullscreen/Landscape mode shows all controls */}
            <div
              className={`flex shrink-0 items-center transition-[gap] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isFullscreenOrLandscape
                  ? 'gap-[8px] sm:gap-[10px] max-lg:landscape:gap-[7px]'
                  : 'gap-1.5 sm:gap-2'
              }`}
            >
              {/* 1. Episode Selector Button (Fullscreen / Landscape mode only) */}
              <AnimatePresence initial={false}>
                {isFullscreenOrLandscape && onSelectEpisode && (
                  <motion.div
                    key="top-ctrl-episodes"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className="flex items-center"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (episode?.season) setSelectorSeason(episode.season);
                        setSeasonDropdownOpen(false);
                        setDrawerSwipeOffset(0);
                        setSavedProgressMap(readAllSavedEpisodeProgress());
                        revealControls();
                        setOpenPanel((prev) => (prev === 'episodes' ? null : 'episodes'));
                      }}
                      aria-label="Episodes"
                      aria-expanded={openPanel === 'episodes'}
                      className={`relative flex h-[40px] w-[40px] items-center justify-center rounded-full border backdrop-blur-md transition-[background-color,border-color,color,transform] duration-150 ease-out after:absolute after:-inset-[2px] after:content-[''] active:scale-[0.90] focus-visible:outline-2 focus-visible:outline-white max-lg:landscape:h-[36px] max-lg:landscape:w-[36px] max-lg:landscape:after:-inset-[4px] ${
                        openPanel === 'episodes'
                          ? 'border-white/30 bg-white/[0.22] text-[#FFFFFF]'
                          : 'border-white/[0.10] bg-black/22 text-[#FFFFFF] hover:border-white/25 hover:bg-white/[0.16]'
                      }`}
                    >
                      <ListVideo
                        className="h-[20px] w-[20px] max-lg:landscape:h-[18px] max-lg:landscape:w-[18px]"
                        strokeWidth={1.9}
                      />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* 2. Closed Captions (Subtitles) Button + Anchored Glassmorphism Popup (Fullscreen / Landscape mode only) */}
              <AnimatePresence initial={false}>
                {isFullscreenOrLandscape && (
                  <motion.div
                    key="top-ctrl-subtitles"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className="relative flex items-center"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSeasonDropdownOpen(false);
                        setOpenPanel((prev) => (prev === 'subtitles' ? null : 'subtitles'));
                      }}
                      aria-label="Closed captions"
                      aria-expanded={openPanel === 'subtitles'}
                      className={`relative flex h-[40px] w-[40px] items-center justify-center rounded-full border backdrop-blur-md transition-[background-color,border-color,color,transform] duration-150 ease-out after:absolute after:-inset-[2px] after:content-[''] active:scale-[0.90] focus-visible:outline-2 focus-visible:outline-white max-lg:landscape:h-[36px] max-lg:landscape:w-[36px] max-lg:landscape:after:-inset-[4px] ${
                        openPanel === 'subtitles' || subtitle !== 'Off'
                          ? 'border-white/30 bg-white/[0.22] text-[#FFFFFF]'
                          : 'border-white/[0.10] bg-black/22 text-[#FFFFFF] hover:border-white/25 hover:bg-white/[0.16]'
                      }`}
                    >
                      <Captions
                        className="h-[20px] w-[20px] max-lg:landscape:h-[18px] max-lg:landscape:w-[18px]"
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
                  </motion.div>
                )}
              </AnimatePresence>

              {/* 3. Settings Button (Always Visible - Opens Centered Black-Glassmorphism Settings Drawer) */}
              <div className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    setSettingsSlideDir(1);
                    setSettingsView('main');
                    setSeasonDropdownOpen(false);
                    setOpenPanel((prev) => (prev === 'settings' ? null : 'settings'));
                  }}
                  aria-label="Settings"
                  aria-expanded={openPanel === 'settings'}
                  className={`relative flex items-center justify-center rounded-full border backdrop-blur-md transition-[width,height,background-color,border-color,color,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] after:absolute after:-inset-[2px] after:content-[''] active:scale-[0.90] focus-visible:outline-2 focus-visible:outline-white ${
                    isFullscreenOrLandscape
                      ? 'h-[40px] w-[40px] max-lg:landscape:h-[36px] max-lg:landscape:w-[36px] max-lg:landscape:after:-inset-[4px]'
                      : 'h-[34px] w-[34px] sm:h-[36px] sm:w-[36px]'
                  } ${
                    openPanel === 'settings'
                      ? 'border-white/30 bg-white/[0.22] text-[#FFFFFF]'
                      : 'border-white/[0.10] bg-black/22 text-[#FFFFFF] hover:border-white/25 hover:bg-white/[0.16]'
                  }`}
                >
                  <Settings
                    className={`transition-[width,height,transform] duration-250 ${
                      openPanel === 'settings' ? 'rotate-45' : 'rotate-0'
                    } ${
                      isFullscreenOrLandscape
                        ? 'h-[20px] w-[20px] max-lg:landscape:h-[18px] max-lg:landscape:w-[18px]'
                        : 'h-[18px] w-[18px] sm:h-[19px] sm:w-[19px]'
                    }`}
                    strokeWidth={1.9}
                  />
                </button>
              </div>

              {/* 4. Picture-in-Picture Toggle (Fullscreen / Landscape mode only) */}
              <AnimatePresence initial={false}>
                {isFullscreenOrLandscape && (
                  <motion.div
                    key="top-ctrl-pip"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className="flex items-center"
                  >
                    <button
                      type="button"
                      onClick={togglePictureInPicture}
                      aria-label="Picture in Picture"
                      aria-pressed={isPip}
                      className={`relative flex h-[40px] w-[40px] items-center justify-center rounded-full border backdrop-blur-md transition-[background-color,border-color,color,transform] duration-150 ease-out after:absolute after:-inset-[2px] after:content-[''] active:scale-[0.90] focus-visible:outline-2 focus-visible:outline-white max-lg:landscape:h-[36px] max-lg:landscape:w-[36px] max-lg:landscape:after:-inset-[4px] ${
                        isPip
                          ? 'border-white/30 bg-white/[0.22] text-[#FFFFFF]'
                          : 'border-white/[0.10] bg-black/22 text-[#FFFFFF] hover:border-white/25 hover:bg-white/[0.16]'
                      }`}
                    >
                      <PictureInPicture2
                        className="h-[20px] w-[20px] max-lg:landscape:h-[18px] max-lg:landscape:w-[18px]"
                        strokeWidth={1.9}
                      />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* 5. External Playback (Cast) Button + Anchored Glassmorphism Contextual Menu (Fullscreen / Landscape mode only) */}
              <AnimatePresence initial={false}>
                {isFullscreenOrLandscape && (
                  <motion.div
                    key="top-ctrl-cast"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className="relative flex items-center"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSeasonDropdownOpen(false);
                        setOpenPanel((prev) => (prev === 'cast' ? null : 'cast'));
                      }}
                      aria-label="External playback"
                      aria-expanded={openPanel === 'cast'}
                      className={`relative flex h-[40px] w-[40px] items-center justify-center rounded-full border backdrop-blur-md transition-[background-color,border-color,color,transform] duration-150 ease-out after:absolute after:-inset-[2px] after:content-[''] active:scale-[0.90] focus-visible:outline-2 focus-visible:outline-white max-lg:landscape:h-[36px] max-lg:landscape:w-[36px] max-lg:landscape:after:-inset-[4px] ${
                        openPanel === 'cast'
                          ? 'border-white/30 bg-white/[0.22] text-[#FFFFFF]'
                          : 'border-white/[0.10] bg-black/22 text-[#FFFFFF] hover:border-white/25 hover:bg-white/[0.16]'
                      }`}
                    >
                      <Cast
                        className="h-[20px] w-[20px] max-lg:landscape:h-[18px] max-lg:landscape:w-[18px]"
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
                  </motion.div>
                )}
              </AnimatePresence>

              {/* 6. Fullscreen / Exit Fullscreen Toggle (Always Visible) */}
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreenOrLandscape ? 'Exit fullscreen' : 'Enter fullscreen'}
                aria-pressed={isFullscreenOrLandscape}
                className={`relative flex items-center justify-center rounded-full border backdrop-blur-md transition-[width,height,background-color,border-color,color,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] after:absolute after:-inset-[2px] after:content-[''] active:scale-[0.90] focus-visible:outline-2 focus-visible:outline-white ${
                  isFullscreenOrLandscape
                    ? 'h-[40px] w-[40px] border-white/[0.14] bg-black/26 text-[#FFFFFF] hover:border-white/30 hover:bg-white/[0.18] max-lg:landscape:h-[36px] max-lg:landscape:w-[36px] max-lg:landscape:after:-inset-[4px]'
                    : 'h-[34px] w-[34px] border-white/[0.10] bg-black/22 text-[#FFFFFF] hover:border-white/25 hover:bg-white/[0.16] sm:h-[36px] sm:w-[36px]'
                }`}
              >
                {isFullscreenOrLandscape ? (
                  <Minimize2
                    className={`transition-[width,height] duration-250 ${
                      isFullscreenOrLandscape
                        ? 'h-[20px] w-[20px] max-lg:landscape:h-[18px] max-lg:landscape:w-[18px]'
                        : 'h-[18px] w-[18px] sm:h-[19px] sm:w-[19px]'
                    }`}
                    strokeWidth={1.9}
                  />
                ) : (
                  <Maximize2
                    className={`transition-[width,height] duration-250 ${
                      isFullscreenOrLandscape
                        ? 'h-[20px] w-[20px] max-lg:landscape:h-[18px] max-lg:landscape:w-[18px]'
                        : 'h-[18px] w-[18px] sm:h-[19px] sm:w-[19px]'
                    }`}
                    strokeWidth={1.9}
                  />
                )}
              </button>
            </div>
          </div>
        )}

        {/* Full-Height Right-Side Sliding Episode Drawer (top: 0, right: 0, bottom: 0, height: 100dvh) */}
        <AnimatePresence>
          {isEpisodesDrawerOpen && (
            <motion.aside
              key="episodes-side-drawer"
              role="dialog"
              aria-modal="false"
              aria-label="Episodes"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { x: '100%', opacity: 0 }
              }
              animate={{
                x: drawerSwipeOffset > 0 ? drawerSwipeOffset : 0,
                opacity: 1,
                transition:
                  drawerSwipeOffset > 0
                    ? { duration: 0 }
                    : {
                        duration: prefersReducedMotion ? 0.12 : 0.35,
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
                        duration: 0.25,
                        ease: [0.22, 1, 0.36, 1],
                      },
                    }
              }
              onTouchStart={handleDrawerTouchStart}
              onTouchMove={handleDrawerTouchMove}
              onTouchEnd={handleDrawerTouchEnd}
              onClick={(e) => e.stopPropagation()}
              className="ott-episode-drawer-glass fixed bottom-0 right-0 top-0 z-50 m-0 flex h-[100dvh] w-[var(--ott-episode-drawer-width)] max-w-full flex-col overflow-hidden rounded-none text-[#FFFFFF] will-change-[transform,opacity]"
            >
              {/* Sticky Episode Sidebar Header */}
              <div className="sticky top-0 z-20 shrink-0 border-b border-[rgba(255,255,255,0.08)] bg-[rgba(12,12,14,0.88)] pb-3 pl-4 pr-[max(16px,env(safe-area-inset-right))] pt-[max(14px,env(safe-area-inset-top))] backdrop-blur-[16px] max-lg:landscape:pb-2.5 max-lg:landscape:pl-3.5 max-lg:landscape:pt-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-[#A1A1AA]">
                      Panchayat
                    </p>
                    <h2 className="mt-0.5 text-[18px] font-bold leading-tight tracking-tight text-[#FFFFFF] max-lg:landscape:text-[15.5px]">
                      Episodes
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={closeEpisodesDrawer}
                    aria-label="Close episodes sidebar"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#A1A1AA] transition-colors duration-150 hover:bg-white/[0.08] hover:text-[#FFFFFF] active:bg-white/[0.14] focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <X className="h-[18px] w-[18px]" strokeWidth={2} />
                  </button>
                </div>

                {/* Season Selection Dropdown & Right-Aligned Total Episode Count */}
                <div className="mt-3 flex items-center justify-between gap-2 max-lg:landscape:mt-2">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setSeasonDropdownOpen((prev) => !prev)}
                      aria-haspopup="listbox"
                      aria-expanded={seasonDropdownOpen}
                      className="inline-flex h-[34px] items-center gap-2 rounded-[8px] border border-[rgba(255,255,255,0.10)] bg-white/[0.06] px-3 text-[13px] font-semibold text-[#FFFFFF] transition-colors duration-150 hover:border-white/[0.2] hover:bg-white/[0.10] focus-visible:outline-2 focus-visible:outline-white max-lg:landscape:h-[30px] max-lg:landscape:px-2.5 max-lg:landscape:text-[12px]"
                    >
                      <span>Season {selectorSeason}</span>
                      <ChevronDown
                        className={`h-[14px] w-[14px] text-[#A1A1AA] transition-transform duration-200 ${
                          seasonDropdownOpen ? 'rotate-180 text-[#FFFFFF]' : ''
                        }`}
                        strokeWidth={2}
                      />
                    </button>

                    <AnimatePresence>
                      {seasonDropdownOpen && (
                        <motion.div
                          key="season-dropdown-list"
                          initial={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: -6 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: -6 }
                          }
                          transition={{
                            duration: 0.16,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          role="listbox"
                          aria-label="Select Season"
                          className="ott-season-menu-glass absolute left-0 top-[calc(100%+6px)] z-30 min-w-[160px] overflow-hidden rounded-[10px] p-1 will-change-[transform,opacity]"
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
                                className={`flex h-[34px] w-full items-center justify-between gap-2.5 rounded-[7px] px-2.5 text-left text-[13px] font-medium transition-colors duration-150 max-lg:landscape:h-[30px] max-lg:landscape:text-[12px] ${
                                  active
                                    ? 'bg-white/[0.14] font-semibold text-[#FFFFFF]'
                                    : 'text-[#E4E4E7] hover:bg-white/[0.07] hover:text-[#FFFFFF]'
                                }`}
                              >
                                <span>Season {s.seasonNumber}</span>
                                {active && (
                                  <Check
                                    className="h-3.5 w-3.5 shrink-0 text-[#FFFFFF]"
                                    strokeWidth={2.2}
                                  />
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

              {/* Vertically Scrollable Episode List (smooth touch scroll, no horizontal overflow) */}
              <div
                ref={episodeListScrollRef}
                onClick={() => {
                  if (seasonDropdownOpen) setSeasonDropdownOpen(false);
                }}
                className="ott-thin-scrollbar flex-1 overflow-x-hidden overflow-y-auto overscroll-contain py-2.5 pl-3 pr-[max(12px,env(safe-area-inset-right))] pb-[max(16px,env(safe-area-inset-bottom))] [-webkit-overflow-scrolling:touch] max-lg:landscape:py-2 max-lg:landscape:pl-2.5"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={`season-episodes-${selectorSeason}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="space-y-1.5"
                  >
                    {activeSelectorSeasonObj.episodes.map((ep, index) => {
                      const isCurrent = !isTrailer && episode?.id === ep.id;
                      const savedValue = savedProgressMap[ep.id];
                      const isCompleted = !isCurrent && savedValue === -1;
                      const savedSeconds =
                        !isCurrent && typeof savedValue === 'number' && savedValue > 5
                          ? savedValue
                          : null;
                      const cardProgressPct = isCurrent
                        ? Math.max(4, progressPct)
                        : isCompleted
                          ? 100
                          : savedSeconds
                            ? Math.min(
                                98,
                                Math.max(
                                  5,
                                  (savedSeconds / Math.max(1, ep.durationSeconds)) * 100
                                )
                              )
                            : 0;
                      const isLoadingThisCard = switchingEpisodeId === ep.id;

                      return (
                        <div
                          key={ep.id}
                          className={`group/epcard flex w-full items-start gap-1 rounded-[10px] border transition-[background-color,border-color,opacity] duration-150 ease-out ${
                            isCurrent || isLoadingThisCard
                              ? 'border-[rgba(255,255,255,0.16)] bg-white/[0.09]'
                              : 'border-transparent bg-transparent hover:bg-white/[0.05]'
                          }`}
                        >
                        <motion.button
                          ref={isCurrent ? currentEpisodeCardRef : undefined}
                          type="button"
                          disabled={isSwitchingEpisode}
                          initial={
                            prefersReducedMotion
                              ? { opacity: 1 }
                              : { opacity: 0, x: 14 }
                          }
                          animate={{
                            opacity: 1,
                            x: 0,
                            transition: {
                              duration: prefersReducedMotion ? 0 : 0.26,
                              delay: prefersReducedMotion ? 0 : index * 0.035,
                              ease: [0.22, 1, 0.36, 1],
                            },
                          }}
                          onClick={() => handleSelectEpisodeFromMenu(ep)}
                          className="flex min-w-0 flex-1 items-start gap-3 rounded-[10px] p-2 text-left focus-visible:outline-2 focus-visible:outline-white max-lg:landscape:gap-2.5 max-lg:landscape:p-1.5"
                        >
                          {/* 16:9 Landscape Thumbnail with 8px Corner Radius */}
                          <div className="relative aspect-video w-[132px] shrink-0 overflow-hidden rounded-[8px] bg-black/70 max-lg:landscape:w-[104px]">
                            <Image
                              src={ep.thumbnail}
                              alt={`E${ep.number} ${ep.title}`}
                              fill
                              loading="lazy"
                              sizes="140px"
                              referrerPolicy="no-referrer"
                              className="object-cover transition-opacity duration-150 group-hover/epcard:opacity-95"
                            />

                            {/* Subtle Dark Vignette for Badge & Progress Bar Contrast */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 bg-black/20"
                            />

                            {/* Episode Number Badge Over the Thumbnail */}
                            <span className="absolute left-1.5 top-1.5 rounded-[4px] bg-black/80 px-1.5 py-0.5 font-sans text-[10px] font-semibold leading-none text-[#FFFFFF] tabular-nums">
                              E{ep.number}
                            </span>

                            {/* Lightweight Switching Loader or Completed Badge */}
                            {isLoadingThisCard ? (
                              <span className="absolute inset-0 flex items-center justify-center bg-black/60">
                                <PrimeLoadingSpinner
                                  size={20}
                                  strokeWidth={5}
                                  label="Preparing playback"
                                />
                              </span>
                            ) : isCompleted ? (
                              <span
                                title="Watched"
                                className="absolute right-1.5 top-1.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-white text-black"
                              >
                                <Check className="h-[11px] w-[11px]" strokeWidth={2.6} />
                              </span>
                            ) : null}

                            {/* Watched Progress Indicator at the Bottom of the Thumbnail */}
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
                          <div className="min-w-0 flex-1 py-0.5">
                            {/* Episode Number and Full Title */}
                            <p
                              className={`break-words text-[13.5px] font-semibold leading-snug max-lg:landscape:text-[12.5px] ${
                                isCurrent ? 'text-[#FFFFFF]' : 'text-[#F5F5F5]'
                              }`}
                            >
                              {ep.number}. {ep.title}
                            </p>

                            {/* Now Playing Indicator + Episode Duration */}
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#A1A1AA] max-lg:landscape:text-[11px]">
                              {isCurrent && (
                                <span className="inline-flex items-center gap-1.5 font-semibold text-[#FFFFFF]">
                                  <span
                                    aria-hidden="true"
                                    className="inline-flex h-[10px] items-end gap-[2px]"
                                  >
                                    <span className="ott-eq-bar-1 h-[10px] w-[2px] rounded-full bg-[#FFFFFF]" />
                                    <span className="ott-eq-bar-2 h-[10px] w-[2px] rounded-full bg-[#FFFFFF]" />
                                    <span className="ott-eq-bar-3 h-[10px] w-[2px] rounded-full bg-[#FFFFFF]" />
                                  </span>
                                  <span>Now Playing</span>
                                  <span aria-hidden="true" className="text-[#A1A1AA]">
                                    ·
                                  </span>
                                </span>
                              )}

                              {!isCurrent && isCompleted && (
                                <span className="inline-flex items-center gap-1 font-medium text-[#E4E4E7]">
                                  <Check className="h-3 w-3" strokeWidth={2.3} />
                                  <span>Watched</span>
                                  <span aria-hidden="true" className="text-[#A1A1AA]">
                                    ·
                                  </span>
                                </span>
                              )}

                              <span className="tabular-nums">
                                {ep.season === 5
                                  ? 'Coming Soon'
                                  : savedSeconds && !isCurrent && !isCompleted
                                    ? `${formatTime(savedSeconds)} / ${ep.duration}`
                                    : ep.duration}
                              </span>
                            </div>

                            {/* Short Description Limited to Two Lines */}
                            {ep.synopsis && (
                              <p className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-[#A1A1AA] max-lg:landscape:text-[11px]">
                                {ep.synopsis}
                              </p>
                            )}
                          </div>
                        </motion.button>
                        {ep.season === 5 ? (
                          <button
                            type="button"
                            onClick={() => handleSelectEpisodeFromMenu(ep)}
                            aria-label={`Download ${ep.number}. ${ep.title} (Coming Soon)`}
                            title="Coming Soon - Releases Dec 3, 2026"
                            className="mt-2 mr-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#A1A1AA] transition-colors hover:bg-white/[0.1] hover:text-white focus-visible:outline-2 focus-visible:outline-white"
                          >
                            <Download className="h-4 w-4" strokeWidth={2} />
                          </button>
                        ) : (
                          <a
                            href={ep.downloadUrl ?? ep.videoUrl ?? DEFAULT_VIDEO_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            download
                            aria-label={`Download ${ep.number}. ${ep.title}`}
                            title={
                              ep.fileSize
                                ? `Download 1080p (${ep.fileSize})`
                                : 'Download 1080p'
                            }
                            className="mt-2 mr-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#E4E4E7] transition-colors hover:bg-white/[0.1] hover:text-white focus-visible:outline-2 focus-visible:outline-white"
                          >
                            <Download className="h-4 w-4" strokeWidth={2} />
                          </a>
                        )}
                        </div>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Perfectly Centered Settings Drawer with Premium Black Glassmorphism (350ms upward entrance, downward exit) */}
        <AnimatePresence>
          {openPanel === 'settings' && !isScreenLocked && (
            <motion.div
              key="centered-settings-overlay"
              initial={{ opacity: 0 }}
              animate={{
                opacity: 1,
                transition: {
                  duration: prefersReducedMotion ? 0.12 : 0.35,
                  ease: [0.22, 1, 0.36, 1],
                },
              }}
              exit={{
                opacity: 0,
                transition: {
                  duration: prefersReducedMotion ? 0.12 : 0.25,
                  ease: [0.22, 1, 0.36, 1],
                },
              }}
              onClick={() => setOpenPanel(null)}
              className="absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-3 sm:p-6"
            >
              <motion.div
                key="centered-settings-drawer"
                role="dialog"
                aria-modal="true"
                aria-label="Video Player Settings"
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 32, scale: 0.94 }
                }
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: {
                    duration: prefersReducedMotion ? 0.12 : 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  },
                }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        y: 32,
                        scale: 0.95,
                        transition: {
                          duration: 0.25,
                          ease: [0.22, 1, 0.36, 1],
                        },
                      }
                }
                onClick={(e) => e.stopPropagation()}
                className="ott-settings-drawer-glass flex max-h-[min(78dvh,calc(100%-16px))] w-[min(410px,calc(100vw-24px))] flex-col overflow-hidden rounded-[18px] text-[#F5F5F5] will-change-[transform,opacity] sm:rounded-[20px] max-lg:landscape:max-h-[calc(100%-12px)] max-lg:landscape:w-[min(380px,calc(100vw-32px))]"
              >
                {/* Sticky Drawer Header */}
                <div className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-4 py-3 sm:px-5 sm:py-3.5 max-lg:landscape:py-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    {settingsView !== 'main' && (
                      <button
                        type="button"
                        onClick={() => {
                          setSettingsSlideDir(-1);
                          setSettingsView('main');
                        }}
                        aria-label="Back to all settings"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#A1A1AA] transition-colors duration-150 hover:bg-white/[0.08] hover:text-white active:scale-95"
                      >
                        <ChevronLeft className="h-[18px] w-[18px]" strokeWidth={2.1} />
                      </button>
                    )}
                    <h2 className="truncate font-display text-[15px] font-semibold tracking-tight text-[#FFFFFF] sm:text-[16px] max-lg:landscape:text-[14px]">
                      {settingsView === 'main' && 'Settings'}
                      {settingsView === 'speed' && 'Playback Speed'}
                      {settingsView === 'quality' && 'Video Quality'}
                      {settingsView === 'audio' && 'Audio Language'}
                      {settingsView === 'subtitles' && 'Subtitles'}
                      {settingsView === 'aspectRatio' && 'Aspect Ratio'}
                      {settingsView === 'autoplay' && 'Autoplay'}
                      {settingsView === 'seekDuration' && 'Seek Duration'}
                      {settingsView === 'shortcuts' && 'Keyboard Shortcuts'}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => setOpenPanel(null)}
                    aria-label="Close settings"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#A1A1AA] transition-colors duration-150 hover:bg-white/[0.08] hover:text-white active:scale-95"
                  >
                    <X className="h-[18px] w-[18px]" strokeWidth={2} />
                  </button>
                </div>

                {/* Scrollable Settings Body with Smooth Horizontal Sliding Submenus */}
                <div className="ott-thin-scrollbar flex-1 overflow-x-hidden overflow-y-auto overscroll-contain p-2 sm:p-2.5">
                  <AnimatePresence mode="wait" initial={false} custom={settingsSlideDir}>
                    {settingsView === 'main' && (
                      <motion.div
                        key="settings-view-main"
                        custom={settingsSlideDir}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, x: settingsSlideDir > 0 ? 28 : -28 }
                        }
                        animate={{
                          opacity: 1,
                          x: 0,
                          transition: {
                            duration: prefersReducedMotion ? 0.12 : 0.24,
                            ease: [0.22, 1, 0.36, 1],
                          },
                        }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : {
                                opacity: 0,
                                x: settingsSlideDir > 0 ? -28 : 28,
                                transition: {
                                  duration: 0.18,
                                  ease: [0.22, 1, 0.36, 1],
                                },
                              }
                        }
                        className="space-y-0.5"
                      >
                        {/* 1. Playback Speed */}
                        <button
                          type="button"
                          onClick={() => {
                            setSettingsSlideDir(1);
                            setSettingsView('speed');
                          }}
                          className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[11px] px-3 py-2 text-left transition-all duration-150 hover:bg-white/[0.07] active:scale-[0.99] active:bg-white/[0.11] max-lg:landscape:min-h-[38px] max-lg:landscape:py-1.5"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <Gauge
                              className="h-[18px] w-[18px] shrink-0 text-[#A1A1AA]"
                              strokeWidth={1.85}
                            />
                            <span className="truncate text-[13.5px] font-medium text-[#F5F5F5] max-lg:landscape:text-[12.5px]">
                              Playback Speed
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5 text-[#A1A1AA]">
                            <span className="text-[13px] tabular-nums max-lg:landscape:text-[12px]">
                              {speed === 1 ? '1.0x (Normal)' : `${speed}x`}
                            </span>
                            <ChevronRight className="h-[15px] w-[15px] text-[#A1A1AA]" strokeWidth={2} />
                          </div>
                        </button>

                        {/* 2. Video Quality */}
                        <button
                          type="button"
                          onClick={() => {
                            setSettingsSlideDir(1);
                            setSettingsView('quality');
                          }}
                          className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[11px] px-3 py-2 text-left transition-all duration-150 hover:bg-white/[0.07] active:scale-[0.99] active:bg-white/[0.11] max-lg:landscape:min-h-[38px] max-lg:landscape:py-1.5"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <MonitorPlay
                              className="h-[18px] w-[18px] shrink-0 text-[#A1A1AA]"
                              strokeWidth={1.85}
                            />
                            <span className="truncate text-[13.5px] font-medium text-[#F5F5F5] max-lg:landscape:text-[12.5px]">
                              Video Quality
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5 text-[#A1A1AA]">
                            <span className="text-[13px] max-lg:landscape:text-[12px]">
                              {effectiveQualityLabel}
                            </span>
                            <ChevronRight className="h-[15px] w-[15px] text-[#A1A1AA]" strokeWidth={2} />
                          </div>
                        </button>

                        {/* 3. Audio Language */}
                        <button
                          type="button"
                          onClick={() => {
                            setSettingsSlideDir(1);
                            setSettingsView('audio');
                          }}
                          className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[11px] px-3 py-2 text-left transition-all duration-150 hover:bg-white/[0.07] active:scale-[0.99] active:bg-white/[0.11] max-lg:landscape:min-h-[38px] max-lg:landscape:py-1.5"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <AudioLines
                              className="h-[18px] w-[18px] shrink-0 text-[#A1A1AA]"
                              strokeWidth={1.85}
                            />
                            <span className="truncate text-[13.5px] font-medium text-[#F5F5F5] max-lg:landscape:text-[12.5px]">
                              Audio Language
                            </span>
                          </div>
                          <div className="flex min-w-0 items-center gap-1.5 text-[#A1A1AA]">
                            <span className="max-w-[155px] truncate text-[13px] sm:max-w-[180px] max-lg:landscape:text-[12px]">
                              {audioTrack}
                            </span>
                            <ChevronRight className="h-[15px] w-[15px] shrink-0 text-[#A1A1AA]" strokeWidth={2} />
                          </div>
                        </button>

                        {/* 4. Subtitles */}
                        <button
                          type="button"
                          onClick={() => {
                            setSettingsSlideDir(1);
                            setSettingsView('subtitles');
                          }}
                          className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[11px] px-3 py-2 text-left transition-all duration-150 hover:bg-white/[0.07] active:scale-[0.99] active:bg-white/[0.11] max-lg:landscape:min-h-[38px] max-lg:landscape:py-1.5"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <Captions
                              className="h-[18px] w-[18px] shrink-0 text-[#A1A1AA]"
                              strokeWidth={1.85}
                            />
                            <span className="truncate text-[13.5px] font-medium text-[#F5F5F5] max-lg:landscape:text-[12.5px]">
                              Subtitles
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5 text-[#A1A1AA]">
                            <span className="text-[13px] max-lg:landscape:text-[12px]">
                              {subtitle}
                            </span>
                            <ChevronRight className="h-[15px] w-[15px] text-[#A1A1AA]" strokeWidth={2} />
                          </div>
                        </button>

                        {/* 5. Aspect Ratio */}
                        <button
                          type="button"
                          onClick={() => {
                            setSettingsSlideDir(1);
                            setSettingsView('aspectRatio');
                          }}
                          className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[11px] px-3 py-2 text-left transition-all duration-150 hover:bg-white/[0.07] active:scale-[0.99] active:bg-white/[0.11] max-lg:landscape:min-h-[38px] max-lg:landscape:py-1.5"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <Maximize2
                              className="h-[18px] w-[18px] shrink-0 text-[#A1A1AA]"
                              strokeWidth={1.85}
                            />
                            <span className="truncate text-[13.5px] font-medium text-[#F5F5F5] max-lg:landscape:text-[12.5px]">
                              Aspect Ratio
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5 text-[#A1A1AA]">
                            <span className="text-[13px] max-lg:landscape:text-[12px]">
                              {aspectRatio}
                            </span>
                            <ChevronRight className="h-[15px] w-[15px] text-[#A1A1AA]" strokeWidth={2} />
                          </div>
                        </button>

                        {/* 6. Autoplay */}
                        <button
                          type="button"
                          onClick={() => {
                            setSettingsSlideDir(1);
                            setSettingsView('autoplay');
                          }}
                          className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[11px] px-3 py-2 text-left transition-all duration-150 hover:bg-white/[0.07] active:scale-[0.99] active:bg-white/[0.11] max-lg:landscape:min-h-[38px] max-lg:landscape:py-1.5"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <SkipForward
                              className="h-[18px] w-[18px] shrink-0 text-[#A1A1AA]"
                              strokeWidth={1.85}
                            />
                            <span className="truncate text-[13.5px] font-medium text-[#F5F5F5] max-lg:landscape:text-[12.5px]">
                              Autoplay
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5 text-[#A1A1AA]">
                            <span className="text-[13px] max-lg:landscape:text-[12px]">
                              {autoPlayNext ? 'On' : 'Off'}
                            </span>
                            <ChevronRight className="h-[15px] w-[15px] text-[#A1A1AA]" strokeWidth={2} />
                          </div>
                        </button>

                        {/* 7. Seek Duration */}
                        <button
                          type="button"
                          onClick={() => {
                            setSettingsSlideDir(1);
                            setSettingsView('seekDuration');
                          }}
                          className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[11px] px-3 py-2 text-left transition-all duration-150 hover:bg-white/[0.07] active:scale-[0.99] active:bg-white/[0.11] max-lg:landscape:min-h-[38px] max-lg:landscape:py-1.5"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <RotateCw
                              className="h-[18px] w-[18px] shrink-0 text-[#A1A1AA]"
                              strokeWidth={1.85}
                            />
                            <span className="truncate text-[13.5px] font-medium text-[#F5F5F5] max-lg:landscape:text-[12.5px]">
                              Seek Duration
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5 text-[#A1A1AA]">
                            <span className="text-[13px] tabular-nums max-lg:landscape:text-[12px]">
                              {seekDuration} seconds
                            </span>
                            <ChevronRight className="h-[15px] w-[15px] text-[#A1A1AA]" strokeWidth={2} />
                          </div>
                        </button>

                        {/* 8. Keyboard Shortcuts */}
                        <button
                          type="button"
                          onClick={() => {
                            setSettingsSlideDir(1);
                            setSettingsView('shortcuts');
                          }}
                          className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[11px] px-3 py-2 text-left transition-all duration-150 hover:bg-white/[0.07] active:scale-[0.99] active:bg-white/[0.11] max-lg:landscape:min-h-[38px] max-lg:landscape:py-1.5"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <Keyboard
                              className="h-[18px] w-[18px] shrink-0 text-[#A1A1AA]"
                              strokeWidth={1.85}
                            />
                            <span className="truncate text-[13.5px] font-medium text-[#F5F5F5] max-lg:landscape:text-[12.5px]">
                              Keyboard Shortcuts
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5 text-[#A1A1AA]">
                            <span className="rounded-[5px] border border-white/15 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-[#E4E4E7]">
                              ?
                            </span>
                            <ChevronRight className="h-[15px] w-[15px] text-[#A1A1AA]" strokeWidth={2} />
                          </div>
                        </button>
                      </motion.div>
                    )}

                    {/* Submenu 1: Playback Speed */}
                    {settingsView === 'speed' && (
                      <motion.div
                        key="settings-view-speed"
                        custom={settingsSlideDir}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, x: 28 }
                        }
                        animate={{
                          opacity: 1,
                          x: 0,
                          transition: {
                            duration: prefersReducedMotion ? 0.12 : 0.24,
                            ease: [0.22, 1, 0.36, 1],
                          },
                        }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : {
                                opacity: 0,
                                x: 28,
                                transition: {
                                  duration: 0.18,
                                  ease: [0.22, 1, 0.36, 1],
                                },
                              }
                        }
                        className="space-y-1"
                      >
                        {SPEED_OPTIONS.map((sp) => {
                          const selected = speed === sp;
                          return (
                            <button
                              key={sp}
                              type="button"
                              role="menuitemradio"
                              aria-checked={selected}
                              onClick={() => {
                                setSpeed(sp);
                                setSettingsSlideDir(-1);
                                setSettingsView('main');
                              }}
                              className={`flex min-h-[42px] w-full items-center justify-between rounded-[11px] px-3.5 py-2 text-left text-[13.5px] font-medium tabular-nums transition-all duration-150 active:scale-[0.99] max-lg:landscape:min-h-[36px] max-lg:landscape:text-[12.5px] ${
                                selected
                                  ? 'bg-white/[0.11] text-white'
                                  : 'text-[#F5F5F5] hover:bg-white/[0.06]'
                              }`}
                            >
                              <span>{sp === 1 ? '1.0x (Normal)' : `${sp}x`}</span>
                              {selected && (
                                <Check
                                  className="h-[17px] w-[17px] shrink-0 text-[#FFFFFF]"
                                  strokeWidth={2.3}
                                />
                              )}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}

                    {/* Submenu 2: Video Quality */}
                    {settingsView === 'quality' && (
                      <motion.div
                        key="settings-view-quality"
                        custom={settingsSlideDir}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, x: 28 }
                        }
                        animate={{
                          opacity: 1,
                          x: 0,
                          transition: {
                            duration: prefersReducedMotion ? 0.12 : 0.24,
                            ease: [0.22, 1, 0.36, 1],
                          },
                        }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : {
                                opacity: 0,
                                x: 28,
                                transition: {
                                  duration: 0.18,
                                  ease: [0.22, 1, 0.36, 1],
                                },
                              }
                        }
                        className="space-y-1"
                      >
                        {availableQualityOptions.map((opt) => {
                          const selected = activeQualityOption?.id === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              role="menuitemradio"
                              aria-checked={selected}
                              onClick={() => handleSelectQualityOption(opt)}
                              className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[11px] px-3.5 py-2 text-left text-[13.5px] font-medium transition-all duration-150 active:scale-[0.99] max-lg:landscape:min-h-[38px] max-lg:landscape:text-[12.5px] ${
                                selected
                                  ? 'bg-white/[0.11] text-white'
                                  : opt.available
                                    ? 'text-[#F5F5F5] hover:bg-white/[0.06]'
                                    : 'text-[#A1A1AA] hover:bg-white/[0.04]'
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <span className="truncate">{opt.label}</span>
                                <span className="shrink-0 rounded-[5px] border border-white/20 bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-[#E4E4E7]">
                                  {opt.badge}
                                </span>
                                {opt.subtitle && (
                                  <span className="truncate text-[11px] font-normal text-[#A1A1AA]">
                                    {opt.subtitle}
                                  </span>
                                )}
                              </div>
                              {selected ? (
                                <Check
                                  className="h-[17px] w-[17px] shrink-0 text-[#FFFFFF]"
                                  strokeWidth={2.3}
                                />
                              ) : !opt.available ? (
                                <span className="shrink-0 rounded-[6px] border border-white/15 bg-white/[0.05] px-2 py-0.5 text-[10.5px] font-medium text-[#D4D4D8]">
                                  Add URL
                                </span>
                              ) : null}
                            </button>
                          );
                        })}

                        {/* Multi-Resolution Source Manager (HLS .m3u8 or 1080p/720p/480p/360p URLs) */}
                        <div className="mt-2 border-t border-white/[0.08] pt-2">
                          {!showQualitySourceEditor ? (
                            <div className="flex items-center justify-between gap-2 px-1">
                              <span className="text-[11.5px] text-[#A1A1AA]">
                                {hasRealMultiResolution
                                  ? 'Multi-resolution active'
                                  : 'Single-resolution source stream'}
                              </span>
                              <button
                                type="button"
                                onClick={openQualitySourceEditor}
                                className="inline-flex items-center gap-1.5 rounded-[8px] border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11.5px] font-semibold text-[#F5F5F5] transition-colors hover:bg-white/[0.12]"
                              >
                                <Link2 className="h-3.5 w-3.5" strokeWidth={2} />
                                <span>Resolution URLs</span>
                              </button>
                            </div>
                          ) : (
                            <form
                              onSubmit={handleSaveQualitySources}
                              className="space-y-2 rounded-[10px] border border-white/[0.1] bg-black/40 p-2.5"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-[12px] font-semibold text-[#F5F5F5]">
                                  Link Multi-Resolution URLs
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowQualitySourceEditor(false);
                                    setQualityEditorNotice(null);
                                  }}
                                  aria-label="Close resolution URLs editor"
                                  className="rounded-md p-1 text-[#A1A1AA] hover:bg-white/10 hover:text-white"
                                >
                                  <X className="h-3.5 w-3.5" strokeWidth={2} />
                                </button>
                              </div>

                              <div>
                                <label className="mb-1 block text-[11px] font-medium text-[#A1A1AA]">
                                  Adaptive HLS Master (.m3u8) — Recommended
                                </label>
                                <input
                                  type="url"
                                  value={draftHlsUrl}
                                  onChange={(e) => setDraftHlsUrl(e.target.value)}
                                  placeholder="https://cdn.example.com/episode/master.m3u8"
                                  className="w-full rounded-[7px] border border-white/15 bg-black/60 px-2.5 py-1.5 text-[12px] text-[#F5F5F5] placeholder-[#71717A] focus:border-white/50 focus:outline-none"
                                />
                              </div>

                              <div className="grid grid-cols-1 gap-1.5">
                                {RESOLUTION_LADDER.map((tier) => (
                                  <div key={tier.key} className="flex items-center gap-2">
                                    <span className="w-[46px] shrink-0 text-[11.5px] font-semibold text-[#D4D4D8] tabular-nums">
                                      {tier.shortLabel}
                                    </span>
                                    <input
                                      type="url"
                                      value={draftSources[tier.key]}
                                      onChange={(e) =>
                                        setDraftSources((prev) => ({
                                          ...prev,
                                          [tier.key]: e.target.value,
                                        }))
                                      }
                                      placeholder={`https://.../episode-${tier.shortLabel}.mp4`}
                                      className="w-full rounded-[7px] border border-white/15 bg-black/60 px-2.5 py-1 text-[11.5px] text-[#F5F5F5] placeholder-[#71717A] focus:border-white/50 focus:outline-none"
                                    />
                                  </div>
                                ))}
                              </div>

                              {qualityEditorNotice && (
                                <p className="text-[11px] text-[#FCD34D]">
                                  {qualityEditorNotice}
                                </p>
                              )}

                              <div className="flex items-center justify-end gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowQualitySourceEditor(false);
                                    setQualityEditorNotice(null);
                                  }}
                                  className="rounded-[7px] border border-white/15 px-2.5 py-1 text-[11.5px] font-medium text-[#D4D4D8] hover:bg-white/[0.08]"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  className="rounded-[7px] bg-white px-3 py-1 text-[11.5px] font-semibold text-black hover:bg-white/90"
                                >
                                  Save & Apply
                                </button>
                              </div>
                            </form>
                          )}
                        </div>
                      </motion.div>
                    )}

                    {/* Submenu 3: Audio Language */}
                    {settingsView === 'audio' && (
                      <motion.div
                        key="settings-view-audio"
                        custom={settingsSlideDir}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, x: 28 }
                        }
                        animate={{
                          opacity: 1,
                          x: 0,
                          transition: {
                            duration: prefersReducedMotion ? 0.12 : 0.24,
                            ease: [0.22, 1, 0.36, 1],
                          },
                        }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : {
                                opacity: 0,
                                x: 28,
                                transition: {
                                  duration: 0.18,
                                  ease: [0.22, 1, 0.36, 1],
                                },
                              }
                        }
                        className="space-y-1"
                      >
                        {availableAudioOptions.map((track) => {
                          const selected = audioTrack === track;
                          return (
                            <button
                              key={track}
                              type="button"
                              role="menuitemradio"
                              aria-checked={selected}
                              onClick={() => {
                                setAudioTrack(track);
                                setSettingsSlideDir(-1);
                                setSettingsView('main');
                              }}
                              className={`flex min-h-[42px] w-full items-center justify-between rounded-[11px] px-3.5 py-2 text-left text-[13.5px] font-medium transition-all duration-150 active:scale-[0.99] max-lg:landscape:min-h-[36px] max-lg:landscape:text-[12.5px] ${
                                selected
                                  ? 'bg-white/[0.11] text-white'
                                  : 'text-[#F5F5F5] hover:bg-white/[0.06]'
                              }`}
                            >
                              <span className="truncate pr-2">{track}</span>
                              {selected && (
                                <Check
                                  className="h-[17px] w-[17px] shrink-0 text-[#FFFFFF]"
                                  strokeWidth={2.3}
                                />
                              )}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}

                    {/* Submenu 4: Subtitles */}
                    {settingsView === 'subtitles' && (
                      <motion.div
                        key="settings-view-subtitles"
                        custom={settingsSlideDir}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, x: 28 }
                        }
                        animate={{
                          opacity: 1,
                          x: 0,
                          transition: {
                            duration: prefersReducedMotion ? 0.12 : 0.24,
                            ease: [0.22, 1, 0.36, 1],
                          },
                        }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : {
                                opacity: 0,
                                x: 28,
                                transition: {
                                  duration: 0.18,
                                  ease: [0.22, 1, 0.36, 1],
                                },
                              }
                        }
                        className="space-y-1"
                      >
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
                                setSettingsSlideDir(-1);
                                setSettingsView('main');
                              }}
                              className={`flex min-h-[42px] w-full items-center justify-between rounded-[11px] px-3.5 py-2 text-left text-[13.5px] font-medium transition-all duration-150 active:scale-[0.99] max-lg:landscape:min-h-[36px] max-lg:landscape:text-[12.5px] ${
                                selected
                                  ? 'bg-white/[0.11] text-white'
                                  : 'text-[#F5F5F5] hover:bg-white/[0.06]'
                              }`}
                            >
                              <span className="truncate pr-2">{lang}</span>
                              {selected && (
                                <Check
                                  className="h-[17px] w-[17px] shrink-0 text-[#FFFFFF]"
                                  strokeWidth={2.3}
                                />
                              )}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}

                    {/* Submenu 5: Aspect Ratio */}
                    {settingsView === 'aspectRatio' && (
                      <motion.div
                        key="settings-view-aspect-ratio"
                        custom={settingsSlideDir}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, x: 28 }
                        }
                        animate={{
                          opacity: 1,
                          x: 0,
                          transition: {
                            duration: prefersReducedMotion ? 0.12 : 0.24,
                            ease: [0.22, 1, 0.36, 1],
                          },
                        }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : {
                                opacity: 0,
                                x: 28,
                                transition: {
                                  duration: 0.18,
                                  ease: [0.22, 1, 0.36, 1],
                                },
                              }
                        }
                        className="space-y-1"
                      >
                        {ASPECT_RATIO_OPTIONS.map((ratioOpt) => {
                          const selected = aspectRatio === ratioOpt;
                          return (
                            <button
                              key={ratioOpt}
                              type="button"
                              role="menuitemradio"
                              aria-checked={selected}
                              onClick={() => {
                                setAspectRatio(ratioOpt);
                                setSettingsSlideDir(-1);
                                setSettingsView('main');
                              }}
                              className={`flex min-h-[42px] w-full items-center justify-between rounded-[11px] px-3.5 py-2 text-left text-[13.5px] font-medium transition-all duration-150 active:scale-[0.99] max-lg:landscape:min-h-[36px] max-lg:landscape:text-[12.5px] ${
                                selected
                                  ? 'bg-white/[0.11] text-white'
                                  : 'text-[#F5F5F5] hover:bg-white/[0.06]'
                              }`}
                            >
                              <span>{ratioOpt}</span>
                              {selected && (
                                <Check
                                  className="h-[17px] w-[17px] shrink-0 text-[#FFFFFF]"
                                  strokeWidth={2.3}
                                />
                              )}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}

                    {/* Submenu 6: Autoplay */}
                    {settingsView === 'autoplay' && (
                      <motion.div
                        key="settings-view-autoplay"
                        custom={settingsSlideDir}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, x: 28 }
                        }
                        animate={{
                          opacity: 1,
                          x: 0,
                          transition: {
                            duration: prefersReducedMotion ? 0.12 : 0.24,
                            ease: [0.22, 1, 0.36, 1],
                          },
                        }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : {
                                opacity: 0,
                                x: 28,
                                transition: {
                                  duration: 0.18,
                                  ease: [0.22, 1, 0.36, 1],
                                },
                              }
                        }
                        className="space-y-1"
                      >
                        {(
                          [
                            {
                              label: 'On',
                              desc: 'Automatically play the next episode when current finishes',
                              value: true,
                            },
                            {
                              label: 'Off',
                              desc: 'Pause playback at the end of each episode',
                              value: false,
                            },
                          ] as const
                        ).map((item) => {
                          const selected = autoPlayNext === item.value;
                          return (
                            <button
                              key={item.label}
                              type="button"
                              role="menuitemradio"
                              aria-checked={selected}
                              onClick={() => {
                                setAutoPlayNext(item.value);
                                setSettingsSlideDir(-1);
                                setSettingsView('main');
                              }}
                              className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-[11px] px-3.5 py-2.5 text-left transition-all duration-150 active:scale-[0.99] max-lg:landscape:min-h-[42px] max-lg:landscape:py-2 ${
                                selected
                                  ? 'bg-white/[0.11] text-white'
                                  : 'text-[#F5F5F5] hover:bg-white/[0.06]'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <p className="text-[13.5px] font-medium max-lg:landscape:text-[12.5px]">
                                  {item.label}
                                </p>
                                <p className="mt-0.5 text-[11.5px] leading-snug text-[#A1A1AA] max-lg:landscape:text-[11px]">
                                  {item.desc}
                                </p>
                              </div>
                              {selected && (
                                <Check
                                  className="h-[17px] w-[17px] shrink-0 text-[#FFFFFF]"
                                  strokeWidth={2.3}
                                />
                              )}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}

                    {/* Submenu 7: Seek Duration */}
                    {settingsView === 'seekDuration' && (
                      <motion.div
                        key="settings-view-seek-duration"
                        custom={settingsSlideDir}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, x: 28 }
                        }
                        animate={{
                          opacity: 1,
                          x: 0,
                          transition: {
                            duration: prefersReducedMotion ? 0.12 : 0.24,
                            ease: [0.22, 1, 0.36, 1],
                          },
                        }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : {
                                opacity: 0,
                                x: 28,
                                transition: {
                                  duration: 0.18,
                                  ease: [0.22, 1, 0.36, 1],
                                },
                              }
                        }
                        className="space-y-1"
                      >
                        {SEEK_DURATION_OPTIONS.map((sec) => {
                          const selected = seekDuration === sec;
                          return (
                            <button
                              key={sec}
                              type="button"
                              role="menuitemradio"
                              aria-checked={selected}
                              onClick={() => {
                                setSeekDuration(sec);
                                setSettingsSlideDir(-1);
                                setSettingsView('main');
                              }}
                              className={`flex min-h-[42px] w-full items-center justify-between rounded-[11px] px-3.5 py-2 text-left text-[13.5px] font-medium tabular-nums transition-all duration-150 active:scale-[0.99] max-lg:landscape:min-h-[36px] max-lg:landscape:text-[12.5px] ${
                                selected
                                  ? 'bg-white/[0.11] text-white'
                                  : 'text-[#F5F5F5] hover:bg-white/[0.06]'
                              }`}
                            >
                              <span>{sec === 10 ? '10 seconds (Default)' : `${sec} seconds`}</span>
                              {selected && (
                                <Check
                                  className="h-[17px] w-[17px] shrink-0 text-[#FFFFFF]"
                                  strokeWidth={2.3}
                                />
                              )}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}

                    {/* Submenu 8: Keyboard Shortcuts Reference */}
                    {settingsView === 'shortcuts' && (
                      <motion.div
                        key="settings-view-shortcuts"
                        custom={settingsSlideDir}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, x: 28 }
                        }
                        animate={{
                          opacity: 1,
                          x: 0,
                          transition: {
                            duration: prefersReducedMotion ? 0.12 : 0.24,
                            ease: [0.22, 1, 0.36, 1],
                          },
                        }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : {
                                opacity: 0,
                                x: 28,
                                transition: {
                                  duration: 0.18,
                                  ease: [0.22, 1, 0.36, 1],
                                },
                              }
                        }
                        className="divide-y divide-white/[0.06] px-1"
                      >
                        {(
                          [
                            { action: 'Play / Pause', keys: ['Space', 'K'] },
                            { action: `Rewind ${seekDuration}s`, keys: ['←', 'J'] },
                            { action: `Fast-Forward ${seekDuration}s`, keys: ['→', 'L'] },
                            { action: 'Volume Up / Down', keys: ['↑', '↓'] },
                            { action: 'Mute / Unmute', keys: ['M'] },
                            { action: 'Fullscreen / Exit', keys: ['F'] },
                            { action: 'Subtitles (CC)', keys: ['C'] },
                            { action: 'Settings / Skip Cue', keys: ['S'] },
                            { action: 'Episodes Drawer', keys: ['E'] },
                            { action: 'Next Episode', keys: ['N'] },
                            { action: 'Picture-in-Picture', keys: ['P'] },
                            { action: 'Playback Speed - / +', keys: ['<', '>'] },
                            { action: 'Seek 0% – 90%', keys: ['0 – 9'] },
                            { action: 'Lock / Unlock Controls', keys: ['Shift + L'] },
                            { action: 'Close Modal / Exit', keys: ['Esc'] },
                          ] as const
                        ).map((item) => (
                          <div
                            key={item.action}
                            className="flex min-h-[38px] items-center justify-between gap-3 px-2.5 py-1.5 text-[13px] max-lg:landscape:min-h-[34px] max-lg:landscape:text-[12px]"
                          >
                            <span className="font-medium text-[#F5F5F5]">{item.action}</span>
                            <div className="flex shrink-0 items-center gap-1.5">
                              {item.keys.map((k) => (
                                <kbd
                                  key={k}
                                  className="inline-flex min-w-[26px] items-center justify-center rounded-[6px] border border-white/15 bg-white/[0.08] px-2 py-0.5 font-mono text-[11.5px] font-semibold text-[#FFFFFF]"
                                >
                                  {k}
                                </kbd>
                              ))}
                            </div>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* LAYER 3A: Prime Video Circular Gradient Ring Loading Animation (Centered in Remaining Visible Player Area) */}
        <AnimatePresence>
          {isBuffering && (
            <motion.div
              key="player-loader"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              style={controlsOffsetStyle}
              className="pointer-events-none absolute inset-y-0 left-0 z-20 flex items-center justify-center bg-transparent"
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

        {/* LAYER 3B: Center Transport Controls (-Ns | Translucent Circle Pause/Play | +Ns) — Hidden while Settings is open */}
        {!isEmbedVideo && !isScreenLocked && (
          <div
            style={controlsOffsetStyle}
            className={`pointer-events-none absolute inset-y-0 left-0 z-20 flex items-center justify-center transition-[opacity,transform,gap,right] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isFullscreenOrLandscape
                ? 'gap-10 sm:gap-16'
                : 'gap-7 sm:gap-12'
            } ${
              isCenterControlsVisible
                ? 'scale-100 opacity-100'
                : 'scale-[0.98] opacity-0'
            }`}
          >
            {/* Rewind Button + Ripple + Cumulative Feedback */}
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
                    {backwardSeekAnim.totalSeconds === -seekDuration
                      ? `-${seekDuration} seconds`
                      : `${backwardSeekAnim.totalSeconds}s`}
                  </motion.span>
                )}
              </AnimatePresence>

              <button
                type="button"
                disabled={!isCenterControlsVisible}
                tabIndex={isCenterControlsVisible ? 0 : -1}
                onClick={(e) => {
                  e.stopPropagation();
                  triggerTenSecondSeek('backward');
                }}
                aria-label={`Rewind ${seekDuration} seconds`}
                className={`${
                  isCenterControlsVisible ? 'pointer-events-auto' : 'pointer-events-none'
                } relative flex items-center justify-center rounded-full border border-white/20 bg-black/25 text-white backdrop-blur-md transition-[width,height,background-color,border-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-white/35 hover:bg-black/40 focus-visible:outline-2 focus-visible:outline-white ${
                  isFullscreenOrLandscape
                    ? 'h-12 w-12 sm:h-14 sm:w-14'
                    : 'h-10 w-10 sm:h-12 sm:w-12'
                }`}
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
                    <RotateCcw
                      className={`transition-[width,height] duration-250 ${
                        isFullscreenOrLandscape
                          ? 'h-8 w-8 sm:h-9 sm:w-9'
                          : 'h-6 w-6 sm:h-7 sm:w-7'
                      }`}
                      strokeWidth={1.75}
                    />
                  </motion.span>
                  <span
                    className={`pointer-events-none absolute mt-0.5 font-sans font-bold tracking-tight text-white tabular-nums ${
                      isFullscreenOrLandscape
                        ? 'text-[10px] sm:text-[11px]'
                        : 'text-[9px] sm:text-[10px]'
                    }`}
                  >
                    {seekDuration}
                  </span>
                </motion.span>
              </button>
            </div>

            {/* Translucent Circular Pause / Play Button */}
            <button
              type="button"
              disabled={!isCenterControlsVisible}
              tabIndex={isCenterControlsVisible ? 0 : -1}
              onClick={(e) => {
                e.stopPropagation();
                togglePlayPause();
              }}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className={`${
                isCenterControlsVisible ? 'pointer-events-auto' : 'pointer-events-none'
              } flex items-center justify-center rounded-full border border-white/30 bg-black/30 text-[#F5F5F5] backdrop-blur-md transition-[width,height,transform,background-color,border-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 hover:border-white/45 hover:bg-black/45 active:scale-95 focus-visible:outline-2 focus-visible:outline-white ${
                isFullscreenOrLandscape
                  ? 'h-16 w-16 sm:h-[72px] sm:w-[72px]'
                  : 'h-13 w-13 sm:h-15 sm:w-15'
              }`}
            >
              {isPlaying ? (
                <Pause
                  className={`fill-current transition-[width,height] duration-250 ${
                    isFullscreenOrLandscape
                      ? 'h-8 w-8 sm:h-9 sm:w-9'
                      : 'h-6 w-6 sm:h-7 sm:w-7'
                  }`}
                  strokeWidth={1.6}
                />
              ) : (
                <Play
                  className={`ml-1 fill-current transition-[width,height] duration-250 ${
                    isFullscreenOrLandscape
                      ? 'h-8 w-8 sm:h-9 sm:w-9'
                      : 'h-6 w-6 sm:h-7 sm:w-7'
                  }`}
                  strokeWidth={1.6}
                />
              )}
            </button>

            {/* Forward Button + Ripple + Cumulative Feedback */}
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
                    {forwardSeekAnim.totalSeconds === seekDuration
                      ? `+${seekDuration} seconds`
                      : `+${forwardSeekAnim.totalSeconds}s`}
                  </motion.span>
                )}
              </AnimatePresence>

              <button
                type="button"
                disabled={!isCenterControlsVisible}
                tabIndex={isCenterControlsVisible ? 0 : -1}
                onClick={(e) => {
                  e.stopPropagation();
                  triggerTenSecondSeek('forward');
                }}
                aria-label={`Forward ${seekDuration} seconds`}
                className={`${
                  isCenterControlsVisible ? 'pointer-events-auto' : 'pointer-events-none'
                } relative flex items-center justify-center rounded-full border border-white/20 bg-black/25 text-white backdrop-blur-md transition-[width,height,background-color,border-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-white/35 hover:bg-black/40 focus-visible:outline-2 focus-visible:outline-white ${
                  isFullscreenOrLandscape
                    ? 'h-12 w-12 sm:h-14 sm:w-14'
                    : 'h-10 w-10 sm:h-12 sm:w-12'
                }`}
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
                    <RotateCw
                      className={`transition-[width,height] duration-250 ${
                        isFullscreenOrLandscape
                          ? 'h-8 w-8 sm:h-9 sm:w-9'
                          : 'h-6 w-6 sm:h-7 sm:w-7'
                      }`}
                      strokeWidth={1.75}
                    />
                  </motion.span>
                  <span
                    className={`pointer-events-none absolute mt-0.5 font-sans font-bold tracking-tight text-white tabular-nums ${
                      isFullscreenOrLandscape
                        ? 'text-[10px] sm:text-[11px]'
                        : 'text-[9px] sm:text-[10px]'
                    }`}
                  >
                    {seekDuration}
                  </span>
                </motion.span>
              </button>
            </div>
          </div>
        )}

        {/* Simulated Closed Captions */}
        {!isEmbedVideo && subtitle !== 'Off' && (
          <div
            style={controlsOffsetStyle}
            className="pointer-events-none absolute bottom-24 left-0 z-10 flex justify-center px-4"
          >
            <p className="rounded-[6px] bg-black/80 px-3.5 py-1.5 text-center text-xs font-medium text-[#F5F5F5] sm:text-sm">
              {subtitle.startsWith('Hindi')
                ? 'अभिषेक: “फुलेरा में हर नई शुरुआत का अपना हिसाब होता है।”'
                : 'Abhishek: "Every new beginning in Phulera comes with its own test."'}
            </p>
          </div>
        )}

        {/* LAYER 4: Bottom Scrubber & Transport Footer (Timeline, duration, screen lock, playback speed, quality & volume) */}
        {!isEmbedVideo && !isScreenLocked && (
          <div
            style={controlsOffsetStyle}
            className={`absolute bottom-0 left-0 z-20 transition-[opacity,transform,padding,right] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isFullscreenOrLandscape
                ? 'pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] pb-[max(12px,env(safe-area-inset-bottom))] pt-2 sm:pl-[max(24px,env(safe-area-inset-left))] sm:pr-[max(24px,env(safe-area-inset-right))] sm:pb-[max(18px,env(safe-area-inset-bottom))]'
                : 'pl-[max(12px,env(safe-area-inset-left))] pr-[max(12px,env(safe-area-inset-right))] pb-[max(10px,env(safe-area-inset-bottom))] pt-1.5 sm:pl-[max(20px,env(safe-area-inset-left))] sm:pr-[max(20px,env(safe-area-inset-right))] sm:pb-[max(14px,env(safe-area-inset-bottom))]'
            } ${
              areControlsVisible
                ? 'translate-y-0 opacity-100'
                : 'pointer-events-none translate-y-1.5 opacity-0'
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
                  className="pointer-events-auto absolute bottom-[calc(100%+14px)] left-[max(16px,env(safe-area-inset-left))] z-30 sm:bottom-[calc(100%+16px)] sm:left-[max(24px,env(safe-area-inset-left))]"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      seekTo(skipCue.targetTime);
                    }}
                    className={`inline-flex items-center gap-2 rounded-[8px] border border-[rgba(255,255,255,0.14)] bg-[rgba(20,23,28,0.88)] font-semibold text-[#F5F5F5] backdrop-blur-md transition-all duration-250 hover:border-white hover:text-white ${
                      isFullscreenOrLandscape
                        ? 'h-[36px] px-3.5 text-[13px] max-lg:landscape:h-[32px] max-lg:landscape:px-3 max-lg:landscape:text-[12px]'
                        : 'h-[32px] px-3 text-[12px]'
                    }`}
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
                  className="pointer-events-auto absolute bottom-[calc(100%+14px)] right-[max(16px,env(safe-area-inset-right))] z-30 flex items-center gap-2 sm:bottom-[calc(100%+16px)] sm:right-[max(24px,env(safe-area-inset-right))]"
                >
                  {autoPlayCountdown !== null && !autoPlayCancelled && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAutoPlayCancelled(true);
                        setAutoPlayCountdown(null);
                      }}
                      className={`inline-flex items-center rounded-[8px] border border-[rgba(255,255,255,0.12)] bg-[rgba(20,23,28,0.94)] font-medium text-[#F5F5F5] backdrop-blur-[20px] transition-all duration-250 hover:bg-white/[0.08] ${
                        isFullscreenOrLandscape
                          ? 'h-[36px] px-3 text-[12.5px] max-lg:landscape:h-[32px] max-lg:landscape:px-2.5 max-lg:landscape:text-[12px]'
                          : 'h-[32px] px-2.5 text-[11.5px]'
                      }`}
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
                    className={`inline-flex items-center gap-2 rounded-[8px] bg-white font-semibold text-black transition-all duration-250 hover:bg-white/90 active:bg-white/80 disabled:cursor-not-allowed disabled:opacity-60 ${
                      isFullscreenOrLandscape
                        ? 'h-[36px] px-3.5 text-[13px] max-lg:landscape:h-[32px] max-lg:landscape:px-3 max-lg:landscape:text-[12px]'
                        : 'h-[32px] px-3 text-[12px]'
                    }`}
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

            {/* Prime Video-Inspired Timeline Progress Bar (Touch interaction area, 4px -> 6px track, 12px thumb) */}
            <div
              data-timeline="true"
              onPointerMove={handleTimelinePointerMove}
              onPointerEnter={handleTimelinePointerMove}
              onPointerLeave={() => {
                if (!isSeeking) setSeekPreviewTime(null);
              }}
              className={`group/timeline relative flex cursor-pointer items-center select-none transition-[height] duration-250 ${
                isFullscreenOrLandscape ? 'h-[40px] sm:h-[44px]' : 'h-[34px] sm:h-[38px]'
              }`}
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

            {/* Bottom Timestamp (Left) + Lock / Zoom-to-Fill / Speed / Quality / Volume (Right) */}
            <div className="mt-0.5 flex items-center justify-between gap-2 overflow-hidden sm:gap-3">
              {/* Left: Elapsed / Total Timestamp */}
              <div className="flex min-w-0 items-center [text-shadow:0_1px_5px_rgba(0,0,0,0.72)]">
                <span
                  className={`whitespace-nowrap font-sans font-medium text-[#F5F5F5] tabular-nums transition-[font-size] duration-250 ${
                    isFullscreenOrLandscape ? 'text-[12px]' : 'text-[11px] sm:text-[12px]'
                  }`}
                >
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              {/* Right: [Lock] [Zoom/Fit] [1.0x] [HD] [Volume] */}
              <div
                className={`flex shrink-0 items-center transition-[gap] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isFullscreenOrLandscape
                    ? 'gap-2 sm:gap-3'
                    : 'gap-1.5 sm:gap-2'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setOpenPanel(null);
                    setIsScreenLocked(true);
                  }}
                  aria-label="Lock player controls"
                  title="Lock screen controls"
                  className={`flex items-center justify-center rounded-full border border-white/[0.10] bg-black/22 text-white/85 backdrop-blur-md transition-[width,height,background-color,border-color,color] duration-250 hover:border-white/25 hover:bg-white/[0.16] hover:text-[#FFFFFF] ${
                    isFullscreenOrLandscape ? 'h-8 w-8' : 'h-7 w-7 sm:h-8 sm:w-8'
                  }`}
                >
                  <Lock
                    className={isFullscreenOrLandscape ? 'h-[15px] w-[15px]' : 'h-[13.5px] w-[13.5px] sm:h-[14.5px] sm:w-[14.5px]'}
                    strokeWidth={1.9}
                  />
                </button>

                <button
                  type="button"
                  onClick={toggleZoomToFill}
                  aria-label={aspectRatio === 'Fill / Crop' ? 'Fit video to original aspect ratio' : 'Zoom video to fill screen'}
                  aria-pressed={aspectRatio === 'Fill / Crop'}
                  title={aspectRatio === 'Fill / Crop' ? 'Fit to screen (Z)' : 'Zoom to fill (Z)'}
                  className={`flex items-center justify-center rounded-full border backdrop-blur-md transition-[width,height,background-color,border-color,color] duration-250 ${
                    isFullscreenOrLandscape ? 'h-8 w-8' : 'h-7 w-7 sm:h-8 sm:w-8'
                  } ${
                    aspectRatio === 'Fill / Crop'
                      ? 'border-white/35 bg-white/[0.22] text-white'
                      : 'border-white/[0.10] bg-black/22 text-white/85 hover:border-white/25 hover:bg-white/[0.16] hover:text-[#FFFFFF]'
                  }`}
                >
                  <Scan
                    className={isFullscreenOrLandscape ? 'h-[15px] w-[15px]' : 'h-[13.5px] w-[13.5px] sm:h-[14.5px] sm:w-[14.5px]'}
                    strokeWidth={1.9}
                  />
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
                  className={`rounded-[6px] border font-sans font-semibold tabular-nums backdrop-blur-md transition-all duration-250 ${
                    isFullscreenOrLandscape
                      ? 'px-2 py-0.5 text-[12px]'
                      : 'px-1.5 py-0.5 text-[11px] sm:px-2 sm:text-[12px]'
                  } ${
                    isHolding2x
                      ? 'border-white bg-white/25 text-white'
                      : 'border-white/25 bg-black/24 text-[#F5F5F5] hover:border-white/60 hover:bg-white/[0.14]'
                  }`}
                >
                  {effectiveSpeed.toFixed(effectiveSpeed % 1 === 0 ? 1 : 2)}x
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSettingsSlideDir(1);
                    setSettingsView('quality');
                    setOpenPanel('settings');
                  }}
                  aria-label={`Video quality ${effectiveQualityLabel}`}
                  className={`rounded-[6px] border border-white/25 bg-black/24 font-sans font-bold tracking-wide text-[#F5F5F5] tabular-nums backdrop-blur-md transition-all duration-250 hover:border-white/60 hover:bg-white/[0.14] ${
                    isFullscreenOrLandscape
                      ? 'px-2 py-0.5 text-[12px]'
                      : 'px-1.5 py-0.5 text-[11px] sm:px-2 sm:text-[12px]'
                  }`}
                >
                  {effectiveQualityShortLabel}
                </button>

                <div className="group/vol flex items-center gap-1.5 sm:gap-2">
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
                    className={`hidden h-1 cursor-pointer accent-white sm:group-hover/vol:block ${
                      isFullscreenOrLandscape ? 'w-16' : 'w-14'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setMuted((prev) => !prev)}
                    aria-label={muted ? 'Unmute' : 'Mute'}
                    className={`flex items-center justify-center rounded-full border border-white/[0.10] bg-black/22 text-[#F5F5F5] backdrop-blur-md transition-[width,height,background-color,border-color] duration-250 hover:border-white/25 hover:bg-white/[0.16] ${
                      isFullscreenOrLandscape ? 'h-8 w-8' : 'h-7 w-7 sm:h-8 sm:w-8'
                    }`}
                  >
                    {muted || volume === 0 ? (
                      <VolumeX
                        className={isFullscreenOrLandscape ? 'h-[17px] w-[17px]' : 'h-[15px] w-[15px] sm:h-[16px] sm:w-[16px]'}
                        strokeWidth={1.9}
                      />
                    ) : (
                      <Volume2
                        className={isFullscreenOrLandscape ? 'h-[17px] w-[17px]' : 'h-[15px] w-[15px] sm:h-[16px] sm:w-[16px]'}
                        strokeWidth={1.9}
                      />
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
