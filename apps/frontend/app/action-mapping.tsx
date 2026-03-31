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
import { ActionType, ActionProvider, ActionConfig } from '@my-app/types';

const ACTION_TYPES: { value: ActionType; label: string; icon: React.ComponentProps<typeof FontAwesome>['name']; description: string; color: string }[] = [
  { value: 'play_audio', label: 'Play Sound', icon: 'music', description: 'Play a sound or song on the device', color: '#6C5CE7' },
  { value: 'smart_home', label: 'Smart Home', icon: 'lightbulb-o', description: 'Control a smart home device', color: '#00B894' },
  { value: 'alexa_routine', label: 'Alexa Routine', icon: 'amazon', description: 'Trigger an Alexa routine', color: '#FF9F43' },
  { value: 'custom', label: 'Custom', icon: 'cog', description: 'Custom action or webhook', color: '#E17055' },
];

const ACTION_PROVIDERS: { value: ActionProvider; label: string; icon: React.ComponentProps<typeof FontAwesome>['name'] }[] = [
  { value: 'local', label: 'Local (on device)', icon: 'mobile' },
  { value: 'alexa', label: 'Amazon Alexa', icon: 'amazon' },
  { value: 'app', label: 'App Action', icon: 'th-large' },
  { value: 'direct', label: 'Direct Control', icon: 'bolt' },
];

