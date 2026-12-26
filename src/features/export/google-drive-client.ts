import {
  DriveApiError,
  MAX_DRIVE_BACKUPS,
  buildBackupsQuery,
  buildDriveFilesUrl,
  buildFileUrl,
  buildFolderQuery,
  buildMultipartUpload,
  buildUploadMetadata,
  buildUploadUrl,
  selectBackupsToDelete,
  type DriveBackupFile,
} from '../../lib/drive';

const NETWORK_ERROR_MESSAGE =
  'Tidak dapat terhubung ke Google Drive. Periksa koneksi internet.';
const DEFAULT_TIMEOUT_MS = 20000;
const FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder';

export interface GoogleDriveClientDeps {
  getAccessToken: (forceRefresh?: boolean) => Promise<string>;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export interface GoogleDriveClient {
  ensureFolder(force?: boolean): Promise<string>;
  listBackups(): Promise<DriveBackupFile[]>;
  uploadBackup(fileName: string, content: string): Promise<DriveBackupFile>;
  downloadBackup(fileId: string): Promise<string>;
  deleteBackup(fileId: string): Promise<void>;
  pruneBackups(max?: number): Promise<number>;
  resetFolderCache(): void;
}

interface DriveListResponse {
  files?: DriveBackupFile[];
}

function createBoundary(): string {
  return `money-tracker-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function createGoogleDriveClient(deps: GoogleDriveClientDeps): GoogleDriveClient {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const timeoutMs = deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  let folderIdCache: string | null = null;

  const send = async (url: string, init: RequestInit, token: string): Promise<Response> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetchImpl(url, {
        ...init,
        headers: {
          ...(init.headers ?? {}),
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
      });
    } catch {
      throw new Error(NETWORK_ERROR_MESSAGE);
    } finally {
      clearTimeout(timer);
    }
  };

  const authorizedFetch = async (
    url: string,
    init: RequestInit = {},
    allowRetry = true
  ): Promise<Response> => {
    const token = await deps.getAccessToken(false);
    let response = await send(url, init, token);
    if (response.status === 401 && allowRetry) {
      const freshToken = await deps.getAccessToken(true);
      response = await send(url, init, freshToken);
    }
    return response;
  };

  const requestJson = async <T>(url: string, init: RequestInit = {}): Promise<T> => {
    const response = await authorizedFetch(url, init);
    if (!response.ok) {
      throw new DriveApiError(response.status);
    }
    return (await response.json()) as T;
  };

  const findFolder = async (): Promise<string | null> => {
    const url = buildDriveFilesUrl({
      q: buildFolderQuery(),
      fields: 'files(id,name)',
      pageSize: 10,
    });
    const result = await requestJson<DriveListResponse>(url);
    return result.files?.[0]?.id ?? null;
  };

  const createFolder = async (): Promise<string> => {
    const url = buildDriveFilesUrl({ fields: 'id' });
    const result = await requestJson<{ id: string }>(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Money Tracker', mimeType: FOLDER_MIME_TYPE }),
    });
    return result.id;
  };

  const ensureFolder = async (force = false): Promise<string> => {
    if (folderIdCache && !force) return folderIdCache;
    const existing = await findFolder();
    const id = existing ?? (await createFolder());
    folderIdCache = id;
    return id;
  };

  const listBackups = async (): Promise<DriveBackupFile[]> => {
    const folderId = await ensureFolder();
    const url = buildDriveFilesUrl({
      q: buildBackupsQuery(folderId),
      fields: 'files(id,name,size,modifiedTime)',
      orderBy: 'modifiedTime desc',
      pageSize: 100,
    });
    const result = await requestJson<DriveListResponse>(url);
    return result.files ?? [];
  };

  const uploadBackup = async (fileName: string, content: string): Promise<DriveBackupFile> => {
    const perform = async (folderId: string): Promise<Response> => {
      const boundary = createBoundary();
      const { contentType, body } = buildMultipartUpload(
        buildUploadMetadata(fileName, folderId),
        content,
        boundary
      );
      return authorizedFetch(
        buildUploadUrl({ uploadType: 'multipart', fields: 'id,name,size,modifiedTime' }),
        {
          method: 'POST',
          headers: { 'Content-Type': contentType },
          body,
        }
      );
    };

    let response = await perform(await ensureFolder());
    if (response.status === 404) {
      folderIdCache = null;
      response = await perform(await ensureFolder(true));
    }
    if (!response.ok) {
      throw new DriveApiError(response.status);
    }
    return (await response.json()) as DriveBackupFile;
  };

  const downloadBackup = async (fileId: string): Promise<string> => {
    const response = await authorizedFetch(buildFileUrl(fileId, { alt: 'media' }));
    if (!response.ok) {
      throw new DriveApiError(response.status);
    }
    return response.text();
  };

  const deleteBackup = async (fileId: string): Promise<void> => {
    const response = await authorizedFetch(buildFileUrl(fileId), { method: 'DELETE' });
    if (!response.ok && response.status !== 404) {
      throw new DriveApiError(response.status);
    }
  };

  const pruneBackups = async (max: number = MAX_DRIVE_BACKUPS): Promise<number> => {
    try {
      const files = await listBackups();
      const ids = selectBackupsToDelete(files, max);
      for (const id of ids) {
        await deleteBackup(id);
      }
      return ids.length;
    } catch {
      return 0;
    }
  };

  return {
    ensureFolder,
    listBackups,
    uploadBackup,
    downloadBackup,
    deleteBackup,
    pruneBackups,
    resetFolderCache() {
      folderIdCache = null;
    },
  };
}
