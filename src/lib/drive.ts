export const DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
export const DRIVE_FOLDER_NAME = 'Money Tracker';
export const DRIVE_BACKUP_PREFIX = 'money-tracker-backup-';
export const MAX_DRIVE_BACKUPS = 10;

const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';
const FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder';
const BACKUP_MIME_TYPE = 'application/json';

export interface DriveBackupFile {
  id: string;
  name: string;
  size?: string;
  modifiedTime: string;
}

export interface DriveFilesUrlParams {
  q?: string;
  fields?: string;
  orderBy?: string;
  pageSize?: number;
  spaces?: string;
}

export interface DriveUploadUrlParams {
  uploadType?: string;
  fields?: string;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function appendQuery(base: string, entries: [string, string | number | undefined][]): string {
  const query = entries
    .filter((entry): entry is [string, string | number] => entry[1] !== undefined)
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
    .join('&');
  return query ? `${base}?${query}` : base;
}

export function backupFileName(date: Date = new Date()): string {
  const stamp = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
  return `${DRIVE_BACKUP_PREFIX}${stamp}.json`;
}

export function formatBackupDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function escapeDriveQueryValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export function buildFolderQuery(): string {
  return `name = '${escapeDriveQueryValue(DRIVE_FOLDER_NAME)}' and mimeType = '${FOLDER_MIME_TYPE}' and trashed = false`;
}

export function buildBackupsQuery(folderId: string): string {
  return `'${escapeDriveQueryValue(folderId)}' in parents and trashed = false and name contains '${DRIVE_BACKUP_PREFIX}'`;
}

export function buildDriveFilesUrl(params: DriveFilesUrlParams = {}): string {
  return appendQuery(DRIVE_FILES_URL, [
    ['q', params.q],
    ['fields', params.fields],
    ['orderBy', params.orderBy],
    ['pageSize', params.pageSize],
    ['spaces', params.spaces],
  ]);
}

export function buildFileUrl(fileId: string, params: { alt?: string } = {}): string {
  return appendQuery(`${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}`, [['alt', params.alt]]);
}

export function buildUploadUrl(params: DriveUploadUrlParams = {}): string {
  return appendQuery(DRIVE_UPLOAD_URL, [
    ['uploadType', params.uploadType ?? 'multipart'],
    ['fields', params.fields],
  ]);
}

export function buildUploadMetadata(fileName: string, folderId: string): string {
  return JSON.stringify({
    name: fileName,
    mimeType: BACKUP_MIME_TYPE,
    parents: [folderId],
  });
}

export function buildMultipartUpload(
  metadataJson: string,
  content: string,
  boundary: string
): { contentType: string; body: string } {
  const body = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    metadataJson,
    `--${boundary}`,
    `Content-Type: ${BACKUP_MIME_TYPE}`,
    '',
    content,
    `--${boundary}--`,
    '',
  ].join('\r\n');

  return {
    contentType: `multipart/related; boundary=${boundary}`,
    body,
  };
}

export function selectBackupsToDelete(
  files: readonly DriveBackupFile[],
  max: number = MAX_DRIVE_BACKUPS
): string[] {
  const sorted = [...files].sort((a, b) => b.modifiedTime.localeCompare(a.modifiedTime));
  return sorted
    .slice(Math.max(0, max))
    .reverse()
    .map((file) => file.id);
}

export function describeDriveHttpError(status: number, _body?: string): string {
  if (status === 401) return 'Sesi Google berakhir. Putuskan lalu hubungkan ulang akun.';
  if (status === 403) return 'Izin Google Drive belum diberikan. Putuskan lalu hubungkan ulang akun.';
  if (status === 404) return 'File backup tidak ditemukan di Google Drive.';
  if (status === 429 || status >= 500) {
    return 'Google Drive sedang sibuk. Coba lagi beberapa saat.';
  }
  return `Permintaan ke Google Drive gagal (HTTP ${status}).`;
}

export class DriveApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string = describeDriveHttpError(status)) {
    super(message);
    this.name = 'DriveApiError';
    this.status = status;
  }
}
