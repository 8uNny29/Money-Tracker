export interface GoogleDriveAccount {
  email: string;
  name: string | null;
}

export interface GoogleAuthApi {
  /** True on platforms where the native Google Sign-In module exists (Android, iOS). */
  readonly supported: boolean;
  /** True when the platform is supported and client IDs are configured in the build. */
  readonly available: boolean;
  connect(): Promise<GoogleDriveAccount | null>;
  restoreSession(): Promise<GoogleDriveAccount | null>;
  ensureDriveScope(): Promise<boolean>;
  getAccessToken(forceRefresh?: boolean): Promise<string>;
  disconnect(): Promise<void>;
}
