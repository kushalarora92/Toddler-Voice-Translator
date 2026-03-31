import { useState } from 'react';
import { ScrollView, Platform, Alert, TouchableOpacity } from 'react-native';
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
  Input,
  InputField,
  Divider,
} from '@gluestack-ui/themed';
import { useCommands } from '@/context/CommandsContext';
import { useScreenTracking, useAnalytics } from '@/hooks/useAnalytics';
import { useActionExecutor, showActionFeedback } from '@/hooks/useActionExecutor';
import { ActionType, ActionProvider, ActionConfig, Command } from '@my-app/types';

// ─── Constants ────────────────────────────────────────────────────────────────

const ACTION_TYPES: {
  value: ActionType;
  label: string;
  icon: React.ComponentProps<typeof FontAwesome>['name'];
  description: string;
  color: string;
  available: boolean;
}[] = [
  {
    value: 'play_audio',
    label: 'Play Sound',
    icon: 'music',
    description: 'Play a sound, song, or nursery rhyme',
    color: '#6C5CE7',
    available: true,
  },
  {
    value: 'smart_home',
    label: 'Smart Home',
    icon: 'lightbulb-o',
    description: 'Control a smart home device',
    color: '#00B894',
    available: false,
  },
  {
    value: 'alexa_routine',
    label: 'Alexa Routine',
    icon: 'amazon',
    description: 'Trigger an Alexa routine',
    color: '#FF9F43',
    available: false,
  },
  {
    value: 'custom',
    label: 'Custom / Webhook',
    icon: 'cog',
    description: 'Call a webhook URL or custom action',
    color: '#E17055',
    available: true,
  },
];

