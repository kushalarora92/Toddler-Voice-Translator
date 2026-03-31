import { useState, useEffect } from 'react';
import { ScrollView, Alert, Platform, TouchableOpacity } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter, useLocalSearchParams, Stack } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  Box,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  ButtonText,
  Switch,
  Divider,
} from '@gluestack-ui/themed';
import { useCommands } from '@/context/CommandsContext';
import { useScreenTracking, useAnalytics } from '@/hooks/useAnalytics';
import { useActionExecutor, showActionFeedback } from '@/hooks/useActionExecutor';

export default function CommandDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { commands, toggleCommand, removeCommand, refreshCommands } = useCommands();
  const router = useRouter();
  const { trackEvent } = useAnalytics();
  const { executeAction, isExecuting, lastResult: actionResult, stopAudio, resetStatus } = useActionExecutor();

  useScreenTracking('Command Detail');

  const command = commands.find(c => c.commandId === id);

  useEffect(() => {
    if (!command && commands.length > 0) {
      router.back();
    }
  }, [command, commands]);

  if (!command) {
    return (
      <>
        <Stack.Screen options={{ title: 'Command' }} />
        <Box flex={1} justifyContent="center" alignItems="center">
          <Text>Loading...</Text>
        </Box>
      </>
    );
  }

  const handleToggle = async (value: boolean) => {
    try {
      await toggleCommand(command.commandId, value);
      trackEvent('command_toggled', { commandId: command.commandId, enabled: value });
    } catch (error) {
      console.error('Error toggling command:', error);
    }
  };

  const handleDelete = () => {
    const doDelete = async () => {
      try {
        await removeCommand(command.commandId);
        trackEvent('command_deleted', { commandId: command.commandId });
        router.back();
      } catch (error) {
        const msg = 'Failed to delete command';
        if (Platform.OS === 'web') alert(msg);
        else Alert.alert('Error', msg);
      }
    };

    if (Platform.OS === 'web') {
      if (confirm(`Delete "${command.label}"? This will also delete all voice samples.`)) {
        doDelete();
      }
    } else {
      Alert.alert(
        'Delete Command',
        `Delete "${command.label}"? This will also delete all voice samples.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: doDelete },
        ]
      );
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: command.label,
          headerRight: () => (
            <TouchableOpacity onPress={() => router.push(`/add-command?edit=${command.commandId}` as any)}>
              <FontAwesome name="pencil" size={18} color="#3B82F6" />
            </TouchableOpacity>
          ),
        }}
      />
      <ScrollView style={{ flex: 1 }}>
        <Box p="$5" pb="$10">
          <VStack space="lg">
            {/* Header Card */}
            <Animated.View entering={FadeInDown.duration(400)}>
              <Box
                bg="$backgroundLight0"
                $dark-bg="$backgroundDark800"
                borderRadius="$2xl"
                p="$5"
                borderWidth={1}
                borderColor="$borderLight200"
                $dark-borderColor="$borderDark700"
                alignItems="center"
              >
                <Box
                  width={72}
                  height={72}
                  borderRadius="$2xl"
                  justifyContent="center"
                  alignItems="center"
                  mb="$3"
                  style={{ backgroundColor: (command.color || '#4ECDC4') + '20' }}
                >
                  <FontAwesome
                    name={(command.iconName as any) || 'star'}
                    size={32}
                    color={command.color || '#4ECDC4'}
                  />
                </Box>
                <Heading size="lg" color="$textLight900" $dark-color="$textDark50" textAlign="center">
                  {command.label}
                </Heading>
                {command.description && (
                  <Text size="sm" color="$textLight500" textAlign="center" mt="$1">
                    {command.description}
                  </Text>
                )}
                <HStack space="md" mt="$4" alignItems="center">
                  <Text size="sm" color="$textLight500">Enabled</Text>
                  <Switch
                    value={command.enabled}
                    onToggle={handleToggle}
                  />
                </HStack>
              </Box>
            </Animated.View>

            {/* Sample Phrases */}
            <Animated.View entering={FadeInDown.duration(400).delay(100)}>
              <Box
                bg="$backgroundLight0"
                $dark-bg="$backgroundDark800"
                borderRadius="$xl"
                p="$4"
                borderWidth={1}
                borderColor="$borderLight200"
                $dark-borderColor="$borderDark700"
              >
                <VStack space="sm">
                  <HStack space="sm" alignItems="center">
                    <FontAwesome name="quote-left" size={12} color="#6C5CE7" />
                    <Text size="sm" fontWeight="$bold" color="$textLight700" $dark-color="$textDark300">
                      What your child might say
                    </Text>
                  </HStack>
                  <Text size="sm" color="$textLight600" $dark-color="$textDark400">
                    {command.samplePhraseDescription || 'No phrases configured'}
                  </Text>
                </VStack>
              </Box>
            </Animated.View>

            {/* Voice Samples */}
            <Animated.View entering={FadeInDown.duration(400).delay(200)}>
              <Box
                bg="$backgroundLight0"
                $dark-bg="$backgroundDark800"
                borderRadius="$xl"
                p="$4"
                borderWidth={1}
                borderColor="$borderLight200"
                $dark-borderColor="$borderDark700"
              >
                <HStack justifyContent="space-between" alignItems="center">
                  <VStack>
                    <Text size="sm" fontWeight="$bold" color="$textLight700" $dark-color="$textDark300">
                      Voice Samples
                    </Text>
                    <Text size="xs" color="$textLight500">
                      {command.sampleCount} recorded · {command.sampleCount >= 3 ? 'Ready' : 'Needs more'}
                    </Text>
                  </VStack>
                  <Button
                    size="sm"
                    action="primary"
                    variant="outline"
                    borderRadius="$full"
                    onPress={() => router.push(`/record-samples?commandId=${command.commandId}` as any)}
                  >
                    <HStack space="xs" alignItems="center">
                      <FontAwesome name="microphone" size={12} color="#6C5CE7" />
                      <ButtonText>Record</ButtonText>
                    </HStack>
                  </Button>
                </HStack>

                {/* Progress bar */}
                <Box mt="$3" height={6} bg="$backgroundLight200" $dark-bg="$backgroundDark700" borderRadius="$full" overflow="hidden">
                  <Box
                    height={6}
                    borderRadius="$full"
                    bg={command.sampleCount >= 3 ? '$success500' : '$warning500'}
                    style={{ width: `${Math.min((command.sampleCount / 3) * 100, 100)}%` } as any}
                  />
                </Box>
              </Box>
            </Animated.View>

            {/* Action Config */}
            <Animated.View entering={FadeInDown.duration(400).delay(300)}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push(`/action-mapping?commandId=${command.commandId}` as any)}
              >
                <Box
                  bg="$backgroundLight0"
                  $dark-bg="$backgroundDark800"
                  borderRadius="$xl"
                  p="$4"
                  borderWidth={1}
                  borderColor="$borderLight200"
                  $dark-borderColor="$borderDark700"
                >
                  <VStack space="sm">
                    <HStack justifyContent="space-between" alignItems="center">
                      <HStack space="sm" alignItems="center">
                        <FontAwesome name="bolt" size={14} color="#FFE66D" />
                        <Text size="sm" fontWeight="$bold" color="$textLight700" $dark-color="$textDark300">
                          Action
                        </Text>
                      </HStack>
                      <HStack space="xs" alignItems="center">
                        <Text size="xs" color="$primary500" fontWeight="$bold">Configure</Text>
                        <FontAwesome name="chevron-right" size={10} color="#6C5CE7" />
                      </HStack>
                    </HStack>
                    <HStack space="sm" alignItems="center">
                      <Box bg="#E0E7FF" px="$2" py="$1" borderRadius="$md">
                        <Text size="xs" color="#3730A3" fontWeight="$bold">
                          {command.actionConfig?.provider?.toUpperCase() || 'LOCAL'}
                        </Text>
                      </Box>
                      <Text size="sm" color="$textLight600" $dark-color="$textDark400" flex={1}>
                        {command.actionConfig?.description || command.label}
                      </Text>
                    </HStack>
                    <Text size="xs" color="$textLight400" mt="$1">
                      Tap to change action type, provider, or target
                    </Text>
                  </VStack>
                </Box>
              </TouchableOpacity>

              {/* Try Action Button + Feedback */}
              <Box mt="$2">
                <Button
                  size="sm"
                  variant="outline"
                  borderRadius="$xl"
                  borderColor="$primary300"
                  onPress={async () => {
                    resetStatus();
                    const result = await executeAction(command);
                    trackEvent('action_tried', {
                      commandId: command.commandId,
                      actionType: command.actionConfig.actionType,
                      success: result.status === 'success',
                    });
                    if (result.status === 'error') {
                      showActionFeedback(result);
                    }
                  }}
                  isDisabled={isExecuting}
                >
                  <HStack space="sm" alignItems="center">
                    <FontAwesome
                      name={isExecuting ? 'spinner' : 'play-circle'}
                      size={14}
                      color="#6C5CE7"
                    />
                    <ButtonText color="$primary600" fontWeight="$bold">
                      {isExecuting ? 'Running...' : 'Try Action'}
                    </ButtonText>
                  </HStack>
                </Button>

                {actionResult && (
                  <Animated.View entering={FadeInDown.duration(300)}>
                    <Box
                      mt="$2"
                      bg={actionResult.status === 'success' ? '#00B89415' : '#E1705515'}
                      borderRadius="$lg"
                      p="$3"
                      borderWidth={1}
                      borderColor={(actionResult.status === 'success' ? '#00B89440' : '#E1705540') as any}
                    >
                      <HStack space="sm" alignItems="center">
                        <FontAwesome
                          name={actionResult.status === 'success' ? 'check-circle' : 'exclamation-circle'}
                          size={16}
                          color={actionResult.status === 'success' ? '#00B894' : '#E17055'}
                        />
                        <Text size="xs" color="$textLight600" $dark-color="$textDark400" flex={1}>
                          {actionResult.message}
                        </Text>
                        {actionResult.actionType === 'play_audio' && actionResult.status === 'success' && (
                          <TouchableOpacity onPress={stopAudio}>
                            <Box bg="$error100" p="$1.5" borderRadius="$full">
                              <FontAwesome name="stop" size={10} color="#E17055" />
                            </Box>
                          </TouchableOpacity>
                        )}
                      </HStack>
                    </Box>
                  </Animated.View>
                )}
              </Box>
            </Animated.View>

            {/* Fallback & Settings */}
            <Animated.View entering={FadeInDown.duration(400).delay(400)}>
              <Box
                bg="$backgroundLight0"
                $dark-bg="$backgroundDark800"
                borderRadius="$xl"
                p="$4"
                borderWidth={1}
                borderColor="$borderLight200"
                $dark-borderColor="$borderDark700"
              >
                <VStack space="sm">
                  <Text size="sm" fontWeight="$bold" color="$textLight700" $dark-color="$textDark300">
                    Settings
                  </Text>
                  <HStack justifyContent="space-between">
                    <Text size="sm" color="$textLight500">Fallback behavior</Text>
                    <Text size="sm" color="$textLight700" $dark-color="$textDark300">
                      {command.fallbackBehavior === 'parent_confirm' ? 'Ask parent'
                        : command.fallbackBehavior === 'no_op' ? 'Do nothing'
                        : 'Play fallback sound'}
                    </Text>
                  </HStack>
                  {command.confidenceThresholdOverride && (
                    <HStack justifyContent="space-between">
                      <Text size="sm" color="$textLight500">Confidence threshold</Text>
                      <Text size="sm" color="$textLight700" $dark-color="$textDark300">
                        {Math.round(command.confidenceThresholdOverride * 100)}%
                      </Text>
                    </HStack>
                  )}
                </VStack>
              </Box>
            </Animated.View>

            {/* Actions */}
            <Animated.View entering={FadeInDown.duration(400).delay(500)}>
              <VStack space="sm">
                <Button
                  size="md"
                  action="primary"
                  borderRadius="$xl"
                  onPress={() => router.push(`/test-command?commandId=${command.commandId}` as any)}
                >
                  <HStack space="sm" alignItems="center">
                    <FontAwesome name="magic" size={14} color="#FFFFFF" />
                    <ButtonText>Test This Command</ButtonText>
                  </HStack>
                </Button>

                <Button
                  size="md"
                  action="negative"
                  variant="outline"
                  borderRadius="$xl"
                  onPress={handleDelete}
                >
                  <HStack space="sm" alignItems="center">
                    <FontAwesome name="trash" size={14} color="#EF4444" />
                    <ButtonText color="$error600">Delete Command</ButtonText>
                  </HStack>
                </Button>
              </VStack>
            </Animated.View>
          </VStack>
        </Box>
      </ScrollView>
    </>
  );
}
