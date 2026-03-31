import React from 'react';
import { TouchableOpacity } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Box, VStack, HStack, Text, Heading } from '@gluestack-ui/themed';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { SetupProgress } from '@my-app/types';

interface SetupProgressCardProps {
  progress: SetupProgress;
  onStepPress?: (step: string) => void;
}

const STEPS = [
  { key: 'profileComplete', label: 'Complete profile', icon: 'user' as const, route: 'profile' },
  { key: 'microphonePermitted', label: 'Allow microphone', icon: 'microphone' as const, route: 'permissions' },
  { key: 'firstCommandCreated', label: 'Create first command', icon: 'plus-circle' as const, route: 'add-command' },
  { key: 'firstSampleRecorded', label: 'Record a voice sample', icon: 'volume-up' as const, route: 'training' },
  { key: 'firstRecognitionAttempted', label: 'Test recognition', icon: 'magic' as const, route: 'test' },
];

export function SetupProgressCard({ progress, onStepPress }: SetupProgressCardProps) {
  const percentage = Math.round((progress.completedSteps / progress.totalSteps) * 100);

  const progressWidth = useAnimatedStyle(() => ({
    width: withTiming(`${percentage}%`, {
      duration: 1000,
      easing: Easing.out(Easing.cubic),
    }),
  }));

  return (
    <Box
      bg="$backgroundLight0"
      $dark-bg="$backgroundDark800"
      borderRadius="$2xl"
      p="$5"
      borderWidth={1}
      borderColor="$borderLight200"
      $dark-borderColor="$borderDark700"
    >
      <VStack space="md">
        <HStack justifyContent="space-between" alignItems="center">
          <Heading size="sm" color="$textLight900" $dark-color="$textDark50">
            Getting Started
          </Heading>
          <Text size="sm" color="$primary500" fontWeight="$bold">
            {progress.completedSteps}/{progress.totalSteps}
          </Text>
        </HStack>

        {/* Progress bar */}
        <Box
          height={8}
          bg="$backgroundLight200"
          $dark-bg="$backgroundDark700"
          borderRadius="$full"
          overflow="hidden"
        >
          <Animated.View
            style={[
              {
                height: 8,
                borderRadius: 4,
                backgroundColor: '#4ECDC4',
              },
              progressWidth,
            ]}
          />
        </Box>

        {/* Steps */}
        <VStack space="sm">
          {STEPS.map((step) => {
            const completed = progress[step.key as keyof SetupProgress] as boolean;
            return (
              <TouchableOpacity
                key={step.key}
                onPress={() => !completed && onStepPress?.(step.route)}
                disabled={completed}
                activeOpacity={0.7}
              >
                <HStack space="sm" alignItems="center" py="$1">
                  <Box
                    width={24}
                    height={24}
                    borderRadius="$full"
                    justifyContent="center"
                    alignItems="center"
                    bg={completed ? '$success500' : '$backgroundLight200'}
                    $dark-bg={completed ? '$success500' : '$backgroundDark700'}
                  >
                    <FontAwesome
                      name={completed ? 'check' : step.icon}
                      size={completed ? 12 : 11}
                      color={completed ? '#FFFFFF' : '#94A3B8'}
                    />
                  </Box>
                  <Text
                    size="sm"
                    color={completed ? '$textLight400' : '$textLight700'}
                    $dark-color={completed ? '$textDark600' : '$textDark200'}
                    textDecorationLine={completed ? 'line-through' : 'none'}
                    flex={1}
                  >
                    {step.label}
                  </Text>
                  {!completed && (
                    <FontAwesome name="chevron-right" size={10} color="#CBD5E1" />
                  )}
                </HStack>
              </TouchableOpacity>
            );
          })}
        </VStack>
      </VStack>
    </Box>
  );
}

export default SetupProgressCard;
