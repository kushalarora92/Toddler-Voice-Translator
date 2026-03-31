module.exports = {
  expo: {
    name: 'Toddler Voice Translator',
    slug: 'toddler-voice-translator',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/images/icon.png',
    scheme: 'toddler-voice-translator',
    userInterfaceStyle: 'automatic',
    newArchEnabled: true,
    owner: 'kushalarora92',
    extra: {
      eas: {
        projectId: 'YOUR_EAS_PROJECT_ID',
      },
    },
    splash: {
      image: './assets/images/splash-icon.png',
      resizeMode: 'contain',
      backgroundColor: '#6C5CE7',
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.kodianlabs.toddlervoicetranslator',
      googleServicesFile: process.env.GOOGLE_SERVICE_INFO_PLIST || './GoogleService-Info.plist',
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
        NSMicrophoneUsageDescription: 'Toddler Voice Translator needs microphone access to record and recognize your child\'s voice commands.',
      },
      usesAppleSignIn: true,
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/images/adaptive-icon.png',
        backgroundColor: '#6C5CE7',
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
      package: 'com.kodianlabs.toddlervoicetranslator',
      googleServicesFile: process.env.GOOGLE_SERVICES_JSON || './google-services.json',
      permissions: ['RECORD_AUDIO'],
    },
    web: {
      bundler: 'metro',
      output: 'static',
      favicon: './assets/images/favicon.png',
    },
    plugins: [
      'expo-router',
      '@react-native-firebase/app',
      '@react-native-google-signin/google-signin',
      'expo-apple-authentication',
      [
        'expo-build-properties',
        {
          ios: {
            useFrameworks: 'static',
          },
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
    },
    updates: {
      url: 'https://u.expo.dev/YOUR_EAS_PROJECT_ID',
    },
    runtimeVersion: {
      policy: 'sdkVersion',
    },
  },
};
