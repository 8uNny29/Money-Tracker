import Constants from 'expo-constants';
import { Platform } from 'react-native';
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
  type SignInResponse,
  type User,
} from '@react-native-google-signin/google-signin';
import { DRIVE_FILE_SCOPE } from '@/src/lib/drive';
import type { GoogleAuthApi, GoogleDriveAccount } from './google-auth.types';

interface GoogleDriveConfig {
  webClientId?: string;
  iosClientId?: string;
}

interface GoogleSigninConfigureParams {
  webClientId?: string;
  iosClientId?: string;
  scopes: string[];
}

function readConfig(): GoogleDriveConfig {
  const extra = Constants.expoConfig?.extra as { googleDrive?: GoogleDriveConfig } | undefined;
  return extra?.googleDrive ?? {};
}

function hasRequiredClientId(config: GoogleDriveConfig): boolean {
  if (!config.webClientId) return false;
  if (Platform.OS === 'ios' && !config.iosClientId) return false;
  return true;
}

function toAccount(user: User): GoogleDriveAccount {
  return { email: user.user.email, name: user.user.name };
}

function hasDriveScope(user: User): boolean {
  return user.scopes.includes(DRIVE_FILE_SCOPE);
}

function isCancelled(error: unknown): boolean {
  return isErrorWithCode(error) && error.code === statusCodes.SIGN_IN_CANCELLED;
}

function mapSignInError(error: unknown): Error {
  if (isErrorWithCode(error)) {
    if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      return new Error('Google Play Services tidak tersedia di perangkat ini.');
    }
    if (error.code === 'DEVELOPER_ERROR') {
      return new Error(
        'Konfigurasi Google Sign-In tidak cocok. Periksa package dan SHA-1 aplikasi.'
      );
    }
  }
  if (error instanceof Error && error.message) return error;
  return new Error('Gagal masuk dengan akun Google.');
}

let configured = false;
let cachedToken: string | null = null;

function configureOnce(): void {
  if (configured) return;
  const config = readConfig();
  const params: GoogleSigninConfigureParams = {
    scopes: [DRIVE_FILE_SCOPE],
  };
  if (config.webClientId) params.webClientId = config.webClientId;
  if (Platform.OS === 'ios' && config.iosClientId) params.iosClientId = config.iosClientId;
  GoogleSignin.configure(params);
  configured = true;
}

async function checkPlayServices(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
}

async function requestDriveScope(): Promise<SignInResponse | null> {
  return GoogleSignin.addScopes({ scopes: [DRIVE_FILE_SCOPE] });
}

const supported = Platform.OS !== 'web';

function isAvailable(): boolean {
  return supported && hasRequiredClientId(readConfig());
}

export const googleAuth: GoogleAuthApi = {
  supported,
  get available() {
    return isAvailable();
  },

  async connect() {
    configureOnce();
    try {
      await checkPlayServices();
      const response = await GoogleSignin.signIn();
      if (!isSuccessResponse(response)) return null;

      let user = response.data;
      if (!hasDriveScope(user)) {
        const scoped = await requestDriveScope();
        if (scoped && isSuccessResponse(scoped)) {
          user = scoped.data;
        }
        if (!hasDriveScope(user)) {
          return null;
        }
      }
      cachedToken = null;
      return toAccount(user);
    } catch (error) {
      if (isCancelled(error)) return null;
      throw mapSignInError(error);
    }
  },

  async restoreSession() {
    if (!isAvailable()) return null;
    configureOnce();
    try {
      const response = await GoogleSignin.signInSilently();
      if (response.type !== 'success') return null;
      return toAccount(response.data);
    } catch (error) {
      if (isErrorWithCode(error) && error.code === statusCodes.SIGN_IN_REQUIRED) {
        return null;
      }
      return null;
    }
  },

  async ensureDriveScope() {
    configureOnce();
    try {
      const current = GoogleSignin.getCurrentUser();
      if (current && hasDriveScope(current)) return true;
      const scoped = await requestDriveScope();
      return Boolean(scoped && isSuccessResponse(scoped) && hasDriveScope(scoped.data));
    } catch (error) {
      if (isCancelled(error)) return false;
      throw mapSignInError(error);
    }
  },

  async getAccessToken(forceRefresh = false) {
    configureOnce();
    if (forceRefresh) {
      if (cachedToken && Platform.OS === 'android') {
        try {
          await GoogleSignin.clearCachedAccessToken(cachedToken);
        } catch {
          // ignore cache clear failure; getTokens will still attempt a fresh token
        }
      }
      cachedToken = null;
    }
    const { accessToken } = await GoogleSignin.getTokens();
    cachedToken = accessToken;
    return accessToken;
  },

  async disconnect() {
    configureOnce();
    cachedToken = null;
    await GoogleSignin.signOut();
  },
};
