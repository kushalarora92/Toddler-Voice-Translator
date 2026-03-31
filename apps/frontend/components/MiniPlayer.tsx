/**
 * MiniPlayer — A persistent mini bar that appears at the bottom of the screen
 * when audio is playing or paused and the full-screen player is minimized.
 *
 * Shows track info, play/pause, stop, and tapping expands to full player.
 */

import React from 'react';
import { StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Box, HStack, Text, Pressable } from '@gluestack-ui/themed';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { useAudioPlayer } from '@/context/AudioPlayerContext';

export function MiniPlayer() {
  const {
    track,
    isPlaying,
    isLoading,
    progress,
    playerView,
    togglePlayPause,
    stop,
    expand,
  } = useAudioPlayer();

  // Only show when in mini mode and there's a track
  if (playerView !== 'mini' || !track) return null;

  const trackColor = track.color || '#6C5CE7';
  const trackIcon = (track.iconName || 'music') as React.ComponentProps<typeof FontAwesome>['name'];

  return (
    <Animated.View
      entering={FadeInDown.springify().damping(20)}
      exiting={FadeOutDown.duration(200)}
      style={styles.container}
    >
      {/* Progress bar along the top edge */}
      <Box w="$full" h={3} bg="rgba(255,255,255,0.15)" position="absolute" top={0} left={0} right={0}>
        <Box
          h="$full"
          bg={trackColor}
          style={{ width: `${Math.round(progress * 100)}%` as any }}
        />
      </Box>

      {/* Tappable area expands to full player */}
      <Pressable
        flex={1}
        onPress={expand}
        accessibilityLabel="Expand player"
        accessibilityRole="button"
      >
        <HStack
          flex={1}
          alignItems="center"
          space="sm"
          px="$4"
          py="$2"
        >
          {/* Track icon */}
          <Box
            w={40}
            h={40}
            borderRadius="$lg"
            bg={trackColor}
            justifyContent="center"
            alignItems="center"
          >
            <FontAwesome name={trackIcon} size={18} color="#fff" />
          </Box>

          {/* Track info */}
          <Box flex={1}>
            <Text
              color="$textLight100"
              size="sm"
              fontWeight="$semibold"
              numberOfLines={1}
            >
              {track.title}
            </Text>
            {track.subtitle ? (
              <Text color="$textLight400" size="xs" numberOfLines={1}>
                {track.subtitle}
              </Text>
            ) : null}
          </Box>

          {/* Transport controls */}
          <HStack space="md" alignItems="center">
            {/* Play / Pause */}
            <TouchableOpacity
              onPress={togglePlayPause}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
            >
              {isLoading ? (
                <FontAwesome name="spinner" size={22} color="#ffffffcc" />
              ) : (
                <FontAwesome
                  name={isPlaying ? 'pause' : 'play'}
                  size={22}
                  color="#ffffffcc"
                />
              )}
            </TouchableOpacity>

            {/* Stop */}
            <TouchableOpacity
              onPress={stop}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Stop playback"
            >
              <FontAwesome name="stop" size={20} color="#ffffff88" />
            </TouchableOpacity>
          </HStack>
        </HStack>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 90 : 70, // above tab bar
    left: 8,
    right: 8,
    height: 60,
    backgroundColor: '#2d2d3fef',
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 12,
    zIndex: 8000,
  },
});

export default MiniPlayer;
