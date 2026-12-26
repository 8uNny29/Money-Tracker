import type { GoogleAuthApi, GoogleDriveAccount } from './google-auth.types';

const UNSUPPORTED_MESSAGE = 'Backup Google Drive tersedia di aplikasi Android/iOS.';

function unsupported(): never {
  throw new Error(UNSUPPORTED_MESSAGE);
}

export const googleAuth: GoogleAuthApi = {
  supported: false,
  available: false,
  async connect(): Promise<GoogleDriveAccount | null> {
    return unsupported();
  },
  async restoreSession(): Promise<GoogleDriveAccount | null> {
    return null;
  },
  async ensureDriveScope(): Promise<boolean> {
    return unsupported();
  },
  async getAccessToken(): Promise<string> {
    return unsupported();
  },
  async disconnect(): Promise<void> {
    unsupported();
  },
};