const ACTION_PROVIDERS: {
  value: ActionProvider;
  label: string;
  icon: React.ComponentProps<typeof FontAwesome>['name'];
}[] = [
  { value: 'local', label: 'Local (on device)', icon: 'mobile' },
  { value: 'alexa', label: 'Amazon Alexa', icon: 'amazon' },
  { value: 'app', label: 'App Action', icon: 'th-large' },
  { value: 'direct', label: 'Direct Control', icon: 'bolt' },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function ActionMappingScreen() {
  const { commandId } = useLocalSearchParams<{ commandId: string }>();
  const { commands, updateExistingCommand } = useCommands();
  const router = useRouter();
  const { trackEvent } = useAnalytics();
  const { executeAction, isExecuting, lastResult, stopAudio, resetStatus } =
    useActionExecutor();

  useScreenTracking('Action Mapping');

  const command = commands.find((c) => c.commandId === commandId);

  // ── State ─────────────────────────────────────────────────────────────────
  const [selectedType, setSelectedType] = useState<ActionType>(
    command?.actionConfig?.actionType || 'play_audio'
  );
  const [selectedProvider, setSelectedProvider] = useState<ActionProvider>(
    command?.actionConfig?.provider || 'local'
  );
  const [description, setDescription] = useState(
    command?.actionConfig?.description || ''
  );
  const [audioUrl, setAudioUrl] = useState(
    command?.actionConfig?.audioUrl || ''
  );
  const [deviceId, setDeviceId] = useState(
    command?.actionConfig?.deviceId || ''
  );
  const [deviceAction, setDeviceAction] = useState<'on' | 'off' | 'toggle'>(
    command?.actionConfig?.deviceAction || 'toggle'
  );
  const [alexaPhrase, setAlexaPhrase] = useState(
    command?.actionConfig?.alexaRoutinePhrase || ''
  );
  const [webhookUrl, setWebhookUrl] = useState(
    command?.actionConfig?.metadata?.webhookUrl || ''
  );
  const [saving, setSaving] = useState(false);
  const [testDone, setTestDone] = useState(false);

  // ── Build ActionConfig from current state ─────────────────────────────────
  const buildConfig = (): ActionConfig => {
    const config: ActionConfig = {
      actionType: selectedType,
      provider: selectedProvider,
      description: description || undefined,
    };
    switch (selectedType) {
      case 'play_audio':
        config.audioUrl = audioUrl || undefined;
        break;
      case 'smart_home':
        config.deviceId = deviceId || undefined;
        config.deviceAction = deviceAction;
        break;
      case 'alexa_routine':
        config.alexaRoutinePhrase = alexaPhrase || undefined;
        break;
      case 'custom':
        if (webhookUrl) {
          config.metadata = { webhookUrl };
        }
        break;
    }
    return config;
  };

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!commandId || !command) return;
    setSaving(true);
    try {
      const config = buildConfig();
      await updateExistingCommand({
        commandId,
        actionType: selectedType,
        actionConfig: config,
      });

      trackEvent('action_mapping_saved', {
        commandId,
        actionType: selectedType,
        provider: selectedProvider,
      });

      const msg = 'Action saved!';
      if (Platform.OS === 'web') alert(msg);
      else Alert.alert('Saved', msg);

      router.back();
    } catch (error: any) {
      const msg = error.message || 'Failed to save';
      if (Platform.OS === 'web') alert(msg);
      else Alert.alert('Error', msg);
    } finally {
      setSaving(false);
    }
  };

  // ── Test Action ───────────────────────────────────────────────────────────
  const handleTestAction = async () => {
    if (!command) return;
    resetStatus();
    setTestDone(false);

    // Build a temporary command object with current config
    const testCommand: Command = {
      ...command,
      actionType: selectedType,
      actionConfig: buildConfig(),
    };

    const result = await executeAction(testCommand);
    setTestDone(true);

    if (result.status === 'error') {
      showActionFeedback(result);
    }
  };

  // ── Not found ─────────────────────────────────────────────────────────────
  if (!command) {
    return (
      <>
        <Stack.Screen options={{ title: 'Action Mapping' }} />
        <Box flex={1} justifyContent="center" alignItems="center">
          <Text>Command not found</Text>
        </Box>
      </>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      <Stack.Screen
        options={{ title: `Action: ${command.label}`, headerBackTitle: 'Back' }}
      />
      <ScrollView style={{ flex: 1 }}>
        <Box p="$5" pb="$10">
          <VStack space="lg" maxWidth={500} mx="auto" width="100%">
            {/* Header */}
            <Animated.View entering={FadeInDown.duration(400)}>
              <VStack space="sm">
                <Heading
                  size="lg"
                  color="$textLight900"
                  $dark-color="$textDark50"
                >
                  Configure Action
                </Heading>
                <Text size="sm" color="$textLight500">
                  What happens when &quot;{command.label}&quot; is recognized?
                </Text>
              </VStack>
            </Animated.View>

            {/* ── Action Type Selection ─────────────────────────────────── */}
            <Animated.View entering={FadeInDown.duration(400).delay(100)}>
              <VStack space="sm">
                <Heading
                  size="sm"
                  color="$textLight700"
                  $dark-color="$textDark300"
                >
                  Action Type
                </Heading>
                {ACTION_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type.value}
                    onPress={() => setSelectedType(type.value)}
                    activeOpacity={0.7}
                  >
                    <Box
                      bg={
                        selectedType === type.value
                          ? ((type.color + '15') as any)
                          : '$backgroundLight0'
                      }
                      $dark-bg={
                        selectedType === type.value
                          ? ((type.color + '15') as any)
                          : '$backgroundDark800'
                      }
                      borderRadius="$xl"
                      p="$3"
                      borderWidth={2}
                      borderColor={
                        selectedType === type.value
                          ? (type.color as any)
                          : '$borderLight200'
                      }
                      $dark-borderColor={
                        selectedType === type.value
                          ? (type.color as any)
                          : '$borderDark700'
                      }
                    >
                      <HStack space="sm" alignItems="center">
                        <Box
                          width={40}
                          height={40}
                          borderRadius="$lg"
                          justifyContent="center"
                          alignItems="center"
                          style={{ backgroundColor: type.color + '20' }}
                        >
                          <FontAwesome
                            name={type.icon}
                            size={18}
                            color={type.color}
                          />
                        </Box>
                        <VStack flex={1}>
                          <HStack space="xs" alignItems="center">
                            <Text
                              size="sm"
                              fontWeight="$bold"
                              color="$textLight900"
                              $dark-color="$textDark50"
                            >
                              {type.label}
                            </Text>
                            {!type.available && (
                              <Box
                                bg="$warning100"
                                px="$1.5"
                                py="$0.5"
                                borderRadius="$sm"
                              >
                                <Text
                                  size="2xs"
                                  color="$warning700"
                                  fontWeight="$bold"
                                >
                                  COMING SOON
                                </Text>
                              </Box>
                            )}
                          </HStack>
                          <Text size="xs" color="$textLight500">
                            {type.description}
                          </Text>
                        </VStack>
                        {selectedType === type.value && (
                          <FontAwesome
                            name="check-circle"
                            size={20}
                            color={type.color}
                          />
                        )}
                      </HStack>
                    </Box>
                  </TouchableOpacity>
                ))}
              </VStack>
            </Animated.View>

            <Divider />

            {/* ── Type-Specific Configuration ──────────────────────────── */}
            <Animated.View entering={FadeInDown.duration(400).delay(200)}>
              <VStack space="md">
                <Heading
                  size="sm"
                  color="$textLight700"
                  $dark-color="$textDark300"
                >
                  Configuration
                </Heading>

                {/* Description (always shown) */}
                <VStack space="xs">
                  <Text size="xs" fontWeight="$bold" color="$textLight500">
                    Description
                  </Text>
                  <Input>
                    <InputField
                      placeholder="e.g., Play Old MacDonald song"
                      value={description}
                      onChangeText={setDescription}
                    />
                  </Input>
                </VStack>

                {/* ── play_audio fields ─────────────────────────────────── */}
                {selectedType === 'play_audio' && (
                  <Animated.View entering={FadeIn.duration(300)}>
                    <VStack space="sm">
                      <VStack space="xs">
                        <Text size="xs" fontWeight="$bold" color="$textLight500">
                          Audio URL (optional)
                        </Text>
                        <Text size="xs" color="$textLight400">
                          Leave empty to use a built-in sound based on the
                          command name
                        </Text>
                        <Input>
                          <InputField
                            placeholder="https://example.com/song.mp3"
                            value={audioUrl}
                            onChangeText={setAudioUrl}
                            autoCapitalize="none"
                            keyboardType="url"
                          />
                        </Input>
                      </VStack>

                      {/* Built-in audio hint */}
                      <Box
                        bg="#6C5CE710"
                        borderRadius="$lg"
                        p="$3"
                        borderWidth={1}
                        borderColor={'#6C5CE730' as any}
                      >
                        <HStack space="sm" alignItems="center">
                          <FontAwesome name="info-circle" size={14} color="#6C5CE7" />
                          <Text
                            size="xs"
                            color="$textLight600"
                            $dark-color="$textDark400"
                            flex={1}
                          >
                            If no URL is provided, the app will play a built-in
                            demo sound. You can link to any public .mp3 or .wav
                            URL.
                          </Text>
                        </HStack>
                      </Box>
                    </VStack>
                  </Animated.View>
                )}

                {/* ── smart_home fields ─────────────────────────────────── */}
                {selectedType === 'smart_home' && (
                  <Animated.View entering={FadeIn.duration(300)}>
                    <VStack space="sm">
                      <VStack space="xs">
                        <Text size="xs" fontWeight="$bold" color="$textLight500">
                          Device ID / Name
                        </Text>
                        <Input>
                          <InputField
                            placeholder="e.g., living-room-lamp"
                            value={deviceId}
                            onChangeText={setDeviceId}
                            autoCapitalize="none"
                          />
                        </Input>
                      </VStack>

                      <VStack space="xs">
                        <Text size="xs" fontWeight="$bold" color="$textLight500">
                          Device Action
                        </Text>
                        <HStack space="sm">
                          {(['on', 'off', 'toggle'] as const).map((action) => (
                            <TouchableOpacity
                              key={action}
                              onPress={() => setDeviceAction(action)}
                              activeOpacity={0.7}
                            >
                              <Box
                                bg={
                                  deviceAction === action
                                    ? '$success500'
                                    : '$backgroundLight100'
                                }
                                $dark-bg={
                                  deviceAction === action
                                    ? '$success600'
                                    : '$backgroundDark700'
                                }
                                borderRadius="$xl"
                                px="$4"
                                py="$2"
                              >
                                <Text
                                  size="xs"
                                  fontWeight="$bold"
                                  color={
                                    deviceAction === action
                                      ? '$white'
                                      : '$textLight600'
                                  }
                                  textTransform="uppercase"
                                >
                                  {action}
                                </Text>
                              </Box>
                            </TouchableOpacity>
                          ))}
                        </HStack>
                      </VStack>

                      <Box
                        bg="#00B89410"
                        borderRadius="$lg"
                        p="$3"
                        borderWidth={1}
                        borderColor={'#00B89430' as any}
                      >
                        <HStack space="sm" alignItems="center">
                          <FontAwesome name="info-circle" size={14} color="#00B894" />
                          <Text
                            size="xs"
                            color="$textLight600"
                            $dark-color="$textDark400"
                            flex={1}
                          >
                            Smart home integration is coming soon. You can
                            configure the device now and it will work once the
                            integration is live.
                          </Text>
                        </HStack>
                      </Box>
                    </VStack>
                  </Animated.View>
                )}

                {/* ── alexa_routine fields ──────────────────────────────── */}
                {selectedType === 'alexa_routine' && (
                  <Animated.View entering={FadeIn.duration(300)}>
                    <VStack space="sm">
                      <VStack space="xs">
                        <Text size="xs" fontWeight="$bold" color="$textLight500">
                          Alexa Routine Phrase
                        </Text>
                        <Input>
                          <InputField
                            placeholder="e.g., play nursery rhymes"
                            value={alexaPhrase}
                            onChangeText={setAlexaPhrase}
                          />
                        </Input>
                      </VStack>

                      <Box
                        bg="#FF9F4310"
                        borderRadius="$lg"
                        p="$3"
                        borderWidth={1}
                        borderColor={'#FF9F4330' as any}
                      >
                        <HStack space="sm" alignItems="center">
                          <FontAwesome name="info-circle" size={14} color="#FF9F43" />
                          <Text
                            size="xs"
                            color="$textLight600"
                            $dark-color="$textDark400"
                            flex={1}
                          >
                            Alexa integration is coming soon. Configure the
                            trigger phrase now — it will activate once connected.
                          </Text>
                        </HStack>
                      </Box>
                    </VStack>
                  </Animated.View>
                )}

                {/* ── custom fields ─────────────────────────────────────── */}
                {selectedType === 'custom' && (
                  <Animated.View entering={FadeIn.duration(300)}>
                    <VStack space="sm">
                      <VStack space="xs">
                        <Text size="xs" fontWeight="$bold" color="$textLight500">
                          Webhook URL
                        </Text>
                        <Text size="xs" color="$textLight400">
                          A POST request will be sent with the command details
                        </Text>
                        <Input>
                          <InputField
                            placeholder="https://your-server.com/api/webhook"
                            value={webhookUrl}
                            onChangeText={setWebhookUrl}
                            autoCapitalize="none"
                            keyboardType="url"
                          />
                        </Input>
                      </VStack>
                    </VStack>
                  </Animated.View>
                )}
              </VStack>
            </Animated.View>

            <Divider />

            {/* ── Provider Selection ───────────────────────────────────── */}
            <Animated.View entering={FadeInDown.duration(400).delay(300)}>
              <VStack space="sm">
                <Heading
                  size="sm"
                  color="$textLight700"
                  $dark-color="$textDark300"
                >
                  Provider
                </Heading>
                <HStack space="sm" flexWrap="wrap">
                  {ACTION_PROVIDERS.map((provider) => (
                    <TouchableOpacity
                      key={provider.value}
                      onPress={() => setSelectedProvider(provider.value)}
                      activeOpacity={0.7}
                    >
                      <Box
                        bg={
                          selectedProvider === provider.value
                            ? '$primary500'
                            : '$backgroundLight100'
                        }
                        $dark-bg={
                          selectedProvider === provider.value
                            ? '$primary600'
                            : '$backgroundDark700'
                        }
                        borderRadius="$xl"
                        px="$3"
                        py="$2"
                        mb="$2"
                      >
                        <HStack space="xs" alignItems="center">
                          <FontAwesome
                            name={provider.icon}
                            size={12}
                            color={
                              selectedProvider === provider.value
                                ? '#fff'
                                : '#94A3B8'
                            }
                          />
                          <Text
                            size="xs"
                            fontWeight="$bold"
                            color={
                              selectedProvider === provider.value
                                ? '$white'
                                : '$textLight600'
                            }
                            $dark-color={
                              selectedProvider === provider.value
                                ? '$white'
                                : '$textDark400'
                            }
                          >
                            {provider.label}
                          </Text>
                        </HStack>
                      </Box>
                    </TouchableOpacity>
                  ))}
                </HStack>
              </VStack>
            </Animated.View>

            <Divider />

            {/* ── Preview ──────────────────────────────────────────────── */}
            <Animated.View entering={FadeInDown.duration(400).delay(400)}>
              <Box
                bg="$backgroundLight50"
                $dark-bg="$backgroundDark900"
                borderRadius="$xl"
                p="$4"
                borderWidth={1}
                borderColor="$borderLight100"
                $dark-borderColor="$borderDark800"
              >
                <VStack space="xs">
                  <Text
                    size="xs"
                    fontWeight="$bold"
                    color="$textLight500"
                    textTransform="uppercase"
                  >
                    Preview
                  </Text>
                  <Text
                    size="sm"
                    color="$textLight700"
                    $dark-color="$textDark300"
                  >
                    When &quot;{command.label}&quot; is recognized:{'\n'}
                    <Text fontWeight="$bold">
                      {ACTION_TYPES.find((t) => t.value === selectedType)?.label}
                    </Text>
                    {' via '}
                    <Text fontWeight="$bold">
                      {
                        ACTION_PROVIDERS.find(
                          (p) => p.value === selectedProvider
                        )?.label
                      }
                    </Text>
                    {description ? `\n${description}` : ''}
                  </Text>
                </VStack>
              </Box>
            </Animated.View>

            {/* ── Test Result Feedback ──────────────────────────────────── */}
            {testDone && lastResult && (
              <Animated.View entering={FadeIn.duration(300)}>
                <Box
                  bg={
                    lastResult.status === 'success'
                      ? '#00B89415'
                      : '#E1705515'
                  }
                  borderRadius="$xl"
                  p="$4"
                  borderWidth={1}
                  borderColor={
                    (lastResult.status === 'success'
                      ? '#00B89440'
                      : '#E1705540') as any
                  }
                >
                  <HStack space="sm" alignItems="center">
                    <FontAwesome
                      name={
                        lastResult.status === 'success'
                          ? 'check-circle'
                          : 'exclamation-circle'
                      }
                      size={18}
                      color={
                        lastResult.status === 'success' ? '#00B894' : '#E17055'
                      }
                    />
                    <VStack flex={1}>
                      <Text
                        size="sm"
                        fontWeight="$bold"
                        color={
                          (lastResult.status === 'success'
                            ? '#00B894'
                            : '#E17055') as any
                        }
                      >
                        {lastResult.status === 'success'
                          ? 'Action Executed!'
                          : 'Action Failed'}
                      </Text>
                      <Text size="xs" color="$textLight600" $dark-color="$textDark400">
                        {lastResult.message}
                      </Text>
                      {lastResult.duration != null && (
                        <Text size="xs" color="$textLight400">
                          {lastResult.duration}ms
                        </Text>
                      )}
                    </VStack>
                    {lastResult.actionType === 'play_audio' &&
                      lastResult.status === 'success' && (
                        <TouchableOpacity onPress={stopAudio}>
                          <Box
                            bg="$error100"
                            p="$2"
                            borderRadius="$full"
                          >
                            <FontAwesome name="stop" size={14} color="#E17055" />
                          </Box>
                        </TouchableOpacity>
                      )}
                  </HStack>
                </Box>
              </Animated.View>
            )}

            {/* ── Buttons ──────────────────────────────────────────────── */}
            <VStack space="sm">
              {/* Test Action */}
              <Button
                size="lg"
                variant="outline"
                borderRadius="$xl"
                borderColor="$primary300"
                onPress={handleTestAction}
                isDisabled={isExecuting}
              >
                <HStack space="sm" alignItems="center">
                  <FontAwesome
                    name={isExecuting ? 'spinner' : 'play-circle'}
                    size={16}
                    color="#6C5CE7"
                  />
                  <ButtonText color="$primary600" fontWeight="$bold">
                    {isExecuting ? 'Executing...' : 'Test Action'}
                  </ButtonText>
                </HStack>
              </Button>

              {/* Save */}
              <Button
                size="lg"
                bg="$primary500"
                $dark-bg="$primary600"
                borderRadius="$xl"
                onPress={handleSave}
                isDisabled={saving}
              >
                <HStack space="sm" alignItems="center">
                  <FontAwesome name="check" size={14} color="#FFFFFF" />
                  <ButtonText fontWeight="$bold">
                    {saving ? 'Saving...' : 'Save Action'}
                  </ButtonText>
                </HStack>
              </Button>
            </VStack>
          </VStack>
        </Box>
      </ScrollView>
    </>
  );
}
