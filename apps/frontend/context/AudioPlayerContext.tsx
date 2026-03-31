/**
 * AudioPlayerContext — Global singleton audio player for the app.
 *
 * Features:
 *   - Single Audio.Sound instance (prevents overlapping playback)
 *   - Background audio playback (continues when app is backgrounded)
 *   - Mini player bar (persistent at bottom, above tab bar)
 *   - Full-screen player (auto-opens when audio starts, minimizable)
 *   - Toddler lock mode (blocks all touch except unlock gesture)
 *   - Progress tracking with seek support
 */

import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
  useEffect,
} from 'react';
import { Audio, AVPlaybackStatus } from 'expo-av';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TrackInfo {
  title: string;
  subtitle?: string;
  iconName?: string;
  color?: string;
  audioUrl: string;
  commandId?: string;
}

export type PlayerView = 'hidden' | 'mini' | 'full';

export interface AudioPlayerState {
  /** Current track metadata */
  track: TrackInfo | null;
  /** Playback state */
  isPlaying: boolean;
  isLoading: boolean;
  /** Progress (0-1) */
  progress: number;
  /** Current position in ms */
  positionMs: number;
  /** Total duration in ms */
  durationMs: number;
  /** Which player view is showing */
  playerView: PlayerView;
  /** Toddler lock mode */
  isLocked: boolean;
}

export interface AudioPlayerContextType extends AudioPlayerState {
  /** Play a track (stops any current playback first) */
  play: (track: TrackInfo) => Promise<void>;
  /** Pause playback */
  pause: () => Promise<void>;
  /** Resume playback */
  resume: () => Promise<void>;
  /** Stop and unload */
  stop: () => Promise<void>;
  /** Toggle play/pause */
  togglePlayPause: () => Promise<void>;
  /** Seek to position (0-1) */
  seekTo: (fraction: number) => Promise<void>;
  /** Set player view mode */
  setPlayerView: (view: PlayerView) => void;
  /** Toggle toddler lock */
  toggleLock: () => void;
  /** Set lock state directly */
  setLocked: (locked: boolean) => void;
  /** Expand mini to full */
  expand: () => void;
  /** Minimize full to mini */
  minimize: () => void;
}

const AudioPlayerContext = createContext<AudioPlayerContextType | undefined>(
  undefined
);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AudioPlayerProvider({ children }: { children: React.ReactNode }) {
  const soundRef = useRef<Audio.Sound | null>(null);
  const [track, setTrack] = useState<TrackInfo | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [playerView, setPlayerView] = useState<PlayerView>('hidden');
  const [isLocked, setIsLocked] = useState(false);

  // Configure audio mode on mount
  useEffect(() => {
    Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
      shouldDuckAndroid: true,
    });
  }, []);

  // ── Status update handler ─────────────────────────────────────────────────
  const onPlaybackStatusUpdate = useCallback((status: AVPlaybackStatus) => {
    if (!status.isLoaded) {
      if (status.error) {
        console.error('Playback error:', status.error);
      }
      return;
    }

    setIsPlaying(status.isPlaying);
    setPositionMs(status.positionMillis);
    setDurationMs(status.durationMillis || 0);

    if (status.durationMillis && status.durationMillis > 0) {
      setProgress(status.positionMillis / status.durationMillis);
    }

    // Track finished
    if (status.didJustFinish && !status.isLooping) {
      setIsPlaying(false);
      setProgress(0);
      setPositionMs(0);
      // Stay in mini view so user can replay
      setPlayerView((prev) => (prev === 'full' ? 'mini' : prev));
      setIsLocked(false);
    }
  }, []);

  // ── Unload current sound ──────────────────────────────────────────────────
  const unloadCurrent = useCallback(async () => {
    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      } catch {
        // ignore
      }
      soundRef.current = null;
    }
  }, []);

  // ── Play ──────────────────────────────────────────────────────────────────
  const play = useCallback(
    async (newTrack: TrackInfo) => {
      setIsLoading(true);
      setTrack(newTrack);
      setPlayerView('full'); // Auto-open full player
      setProgress(0);
      setPositionMs(0);
      setDurationMs(0);

      // Stop any currently playing audio
      await unloadCurrent();

      try {
        const { sound } = await Audio.Sound.createAsync(
          { uri: newTrack.audioUrl },
          { shouldPlay: true, volume: 1.0 },
          onPlaybackStatusUpdate
        );
        soundRef.current = sound;
        setIsPlaying(true);
      } catch (error: any) {
        console.error('Failed to play audio:', error);
        setTrack(null);
        setPlayerView('hidden');
      } finally {
        setIsLoading(false);
      }
    },
    [unloadCurrent, onPlaybackStatusUpdate]
  );

  // ── Pause ─────────────────────────────────────────────────────────────────
  const pause = useCallback(async () => {
    if (soundRef.current) {
      try {
        await soundRef.current.pauseAsync();
        setIsPlaying(false);
      } catch {
        // ignore
      }
    }
  }, []);

  // ── Resume ────────────────────────────────────────────────────────────────
  const resume = useCallback(async () => {
    if (soundRef.current) {
      try {
        await soundRef.current.playAsync();
        setIsPlaying(true);
      } catch {
        // ignore
      }
    }
  }, []);

  // ── Stop ──────────────────────────────────────────────────────────────────
  const stop = useCallback(async () => {
    await unloadCurrent();
    setIsPlaying(false);
    setProgress(0);
    setPositionMs(0);
    setDurationMs(0);
    setTrack(null);
    setPlayerView('hidden');
    setIsLocked(false);
  }, [unloadCurrent]);

  // ── Toggle ────────────────────────────────────────────────────────────────
  const togglePlayPause = useCallback(async () => {
    if (isPlaying) {
      await pause();
    } else {
      await resume();
    }
  }, [isPlaying, pause, resume]);

  // ── Seek ──────────────────────────────────────────────────────────────────
  const seekTo = useCallback(
    async (fraction: number) => {
      if (soundRef.current && durationMs > 0) {
        const posMs = Math.floor(fraction * durationMs);
        try {
          await soundRef.current.setPositionAsync(posMs);
          setPositionMs(posMs);
          setProgress(fraction);
        } catch {
          // ignore
        }
      }
    },
    [durationMs]
  );

  // ── View controls ─────────────────────────────────────────────────────────
  const expand = useCallback(() => setPlayerView('full'), []);
  const minimize = useCallback(() => setPlayerView('mini'), []);
  const toggleLock = useCallback(() => setIsLocked((prev) => !prev), []);

  // ── Cleanup on unmount ────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
    };
  }, []);

  const value: AudioPlayerContextType = {
    track,
    isPlaying,
    isLoading,
    progress,
    positionMs,
    durationMs,
    playerView,
    isLocked,
    play,
    pause,
    resume,
    stop,
    togglePlayPause,
    seekTo,
    setPlayerView,
    toggleLock,
    setLocked: setIsLocked,
    expand,
    minimize,
  };

  return (
    <AudioPlayerContext.Provider value={value}>
      {children}
    </AudioPlayerContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAudioPlayer() {
  const context = useContext(AudioPlayerContext);
  if (!context) {
    throw new Error('useAudioPlayer must be used within AudioPlayerProvider');
  }
  return context;
}
