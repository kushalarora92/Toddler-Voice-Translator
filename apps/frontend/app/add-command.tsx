import { useState, useEffect } from 'react';
import { ScrollView, Alert, Platform, TouchableOpacity } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter, useLocalSearchParams, Stack } from 'expo-router';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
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
  FormControl,
  FormControlLabel,
  FormControlLabelText,
  Textarea,
  TextareaInput,
} from '@gluestack-ui/themed';
import { useCommands } from '@/context/CommandsContext';
import { useScreenTracking, useAnalytics } from '@/hooks/useAnalytics';
import {
  COMMAND_TEMPLATES,
  COMMAND_COLORS,
  COMMAND_ICONS,
  CommandTemplate,
  ActionType,
  FallbackBehavior,
} from '@my-app/types';

export default function AddCommandScreen() {
  const { template: templateKey, edit: editId } = useLocalSearchParams<{
    template?: string;
    edit?: string;
  }>();
  const { commands, createNewCommand, updateExistingCommand } = useCommands();
  const router = useRouter();
  const { trackEvent } = useAnalytics();
  const [loading, setLoading] = useState(false);

  useScreenTracking(editId ? 'Edit Command' : 'Add Command');

  // Find existing command if editing
  const existingCommand = editId ? commands.find(c => c.commandId === editId) : null;

  // Find template if creating from template
  const templateData = templateKey
    ? COMMAND_TEMPLATES.find(t => t.normalizedIntentKey === templateKey)
    : null;

  // Form state
  const [label, setLabel] = useState('');
  const [description, setDescription] = useState('');
  const [samplePhraseDescription, setSamplePhraseDescription] = useState('');
  const [selectedColor, setSelectedColor] = useState(COMMAND_COLORS[0]);
  const [selectedIcon, setSelectedIcon] = useState('star');
  const [fallbackBehavior, setFallbackBehavior] = useState<FallbackBehavior>('parent_confirm');

  // Initialize from template or existing command
  useEffect(() => {
    if (existingCommand) {
      setLabel(existingCommand.label);
      setDescription(existingCommand.description || '');
      setSamplePhraseDescription(existingCommand.samplePhraseDescription || '');
      setSelectedColor(existingCommand.color || COMMAND_COLORS[0]);
      setSelectedIcon(existingCommand.iconName || 'star');
      setFallbackBehavior(existingCommand.fallbackBehavior || 'parent_confirm');
    } else if (templateData) {
      setLabel(templateData.label);
      setDescription(templateData.description);
      setSamplePhraseDescription(templateData.samplePhraseDescription);
      setSelectedColor(templateData.color);
      setSelectedIcon(templateData.iconName);
    }
  }, [editId, templateKey]);

  const handleSave = async () => {
    if (!label.trim()) {
      const msg = 'Please enter a command name';
      if (Platform.OS === 'web') alert(msg);
      else Alert.alert('Required', msg);
      return;
    }

    setLoading(true);
    try {
      if (existingCommand) {
        await updateExistingCommand({
          commandId: existingCommand.commandId,
          label: label.trim(),
          description: description.trim(),
          samplePhraseDescription: samplePhraseDescription.trim(),
          color: selectedColor,
          iconName: selectedIcon,
          fallbackBehavior,
        });
        trackEvent('command_updated', { commandId: existingCommand.commandId });
      } else {
        const normalizedKey = label.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
        const actionConfig = templateData?.defaultActionConfig || {
          actionType: 'play_audio' as ActionType,
          provider: 'local' as const,
          description: label.trim(),
        };

        await createNewCommand({
          label: label.trim(),
          description: description.trim(),
          normalizedIntentKey: normalizedKey,
          samplePhraseDescription: samplePhraseDescription.trim(),
          actionType: templateData?.actionType || 'play_audio',
          actionConfig,
          fallbackBehavior,
          iconName: selectedIcon,
          color: selectedColor,
        });
        trackEvent('command_created', { label: label.trim() });
      }

      router.back();
    } catch (error: any) {
      const msg = error.message || 'Failed to save command';
      if (Platform.OS === 'web') alert(msg);
      else Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: editId ? 'Edit Command' : 'New Command',
          headerBackTitle: 'Back',
        }}
      />
      <ScrollView style={{ flex: 1 }}>
        <Box p="$5" pb="$10">
          <VStack space="lg">
            {/* Preview Card */}
            <Animated.View entering={FadeInDown.duration(400)}>
              <Box
                bg="$backgroundLight0"
                $dark-bg="$backgroundDark800"
                borderRadius="$2xl"
                p="$5"
                alignItems="center"
                borderWidth={1}
                borderColor="$borderLight200"
                $dark-borderColor="$borderDark700"
              >
                <Box
                  width={64}
                  height={64}
                  borderRadius="$xl"
                  justifyContent="center"
                  alignItems="center"
                  mb="$2"
                  style={{ backgroundColor: selectedColor + '20' }}
                >
                  <FontAwesome name={selectedIcon as any} size={28} color={selectedColor} />
                </Box>
                <Text size="lg" fontWeight="$bold" color="$textLight900" $dark-color="$textDark50">
                  {label || 'Command Name'}
                </Text>
              </Box>
            </Animated.View>

            {/* Name */}
            <Animated.View entering={FadeInDown.duration(400).delay(100)}>
              <FormControl isRequired>
                <FormControlLabel>
                  <FormControlLabelText>Command Name</FormControlLabelText>
                </FormControlLabel>
                <Input borderRadius="$xl">
                  <InputField
                    placeholder='e.g., "Play Wheels on the Bus"'
                    value={label}
                    onChangeText={setLabel}
                    editable={!loading}
                  />
                </Input>
              </FormControl>
            </Animated.View>

            {/* Description */}
            <Animated.View entering={FadeInDown.duration(400).delay(150)}>
              <FormControl>
                <FormControlLabel>
                  <FormControlLabelText>Description (optional)</FormControlLabelText>
                </FormControlLabel>
                <Textarea borderRadius="$xl">
                  <TextareaInput
                    placeholder="What does this command do?"
                    value={description}
                    onChangeText={setDescription}
                    editable={!loading}
                  />
                </Textarea>
              </FormControl>
            </Animated.View>

            {/* Sample Phrases */}
            <Animated.View entering={FadeInDown.duration(400).delay(200)}>
              <FormControl>
                <FormControlLabel>
                  <FormControlLabelText>What your child might say</FormControlLabelText>
                </FormControlLabel>
                <Textarea borderRadius="$xl">
                  <TextareaInput
                    placeholder='"bus song", "wheels", "play bus"'
                    value={samplePhraseDescription}
                    onChangeText={setSamplePhraseDescription}
                    editable={!loading}
                  />
                </Textarea>
                <Text size="xs" color="$textLight400" mt="$1">
                  This helps you remember what sounds to listen for
                </Text>
              </FormControl>
            </Animated.View>

            {/* Color Picker */}
            <Animated.View entering={FadeInDown.duration(400).delay(250)}>
              <VStack space="sm">
                <Text size="sm" fontWeight="$bold" color="$textLight700" $dark-color="$textDark300">
                  Color
                </Text>
                <HStack space="sm" flexWrap="wrap">
                  {COMMAND_COLORS.map((color) => (
                    <TouchableOpacity
                      key={color}
                      onPress={() => setSelectedColor(color)}
                    >
                      <Box
                        width={40}
                        height={40}
                        borderRadius="$full"
                        style={{ backgroundColor: color }}
                        justifyContent="center"
                        alignItems="center"
                        borderWidth={selectedColor === color ? 3 : 0}
                        borderColor="$textLight900"
                        $dark-borderColor="$textDark50"
                        mb="$2"
                      >
                        {selectedColor === color && (
                          <FontAwesome name="check" size={16} color="#FFFFFF" />
                        )}
                      </Box>
                    </TouchableOpacity>
                  ))}
                </HStack>
              </VStack>
            </Animated.View>

            {/* Icon Picker */}
            <Animated.View entering={FadeInDown.duration(400).delay(300)}>
              <VStack space="sm">
                <Text size="sm" fontWeight="$bold" color="$textLight700" $dark-color="$textDark300">
                  Icon
                </Text>
                <HStack space="sm" flexWrap="wrap">
                  {COMMAND_ICONS.map((icon) => (
                    <TouchableOpacity
                      key={icon.name}
                      onPress={() => setSelectedIcon(icon.name)}
                    >
                      <Box
                        width={48}
                        height={48}
                        borderRadius="$xl"
                        justifyContent="center"
                        alignItems="center"
                        bg={selectedIcon === icon.name ? selectedColor + '20' : '$backgroundLight100'}
                        $dark-bg={selectedIcon === icon.name ? selectedColor + '20' : '$backgroundDark700'}
                        borderWidth={selectedIcon === icon.name ? 2 : 0}
                        borderColor={selectedColor}
                        mb="$2"
                      >
                        <FontAwesome
                          name={icon.name as any}
                          size={20}
                          color={selectedIcon === icon.name ? selectedColor : '#94A3B8'}
                        />
                      </Box>
                    </TouchableOpacity>
                  ))}
                </HStack>
              </VStack>
            </Animated.View>

            {/* Fallback Behavior */}
            <Animated.View entering={FadeInDown.duration(400).delay(350)}>
              <VStack space="sm">
                <Text size="sm" fontWeight="$bold" color="$textLight700" $dark-color="$textDark300">
                  When confidence is low...
                </Text>
                {([
                  { value: 'parent_confirm', label: 'Ask parent to confirm', icon: 'question-circle' },
                  { value: 'no_op', label: 'Do nothing (safe default)', icon: 'ban' },
                  { value: 'play_fallback_sound', label: 'Play a friendly sound', icon: 'volume-up' },
                ] as const).map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    onPress={() => setFallbackBehavior(option.value)}
                  >
                    <Box
                      bg={fallbackBehavior === option.value ? selectedColor + '10' : '$backgroundLight0'}
                      $dark-bg={fallbackBehavior === option.value ? selectedColor + '10' : '$backgroundDark800'}
                      borderRadius="$xl"
                      p="$3"
                      borderWidth={fallbackBehavior === option.value ? 2 : 1}
                      borderColor={fallbackBehavior === option.value ? selectedColor : '$borderLight200'}
                      $dark-borderColor={fallbackBehavior === option.value ? selectedColor : '$borderDark700'}
                    >
                      <HStack space="sm" alignItems="center">
                        <FontAwesome
                          name={option.icon as any}
                          size={16}
                          color={fallbackBehavior === option.value ? selectedColor : '#94A3B8'}
                        />
                        <Text
                          size="sm"
                          color={fallbackBehavior === option.value ? '$textLight900' : '$textLight600'}
                          $dark-color={fallbackBehavior === option.value ? '$textDark50' : '$textDark400'}
                          fontWeight={fallbackBehavior === option.value ? '$bold' : '$normal'}
                        >
                          {option.label}
                        </Text>
                      </HStack>
                    </Box>
                  </TouchableOpacity>
                ))}
              </VStack>
            </Animated.View>

            {/* Save Button */}
            <Animated.View entering={FadeInDown.duration(400).delay(400)}>
              <Button
                size="lg"
                action="primary"
                borderRadius="$xl"
                onPress={handleSave}
                isDisabled={loading || !label.trim()}
              >
                <ButtonText>
                  {loading ? 'Saving...' : editId ? 'Save Changes' : 'Create Command'}
                </ButtonText>
              </Button>
            </Animated.View>

            {/* Quick Templates (only when creating new) */}
            {!editId && !templateKey && (
              <Animated.View entering={FadeInDown.duration(400).delay(500)}>
                <VStack space="sm">
                  <Text size="sm" fontWeight="$bold" color="$textLight500">
                    Or start from a template:
                  </Text>
                  {COMMAND_TEMPLATES.map((tmpl, index) => (
                    <TouchableOpacity
                      key={tmpl.normalizedIntentKey}
                      onPress={() => {
                        setLabel(tmpl.label);
                        setDescription(tmpl.description);
                        setSamplePhraseDescription(tmpl.samplePhraseDescription);
                        setSelectedColor(tmpl.color);
                        setSelectedIcon(tmpl.iconName);
                      }}
                    >
                      <HStack
                        space="sm"
                        alignItems="center"
                        py="$2"
                        px="$3"
                        bg="$backgroundLight50"
                        $dark-bg="$backgroundDark900"
                        borderRadius="$lg"
                      >
                        <FontAwesome name={tmpl.iconName as any} size={14} color={tmpl.color} />
                        <Text size="sm" color="$textLight700" $dark-color="$textDark300" flex={1}>
                          {tmpl.label}
                        </Text>
                        <FontAwesome name="arrow-right" size={10} color="#CBD5E1" />
                      </HStack>
                    </TouchableOpacity>
                  ))}
                </VStack>
              </Animated.View>
            )}
          </VStack>
        </Box>
      </ScrollView>
    </>
  );
}
