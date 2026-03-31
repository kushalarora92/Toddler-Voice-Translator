import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
  useSharedValue,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Box, VStack, HStack, Text, Heading } from '@gluestack-ui/themed';
import FontAwesome from '@expo/vector-icons/FontAwesome';

interface CommandCardProps {
  label: string;
  description?: string;
  sampleCount: number;
  enabled: boolean;
  iconName?: string;
  color?: string;
  onPress?: () => void;
  onToggle?: (enabled: boolean) => void;
}

/**
 * Animated command card with spring press effect
 */
export function CommandCard({
  label,
  description,
  sampleCount,
  enabled,
  iconName = 'star',
  color = '#4ECDC4',
  onPress,
  onToggle,
}: CommandCardProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.96, { damping: 15, stiffness: 400 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
  };

  return (
    <Animated.View style={animatedStyle}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.9}
      >
        <Box
          bg="$backgroundLight0"
          $dark-bg="$backgroundDark800"
          borderRadius="$2xl"
          p="$4"
          borderWidth={1}
          borderColor="$borderLight200"
          $dark-borderColor="$borderDark700"
          opacity={enabled ? 1 : 0.5}
          style={{
            shadowColor: color,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 8,
            elevation: 3,
          }}
        >
          <HStack space="md" alignItems="center">
            {/* Color Icon Badge */}
            <Box
              width={48}
              height={48}
              borderRadius="$xl"
              justifyContent="center"
              alignItems="center"
              style={{ backgroundColor: color + '20' }}
            >
              <FontAwesome
                name={(iconName as any) || 'star'}
                size={22}
                color={color}
              />
            </Box>

            {/* Content */}
            <VStack flex={1} space="xs">
              <Heading size="sm" color="$textLight900" $dark-color="$textDark50">
                {label}
              </Heading>
              {description ? (
                <Text size="xs" color="$textLight500" $dark-color="$textDark400" numberOfLines={1}>
                  {description}
                </Text>
              ) : null}
              <HStack space="sm" alignItems="center">
                <HStack space="xs" alignItems="center">
                  <FontAwesome name="microphone" size={10} color="#94A3B8" />
                  <Text size="xs" color="$textLight400">
                    {sampleCount} sample{sampleCount !== 1 ? 's' : ''}
                  </Text>
                </HStack>
                {!enabled && (
                  <Box bg="$warning100" px="$2" py="$0.5" borderRadius="$full">
                    <Text size="2xs" color="$warning700" fontWeight="$bold">
                      Disabled
                    </Text>
                  </Box>
                )}
              </HStack>
            </VStack>

            {/* Chevron */}
            <FontAwesome name="chevron-right" size={14} color="#CBD5E1" />
          </HStack>
        </Box>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default CommandCard;
