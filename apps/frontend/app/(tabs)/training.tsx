import { useEffect, useState, useCallback } from 'react';
import { ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import {
  Box,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  ButtonText,
} from '@gluestack-ui/themed';
import { useCommands } from '@/context/CommandsContext';
import { useScreenTracking } from '@/hooks/useAnalytics';
import { EmptyState } from '@/components/EmptyState';
import { Command } from '@my-app/types';

export default function TrainingScreen() {
  const { commands, loading, refreshCommands } = useCommands();
  const router = useRouter();

  useScreenTracking('Training');

  useEffect(() => {
    refreshCommands();
  }, []);

  const totalSamples = commands.reduce((sum, c) => sum + (c.sampleCount || 0), 0);

  // Group commands by training status
  const needsSamples = commands.filter(c => c.sampleCount < 3);
  const readyCommands = commands.filter(c => c.sampleCount >= 3);

  return (
    <ScrollView
      style={{ flex: 1 }}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={refreshCommands} />
      }
    >
      <Box p="$5" pb="$10">
        <VStack space="lg">
          {/* Header */}
          <Animated.View entering={FadeInDown.duration(400)}>
            <VStack space="xs">
              <Heading size="xl" color="$textLight900" $dark-color="$textDark50">
                Voice Training
              </Heading>
              <Text size="sm" color="$textLight500" $dark-color="$textDark400">
                Record voice samples to teach the app your child's commands
              </Text>
            </VStack>
          </Animated.View>

          {/* Stats Summary */}
          <Animated.View entering={FadeInDown.duration(400).delay(100)}>
            <HStack space="sm">
              <Box
                flex={1}
                bg="$backgroundLight0"
                $dark-bg="$backgroundDark800"
                borderRadius="$xl"
                p="$4"
                alignItems="center"
                borderWidth={1}
                borderColor="$borderLight200"
                $dark-borderColor="$borderDark700"
              >
                <Text size="2xl" fontWeight="$bold" color="#6C5CE7">
                  {totalSamples}
                </Text>
                <Text size="xs" color="$textLight500">Total Samples</Text>
              </Box>
              <Box
                flex={1}
                bg="$backgroundLight0"
                $dark-bg="$backgroundDark800"
                borderRadius="$xl"
                p="$4"
                alignItems="center"
                borderWidth={1}
                borderColor="$borderLight200"
                $dark-borderColor="$borderDark700"
              >
                <Text size="2xl" fontWeight="$bold" color="#4ECDC4">
                  {readyCommands.length}
                </Text>
                <Text size="xs" color="$textLight500">Ready</Text>
              </Box>
              <Box
                flex={1}
                bg="$backgroundLight0"
                $dark-bg="$backgroundDark800"
                borderRadius="$xl"
                p="$4"
                alignItems="center"
                borderWidth={1}
                borderColor="$borderLight200"
                $dark-borderColor="$borderDark700"
              >
                <Text size="2xl" fontWeight="$bold" color="#E17055">
                  {needsSamples.length}
                </Text>
                <Text size="xs" color="$textLight500">Need Samples</Text>
              </Box>
            </HStack>
          </Animated.View>

          {commands.length === 0 ? (
            <Animated.View entering={FadeInDown.duration(400).delay(200)}>
              <EmptyState
                icon="volume-up"
                title="No Commands to Train"
                description="Create some voice commands first, then come back here to record your child's voice samples."
                actionLabel="Create Commands"
                onAction={() => router.push('/(tabs)/commands' as any)}
                iconColor="#6C5CE7"
              />
            </Animated.View>
          ) : (
            <VStack space="md">
              {/* Needs Training */}
              {needsSamples.length > 0 && (
                <Animated.View entering={FadeInDown.duration(400).delay(200)}>
                  <VStack space="sm">
                    <HStack space="sm" alignItems="center">
                      <FontAwesome name="exclamation-circle" size={14} color="#E17055" />
                      <Heading size="sm" color="$textLight900" $dark-color="$textDark50">
                        Needs More Samples
                      </Heading>
                    </HStack>
                    <Text size="xs" color="$textLight500" mb="$1">
                      Record at least 3 voice samples per command for best results
                    </Text>
                    {needsSamples.map((cmd, index) => (
                      <TrainingCommandRow
                        key={cmd.commandId}
                        command={cmd}
                        index={index}
                        onRecord={() => router.push(`/record-samples?commandId=${cmd.commandId}` as any)}
                      />
                    ))}
                  </VStack>
                </Animated.View>
              )}

              {/* Ready */}
              {readyCommands.length > 0 && (
                <Animated.View entering={FadeInDown.duration(400).delay(300)}>
                  <VStack space="sm">
                    <HStack space="sm" alignItems="center">
                      <FontAwesome name="check-circle" size={14} color="#00B894" />
                      <Heading size="sm" color="$textLight900" $dark-color="$textDark50">
                        Ready for Recognition
                      </Heading>
                    </HStack>
                    {readyCommands.map((cmd, index) => (
                      <TrainingCommandRow
                        key={cmd.commandId}
                        command={cmd}
                        index={index}
                        onRecord={() => router.push(`/record-samples?commandId=${cmd.commandId}` as any)}
                      />
                    ))}
                  </VStack>
                </Animated.View>
              )}
            </VStack>
          )}

          {/* Tips */}
          <Animated.View entering={FadeInUp.duration(400).delay(400)}>
            <Box
              bg="$backgroundLight50"
              $dark-bg="$backgroundDark900"
              borderRadius="$xl"
              p="$4"
              borderWidth={1}
              borderColor="$borderLight100"
              $dark-borderColor="$borderDark800"
            >
              <VStack space="sm">
                <HStack space="sm" alignItems="center">
                  <FontAwesome name="lightbulb-o" size={16} color="#FFE66D" />
                  <Text size="sm" fontWeight="$bold" color="$textLight700" $dark-color="$textDark300">
                    Training Tips
                  </Text>
                </HStack>
                <VStack space="xs">
                  <Text size="xs" color="$textLight500" $dark-color="$textDark400">
                    • Record in a quiet room when your child is relaxed
                  </Text>
                  <Text size="xs" color="$textLight500" $dark-color="$textDark400">
                    • 3-5 samples per command gives the best accuracy
                  </Text>
                  <Text size="xs" color="$textLight500" $dark-color="$textDark400">
                    • Hold the device about 1-2 feet from your child
                  </Text>
                  <Text size="xs" color="$textLight500" $dark-color="$textDark400">
                    • Re-record if your child's pronunciation changes
                  </Text>
                </VStack>
              </VStack>
            </Box>
          </Animated.View>
        </VStack>
      </Box>
    </ScrollView>
  );
}

