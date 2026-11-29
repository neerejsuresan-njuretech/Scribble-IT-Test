import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'SCRIBBLE-IT',
  slug: 'scribble-it',
  version: '1.0.0',
  orientation: 'default',
  scheme: 'scribbleit',
  userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#0B1F3B',
  },
  assetBundlePatterns: ['**/*'],
  android: {
    package: 'in.njuretech.scribbleit',
    versionCode: 1,
    icon: './assets/icon.png',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#0B1F3B',
    },
    permissions: ['INTERNET', 'ACCESS_NETWORK_STATE', 'USE_BIOMETRIC', 'USE_FINGERPRINT'],
    blockedPermissions: [
      'READ_CONTACTS',
      'RECORD_AUDIO',
      'ACCESS_FINE_LOCATION',
      'ACCESS_COARSE_LOCATION',
    ],
    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: true,
        data: [
          {
            scheme: 'scribbleit',
            host: 'app',
          },
        ],
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ],
  },
  plugins: [
    'expo-router',
    [
      'expo-secure-store',
      {
        configureAndroidBackup: false,
      },
    ],
    [
      'expo-local-authentication',
      {
        faceIDPermission: 'Allow SCRIBBLE-IT to verify your identity using device biometrics.',
      },
    ],
  ],
  experiments: {
    typedRoutes: false,
  },
  extra: {
    organization: 'Njure Tech (formally Njure Group)',
    applicationId: 'in.njuretech.scribbleit',
    officialWebsiteUrl: 'https://scribbleit.njuregroup.in',
    defaultApiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL || '',
  },
});