export default function ActionMappingScreen() {
  const { commandId } = useLocalSearchParams<{ commandId: string }>();
  const { commands, updateExistingCommand } = useCommands();
  const router = useRouter();
  const { trackEvent } = useAnalytics();

  const command = commands.find(c => c.commandId === commandId);

  const [selectedType, setSelectedType] = useState<ActionType>(
    command?.actionConfig?.actionType || 'play_audio'
  );
  const [selectedProvider, setSelectedProvider] = useState<ActionProvider>(
    command?.actionConfig?.provider || 'local'
  );
  const [actionTarget, setActionTarget] = useState(
    command?.actionConfig?.description || ''
  );
  const [saving, setSaving] = useState(false);

  useScreenTracking('Action Mapping');

  const handleSave = async () => {
    if (!commandId || !command) return;

    setSaving(true);
    try {
      await updateExistingCommand({
        commandId,
        actionConfig: {
          actionType: selectedType,
          provider: selectedProvider,
          description: actionTarget || undefined,
        },
      });

      trackEvent('action_mapping_saved', {
        commandId,
        actionType: selectedType,
        provider: selectedProvider,
      });

      const msg = 'Action mapping saved!';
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

  return (
    <>
      <Stack.Screen
        options={{
          title: `Action: ${command.label}`,
          headerBackTitle: 'Back',
        }}
      />
      <ScrollView style={{ flex: 1 }}>
        <Box p="$5" pb="$10">
          <VStack space="lg" maxWidth={500} mx="auto" width="100%">
            {/* Header */}
            <Animated.View entering={FadeInDown.duration(400)}>
              <VStack space="sm">
                <Heading size="lg" color="$textLight900" $dark-color="$textDark50">
                  Map Action
                </Heading>
                <Text size="sm" color="$textLight500">
                  Choose what happens when "{command.label}" is recognized
                </Text>
              </VStack>
            </Animated.View>

            {/* Action Type Selection */}
            <Animated.View entering={FadeInDown.duration(400).delay(100)}>
              <VStack space="sm">
                <Heading size="sm" color="$textLight700" $dark-color="$textDark300">
                  Action Type
                </Heading>
                {ACTION_TYPES.map((type, idx) => (
                  <TouchableOpacity
                    key={type.value}
                    onPress={() => setSelectedType(type.value)}
                    activeOpacity={0.7}
                  >
                    <Box
                      bg={selectedType === type.value ? (type.color + '15') as any : '$backgroundLight0'}
                      $dark-bg={selectedType === type.value ? (type.color + '15') as any : '$backgroundDark800'}
                      borderRadius="$xl"
                      p="$3"
                      borderWidth={2}
                      borderColor={selectedType === type.value ? type.color as any : '$borderLight200'}
                      $dark-borderColor={selectedType === type.value ? type.color as any : '$borderDark700'}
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
                          <FontAwesome name={type.icon} size={18} color={type.color} />
                        </Box>
                        <VStack flex={1}>
                          <Text size="sm" fontWeight="$bold" color="$textLight900" $dark-color="$textDark50">
                            {type.label}
                          </Text>
                          <Text size="xs" color="$textLight500">
                            {type.description}
                          </Text>
                        </VStack>
                        {selectedType === type.value && (
                          <FontAwesome name="check-circle" size={20} color={type.color} />
                        )}
                      </HStack>
                    </Box>
                  </TouchableOpacity>
                ))}
              </VStack>
            </Animated.View>

            <Divider />

            {/* Provider Selection */}
            <Animated.View entering={FadeInDown.duration(400).delay(200)}>
              <VStack space="sm">
                <Heading size="sm" color="$textLight700" $dark-color="$textDark300">
                  Provider
                </Heading>
                <HStack space="sm" flexWrap="wrap">
                  {ACTION_PROVIDERS.map(provider => (
                    <TouchableOpacity
                      key={provider.value}
                      onPress={() => setSelectedProvider(provider.value)}
                      activeOpacity={0.7}
                    >
                      <Box
                        bg={selectedProvider === provider.value ? '$primary500' : '$backgroundLight100'}
                        $dark-bg={selectedProvider === provider.value ? '$primary600' : '$backgroundDark700'}
                        borderRadius="$xl"
                        px="$3"
                        py="$2"
                        mb="$2"
                      >
                        <HStack space="xs" alignItems="center">
                          <FontAwesome
                            name={provider.icon}
                            size={12}
                            color={selectedProvider === provider.value ? '#fff' : '#94A3B8'}
                          />
                          <Text
                            size="xs"
                            fontWeight="$bold"
                            color={selectedProvider === provider.value ? '$white' : '$textLight600'}
                            $dark-color={selectedProvider === provider.value ? '$white' : '$textDark400'}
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

            {/* Action Target */}
            <Animated.View entering={FadeInDown.duration(400).delay(300)}>
              <VStack space="sm">
                <Heading size="sm" color="$textLight700" $dark-color="$textDark300">
                  Action Target (optional)
                </Heading>
                <Text size="xs" color="$textLight500" mb="$1">
                  {selectedType === 'play_audio' && 'Enter a URL or filename for the audio to play'}
                  {selectedType === 'smart_home' && 'Enter the device name or ID to control'}
                  {selectedType === 'alexa_routine' && 'Enter the Alexa routine name'}
                  {selectedType === 'custom' && 'Enter a webhook URL or custom action identifier'}
                </Text>
                <Input>
                  <InputField
                    placeholder="e.g., lamp-living-room or https://..."
                    value={actionTarget}
                    onChangeText={setActionTarget}
                    autoCapitalize="none"
                  />
                </Input>
              </VStack>
            </Animated.View>

            {/* Preview */}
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
                  <Text size="xs" fontWeight="$bold" color="$textLight500" textTransform="uppercase">
                    Preview
                  </Text>
                  <Text size="sm" color="$textLight700" $dark-color="$textDark300">
                    When "{command.label}" is recognized:{'\n'}
                    <Text fontWeight="$bold">
                      {ACTION_TYPES.find(t => t.value === selectedType)?.label}
                    </Text>
                    {' via '}
                    <Text fontWeight="$bold">
                      {ACTION_PROVIDERS.find(p => p.value === selectedProvider)?.label}
                    </Text>
                    {actionTarget ? ` → ${actionTarget}` : ''}
                  </Text>
                </VStack>
              </Box>
            </Animated.View>

            {/* Save Button */}
            <Button
              size="lg"
              bg="$primary500"
              $dark-bg="$primary600"
              borderRadius="$xl"
              onPress={handleSave}
              isDisabled={saving}
            >
              <ButtonText fontWeight="$bold">
                {saving ? 'Saving...' : 'Save Action'}
              </ButtonText>
            </Button>
          </VStack>
        </Box>
      </ScrollView>
    </>
  );
}
