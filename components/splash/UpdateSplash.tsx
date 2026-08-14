import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { useColorScheme } from '@/hooks/use-color-scheme';

interface UpdateSplashProps {
  progress: number;
  stage: 'checking' | 'downloading' | 'applying';
}

export function UpdateSplash({ progress, stage }: UpdateSplashProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const stageText = {
    checking: 'Checking for updates...',
    downloading: 'Downloading update...',
    applying: 'Applying update...',
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
      ]}
    >
      <View style={styles.content}>
        <Image
          source={require('@/assets/images/splash-icon.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text
          style={[
            styles.appName,
            { color: isDark ? '#FFFFFF' : '#000000' },
          ]}
        >
          Money Tracker
        </Text>
        <Text
          style={[
            styles.tagline,
            { color: isDark ? '#9CA3AF' : '#6B7280' },
          ]}
        >
          Track Your Money, Build Your Future
        </Text>
      </View>

      <View style={styles.progressContainer}>
        <View
          style={[
            styles.progressBarBackground,
            { backgroundColor: isDark ? '#1F2937' : '#E5E7EB' },
          ]}
        >
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${progress}%`,
                backgroundColor: isDark ? '#3B82F6' : '#2563EB',
              },
            ]}
          />
        </View>
        <Text
          style={[
            styles.progressText,
            { color: isDark ? '#9CA3AF' : '#6B7280' },
          ]}
        >
          {stageText[stage]}
        </Text>
        <Text
          style={[
            styles.percentageText,
            { color: isDark ? '#D1D5DB' : '#4B5563' },
          ]}
        >
          {Math.round(progress)}%
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 200,
    height: 200,
    marginBottom: 24,
  },
  appName: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  tagline: {
    fontSize: 16,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  progressContainer: {
    width: '100%',
    paddingHorizontal: 32,
    paddingBottom: 48,
    alignItems: 'center',
  },
  progressBarBackground: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 14,
    marginBottom: 4,
  },
  percentageText: {
    fontSize: 12,
    fontWeight: '600',
  },
});