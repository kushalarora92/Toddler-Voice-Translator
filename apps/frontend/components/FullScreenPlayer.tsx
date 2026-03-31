/**
 * FullScreenPlayer — A full-screen, toddler-friendly audio player overlay.
 *
 * Appears automatically when a track starts playing.
 * Large colourful buttons, big progress bar, lock toggle.
 */

import React, { useCallback, useState, useRef } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Platform,
} from 'react-native';
import { Box, VStack, HStack, Text, Pressable } from '@gluestack-ui/themed';

const UNLOCK_HOLD_MS = 1500; // 1.5s long-press to unlock
import FontAwesome from '@expo/vector-icons/FontAwesome';
import Animated, { FadeIn, FadeOut, SlideInUp, SlideOutDown } from 'react-native-reanimated';

import { useAudioPlayer } from '@/context/AudioPlayerContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PROGRESS_BAR_WIDTH = Math.min(SCREEN_WIDTH - 64, 400);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTime(ms: number): string {
  if (!ms || ms <= 0) return '0:00';
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function FullScreenPlayer() {
  const {
    track,
    isPlaying,
    isLoading,
    progress,
    positionMs,
    durationMs,
    playerView,
    isLocked,
    togglePlayPause,
    stop,
    seekTo,
    minimize,
    toggleLock,
    setLocked,
  } = useAudioPlayer();

  // ── Hold-to-unlock state ────────────────────────────────────────────────
  const [unlockProgress, setUnlockProgress] = useState(0);
  const unlockTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const unlockStartRef = useRef<number>(0);
  const justUnlockedRef = useRef(false);

  const clearUnlockHold = useCallback(() => {
    if (unlockTimerRef.current) {
      clearInterval(unlockTimerRef.current);
      unlockTimerRef.current = null;
    }
    setUnlockProgress(0);
  }, []);

  const startUnlockHold = useCallback(() => {
    unlockStartRef.current = Date.now();
    unlockTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - unlockStartRef.current;
      const pct = Math.min(elapsed / UNLOCK_HOLD_MS, 1);
      setUnlockProgress(pct);
      if (pct >= 1) {
        clearUnlockHold();
        // Set guard so the Lock button ignores taps for 600ms
        justUnlockedRef.current = true;
        setTimeout(() => { justUnlockedRef.current = false; }, 600);
        setLocked(false);
      }
    }, 50);
  }, [clearUnlockHold, setLocked]);

  const handleLock = useCallback(() => {
    // Ignore if we just unlocked (finger still on screen)
    if (justUnlockedRef.current) return;
    toggleLock();
  }, [toggleLock]);

  // ── Seek by tapping on progress bar ─────────────────────────────────────
  const handleProgressPress = useCallback(
    (e: any) => {
      // nativeEvent.locationX gives position within the bar
      const x = e.nativeEvent?.locationX ?? e.nativeEvent?.offsetX ?? 0;
      const fraction = Math.max(0, Math.min(1, x / PROGRESS_BAR_WIDTH));
      seekTo(fraction);
    },
    [seekTo]
  );

  // ── Skip forward/backward 10s ───────────────────────────────────────────
  const skipForward = useCallback(() => {
    if (durationMs <= 0) return;
    const newPos = Math.min(positionMs + 10000, durationMs);
    seekTo(newPos / durationMs);
  }, [positionMs, durationMs, seekTo]);

  const skipBackward = useCallback(() => {
    if (durationMs <= 0) return;
    const newPos = Math.max(positionMs - 10000, 0);
    seekTo(newPos / durationMs);
  }, [positionMs, durationMs, seekTo]);

  // Only render when full view is requested and we have a track
  if (playerView !== 'full' || !track) return null;

  const trackColor = track.color || '#6C5CE7';
  const trackIcon = (track.iconName || 'music') as React.ComponentProps<typeof FontAwesome>['name'];

  return (
    <Animated.View
      entering={SlideInUp.duration(350)}
      exiting={SlideOutDown.duration(250)}
      style={styles.overlay}
    >
      <Box flex={1} bg="$backgroundDark950" justifyContent="center" alignItems="center" p="$6">
        {/* ── Minimize chevron (hidden when locked) ────────────────────── */}
        {!isLocked && (
          <TouchableOpacity
            style={styles.minimizeButton}
            onPress={minimize}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel="Minimize player"
          >
            <FontAwesome name="chevron-down" size={22} color="#ffffffcc" />
          </TouchableOpacity>
        )}

        <VStack space="xl" alignItems="center" w="$full" maxWidth={480}>
          {/* ── Track icon disc ────────────────────────────────────────── */}
          <Animated.View entering={FadeIn.delay(100).duration(400)}>
            <Box
              w={180}
              h={180}
              borderRadius="$full"
              bg={trackColor}
              justifyContent="center"
              alignItems="center"
              style={[styles.disc, { shadowColor: trackColor }]}
            >
              <FontAwesome name={trackIcon} size={72} color="#fff" />
            </Box>
          </Animated.View>

          {/* ── Track info ─────────────────────────────────────────────── */}
          <VStack alignItems="center" space="xs">
            <Text
              color="$textLight100"
              fontWeight="$bold"
              size="2xl"
              textAlign="center"
              numberOfLines={2}
            >
              {track.title}
            </Text>
            {track.subtitle ? (
              <Text color="$textLight400" size="md" textAlign="center" numberOfLines={1}>
                {track.subtitle}
              </Text>
            ) : null}
          </VStack>

          {/* ── Progress bar (non-interactive when locked) ─────────────── */}
          <VStack w="$full" alignItems="center" space="xs">
            <TouchableOpacity
              onPress={isLocked ? undefined : handleProgressPress}
              disabled={isLocked}
              activeOpacity={isLocked ? 1 : 0.8}
              style={[styles.progressBarContainer, { width: PROGRESS_BAR_WIDTH }]}
              accessibilityLabel={`Playback progress ${Math.round(progress * 100)}%`}
            >
              <Box
                w="$full"
                h={8}
                bg="$backgroundDark700"
                borderRadius="$full"
                overflow="hidden"
              >
                <Box
                  h="$full"
                  borderRadius="$full"
                  bg={trackColor}
                  style={{ width: `${Math.round(progress * 100)}%` as any }}
                />
              </Box>
              {/* Thumb indicator */}
              <Box
                position="absolute"
                w={18}
                h={18}
                borderRadius="$full"
                bg="$white"
                style={[
                  styles.thumb,
                  { left: Math.max(0, progress * PROGRESS_BAR_WIDTH - 9) },
                ]}
              />
            </TouchableOpacity>

            <HStack justifyContent="space-between" w={PROGRESS_BAR_WIDTH}>
              <Text color="$textLight500" size="xs">
                {formatTime(positionMs)}
              </Text>
              <Text color="$textLight500" size="xs">
                {formatTime(durationMs)}
              </Text>
            </HStack>
          </VStack>

          {/* ── Transport controls (disabled when locked) ──────────────── */}
          <HStack space="2xl" alignItems="center" justifyContent="center" style={isLocked ? styles.disabledControls : undefined}>
            {/* Skip backward */}
            <TouchableOpacity
              onPress={skipBackward}
              disabled={isLocked}
              style={[styles.secondaryControl, isLocked && styles.disabledButton]}
              accessibilityLabel="Skip back 10 seconds"
            >
              <FontAwesome name="backward" size={28} color={isLocked ? '#ffffff33' : '#ffffffcc'} />
            </TouchableOpacity>

            {/* Play / Pause (big) */}
            <TouchableOpacity
              onPress={togglePlayPause}
              disabled={isLocked}
              style={[styles.playButton, { backgroundColor: trackColor }, isLocked && styles.disabledButton]}
              activeOpacity={0.8}
              accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
            >
              {isLoading ? (
                <FontAwesome name="spinner" size={36} color="#fff" />
              ) : (
                <FontAwesome
                  name={isPlaying ? 'pause' : 'play'}
                  size={36}
                  color={isLocked ? '#ffffff55' : '#fff'}
                  style={isPlaying ? undefined : { marginLeft: 6 }}
                />
              )}
            </TouchableOpacity>

            {/* Skip forward */}
            <TouchableOpacity
              onPress={skipForward}
              disabled={isLocked}
              style={[styles.secondaryControl, isLocked && styles.disabledButton]}
              accessibilityLabel="Skip forward 10 seconds"
            >
              <FontAwesome name="forward" size={28} color={isLocked ? '#ffffff33' : '#ffffffcc'} />
            </TouchableOpacity>
          </HStack>

          {/* ── Bottom row: Unlock (when locked) or Lock + Stop (when unlocked) */}
          {isLocked ? (
            /* Hold-to-unlock — big centered button */
            <VStack alignItems="center" mt="$6">
              <TouchableOpacity
                onPressIn={startUnlockHold}
                onPressOut={clearUnlockHold}
                activeOpacity={0.7}
                style={styles.unlockHoldButton}
                accessibilityLabel="Hold to unlock screen"
              >
                <Box
                  w={100}
                  h={100}
                  borderRadius="$full"
                  bg="rgba(225,112,85,0.2)"
                  justifyContent="center"
                  alignItems="center"
                  overflow="hidden"
                >
                  {/* Fill progress from bottom */}
                  <Box
                    position="absolute"
                    bottom={0}
                    left={0}
                    right={0}
                    bg="#E17055"
                    style={{ height: `${Math.round(unlockProgress * 100)}%` as any }}
                  />
                  <FontAwesome name="unlock-alt" size={32} color="#ffffffcc" />
                </Box>
              </TouchableOpacity>
              <Text color="$textLight500" size="sm" mt="$2">
                Hold to unlock
              </Text>
            </VStack>
          ) : (
            <HStack space="xl" alignItems="center" justifyContent="center" mt="$4">
              {/* Simple tap to lock */}
              <TouchableOpacity
                onPress={handleLock}
                style={styles.actionChip}
                accessibilityLabel="Lock screen for toddler"
              >
                <FontAwesome name="lock" size={18} color="#fff" />
                <Text color="$white" size="sm" ml="$2" fontWeight="$medium">
                  Lock
                </Text>
              </TouchableOpacity>

              {/* Stop button */}
              <TouchableOpacity
                onPress={stop}
                style={styles.actionChip}
                accessibilityLabel="Stop playback"
              >
                <FontAwesome name="stop" size={18} color="#fff" />
                <Text color="$white" size="sm" ml="$2" fontWeight="$medium">
                  Stop
                </Text>
              </TouchableOpacity>
            </HStack>
          )}
        </VStack>
      </Box>
    </Animated.View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9000,
    elevation: 9000,
  },
  minimizeButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 10,
    paddingVertical: 8,
  },
  disc: {
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 16,
  },
  progressBarContainer: {
    height: 24,
    justifyContent: 'center',
  },
  thumb: {
    top: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  playButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  secondaryControl: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  disabledControls: {
    opacity: 0.4,
  },
  disabledButton: {
    opacity: 0.4,
  },
  unlockHoldButton: {
    alignItems: 'center' as const,
  },
});

export default FullScreenPlayer;
