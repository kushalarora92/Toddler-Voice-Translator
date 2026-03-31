import { useState } from 'react';
import { ScrollView, Platform, Alert } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter, Stack } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  Box,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  ButtonText,
} from '@gluestack-ui/themed';
import { useScreenTracking, useAnalytics } from '@/hooks/useAnalytics';

export default function PermissionsScreen() {
  const router = useRouter();
  const { trackEvent } = useAnalytics();
  const [micGranted, setMicGranted] = useState(false);
  const [requesting, setRequesting] = useState(false);

  useScreenTracking('Permissions');

  const handleRequestMicrophone = async () => {
    setRequesting(true);

    // In production, use expo-av or expo-permissions to request
    // For now, simulate the permission request
    try {
      // Simulated permission grant
      await new Promise(resolve => setTimeout(resolve, 1000));
      setMicGranted(true);
      trackEvent('microphone_permission_granted');

      const msg = 'Microphone access granted! You can now record voice samples.';
      if (Platform.OS === 'web') alert(msg);
      else Alert.alert('Permission Granted', msg);
    } catch (error) {
      trackEvent('microphone_permission_denied');
      const msg = 'Microphone access is required for voice recognition. Please enable it in Settings.';
      if (Platform.OS === 'web') alert(msg);
      else Alert.alert('Permission Needed', msg);
    } finally {
      setRequesting(false);
    }
  };

  const handleContinue = () => {
    trackEvent('permissions_continue', { mic_granted: micGranted });
    router.back();
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Permissions',
          headerBackTitle: 'Back',
        }}
      />
      <ScrollView style={{ flex: 1 }}>
        <Box p="$6" pb="$10">
          <VStack space="xl" maxWidth={400} mx="auto" width="100%">
            {/* Header */}
            <Animated.View entering={FadeInDown.duration(400)}>
              <VStack space="md" alignItems="center">
                <Box
                  width={80}
                  height={80}
                  borderRadius={40}
                  bg="#6C5CE720"
                  justifyContent="center"
                  alignItems="center"
                >
                  <FontAwesome name="microphone" size={32} color="#6C5CE7" />
                </Box>
                <Heading size="xl" textAlign="center" color="$textLight900" $dark-color="$textDark50">
                  Microphone Access
                </Heading>
                <Text size="md" color="$textLight500" textAlign="center" lineHeight="$lg">
                  The Toddler Voice Translator needs microphone access to listen to and recognize your child's voice commands.
                </Text>
              </VStack>
            </Animated.View>

            {/* Why we need it */}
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
                <VStack space="md">
                  <Heading size="sm" color="$textLight700" $dark-color="$textDark300">
                    Why do we need this?
                  </Heading>

                  {[
                    { icon: 'music' as const, text: 'Record voice samples of your child\'s pronunciation' },
                    { icon: 'headphones' as const, text: 'Listen for commands in real-time' },
                    { icon: 'bar-chart' as const, text: 'Match voice patterns to trained commands' },
                  ].map((item, idx) => (
                    <HStack key={idx} space="sm" alignItems="center">
                      <Box
                        width={32}
                        height={32}
                        borderRadius="$full"
                        bg="#4ECDC420"
                        justifyContent="center"
                        alignItems="center"
                      >
                        <FontAwesome name={item.icon} size={14} color="#4ECDC4" />
                      </Box>
                      <Text size="sm" flex={1} color="$textLight600" $dark-color="$textDark400">
                        {item.text}
                      </Text>
                    </HStack>
                  ))}
                </VStack>
              </Box>
            </Animated.View>

            {/* Privacy Promise */}
            <Animated.View entering={FadeInDown.duration(400).delay(200)}>
              <Box
                bg="#00B89410"
                borderRadius="$xl"
                p="$4"
                borderWidth={1}
                borderColor="#00B89430"
              >
                <HStack space="sm" alignItems="flex-start">
                  <FontAwesome name="shield" size={16} color="#00B894" style={{ marginTop: 2 }} />
                  <VStack space="xs" flex={1}>
                    <Text size="sm" fontWeight="$bold" color="#00B894">
                      Privacy Promise
                    </Text>
                    <Text size="xs" color="$textLight600" $dark-color="$textDark400" lineHeight="$md">
                      Audio is processed locally on your device by default. Nothing is uploaded to any server unless you explicitly opt in. You can delete all recordings at any time.
                    </Text>
                  </VStack>
                </HStack>
              </Box>
            </Animated.View>

            {/* Permission Button */}
            <Animated.View entering={FadeInDown.duration(400).delay(300)}>
              <VStack space="md">
                {micGranted ? (
                  <Box
                    bg="#00B89420"
                    borderRadius="$xl"
                    p="$4"
                    borderWidth={1}
                    borderColor="#00B89440"
                  >
                    <HStack space="sm" alignItems="center" justifyContent="center">
                      <FontAwesome name="check-circle" size={20} color="#00B894" />
                      <Text size="md" fontWeight="$bold" color="#00B894">
                        Microphone Access Granted
                      </Text>
                    </HStack>
                  </Box>
                ) : (
                  <Button
                    size="lg"
                    bg="$primary500"
                    $dark-bg="$primary600"
                    borderRadius="$xl"
                    onPress={handleRequestMicrophone}
                    isDisabled={requesting}
                  >
                    <ButtonText fontWeight="$bold">
                      {requesting ? 'Requesting...' : 'Allow Microphone Access'}
                    </ButtonText>
                  </Button>
                )}

                <Button
                  size="lg"
                  variant="outline"
                  borderRadius="$xl"
                  onPress={handleContinue}
                >
                  <ButtonText>
                    {micGranted ? 'Continue' : 'Maybe Later'}
                  </ButtonText>
                </Button>
              </VStack>
            </Animated.View>
          </VStack>
        </Box>
      </ScrollView>
    </>
  );
}
