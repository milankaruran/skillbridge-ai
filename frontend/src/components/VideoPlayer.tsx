import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  VideoOff,
  Volume2,
  VolumeX,
} from 'lucide-react';

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface VideoPlayerProps {
  videoUrl?: string | null;
  title: string;
  durationLabel?: string;
  initialTimeSeconds?: number;
  savedPercent?: number;
  seekRequest?: { seconds: number; nonce: number } | null;
  onProgress?: (watchedSeconds: number, durationSeconds: number) => void;
}

type ParsedVideo =
  | { kind: 'youtube'; videoId: string; normalizedUrl: string }
  | { kind: 'mp4'; src: string }
  | { kind: 'none' }
  | { kind: 'invalid'; message: string };

const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const DIRECT_EXTS = ['.mp4', '.webm', '.ogg', '.m4v'];

export function parseVideoUrl(url?: string | null): ParsedVideo {
  const raw = (url || '').trim();
  if (!raw) return { kind: 'none' };

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return { kind: 'invalid', message: 'Video URL is malformed.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { kind: 'invalid', message: 'Video URL must use http:// or https://.' };
  }

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname || '';

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const id = path.replace(/^\/+/, '').split('/')[0];
    if (YT_ID_RE.test(id)) {
      return { kind: 'youtube', videoId: id, normalizedUrl: `https://www.youtube.com/watch?v=${id}` };
    }
  }

  if (
    host === 'youtube.com' ||
    host === 'www.youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtube-nocookie.com' ||
    host === 'www.youtube-nocookie.com'
  ) {
    if (path === '/watch') {
      const id = parsed.searchParams.get('v') || '';
      if (YT_ID_RE.test(id)) {
        return { kind: 'youtube', videoId: id, normalizedUrl: `https://www.youtube.com/watch?v=${id}` };
      }
    }
    for (const prefix of ['/embed/', '/shorts/', '/live/']) {
      if (path.startsWith(prefix)) {
        const id = path.slice(prefix.length).split('/')[0];
        if (YT_ID_RE.test(id)) {
          return { kind: 'youtube', videoId: id, normalizedUrl: `https://www.youtube.com/watch?v=${id}` };
        }
      }
    }
  }

  if (DIRECT_EXTS.some((ext) => path.toLowerCase().endsWith(ext))) {
    return { kind: 'mp4', src: raw };
  }

  return {
    kind: 'invalid',
    message: 'Unsupported video format. Expected a YouTube URL or direct .mp4/.webm/.ogg file.',
  };
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const total = Math.floor(sec);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

