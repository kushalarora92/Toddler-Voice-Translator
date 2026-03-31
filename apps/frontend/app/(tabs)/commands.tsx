import { useEffect, useCallback } from 'react';
import { ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import {
  Box,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  ButtonText,
  Switch,
} from '@gluestack-ui/themed';
import { useCommands } from '@/context/CommandsContext';
import { useScreenTracking } from '@/hooks/useAnalytics';
import { CommandCard } from '@/components/CommandCard';
import { EmptyState } from '@/components/EmptyState';
import { COMMAND_TEMPLATES } from '@my-app/types';

export default function CommandsScreen() {
  const { commands, loading, refreshCommands, toggleCommand } = useCommands();
  const router = useRouter();

  useScreenTracking('Commands');

  useEffect(() => {
    refreshCommands();
  }, []);

  const enabledCount = commands.filter(c => c.enabled).length;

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
            <HStack justifyContent="space-between" alignItems="center">
              <VStack>
                <Heading size="xl" color="$textLight900" $dark-color="$textDark50">
                  Commands
                </Heading>
                <Text size="sm" color="$textLight500" $dark-color="$textDark400">
                  {commands.length} total · {enabledCount} active
                </Text>
              </VStack>
              <Button
                size="md"
                action="primary"
                borderRadius="$full"
                onPress={() => router.push('/add-command' as any)}
              >
                <HStack space="xs" alignItems="center">
                  <FontAwesome name="plus" size={14} color="#FFFFFF" />
                  <ButtonText>Add</ButtonText>
                </HStack>
              </Button>
            </HStack>
          </Animated.View>

          {/* Command List */}
          {commands.length === 0 ? (
            <Animated.View entering={FadeInDown.duration(400).delay(200)}>
              <EmptyState
                icon="microphone"
                title="No Commands Yet"
                description="Start by creating voice commands that your child can use. We have popular templates ready!"
                actionLabel="Create First Command"
                onAction={() => router.push('/add-command' as any)}
                iconColor="#4ECDC4"
              />

              {/* Template Suggestions */}
              <VStack space="sm" mt="$6">
                <Heading size="sm" color="$textLight700" $dark-color="$textDark300">
                  Popular Templates
                </Heading>
                {COMMAND_TEMPLATES.slice(0, 4).map((template, index) => (
                  <Animated.View
                    key={template.normalizedIntentKey}
                    entering={FadeInRight.duration(300).delay(300 + index * 100)}
                  >
                    <TouchableOpacity
                      onPress={() => router.push(`/add-command?template=${template.normalizedIntentKey}` as any)}
                      activeOpacity={0.8}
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
                        <HStack space="md" alignItems="center">
                          <Box
                            width={40}
                            height={40}
                            borderRadius="$lg"
                            justifyContent="center"
                            alignItems="center"
                            style={{ backgroundColor: template.color + '20' }}
                          >
                            <FontAwesome
                              name={template.iconName as any}
                              size={18}
                              color={template.color}
                            />
                          </Box>
                          <VStack flex={1}>
                            <Text size="sm" fontWeight="$bold" color="$textLight900" $dark-color="$textDark50">
                              {template.label}
                            </Text>
                            <Text size="xs" color="$textLight500" numberOfLines={1}>
                              {template.description}
                            </Text>
                          </VStack>
                          <FontAwesome name="plus-circle" size={20} color="#4ECDC4" />
                        </HStack>
                      </Box>
                    </TouchableOpacity>
                  </Animated.View>
                ))}
              </VStack>
            </Animated.View>
          ) : (
            <VStack space="sm">
              {commands.map((cmd, index) => (
                <Animated.View
                  key={cmd.commandId}
                  entering={FadeInDown.duration(300).delay(100 + index * 60)}
                >
                  <CommandCard
                    label={cmd.label}
                    description={cmd.samplePhraseDescription}
                    sampleCount={cmd.sampleCount}
                    enabled={cmd.enabled}
                    iconName={cmd.iconName}
                    color={cmd.color}
                    onPress={() => router.push(`/command-detail?id=${cmd.commandId}` as any)}
                  />
                </Animated.View>
              ))}
            </VStack>
          )}
        </VStack>
      </Box>
    </ScrollView>
  );
}
