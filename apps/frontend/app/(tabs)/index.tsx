import { useEffect, useCallback } from 'react';
import { ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  Box,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  ButtonText,
  Divider,
} from '@gluestack-ui/themed';
import { useAuth } from '@/context/AuthContext';
import { useCommands } from '@/context/CommandsContext';
import { useScreenTracking } from '@/hooks/useAnalytics';
import { SetupProgressCard } from '@/components/SetupProgressCard';
import { CommandCard } from '@/components/CommandCard';
import { StatusChip } from '@/components/StatusChip';
import { EmptyState } from '@/components/EmptyState';
import { PulseMicButton } from '@/components/PulseMicButton';

export default function DashboardScreen() {
  const { user, userProfile, profileLoading } = useAuth();
  const {
    commands,
    loading,
    dashboardStats,
    statsLoading,
    refreshCommands,
    refreshDashboardStats,
  } = useCommands();
  const router = useRouter();

  useScreenTracking('Dashboard');

  const displayName = userProfile?.childNickname || userProfile?.displayName || user?.email?.split('@')[0] || 'there';

  useEffect(() => {
    refreshCommands();
    refreshDashboardStats();
  }, []);

  const onRefresh = useCallback(async () => {
    await Promise.all([refreshCommands(), refreshDashboardStats()]);
  }, []);

  const setupComplete = dashboardStats?.setupProgress?.completedSteps === dashboardStats?.setupProgress?.totalSteps;
  const activeCommands = commands.filter(c => c.enabled);
  const recentEvents = dashboardStats?.recentRecognitions || [];

  return (
    <ScrollView
      style={{ flex: 1 }}
      refreshControl={
        <RefreshControl refreshing={loading || statsLoading} onRefresh={onRefresh} />
      }
    >
      <Box p="$5" pb="$10">
        <VStack space="lg">
          {/* Welcome Header */}
          <Animated.View entering={FadeInDown.duration(500).delay(100)}>
            <VStack space="xs">
              <Text size="md" color="$textLight500" $dark-color="$textDark400">
                Welcome back
              </Text>
              <Heading size="2xl" color="$textLight900" $dark-color="$textDark50">
                {profileLoading ? '...' : `${displayName}'s Home`}
              </Heading>
            </VStack>
          </Animated.View>

          {/* Quick Listen Button */}
          <Animated.View entering={FadeInDown.duration(500).delay(200)}>
            <TouchableOpacity
              onPress={() => router.push('/test-command' as any)}
              activeOpacity={0.8}
            >
              <Box
                bg="$primary500"
                borderRadius="$2xl"
                p="$5"
                style={{
                  shadowColor: '#6C5CE7',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 12,
                  elevation: 8,
                }}
              >
                <HStack space="md" alignItems="center">
                  <Box
                    width={56}
                    height={56}
                    borderRadius="$full"
                    bg="rgba(255,255,255,0.2)"
                    justifyContent="center"
                    alignItems="center"
                  >
                    <FontAwesome name="microphone" size={26} color="#FFFFFF" />
                  </Box>
                  <VStack flex={1}>
                    <Heading size="md" color="$white">
                      Tap to Listen
                    </Heading>
                    <Text size="sm" color="rgba(255,255,255,0.8)">
                      {activeCommands.length > 0
                        ? `${activeCommands.length} command${activeCommands.length !== 1 ? 's' : ''} ready`
                        : 'Set up commands first'}
                    </Text>
                  </VStack>
                  <FontAwesome name="arrow-right" size={18} color="rgba(255,255,255,0.6)" />
                </HStack>
              </Box>
            </TouchableOpacity>
          </Animated.View>

          {/* Setup Progress */}
          {dashboardStats?.setupProgress && !setupComplete && (
            <Animated.View entering={FadeInDown.duration(500).delay(300)}>
              <SetupProgressCard
                progress={dashboardStats.setupProgress}
                onStepPress={(step) => {
                  if (step === 'add-command') router.push('/add-command' as any);
                  else if (step === 'training') router.push('/(tabs)/training' as any);
                  else if (step === 'test') router.push('/test-command' as any);
                  else if (step === 'permissions') router.push('/permissions' as any);
                }}
              />
            </Animated.View>
          )}

          {/* Quick Stats */}
          {dashboardStats && (
            <Animated.View entering={FadeInDown.duration(500).delay(400)}>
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
                  <Text size="2xl" fontWeight="$bold" color="#4ECDC4">
                    {dashboardStats.activeCommands}
                  </Text>
                  <Text size="xs" color="$textLight500">Commands</Text>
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
                  <Text size="2xl" fontWeight="$bold" color="#6C5CE7">
                    {dashboardStats.totalSamples}
                  </Text>
                  <Text size="xs" color="$textLight500">Samples</Text>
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
                  <Text size="2xl" fontWeight="$bold" color="#FF6B6B">
                    {dashboardStats.totalRecognitions > 0
                      ? Math.round((dashboardStats.successfulRecognitions / dashboardStats.totalRecognitions) * 100)
                      : 0}%
                  </Text>
                  <Text size="xs" color="$textLight500">Accuracy</Text>
                </Box>
              </HStack>
            </Animated.View>
          )}

          {/* Command Shortcuts */}
          <Animated.View entering={FadeInDown.duration(500).delay(500)}>
            <HStack justifyContent="space-between" alignItems="center" mb="$1">
              <Heading size="sm" color="$textLight900" $dark-color="$textDark50">
                Commands
              </Heading>
              <TouchableOpacity onPress={() => router.push('/(tabs)/commands' as any)}>
                <Text size="sm" color="$primary500" fontWeight="$bold">See All</Text>
              </TouchableOpacity>
            </HStack>

            {commands.length === 0 ? (
              <EmptyState
                icon="plus-circle"
                title="No Commands Yet"
                description="Create your first voice command to get started. We have some popular ones ready for you!"
                actionLabel="Add Command"
                onAction={() => router.push('/add-command' as any)}
                iconColor="#4ECDC4"
              />
            ) : (
              <VStack space="sm">
                {commands.slice(0, 3).map((cmd) => (
                  <CommandCard
                    key={cmd.commandId}
                    label={cmd.label}
                    description={cmd.samplePhraseDescription}
                    sampleCount={cmd.sampleCount}
                    enabled={cmd.enabled}
                    iconName={cmd.iconName}
                    color={cmd.color}
                    onPress={() => router.push(`/command-detail?id=${cmd.commandId}` as any)}
                  />
                ))}
              </VStack>
            )}
          </Animated.View>

          {/* Recent Activity */}
          {recentEvents.length > 0 && (
            <Animated.View entering={FadeInDown.duration(500).delay(600)}>
              <HStack justifyContent="space-between" alignItems="center" mb="$1">
                <Heading size="sm" color="$textLight900" $dark-color="$textDark50">
                  Recent Activity
                </Heading>
                <TouchableOpacity onPress={() => router.push('/(tabs)/activity' as any)}>
                  <Text size="sm" color="$primary500" fontWeight="$bold">See All</Text>
                </TouchableOpacity>
              </HStack>

              <VStack space="sm">
                {recentEvents.slice(0, 3).map((event, index) => (
                  <Box
                    key={event.eventId || index}
                    bg="$backgroundLight0"
                    $dark-bg="$backgroundDark800"
                    borderRadius="$xl"
                    p="$3"
                    borderWidth={1}
                    borderColor="$borderLight200"
                    $dark-borderColor="$borderDark700"
                  >
                    <HStack space="sm" alignItems="center">
                      <FontAwesome
                        name={event.status === 'matched' || event.status === 'action_succeeded' ? 'check-circle' : 'times-circle'}
                        size={16}
                        color={event.status === 'matched' || event.status === 'action_succeeded' ? '#00B894' : '#E17055'}
                      />
                      <VStack flex={1}>
                        <Text size="sm" fontWeight="$bold" color="$textLight900" $dark-color="$textDark50">
                          {event.predictedCommandLabel || 'Unknown'}
                        </Text>
                        <Text size="xs" color="$textLight500">
                          {Math.round((event.confidenceScore || 0) * 100)}% confidence
                        </Text>
                      </VStack>
                      <StatusChip status={event.status} size="sm" />
                    </HStack>
                  </Box>
                ))}
              </VStack>
            </Animated.View>
          )}
        </VStack>
      </Box>
    </ScrollView>
  );
}
