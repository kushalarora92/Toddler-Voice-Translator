import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  withDelay,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import FontAwesome from '@expo/vector-icons/FontAwesome';

interface PulseMicButtonProps {
  isListening: boolean;
  size?: number;
  color?: string;
  pulseColor?: string;
  onPress?: () => void;
}

/**
 * Animated microphone button with pulse rings when active
 */
export function PulseMicButton({
  isListening,
  size = 80,
  color = '#FF6B6B',
  pulseColor = '#FF6B6B',
}: PulseMicButtonProps) {
  const pulse1 = useSharedValue(0);
  const pulse2 = useSharedValue(0);
  const pulse3 = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    if (isListening) {
      pulse1.value = withRepeat(
        withTiming(1, { duration: 2000, easing: Easing.out(Easing.ease) }),
        -1,
        false
      );
      pulse2.value = withDelay(
        600,
        withRepeat(
          withTiming(1, { duration: 2000, easing: Easing.out(Easing.ease) }),
          -1,
          false
        )
      );
      pulse3.value = withDelay(
        1200,
        withRepeat(
          withTiming(1, { duration: 2000, easing: Easing.out(Easing.ease) }),
          -1,
          false
        )
      );
      scale.value = withRepeat(
        withSequence(
          withTiming(1.08, { duration: 500, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 500, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    } else {
      pulse1.value = withTiming(0, { duration: 300 });
      pulse2.value = withTiming(0, { duration: 300 });
      pulse3.value = withTiming(0, { duration: 300 });
      scale.value = withTiming(1, { duration: 300 });
    }
  }, [isListening]);

  const pulseStyle1 = useAnimatedStyle(() => ({
    opacity: interpolate(pulse1.value, [0, 1], [0.6, 0]),
    transform: [{ scale: interpolate(pulse1.value, [0, 1], [1, 2.5]) }],
  }));

  const pulseStyle2 = useAnimatedStyle(() => ({
    opacity: interpolate(pulse2.value, [0, 1], [0.4, 0]),
    transform: [{ scale: interpolate(pulse2.value, [0, 1], [1, 2.2]) }],
  }));

  const pulseStyle3 = useAnimatedStyle(() => ({
    opacity: interpolate(pulse3.value, [0, 1], [0.2, 0]),
    transform: [{ scale: interpolate(pulse3.value, [0, 1], [1, 2]) }],
  }));

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const ringSize = size * 1.2;

  return (
    <View style={[styles.container, { width: size * 3, height: size * 3 }]}>
      {/* Pulse rings */}
      <Animated.View
        style={[
          styles.pulse,
          {
            width: ringSize,
            height: ringSize,
            borderRadius: ringSize / 2,
            backgroundColor: pulseColor,
          },
          pulseStyle1,
        ]}
      />
      <Animated.View
        style={[
          styles.pulse,
          {
            width: ringSize,
            height: ringSize,
            borderRadius: ringSize / 2,
            backgroundColor: pulseColor,
          },
          pulseStyle2,
        ]}
      />
      <Animated.View
        style={[
          styles.pulse,
          {
            width: ringSize,
            height: ringSize,
            borderRadius: ringSize / 2,
            backgroundColor: pulseColor,
          },
          pulseStyle3,
        ]}
      />

      {/* Main button */}
      <Animated.View
        style={[
          styles.button,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: isListening ? color : '#94A3B8',
          },
          buttonStyle,
        ]}
      >
        <FontAwesome
          name="microphone"
          size={size * 0.4}
          color="#FFFFFF"
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  pulse: {
    position: 'absolute',
  },
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});

export default PulseMicButton;
