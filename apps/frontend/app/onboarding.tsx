import { useState, useRef } from 'react';
import { ScrollView, Dimensions, Platform } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter, Stack } from 'expo-router';
import Animated, { FadeInDown, FadeIn, FadeInRight, SlideInRight, SlideOutLeft } from 'react-native-reanimated';
import {
  Box,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  ButtonText,
  Pressable,
} from '@gluestack-ui/themed';
import { useScreenTracking, useAnalytics } from '@/hooks/useAnalytics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface OnboardingStep {
  icon: React.ComponentProps<typeof FontAwesome>['name'];
  iconColor: string;
  bgColor: string;
  title: string;
  description: string;
}

const steps: OnboardingStep[] = [
  {
    icon: 'child',
    iconColor: '#6C5CE7',
    bgColor: '#6C5CE720',
    title: 'Welcome to\nToddler Voice Translator',
    description:
      'Help your toddler communicate by turning their unique words into real actions around the house!',
  },
  {
    icon: 'microphone',
    iconColor: '#E17055',
    bgColor: '#E1705520',
    title: 'Record Voice Samples',
    description:
      'Record how your child says things like "lights on" or "play music." The more samples, the better the recognition!',
  },
  {
    icon: 'magic',
    iconColor: '#00B894',
    bgColor: '#00B89420',
    title: 'Map Words to Actions',
    description:
      'Connect each command to a real action — turn on a lamp, play a song, or trigger a smart home routine.',
  },
  {
    icon: 'headphones',
    iconColor: '#FDCB6E',
    bgColor: '#FDCB6E30',
    title: 'Listen & Translate',
    description:
      'The app listens in the background and matches what your toddler says to the right command — like magic!',
  },
  {
    icon: 'lock',
    iconColor: '#74B9FF',
    bgColor: '#74B9FF20',
    title: 'Privacy First',
    description:
      'All voice data stays on your device by default. Nothing is shared without your explicit permission. Your family\'s privacy is our priority.',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { trackEvent } = useAnalytics();
  const [currentStep, setCurrentStep] = useState(0);

  useScreenTracking('Onboarding');

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
      trackEvent('onboarding_step', { step: currentStep + 1 });
    } else {
      trackEvent('onboarding_complete');
      router.replace('/(tabs)');
    }
  };

  const handleSkip = () => {
    trackEvent('onboarding_skipped', { step: currentStep });
    router.replace('/(tabs)');
  };

  const step = steps[currentStep];

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <Box flex={1} bg="$backgroundLight0" $dark-bg="$backgroundDark900">
        {/* Skip button */}
        <Box position="absolute" top="$16" right="$5" zIndex={10}>
          <Pressable onPress={handleSkip} p="$2">
            <Text size="sm" color="$primary500" fontWeight="$bold">
              Skip
            </Text>
          </Pressable>
        </Box>

        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          bounces={false}
        >
          <Box flex={1} justifyContent="center" alignItems="center" px="$8" py="$16">
            <VStack space="xl" alignItems="center" maxWidth={400}>
              {/* Icon */}
              <Animated.View
                key={`icon-${currentStep}`}
                entering={FadeIn.duration(500)}
              >
                <Box
                  width={120}
                  height={120}
                  borderRadius={60}
                  justifyContent="center"
                  alignItems="center"
                  style={{ backgroundColor: step.bgColor }}
                >
                  <FontAwesome name={step.icon} size={48} color={step.iconColor} />
                </Box>
              </Animated.View>

              {/* Title */}
              <Animated.View
                key={`title-${currentStep}`}
                entering={FadeInDown.duration(400).delay(100)}
              >
                <Heading
                  size="2xl"
                  textAlign="center"
                  color="$textLight900"
                  $dark-color="$textDark50"
                >
                  {step.title}
                </Heading>
              </Animated.View>

              {/* Description */}
              <Animated.View
                key={`desc-${currentStep}`}
                entering={FadeInDown.duration(400).delay(200)}
              >
                <Text
                  size="md"
                  textAlign="center"
                  color="$textLight500"
                  $dark-color="$textDark400"
                  lineHeight="$xl"
                >
                  {step.description}
                </Text>
              </Animated.View>
            </VStack>
          </Box>
        </ScrollView>

        {/* Bottom Navigation */}
        <Box px="$6" pb="$10" pt="$4" bg="$backgroundLight0" $dark-bg="$backgroundDark900">
          <VStack space="lg" alignItems="center">
            {/* Progress Dots */}
            <HStack space="sm">
              {steps.map((_, idx) => (
                <Box
                  key={idx}
                  width={idx === currentStep ? 24 : 8}
                  height={8}
                  borderRadius="$full"
                  bg={idx === currentStep ? '$primary500' : '$backgroundLight300'}
                  $dark-bg={idx === currentStep ? '$primary400' : '$backgroundDark700'}
                />
              ))}
            </HStack>

            {/* Next Button */}
            <Button
              size="lg"
              width="100%"
              bg="$primary500"
              $dark-bg="$primary600"
              borderRadius="$xl"
              onPress={handleNext}
            >
              <ButtonText fontWeight="$bold">
                {currentStep === steps.length - 1 ? "Let's Get Started!" : 'Next'}
              </ButtonText>
            </Button>
          </VStack>
        </Box>
      </Box>
    </>
  );
}