function TrainingCommandRow({
  command: cmd,
  index,
  onRecord,
}: {
  command: Command;
  index: number;
  onRecord: () => void;
}) {
  const progress = Math.min(cmd.sampleCount / 3, 1);
  const ready = cmd.sampleCount >= 3;

  return (
    <TouchableOpacity onPress={onRecord} activeOpacity={0.8}>
      <Box
        bg="$backgroundLight0"
        $dark-bg="$backgroundDark800"
        borderRadius="$xl"
        p="$4"
        borderWidth={1}
        borderColor="$borderLight200"
        $dark-borderColor="$borderDark700"
      >
        <HStack space="md" alignItems="center">
          <Box
            width={44}
            height={44}
            borderRadius="$xl"
            justifyContent="center"
            alignItems="center"
            style={{ backgroundColor: (cmd.color || '#4ECDC4') + '20' }}
          >
            <FontAwesome
              name={(cmd.iconName as any) || 'star'}
              size={20}
              color={cmd.color || '#4ECDC4'}
            />
          </Box>

          <VStack flex={1} space="xs">
            <Text size="sm" fontWeight="$bold" color="$textLight900" $dark-color="$textDark50">
              {cmd.label}
            </Text>
            <HStack space="sm" alignItems="center">
              <Box flex={1} height={4} bg="$backgroundLight200" $dark-bg="$backgroundDark700" borderRadius="$full" overflow="hidden">
                <Box
                  height={4}
                  borderRadius="$full"
                  bg={ready ? '$success500' : '$warning500'}
                  style={{ width: `${progress * 100}%` } as any}
                />
              </Box>
              <Text size="xs" color="$textLight500" width={40} textAlign="right">
                {cmd.sampleCount}/3
              </Text>
            </HStack>
          </VStack>

          <Box
            bg={ready ? '#D1FAE520' : '#4ECDC420'}
            px="$3"
            py="$2"
            borderRadius="$lg"
          >
            <FontAwesome
              name={ready ? 'check' : 'microphone'}
              size={14}
              color={ready ? '#00B894' : '#4ECDC4'}
            />
          </Box>
        </HStack>
      </Box>
    </TouchableOpacity>
  );
}
