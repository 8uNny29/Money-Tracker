import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DRIVE_BACKUP_PREFIX,
  MAX_DRIVE_BACKUPS,
  DriveApiError,
  backupFileName,
  buildBackupsQuery,
  buildDriveFilesUrl,
  buildFileUrl,
  buildFolderQuery,
  buildMultipartUpload,
  buildUploadMetadata,
  buildUploadUrl,
  describeDriveHttpError,
  escapeDriveQueryValue,
  formatFileSize,
  selectBackupsToDelete,
} from '../drive.ts';

test('backupFileName uses local timestamp and prefix', () => {
  const name = backupFileName(new Date(2026, 11, 26, 9, 5, 7));
  assert.equal(name, 'money-tracker-backup-2026-12-26T09-05-07.json');
  assert.ok(name.startsWith(DRIVE_BACKUP_PREFIX));
});

test('escapeDriveQueryValue escapes backslashes and single quotes', () => {
  assert.equal(escapeDriveQueryValue("Rafi's folder"), "Rafi\\'s folder");
  assert.equal(escapeDriveQueryValue('a\\b'), 'a\\\\b');
});

test('folder query targets folder mime type and excludes trash', () => {
  const query = buildFolderQuery();
  assert.match(query, /name = 'Money Tracker'/);
  assert.match(query, /application\/vnd\.google-apps\.folder/);
  assert.match(query, /trashed = false/);
});

test('backups query filters by parent folder and name prefix', () => {
  const query = buildBackupsQuery("folder'id");
  assert.match(query, /'folder\\'id' in parents/);
  assert.match(query, /name contains 'money-tracker-backup-'/);
  assert.match(query, /trashed = false/);
});

test('buildDriveFilesUrl encodes query params and omits undefined ones', () => {
  const url = buildDriveFilesUrl({
    q: "name = 'Money Tracker'",
    fields: 'files(id,name)',
    orderBy: 'modifiedTime desc',
    pageSize: 100,
  });
  assert.ok(url.startsWith('https://www.googleapis.com/drive/v3/files?'));
  assert.match(url, /q=name%20%3D%20'Money%20Tracker'/);
  assert.match(url, /fields=files\(id%2Cname\)/);
  assert.match(url, /orderBy=modifiedTime%20desc/);
  assert.match(url, /pageSize=100/);
  assert.ok(!url.includes('spaces='));
});

test('buildFileUrl encodes file id and alt=media', () => {
  assert.equal(
    buildFileUrl('abc/123', { alt: 'media' }),
    'https://www.googleapis.com/drive/v3/files/abc%2F123?alt=media'
  );
});

test('buildUploadUrl defaults to multipart upload', () => {
  const url = buildUploadUrl({ fields: 'id,name' });
  assert.ok(url.startsWith('https://www.googleapis.com/upload/drive/v3/files?'));
  assert.match(url, /uploadType=multipart/);
  assert.match(url, /fields=id%2Cname/);
});

test('buildUploadMetadata places file inside target folder', () => {
  const metadata = JSON.parse(buildUploadMetadata('backup.json', 'folder-1'));
  assert.deepEqual(metadata, {
    name: 'backup.json',
    mimeType: 'application/json',
    parents: ['folder-1'],
  });
});

test('buildMultipartUpload creates multipart/related body with CRLF', () => {
  const { contentType, body } = buildMultipartUpload('{"name":"a"}', '{"data":1}', 'BOUNDARY');
  assert.equal(contentType, 'multipart/related; boundary=BOUNDARY');
  assert.equal(
    body,
    [
      '--BOUNDARY',
      'Content-Type: application/json; charset=UTF-8',
      '',
      '{"name":"a"}',
      '--BOUNDARY',
      'Content-Type: application/json',
      '',
      '{"data":1}',
      '--BOUNDARY--',
      '',
    ].join('\r\n')
  );
});

test('selectBackupsToDelete keeps the newest max files', () => {
  const files = Array.from({ length: 13 }, (_, index) => ({
    id: `file-${index}`,
    name: `backup-${index}.json`,
    modifiedTime: `2026-12-${String(index + 1).padStart(2, '0')}T00:00:00.000Z`,
  }));
  const deleted = selectBackupsToDelete(files, MAX_DRIVE_BACKUPS);
  assert.equal(deleted.length, 3);
  assert.deepEqual(deleted, ['file-0', 'file-1', 'file-2']);
});

test('selectBackupsToDelete deletes nothing when at or below the limit', () => {
  const files = Array.from({ length: 10 }, (_, index) => ({
    id: `file-${index}`,
    name: `backup-${index}.json`,
    modifiedTime: `2026-12-${String(index + 1).padStart(2, '0')}T00:00:00.000Z`,
  }));
  assert.deepEqual(selectBackupsToDelete(files, MAX_DRIVE_BACKUPS), []);
  assert.deepEqual(selectBackupsToDelete([], MAX_DRIVE_BACKUPS), []);
});

test('selectBackupsToDelete uses modifiedTime order, not input order', () => {
  const files = [
    { id: 'old', name: 'a.json', modifiedTime: '2026-01-01T00:00:00.000Z' },
    { id: 'new', name: 'b.json', modifiedTime: '2026-03-01T00:00:00.000Z' },
    { id: 'mid', name: 'c.json', modifiedTime: '2026-02-01T00:00:00.000Z' },
  ];
  assert.deepEqual(selectBackupsToDelete(files, 2), ['old']);
});

test('formatFileSize formats bytes, KB, and MB', () => {
  assert.equal(formatFileSize(0), '0 B');
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(5 * 1024 * 1024), '5.0 MB');
});

test('describeDriveHttpError maps common statuses to Indonesian messages', () => {
  assert.match(describeDriveHttpError(401), /Sesi Google berakhir/);
  assert.match(describeDriveHttpError(403), /Izin Google Drive/);
  assert.match(describeDriveHttpError(404), /tidak ditemukan/);
  assert.match(describeDriveHttpError(429), /sedang sibuk/);
  assert.match(describeDriveHttpError(503), /sedang sibuk/);
  assert.match(describeDriveHttpError(400), /HTTP 400/);
});

test('DriveApiError stores status and default message', () => {
  const error = new DriveApiError(401);
  assert.equal(error.status, 401);
  assert.equal(error.name, 'DriveApiError');
  assert.match(error.message, /Sesi Google berakhir/);
});