let ytApiPromise: Promise<void> | null = null;
function loadYouTubeIframeApi(): Promise<void> {
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
    const timeout = window.setTimeout(() => {
      reject(new Error('YouTube player timed out while loading.'));
    }, 10000);

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      if (prevReady) prevReady();
      resolve();
    };

    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error('Unable to load YouTube Player API.'));
      };
      document.head.appendChild(script);
    } else if (window.YT && window.YT.Player) {
      window.clearTimeout(timeout);
      resolve();
    }
  });
  return ytApiPromise;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  videoUrl,
  title,
  durationLabel,
  initialTimeSeconds = 0,
  savedPercent = 0,
  seekRequest,
  onProgress,
}) => {
  const parsed = useMemo(() => parseVideoUrl(videoUrl), [videoUrl]);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoElRef = useRef<HTMLVideoElement>(null);
  const ytHostRef = useRef<HTMLDivElement>(null);
  const ytPlayerRef = useRef<any>(null);
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;

  const lastSentAtRef = useRef<number>(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(initialTimeSeconds);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(80);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const emitProgress = (cur: number, dur: number, force = false) => {
    if (!onProgressRef.current || dur <= 0) return;
    const now = Date.now();
    if (!force && now - lastSentAtRef.current < 4000) return;
    lastSentAtRef.current = now;
    onProgressRef.current(cur, dur);
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Reset state whenever the target video changes
  useEffect(() => {
    setErrorMsg('');
    setPlaying(false);
    setCurrentTime(initialTimeSeconds || 0);
    setDuration(0);
    lastSentAtRef.current = 0;

    if (parsed.kind === 'none' || parsed.kind === 'invalid') {
      setLoading(false);
      return;
    }

    if (parsed.kind === 'mp4') {
      setLoading(true);
      return;
    }

    // YouTube IFrame Player initialization
    let cancelled = false;
    let pollId: number | null = null;
    setLoading(true);

    loadYouTubeIframeApi()
      .then(() => {
        if (cancelled || !ytHostRef.current || !window.YT?.Player) return;
        ytHostRef.current.innerHTML = '';
        const mountNode = document.createElement('div');
        ytHostRef.current.appendChild(mountNode);

        const player = new window.YT.Player(mountNode, {
          videoId: parsed.videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            controls: 1,
            start: Math.floor(initialTimeSeconds || 0),
          },
          events: {
            onReady: (ev: any) => {
              if (cancelled) return;
              setLoading(false);
              try {
                const dur = ev.target.getDuration?.() || 0;
                if (dur > 0) setDuration(dur);
                ev.target.setVolume?.(volume);
                if (muted) ev.target.mute?.();
                ev.target.setPlaybackRate?.(playbackRate);
              } catch {
                // ignore
              }
            },
            onStateChange: (ev: any) => {
              if (cancelled) return;
              const state = ev.data;
              const dur = ev.target.getDuration?.() || 0;
              const cur = ev.target.getCurrentTime?.() || 0;
              if (dur > 0) setDuration(dur);
              setCurrentTime(cur);

              if (state === 1) {
                setPlaying(true);
                emitProgress(cur, dur);
              } else if (state === 2) {
                setPlaying(false);
                emitProgress(cur, dur, true);
              } else if (state === 0) {
                setPlaying(false);
                emitProgress(dur || cur, dur, true);
              }
            },
            onError: () => {
              if (cancelled) return;
              setLoading(false);
              setPlaying(false);
              setErrorMsg('This YouTube video could not be embedded or played. Please try retrying or open it directly.');
            },
          },
        });
        ytPlayerRef.current = player;

        pollId = window.setInterval(() => {
          if (cancelled || !ytPlayerRef.current) return;
          try {
            const state = ytPlayerRef.current.getPlayerState?.();
            if (state === 1) {
              const cur = ytPlayerRef.current.getCurrentTime?.() || 0;
              const dur = ytPlayerRef.current.getDuration?.() || 0;
              setCurrentTime(cur);
              if (dur > 0) {
                setDuration(dur);
                emitProgress(cur, dur);
              }
            }
          } catch {
            // ignore
          }
        }, 1000);
      })
      .catch((err) => {
        if (!cancelled) {
          setLoading(false);
          setErrorMsg(err?.message || 'Unable to initialize YouTube video player.');
        }
      });

    return () => {
      cancelled = true;
      if (pollId !== null) window.clearInterval(pollId);
      try {
        if (ytPlayerRef.current) {
          const cur = ytPlayerRef.current.getCurrentTime?.() || 0;
          const dur = ytPlayerRef.current.getDuration?.() || 0;
          if (dur > 0 && cur > 0) emitProgress(cur, dur, true);
          ytPlayerRef.current.destroy?.();
          ytPlayerRef.current = null;
        }
      } catch {
        // ignore cleanup errors
      }
    };
  }, [parsed.kind === 'youtube' ? parsed.videoId : videoUrl, reloadNonce]);

  const togglePlay = () => {
    if (parsed.kind === 'mp4' && videoElRef.current) {
      if (videoElRef.current.paused) {
        videoElRef.current.play().catch(() => {});
      } else {
        videoElRef.current.pause();
      }
    } else if (parsed.kind === 'youtube' && ytPlayerRef.current) {
      const state = ytPlayerRef.current.getPlayerState?.();
      if (state === 1) ytPlayerRef.current.pauseVideo?.();
      else ytPlayerRef.current.playVideo?.();
    }
  };

  const handleSeek = (nextSec: number) => {
    setCurrentTime(nextSec);
    if (parsed.kind === 'mp4' && videoElRef.current) {
      videoElRef.current.currentTime = nextSec;
      emitProgress(nextSec, videoElRef.current.duration || duration, true);
    } else if (parsed.kind === 'youtube' && ytPlayerRef.current) {
      ytPlayerRef.current.seekTo?.(nextSec, true);
      emitProgress(nextSec, duration, true);
    }
  };

  useEffect(() => {
    if (!seekRequest || seekRequest.seconds < 0) return;
    handleSeek(seekRequest.seconds);
    if (parsed.kind === 'mp4' && videoElRef.current) {
      videoElRef.current.play?.().catch(() => {});
    } else if (parsed.kind === 'youtube' && ytPlayerRef.current) {
      ytPlayerRef.current.playVideo?.();
    }
    containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [seekRequest?.nonce]);

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    const shouldMute = val === 0;
    setMuted(shouldMute);
    if (parsed.kind === 'mp4' && videoElRef.current) {
      videoElRef.current.volume = val / 100;
      videoElRef.current.muted = shouldMute;
    } else if (parsed.kind === 'youtube' && ytPlayerRef.current) {
      ytPlayerRef.current.setVolume?.(val);
      if (shouldMute) ytPlayerRef.current.mute?.();
      else ytPlayerRef.current.unMute?.();
    }
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (parsed.kind === 'mp4' && videoElRef.current) {
      videoElRef.current.muted = nextMuted;
    } else if (parsed.kind === 'youtube' && ytPlayerRef.current) {
      if (nextMuted) ytPlayerRef.current.mute?.();
      else ytPlayerRef.current.unMute?.();
    }
  };

  const handleSpeedChange = (rate: number) => {
    setPlaybackRate(rate);
    if (parsed.kind === 'mp4' && videoElRef.current) {
      videoElRef.current.playbackRate = rate;
    } else if (parsed.kind === 'youtube' && ytPlayerRef.current) {
      ytPlayerRef.current.setPlaybackRate?.(rate);
    }
  };

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const livePercent = duration > 0 ? Math.min(100, Math.round((currentTime / duration) * 100)) : savedPercent;

  // Empty / Unavailable Video State
  if (parsed.kind === 'none' || parsed.kind === 'invalid') {
    return (
      <div className="overflow-hidden rounded-2xl bg-[#101828] p-6 text-center text-white">
        <VideoOff className="mx-auto h-10 w-10 text-slate-400" />
        <p className="mt-2.5 text-sm font-bold">{title}</p>
        <p className="mt-1 text-xs text-slate-300">
          {parsed.kind === 'invalid'
            ? parsed.message
            : 'Video lesson is currently unavailable for this module.'}
        </p>
        <p className="mt-2 text-[11px] text-slate-400">
          You can still study the Reading Material and complete the Module Quiz below.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="overflow-hidden rounded-2xl bg-[#101828] text-white shadow-soft"
    >
      {/* Top Info Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-white">{title}</p>
          <p className="text-[11px] text-slate-400">
            {parsed.kind === 'youtube' ? 'YouTube Video Lesson' : 'MP4 Video Lesson'}
            {durationLabel ? ` • ${durationLabel}` : ''}
            {initialTimeSeconds > 5 && ` • Resumed at ${formatTime(initialTimeSeconds)}`}
          </p>
        </div>
        <span className="rounded-full bg-[#0D9488]/25 px-2.5 py-0.5 text-[11px] font-bold text-[#22D3EE]">
          {Math.max(savedPercent, livePercent)}% Watched
        </span>
      </div>

      {/* Responsive 16:9 Video Stage */}
      <div className="relative aspect-video w-full bg-black">
        {parsed.kind === 'youtube' ? (
          <div ref={ytHostRef} className="h-full w-full" />
        ) : (
          <video
            ref={videoElRef}
            src={parsed.src}
            className="h-full w-full object-contain"
            playsInline
            preload="metadata"
            onLoadStart={() => setLoading(true)}
            onWaiting={() => setLoading(true)}
            onCanPlay={() => setLoading(false)}
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              setLoading(false);
              setDuration(v.duration || 0);
              v.volume = volume / 100;
              v.muted = muted;
              v.playbackRate = playbackRate;
              if (initialTimeSeconds > 0 && v.duration && initialTimeSeconds < v.duration - 2) {
                v.currentTime = initialTimeSeconds;
              }
            }}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              setCurrentTime(v.currentTime);
              if (v.duration) {
                setDuration(v.duration);
                emitProgress(v.currentTime, v.duration);
              }
            }}
            onPlay={() => setPlaying(true)}
            onPause={(e) => {
              setPlaying(false);
              const v = e.currentTarget;
              emitProgress(v.currentTime, v.duration || duration, true);
            }}
            onEnded={(e) => {
              setPlaying(false);
              const v = e.currentTarget;
              emitProgress(v.duration || v.currentTime, v.duration || duration, true);
            }}
            onError={() => {
              setLoading(false);
              setPlaying(false);
              setErrorMsg('Unable to load or play this MP4 video file.');
            }}
          />
        )}

        {/* Loading Overlay */}
        {loading && !errorMsg && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#101828]/80">
            <Loader2 className="h-8 w-8 animate-spin text-[#22D3EE]" />
            <p className="mt-2 text-xs font-medium text-slate-200">Loading video lesson...</p>
          </div>
        )}

        {/* Error Overlay */}
        {errorMsg && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#101828]/95 p-5 text-center">
            <AlertCircle className="h-9 w-9 text-rose-400" />
            <p className="mt-2 text-sm font-bold text-white">Video Playback Error</p>
            <p className="mt-1 max-w-md text-xs text-slate-300">{errorMsg}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F766E]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Retry Video
              </button>
              {parsed.kind === 'youtube' && (
                <a
                  href={parsed.normalizedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10"
                >
                  Open on YouTube <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Unified Control Bar (Play/Pause, Seek, Time, Volume, Speed, Fullscreen) */}
      <div className="space-y-2 border-t border-white/10 bg-[#0B1220] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="w-12 text-[11px] font-mono text-slate-300">{formatTime(currentTime)}</span>
          <input
            type="range"
            aria-label="Seek video"
            min={0}
            max={duration > 0 ? Math.floor(duration) : 100}
            value={duration > 0 ? Math.min(Math.floor(currentTime), Math.floor(duration)) : 0}
            disabled={duration <= 0}
            onChange={(e) => handleSeek(Number(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer accent-[#22D3EE]"
          />
          <span className="w-12 text-right text-[11px] font-mono text-slate-400">
            {duration > 0 ? formatTime(duration) : '--:--'}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? 'Pause video' : 'Play video'}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F766E]"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? 'Pause' : 'Play'}
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute video' : 'Mute video'}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <input
              type="range"
              aria-label="Volume"
              min={0}
              max={100}
              value={muted ? 0 : volume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              className="h-1 w-20 cursor-pointer accent-[#22D3EE]"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Playback speed"
              value={playbackRate}
              onChange={(e) => handleSpeedChange(Number(e.target.value))}
              className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[11px] font-semibold text-white outline-none"
            >
              {[0.75, 1, 1.25, 1.5, 2].map((rate) => (
                <option key={rate} value={rate} className="bg-[#101828] text-white">
                  {rate}x
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              className="rounded-lg border border-white/15 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
