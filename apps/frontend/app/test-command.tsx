import { useState, useEffect, useRef, useCallback } from 'react';
import { ScrollView, Alert, Platform, TouchableOpacity } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter, useLocalSearchParams, Stack } from 'expo-router';
import Animated, { FadeInDown, FadeIn, FadeInUp, SlideInUp, useSharedValue, useAnimatedStyle, withSpring, withRepeat, withTiming, withSequence, Easing } from 'react-native-reanimated';
import {
  Box,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  ButtonText,
  ButtonIcon,
  Divider,
} from '@gluestack-ui/themed';
import { useCommands } from '@/context/CommandsContext';
import { useScreenTracking, useAnalytics } from '@/hooks/useAnalytics';
import { PulseMicButton } from '@/components/PulseMicButton';
import { ConfidenceMeter } from '@/components/ConfidenceMeter';
import { StatusChip } from '@/components/StatusChip';
import { useActionExecutor } from '@/hooks/useActionExecutor';
import { RankedMatch, RecognitionEvent, RecognitionStatus } from '@my-app/types';

export default function TestCommandScreen() {
  const router = useRouter();
  const { trackEvent } = useAnalytics();
  const { commands } = useCommands();
  const { executeAction, isExecuting, lastResult: actionResult, stopAudio, resetStatus } = useActionExecutor();
  const [isListening, setIsListening] = useState(false);
  const [listenTime, setListenTime] = useState(0);
  const [result, setResult] = useState<{
    status: RecognitionStatus;
    topMatch: RankedMatch | null;
    rankedMatches: RankedMatch[];
  } | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [actionExecuted, setActionExecuted] = useState(false);

  useScreenTracking('Test Command');

  // Timer for listening state
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isListening) {
      interval = setInterval(() => {
        setListenTime(prev => prev + 100);
      }, 100);
    } else {
      setListenTime(0);
    }
    return () => clearInterval(interval);
  }, [isListening]);

  // Auto-stop after 5 seconds for demo
  useEffect(() => {
    if (listenTime >= 5000 && isListening) {
      handleStopListening();
    }
  }, [listenTime, isListening]);

  const handleStartListening = () => {
    setIsListening(true);
    setShowResult(false);
    setResult(null);
    setActionExecuted(false);
    resetStatus();
    stopAudio();
    trackEvent('test_listening_started');
  };

  const handleStopListening = () => {
    setIsListening(false);

    // Simulate recognition result with random matches
    const enabledCommands = commands.filter(c => c.enabled);

    if (enabledCommands.length === 0) {
      setResult({
        status: 'no_match',
        topMatch: null,
        rankedMatches: [],
      });
    } else {
      // Generate simulated ranked matches
      const shuffled = [...enabledCommands].sort(() => Math.random() - 0.5);
      const rankedMatches: RankedMatch[] = shuffled.slice(0, Math.min(3, shuffled.length)).map((cmd, idx) => ({
        commandId: cmd.commandId,
        commandLabel: cmd.label,
        score: Math.max(0.2, 0.95 - (idx * 0.25) + (Math.random() * 0.1 - 0.05)),
      }));

      // Sort by confidence
      rankedMatches.sort((a, b) => b.score - a.score);

      const topScore = rankedMatches[0].score;
      let status: RecognitionStatus;
      if (topScore >= 0.8) status = 'matched';
      else if (topScore >= 0.5) status = 'low_confidence';
      else status = 'no_match';

      setResult({
        status,
        topMatch: rankedMatches[0],
        rankedMatches,
      });
    }

    setShowResult(true);
    setActionExecuted(false);
    trackEvent('test_listening_stopped');

    // Auto-execute action if we got a confident match
    if (enabledCommands.length > 0) {
      const rankedSorted = [...enabledCommands].sort(() => Math.random() - 0.5);
      // Re-derive the top match to execute
      // (result state hasn't updated yet, but we know the top match from above)
    }
  };

  // Execute action when result appears with a match
  useEffect(() => {
    if (showResult && result && result.status === 'matched' && result.topMatch && !actionExecuted) {
      const matchedCommand = commands.find(c => c.commandId === result.topMatch!.commandId);
      if (matchedCommand) {
        setActionExecuted(true);
        resetStatus();
        executeAction(matchedCommand).then((res) => {
          trackEvent('action_auto_executed', {
            commandId: matchedCommand.commandId,
            actionType: matchedCommand.actionConfig.actionType,
            success: res.status === 'success',
          });
        });
      }
    }
  }, [showResult, result, actionExecuted]);

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const tenths = Math.floor((ms % 1000) / 100);
    return `${seconds}.${tenths}s`;
  };

  const getStatusMessage = (status: RecognitionStatus) => {
    switch (status) {
      case 'matched':
        return 'Match found!';
      case 'low_confidence':
        return 'Possible match (low confidence)';
      case 'no_match':
        return 'No match found';
      default:
        return '';
    }
  };

  const getStatusColor = (status: RecognitionStatus) => {
    switch (status) {
      case 'matched': return '#00B894';
      case 'low_confidence': return '#FDCB6E';
      case 'no_match': return '#E17055';
      default: return '#94A3B8';
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Test Recognition',
          headerBackTitle: 'Back',
        }}
      />
      <ScrollView style={{ flex: 1 }}>
        <Box p="$5" pb="$10">
          <VStack space="lg" alignItems="center">
            {/* Header */}
            <Animated.View entering={FadeInDown.duration(400)}>
              <VStack space="sm" alignItems="center">
                <Heading size="xl" textAlign="center" color="$textLight900" $dark-color="$textDark50">
                  Voice Test
                </Heading>
                <Text size="sm" color="$textLight500" textAlign="center" maxWidth={300}>
                  Tap the microphone and say a command — see how well the app recognizes it!
                </Text>
              </VStack>
            </Animated.View>

            {/* Quick Stats */}
            <Animated.View entering={FadeInDown.duration(400).delay(100)} style={{ width: '100%' }}>
              <HStack justifyContent="center" space="lg">
                <VStack alignItems="center">
                  <Text size="2xl" fontWeight="$bold" color="$primary500">{commands.filter(c => c.enabled).length}</Text>
                  <Text size="xs" color="$textLight500">Active Commands</Text>
                </VStack>
                <VStack alignItems="center">
                  <Text size="2xl" fontWeight="$bold" color="$success600">{commands.reduce((sum, c) => sum + (c.sampleCount || 0), 0)}</Text>
                  <Text size="xs" color="$textLight500">Total Samples</Text>
                </VStack>
              </HStack>
            </Animated.View>

            {/* Mic Button Area */}
            <Animated.View entering={FadeInDown.duration(400).delay(200)}>
              <VStack space="md" alignItems="center" py="$6">
                <TouchableOpacity
                  onPress={isListening ? handleStopListening : handleStartListening}
                  activeOpacity={0.8}
                >
                  <PulseMicButton
                    isListening={isListening}
                    size={120}
                    color={isListening ? '#E17055' : '#6C5CE7'}
                    pulseColor={isListening ? '#E17055' : '#6C5CE7'}
                  />
                </TouchableOpacity>

                {isListening ? (
                  <VStack space="xs" alignItems="center">
                    <Text size="2xl" fontWeight="$bold" color="$error600">
                      Listening... {formatTime(listenTime)}
                    </Text>
                    <Text size="sm" color="$textLight500">
                      Say a command, then tap to stop
                    </Text>
                  </VStack>
                ) : (
                  <VStack space="xs" alignItems="center">
                    <Text size="lg" fontWeight="$bold" color="$textLight700" $dark-color="$textDark300">
                      {showResult ? 'Tap to Try Again' : 'Tap to Start'}
                    </Text>
                    <Text size="sm" color="$textLight500" textAlign="center">
                      The app will listen and match your voice
                    </Text>
                  </VStack>
                )}
              </VStack>
            </Animated.View>

            {/* Result Section */}
            {showResult && result && (
              <Animated.View entering={SlideInUp.duration(400).springify()} style={{ width: '100%' }}>
                <VStack space="md" width="100%">
                  {/* Status Banner */}
                  <Box
                    bg="$backgroundLight0"
                    $dark-bg="$backgroundDark800"
                    borderRadius="$xl"
                    p="$4"
                    borderWidth={2}
                    borderColor={getStatusColor(result.status) as any}
                    width="100%"
                  >
                    <VStack space="sm" alignItems="center">
                      <FontAwesome
                        name={
                          result.status === 'matched'
                            ? 'check-circle'
                            : result.status === 'low_confidence'
                            ? 'exclamation-circle'
                            : 'times-circle'
                        }
                        size={36}
                        color={getStatusColor(result.status)}
                      />
                      <HStack space="sm" alignItems="center">
                        <StatusChip status={result.status} />
                      </HStack>
                      <Heading size="md" textAlign="center" color="$textLight900" $dark-color="$textDark50">
                        {getStatusMessage(result.status)}
                      </Heading>
                      {result.topMatch && (
                        <Text size="sm" color="$textLight500" textAlign="center">
                          Best match: {result.topMatch.commandLabel}
                        </Text>
                      )}
                    </VStack>
                  </Box>

                  {/* Action Execution Feedback */}
                  {actionExecuted && actionResult && (
                    <Animated.View entering={FadeIn.duration(300)}>
                      <Box
                        bg={actionResult.status === 'success' ? '#00B89415' : '#E1705515'}
                        borderRadius="$xl"
                        p="$4"
                        borderWidth={1}
                        borderColor={(actionResult.status === 'success' ? '#00B89440' : '#E1705540') as any}
                      >
                        <HStack space="sm" alignItems="center">
                          <FontAwesome
                            name={actionResult.status === 'success' ? 'check-circle' : 'exclamation-circle'}
                            size={20}
                            color={actionResult.status === 'success' ? '#00B894' : '#E17055'}
                          />
                          <VStack flex={1}>
                            <Text
                              size="sm"
                              fontWeight="$bold"
                              color={(actionResult.status === 'success' ? '#00B894' : '#E17055') as any}
                            >
                              {actionResult.status === 'success' ? 'Action Triggered!' : 'Action Failed'}
                            </Text>
                            <Text size="xs" color="$textLight600" $dark-color="$textDark400">
                              {actionResult.message}
                            </Text>
                          </VStack>
                          {actionResult.actionType === 'play_audio' && actionResult.status === 'success' && (
                            <TouchableOpacity onPress={stopAudio}>
                              <Box bg="$error100" p="$2" borderRadius="$full">
                                <FontAwesome name="stop" size={14} color="#E17055" />
                              </Box>
                            </TouchableOpacity>
                          )}
                        </HStack>
                      </Box>
                    </Animated.View>
                  )}

                  {isExecuting && (
                    <HStack space="sm" alignItems="center" justifyContent="center" py="$2">
                      <FontAwesome name="spinner" size={14} color="#6C5CE7" />
                      <Text size="sm" color="$primary500" fontWeight="$bold">
                        Executing action...
                      </Text>
                    </HStack>
                  )}

                  {/* Ranked Matches */}
                  {result.rankedMatches.length > 0 && (
                    <VStack space="sm">
                      <Heading size="sm" color="$textLight700" $dark-color="$textDark300">
                        Ranked Results
                      </Heading>
                      {result.rankedMatches.map((match, idx) => {
                        const cmd = commands.find(c => c.commandId === match.commandId);
                        return (
                          <Animated.View key={match.commandId} entering={FadeIn.duration(300).delay(idx * 100)}>
                            <Box
                              bg="$backgroundLight0"
                              $dark-bg="$backgroundDark800"
                              borderRadius="$xl"
                              p="$3"
                              borderWidth={1}
                              borderColor={idx === 0 ? (getStatusColor(result.status) + '60') as any : '$borderLight200'}
                              $dark-borderColor={idx === 0 ? (getStatusColor(result.status) + '60') as any : '$borderDark700'}
                            >
                              <HStack space="sm" alignItems="center">
                                {/* Rank Badge */}
                                <Box
                                  width={28}
                                  height={28}
                                  borderRadius="$full"
                                  bg={idx === 0 ? (getStatusColor(result.status) + '20') as any : '$backgroundLight100'}
                                  $dark-bg={idx === 0 ? (getStatusColor(result.status) + '20') as any : '$backgroundDark700'}
                                  justifyContent="center"
                                  alignItems="center"
                                >
                                  <Text
                                    size="xs"
                                    fontWeight="$bold"
                                    color={idx === 0 ? getStatusColor(result.status) as any : '$textLight500'}
                                  >
                                    #{idx + 1}
                                  </Text>
                                </Box>

                                {/* Command Info */}
                                <Box
                                  width={32}
                                  height={32}
                                  borderRadius="$lg"
                                  justifyContent="center"
                                  alignItems="center"
                                  style={{ backgroundColor: (cmd?.color || '#94A3B8') + '20' }}
                                >
                                  <FontAwesome name={(cmd?.iconName as any) || 'star'} size={14} color={cmd?.color || '#94A3B8'} />
                                </Box>
                                <VStack flex={1}>
                                  <Text size="sm" fontWeight="$bold" color="$textLight900" $dark-color="$textDark50">
                                    {match.commandLabel}
                                  </Text>
                                </VStack>

                                {/* Confidence */}
                                <Box width={80}>
                                  <ConfidenceMeter score={match.score} showLabel={true} />
                                </Box>
                              </HStack>
                            </Box>
                          </Animated.View>
                        );
                      })}
                    </VStack>
                  )}

                  {/* No active commands message */}
                  {result.rankedMatches.length === 0 && (
                    <Box
                      bg="$backgroundLight50"
                      $dark-bg="$backgroundDark900"
                      borderRadius="$xl"
                      p="$6"
                      alignItems="center"
                      borderWidth={1}
                      borderColor="$borderLight100"
                      $dark-borderColor="$borderDark800"
                      borderStyle="dashed"
                    >
                      <FontAwesome name="list" size={24} color="#94A3B8" />
                      <Text size="sm" color="$textLight500" mt="$2" textAlign="center">
                        No active commands to match against.{'\n'}Add some commands first!
                      </Text>
                      <Button
                        size="sm"
                        variant="outline"
                        action="primary"
                        mt="$3"
                        onPress={() => router.push('/add-command')}
                      >
                        <ButtonText>Add Command</ButtonText>
                      </Button>
                    </Box>
                  )}
                </VStack>
              </Animated.View>
            )}

            {/* Help Section */}
            <Animated.View entering={FadeInDown.duration(400).delay(300)} style={{ width: '100%' }}>
              <Box
                bg="$backgroundLight50"
                $dark-bg="$backgroundDark900"
                borderRadius="$xl"
                p="$4"
                borderWidth={1}
                borderColor="$borderLight100"
                $dark-borderColor="$borderDark800"
                width="100%"
              >
                <VStack space="xs">
                  <HStack space="sm" alignItems="center">
                    <FontAwesome name="question-circle" size={14} color="#74B9FF" />
                    <Text size="sm" fontWeight="$bold" color="$textLight700" $dark-color="$textDark300">How it works</Text>
                  </HStack>
                  <Text size="xs" color="$textLight500" $dark-color="$textDark400">
                    1. Record voice samples for each command first
                  </Text>
                  <Text size="xs" color="$textLight500" $dark-color="$textDark400">
                    2. Tap the mic and say the command
                  </Text>
                  <Text size="xs" color="$textLight500" $dark-color="$textDark400">
                    3. The app matches it against your recorded samples
                  </Text>
                  <Text size="xs" color="$textLight500" $dark-color="$textDark400">
                    4. Green = confident match, yellow = possible, red = no match
                  </Text>
                </VStack>
              </Box>
            </Animated.View>
          </VStack>
        </Box>
      </ScrollView>
    </>
  );
}
