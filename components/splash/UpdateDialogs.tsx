import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet } from 'react-native';
import { useColorScheme } from '@/hooks/use-color-scheme';

interface ErrorDialogProps {
  visible: boolean;
  title: string;
  message: string;
  onRetry: () => void;
  onSkip: () => void;
}

export function ErrorDialog({ visible, title, message, onRetry, onSkip }: ErrorDialogProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onSkip}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.dialog,
            { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' },
          ]}
        >
          <Text
            style={[
              styles.title,
              { color: isDark ? '#FFFFFF' : '#000000' },
            ]}
          >
            {title}
          </Text>
          <Text
            style={[
              styles.message,
              { color: isDark ? '#D1D5DB' : '#6B7280' },
            ]}
          >
            {message}
          </Text>
          
          <View style={styles.buttons}>
            <TouchableOpacity
              style={[
                styles.button,
                styles.secondaryButton,
                { backgroundColor: isDark ? '#374151' : '#E5E7EB' },
              ]}
              onPress={onSkip}
            >
              <Text
                style={[
                  styles.buttonText,
                  { color: isDark ? '#D1D5DB' : '#4B5563' },
                ]}
              >
                Skip for now
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.button,
                styles.primaryButton,
              ]}
              onPress={onRetry}
            >
              <Text style={styles.primaryButtonText}>
                Retry
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

interface SlowConnectionDialogProps {
  visible: boolean;
  onWait: () => void;
  onContinue: () => void;
}

export function SlowConnectionDialog({ visible, onWait, onContinue }: SlowConnectionDialogProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onContinue}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.dialog,
            { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' },
          ]}
        >
          <Text
            style={[
              styles.title,
              { color: isDark ? '#FFFFFF' : '#000000' },
            ]}
          >
            Slow Connection
          </Text>
          <Text
            style={[
              styles.message,
              { color: isDark ? '#D1D5DB' : '#6B7280' },
            ]}
          >
            Update is taking longer than usual. Continue in background?
          </Text>
          
          <View style={styles.buttons}>
            <TouchableOpacity
              style={[
                styles.button,
                styles.secondaryButton,
                { backgroundColor: isDark ? '#374151' : '#E5E7EB' },
              ]}
              onPress={onWait}
            >
              <Text
                style={[
                  styles.buttonText,
                  { color: isDark ? '#D1D5DB' : '#4B5563' },
                ]}
              >
                Wait
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.button,
                styles.primaryButton,
              ]}
              onPress={onContinue}
            >
              <Text style={styles.primaryButtonText}>
                Continue to App
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

interface UpdateErrorScreenProps {
  error: string;
  onTryAgain: () => void;
  onContinue: () => void;
}

export function UpdateErrorScreen({ error, onTryAgain, onContinue }: UpdateErrorScreenProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <View
      style={[
        styles.fullScreen,
        { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
      ]}
    >
      <View style={styles.errorContent}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text
          style={[
            styles.errorTitle,
            { color: isDark ? '#FFFFFF' : '#000000' },
          ]}
        >
          Update Error
        </Text>
        <Text
          style={[
            styles.errorMessage,
            { color: isDark ? '#9CA3AF' : '#6B7280' },
          ]}
        >
          Something went wrong while updating.
        </Text>
        <Text
          style={[
            styles.errorDetail,
            { color: isDark ? '#6B7280' : '#9CA3AF' },
          ]}
        >
          {error}
        </Text>
      </View>

      <View style={styles.errorButtons}>
        <TouchableOpacity
          style={[
            styles.errorButton,
            styles.secondaryButton,
            { backgroundColor: isDark ? '#374151' : '#E5E7EB' },
          ]}
          onPress={onTryAgain}
        >
          <Text
            style={[
              styles.buttonText,
              { color: isDark ? '#D1D5DB' : '#4B5563' },
            ]}
          >
            Try Again
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.errorButton, styles.primaryButton]}
          onPress={onContinue}
        >
          <Text style={styles.primaryButtonText}>
            Continue Anyway
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  dialog: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24,
    textAlign: 'center',
  },
  buttons: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryButton: {
    // backgroundColor set dynamically
  },
  primaryButton: {
    backgroundColor: '#2563EB',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  fullScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorIcon: {
    fontSize: 64,
    marginBottom: 24,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  errorDetail: {
    fontSize: 12,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  errorButtons: {
    width: '100%',
    gap: 12,
    paddingBottom: 48,
  },
  errorButton: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
});