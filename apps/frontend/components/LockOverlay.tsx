/**
 * LockOverlay — A transparent overlay that blocks all touch input when
 * the toddler-lock mode is active on the audio player.
 *
 * The only way to dismiss is to long-press the unlock button for 1.5 seconds,
 * which is hard for a toddler but easy for a parent.
 */

import React, { useState, useRef, useCallback } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Box, VStack, Text } from '@gluestack-ui/themed';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { useAudioPlayer } from '@/context/AudioPlayerContext';

const UNLOCK_HOLD_MS = 1500; // 1.5 second long-press to unlock

export function LockOverlay() {
  const { isLocked, setLocked, playerView } = useAudioPlayer();
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);

  const clearHold = useCallback(() => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress(0);
  }, []);

  const startHold = useCallback(() => {
    startTimeRef.current = Date.now();
    holdTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const pct = Math.min(elapsed / UNLOCK_HOLD_MS, 1);
      setHoldProgress(pct);
      if (pct >= 1) {
        clearHold();
        setLocked(false);
      }
    }, 50);
  }, [clearHold, setLocked]);

  // Only show when locked AND full player is not showing (full player has its own lock UI)
  if (!isLocked || playerView === 'full') return null;

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(200)}
      style={styles.overlay}
    >
      {/* Touch-blocking backdrop — absorbs all stray taps */}
      <View
        style={StyleSheet.absoluteFill}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
      />

      {/* Content sits on top with pointerEvents auto so the button works */}
      <View style={styles.content} pointerEvents="box-none">
        <VStack alignItems="center" space="lg">
          <FontAwesome name="lock" size={48} color="#ffffff66" />
          <Text color="$textLight400" size="md" textAlign="center" maxWidth={260}>
            Screen is locked for your toddler
          </Text>

          {/* Unlock long-press button */}
          <TouchableOpacity
            onPressIn={startHold}
            onPressOut={clearHold}
            activeOpacity={0.7}
            style={styles.unlockButton}
            accessibilityLabel="Hold to unlock screen"
          >
            {/* Progress ring background */}
            <Box
              w={80}
              h={80}
              borderRadius="$full"
              bg="rgba(255,255,255,0.08)"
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
                bg="rgba(108,92,231,0.5)"
                style={{ height: `${Math.round(holdProgress * 100)}%` as any }}
              />
              <FontAwesome name="unlock-alt" size={28} color="#ffffffcc" />
            </Box>
            <Text color="$textLight500" size="xs" mt="$2">
              Hold to unlock
            </Text>
          </TouchableOpacity>
        </VStack>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.75)',
    zIndex: 9500,
    elevation: 9500,
  },
  content: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unlockButton: {
    alignItems: 'center',
    marginTop: 16,
  },
});

export default LockOverlay;
