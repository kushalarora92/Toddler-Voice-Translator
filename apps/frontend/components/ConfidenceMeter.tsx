import React from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Text } from '@gluestack-ui/themed';

interface ConfidenceMeterProps {
  score: number; // 0-1
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

function getConfidenceColor(score: number): string {
  if (score >= 0.8) return '#00B894';
  if (score >= 0.6) return '#FDCB6E';
  if (score >= 0.4) return '#E17055';
  return '#D63031';
}

function getConfidenceLabel(score: number): string {
  if (score >= 0.8) return 'High Confidence';
  if (score >= 0.6) return 'Medium';
  if (score >= 0.4) return 'Low';
  return 'Very Low';
}

export function ConfidenceMeter({ score, size = 'md', showLabel = true }: ConfidenceMeterProps) {
  const color = getConfidenceColor(score);
  const percentage = Math.round(score * 100);
  
  const heights = { sm: 6, md: 10, lg: 14 };
  const barHeight = heights[size];

  const animatedWidth = useAnimatedStyle(() => ({
    width: withTiming(`${percentage}%`, {
      duration: 800,
      easing: Easing.out(Easing.cubic),
    }),
  }));

  return (
    <View style={styles.container}>
      {showLabel && (
        <View style={styles.labelRow}>
          <Text size="xs" color={color} fontWeight="$bold">
            {getConfidenceLabel(score)}
          </Text>
          <Text size="xs" color="$textLight500">
            {percentage}%
          </Text>
        </View>
      )}
      <View style={[styles.track, { height: barHeight, borderRadius: barHeight / 2 }]}>
        <Animated.View
          style={[
            styles.fill,
            {
              height: barHeight,
              borderRadius: barHeight / 2,
              backgroundColor: color,
            },
            animatedWidth,
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  track: {
    width: '100%',
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});

export default ConfidenceMeter;
