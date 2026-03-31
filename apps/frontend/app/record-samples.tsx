import { useState, useEffect, useCallback } from 'react';
import { ScrollView, Alert, Platform, TouchableOpacity } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter, useLocalSearchParams, Stack } from 'expo-router';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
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
import { useCommands } from '@/context/CommandsContext';
import { useScreenTracking, useAnalytics } from '@/hooks/useAnalytics';
import { PulseMicButton } from '@/components/PulseMicButton';
import { CommandSample } from '@my-app/types';

export default function RecordSamplesScreen() {
  const { commandId } = useLocalSearchParams<{ commandId: string }>();
  const {
    commands,
    getSamplesForCommand,
    addSampleToCommand,
    removeSample,
  } = useCommands();
  const router = useRouter();
  const { trackEvent } = useAnalytics();
  const [samples, setSamples] = useState<CommandSample[]>([]);
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  useScreenTracking('Record Samples');

  const command = commands.find(c => c.commandId === commandId);

  // Load samples
  useEffect(() => {
    if (commandId) {
      loadSamples();
    }
  }, [commandId]);

  const loadSamples = async () => {
    if (!commandId) return;
    setLoading(true);
    try {
      const data = await getSamplesForCommand(commandId);
      setSamples(data);
    } catch (error) {
      console.error('Error loading samples:', error);
    } finally {
      setLoading(false);
    }
  };

  // Recording timer
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingTime(prev => prev + 100);
      }, 100);
    } else {
      setRecordingTime(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const handleStartRecording = () => {
    // In a real implementation, this would use expo-av or similar
    setIsRecording(true);
    trackEvent('sample_recording_started', { commandId });
  };

  const handleStopRecording = async () => {
    setIsRecording(false);
    
    // Simulate saving a sample (in production, upload audio file first)
    try {
      const sample = await addSampleToCommand({
        commandId: commandId!,
        durationMs: recordingTime,
        transcriptOrParentLabel: command?.label || '',
        recordingSource: 'app',
        noiseFlag: false,
      });
      setSamples(prev => [sample, ...prev]);
      trackEvent('sample_recorded', { commandId, durationMs: recordingTime });
      
      const msg = 'Voice sample saved!';
      if (Platform.OS === 'web') alert(msg);
      else Alert.alert('Saved', msg);
    } catch (error: any) {
      const msg = error.message || 'Failed to save sample';
      if (Platform.OS === 'web') alert(msg);
      else Alert.alert('Error', msg);
    }
  };

  const handleDeleteSample = async (sampleId: string) => {
    const doDelete = async () => {
      try {
        await removeSample(commandId!, sampleId);
        setSamples(prev => prev.filter(s => s.sampleId !== sampleId));
        trackEvent('sample_deleted', { commandId, sampleId });
      } catch (error) {
        const msg = 'Failed to delete sample';
        if (Platform.OS === 'web') alert(msg);
        else Alert.alert('Error', msg);
      }
    };

    if (Platform.OS === 'web') {
      if (confirm('Delete this voice sample?')) doDelete();
    } else {
      Alert.alert('Delete Sample', 'Delete this voice sample?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: doDelete },
      ]);
    }
  };

  if (!command) {
    return (
      <>
        <Stack.Screen options={{ title: 'Record Samples' }} />
        <Box flex={1} justifyContent="center" alignItems="center">
          <Text>Command not found</Text>
        </Box>
      </>
    );
  }

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const tenths = Math.floor((ms % 1000) / 100);
    return `${seconds}.${tenths}s`;
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: `Train: ${command.label}`,
          headerBackTitle: 'Back',
        }}
      />
      <ScrollView style={{ flex: 1 }}>
        <Box p="$5" pb="$10">
          <VStack space="lg" alignItems="center">
            {/* Command Info */}
            <Animated.View entering={FadeInDown.duration(400)}>
              <VStack space="sm" alignItems="center">
                <Box
                  width={56}
                  height={56}
                  borderRadius="$xl"
                  justifyContent="center"
                  alignItems="center"
                  style={{ backgroundColor: (command.color || '#4ECDC4') + '20' }}
                >
                  <FontAwesome name={(command.iconName as any) || 'star'} size={24} color={command.color || '#4ECDC4'} />
                </Box>
                <Heading size="lg" textAlign="center" color="$textLight900" $dark-color="$textDark50">
                  {command.label}
                </Heading>
                {command.samplePhraseDescription && (
                  <Text size="sm" color="$textLight500" textAlign="center">
                    Your child might say: {command.samplePhraseDescription}
                  </Text>
                )}
              </VStack>
            </Animated.View>

            {/* Progress */}
            <Animated.View entering={FadeInDown.duration(400).delay(100)} style={{ width: '100%' }}>
              <Box
                bg="$backgroundLight0"
                $dark-bg="$backgroundDark800"
                borderRadius="$xl"
                p="$4"
                borderWidth={1}
                borderColor="$borderLight200"
                $dark-borderColor="$borderDark700"
                width="100%"
              >
                <HStack justifyContent="space-between" alignItems="center" mb="$2">
                  <Text size="sm" fontWeight="$bold" color="$textLight700" $dark-color="$textDark300">
                    Samples Recorded
                  </Text>
                  <Text size="sm" color={samples.length >= 3 ? '$success600' : '$warning600'} fontWeight="$bold">
                    {samples.length} / 3 minimum
                  </Text>
                </HStack>
                <Box height={8} bg="$backgroundLight200" $dark-bg="$backgroundDark700" borderRadius="$full" overflow="hidden">
                  <Box
                    height={8}
                    borderRadius="$full"
                    bg={samples.length >= 3 ? '$success500' : '$warning500'}
                    style={{ width: `${Math.min((samples.length / 3) * 100, 100)}%` } as any}
                  />
                </Box>
              </Box>
            </Animated.View>

            {/* Recording Area */}
            <Animated.View entering={FadeInDown.duration(400).delay(200)}>
              <VStack space="md" alignItems="center" py="$4">
                <TouchableOpacity
                  onPress={isRecording ? handleStopRecording : handleStartRecording}
                  activeOpacity={0.8}
                >
                  <PulseMicButton
                    isListening={isRecording}
                    size={100}
                    color={command.color || '#FF6B6B'}
                    pulseColor={command.color || '#FF6B6B'}
                  />
                </TouchableOpacity>

                {isRecording ? (
                  <VStack space="xs" alignItems="center">
                    <Text size="2xl" fontWeight="$bold" color="$error600">
                      {formatTime(recordingTime)}
                    </Text>
                    <Text size="sm" color="$textLight500">
                      Tap to stop recording
                    </Text>
                  </VStack>
                ) : (
                  <VStack space="xs" alignItems="center">
                    <Text size="md" fontWeight="$bold" color="$textLight700" $dark-color="$textDark300">
                      Tap to Record
                    </Text>
                    <Text size="sm" color="$textLight500" textAlign="center" maxWidth={280}>
                      Record your child saying the command, or say it yourself as an example
                    </Text>
                  </VStack>
                )}
              </VStack>
            </Animated.View>

            <Divider />

            {/* Recorded Samples List */}
            <VStack space="sm" width="100%">
              <Heading size="sm" color="$textLight700" $dark-color="$textDark300">
                Recorded Samples ({samples.length})
              </Heading>

              {samples.length === 0 ? (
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
                  <FontAwesome name="microphone-slash" size={24} color="#94A3B8" />
                  <Text size="sm" color="$textLight500" mt="$2" textAlign="center">
                    No samples recorded yet.{'\n'}Tap the microphone to start!
                  </Text>
                </Box>
              ) : (
                samples.map((sample, index) => (
                  <Animated.View key={sample.sampleId} entering={FadeIn.duration(300).delay(index * 50)}>
                    <Box
                      bg="$backgroundLight0"
                      $dark-bg="$backgroundDark800"
                      borderRadius="$xl"
                      p="$3"
                      borderWidth={1}
                      borderColor="$borderLight200"
                      $dark-borderColor="$borderDark700"
                    >
                      <HStack space="sm" alignItems="center">
                        <Box
                          width={36}
                          height={36}
                          borderRadius="$full"
                          bg="#6C5CE720"
                          justifyContent="center"
                          alignItems="center"
                        >
                          <FontAwesome name="play" size={12} color="#6C5CE7" />
                        </Box>
                        <VStack flex={1}>
                          <Text size="sm" fontWeight="$bold" color="$textLight900" $dark-color="$textDark50">
                            Sample {samples.length - index}
                          </Text>
                          <Text size="xs" color="$textLight500">
                            {sample.durationMs ? formatTime(sample.durationMs) : 'Unknown duration'}
                            {' · '}
                            {sample.recordingSource === 'app' ? 'Recorded in app' : 'Uploaded'}
                          </Text>
                        </VStack>
                        <TouchableOpacity onPress={() => handleDeleteSample(sample.sampleId)}>
                          <FontAwesome name="trash-o" size={16} color="#E17055" />
                        </TouchableOpacity>
                      </HStack>
                    </Box>
                  </Animated.View>
                ))
              )}
            </VStack>

            {/* Tips */}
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
                  <FontAwesome name="lightbulb-o" size={14} color="#FFE66D" />
                  <Text size="sm" fontWeight="$bold" color="$textLight700" $dark-color="$textDark300">Tips</Text>
                </HStack>
                <Text size="xs" color="$textLight500" $dark-color="$textDark400">
                  • Record at least 3 samples for better accuracy
                </Text>
                <Text size="xs" color="$textLight500" $dark-color="$textDark400">
                  • Capture natural variations of how your child says it
                </Text>
                <Text size="xs" color="$textLight500" $dark-color="$textDark400">
                  • Record in the room where you'll use the app
                </Text>
              </VStack>
            </Box>
          </VStack>
        </Box>
      </ScrollView>
    </>
  );
}
