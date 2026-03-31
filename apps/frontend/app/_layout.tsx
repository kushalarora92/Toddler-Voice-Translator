import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';
import { StatusBar, StyleSheet, ActivityIndicator } from 'react-native';
import 'react-native-reanimated';
import { GluestackUIProvider, View, Text } from '@gluestack-ui/themed';
import { config } from '../gluestack-ui.config';

import { useColorScheme } from '@/components/useColorScheme';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { CommandsProvider } from '@/context/CommandsContext';
import { AudioPlayerProvider } from '@/context/AudioPlayerContext';
import { useVersionCheck } from '@/hooks/useVersionCheck';
import Colors from '@/constants/Colors';
import WebContainer from '@/components/WebContainer';
import { ForceUpdateModal } from '@/components/ForceUpdateModal';
import { FullScreenPlayer } from '@/components/FullScreenPlayer';
import { MiniPlayer } from '@/components/MiniPlayer';
import { LockOverlay } from '@/components/LockOverlay';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const { user, loading, needsProfileSetup, profileLoading, isScheduledForDeletion } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading || profileLoading) return; // Wait for both auth and profile to load

    const inAuthGroup = segments[0] === 'auth';
    const inVerifyEmailScreen = segments[1] === 'verify-email';
    const inProfileSetupScreen = segments[0] === 'profile-setup';
    const inAccountDeletionScreen = segments[0] === 'account-deletion';
    const inPublicPage = segments[0] === 'privacy' || segments[0] === 'terms' || segments[0] === 'support' || segments[0] === 'delete-account';

    if (!user && !inAuthGroup && !inPublicPage) {
      // Redirect to sign-in if user is not authenticated (except for public pages)
      router.replace('/auth/sign-in' as any);
    } else if (user && !user.emailVerified) {
      // Redirect to verify-email if user is not verified (unless already there)
      if (!inVerifyEmailScreen) {
        router.replace('/auth/verify-email' as any);
      }
    } else if (user && user.emailVerified && isScheduledForDeletion) {
      // Block app access if account is scheduled for deletion - show only deletion screen
      if (!inAccountDeletionScreen) {
        router.replace('/account-deletion' as any);
      }
    } else if (user && user.emailVerified && needsProfileSetup) {
      // Redirect to profile setup if user needs to complete profile
      if (!inProfileSetupScreen) {
        router.replace('/profile-setup' as any);
      }
    } else if (user && user.emailVerified && !needsProfileSetup && !isScheduledForDeletion && (inAuthGroup || inProfileSetupScreen || inAccountDeletionScreen)) {
      // Only redirect to tabs if user is in auth/setup/deletion screens, not if already in tabs
      router.replace('/(tabs)');
    }
    // If already in tabs group, don't redirect - let them stay on current tab
  }, [user, loading, needsProfileSetup, profileLoading, isScheduledForDeletion, segments]);

  // Show loading screen while auth state and profile are being determined
  if (loading || profileLoading) {
    return (
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <View style={[styles.rootContainer, styles.centered, { backgroundColor: Colors[colorScheme].background }]}>
          <ActivityIndicator size="large" color={Colors[colorScheme].tint} />
          <Text size="sm" style={{ marginTop: 16, color: Colors[colorScheme].text }}>Loading...</Text>
        </View>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <View style={[styles.rootContainer, { backgroundColor: Colors[colorScheme].background }]}>
        <WebContainer>
          <Stack>
          <Stack.Screen name="auth" options={{ headerShown: false }} />
          <Stack.Screen name="profile-setup" options={{ headerShown: false }} />
          <Stack.Screen name="account-deletion" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
          <Stack.Screen 
            name="command-detail" 
            options={{ 
              title: 'Command Details',
              headerShown: true,
              presentation: 'card',
            }} 
          />
          <Stack.Screen 
            name="add-command" 
            options={{ 
              title: 'Add Command',
              headerShown: true,
              presentation: 'card',
            }} 
          />
          <Stack.Screen 
            name="record-samples" 
            options={{ 
              title: 'Record Samples',
              headerShown: true,
              presentation: 'card',
            }} 
          />
          <Stack.Screen 
            name="test-command" 
            options={{ 
              title: 'Test Recognition',
              headerShown: true,
              presentation: 'card',
            }} 
          />
          <Stack.Screen 
            name="action-mapping" 
            options={{ 
              title: 'Action Mapping',
              headerShown: true,
              presentation: 'card',
            }} 
          />
          <Stack.Screen 
            name="permissions" 
            options={{ 
              title: 'Permissions',
              headerShown: true,
              presentation: 'card',
            }} 
          />
          <Stack.Screen 
            name="privacy" 
            options={{ 
              title: 'Privacy Policy',
              headerShown: true,
              presentation: 'card',
            }} 
          />
          <Stack.Screen 
            name="terms" 
            options={{ 
              title: 'Terms of Service',
              headerShown: true,
              presentation: 'card',
            }} 
          />
          <Stack.Screen 
            name="support" 
            options={{ 
              title: 'Support',
              headerShown: true,
              presentation: 'card',
            }} 
          />
          <Stack.Screen 
            name="delete-account" 
            options={{ 
              title: 'Delete Account',
              headerShown: true,
              presentation: 'card',
            }} 
          />
        </Stack>
        </WebContainer>

        {/* Global audio player overlays */}
        <MiniPlayer />
        <FullScreenPlayer />
        <LockOverlay />
      </View>
    </ThemeProvider>
  );
}

/**
 * App content wrapper that includes version check.
 * Shows UpdateModal if app version is outdated (force or soft update).
 */
function AppContent() {
  const colorScheme = useColorScheme();
  const { loading: versionLoading, forceUpdate, updateRequired, message, storeUrl } = useVersionCheck();
  const [softUpdateDismissed, setSoftUpdateDismissed] = React.useState(false);

  // Show loading while checking version
  if (versionLoading) {
    return (
      <View style={[styles.rootContainer, styles.centered, { backgroundColor: Colors[colorScheme].background }]}>
        <ActivityIndicator size="large" color={Colors[colorScheme].tint} />
        <Text size="sm" style={{ marginTop: 16, color: Colors[colorScheme].text }}>Checking for updates...</Text>
      </View>
    );
  }

  // Show force update modal if force update is required (blocks app)
  if (forceUpdate) {
    return (
      <ForceUpdateModal
        message={message}
        storeUrl={storeUrl}
        isForceUpdate={true}
      />
    );
  }

  // Show soft update modal if update is needed but not forced (dismissable)
  if (updateRequired && !softUpdateDismissed) {
    return (
      <ForceUpdateModal
        message={message}
        storeUrl={storeUrl}
        isForceUpdate={false}
        onDismiss={() => setSoftUpdateDismissed(true)}
      />
    );
  }

  // Normal app flow
  return (
    <AudioPlayerProvider>
      <AuthProvider>
        <CommandsProvider>
          <RootLayoutNav />
        </CommandsProvider>
      </AuthProvider>
    </AudioPlayerProvider>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <GluestackUIProvider config={config} colorMode={colorScheme === 'dark' ? 'dark' : 'light'}>
      <StatusBar 
        barStyle={colorScheme === 'dark' ? 'light-content' : 'dark-content'} 
        backgroundColor={Colors[colorScheme].background}
      />
      <AppContent />
    </GluestackUIProvider>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
