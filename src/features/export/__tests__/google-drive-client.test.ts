import test from 'node:test';
import assert from 'node:assert/strict';
import { createGoogleDriveClient } from '../google-drive-client.ts';
import { DRIVE_FOLDER_NAME, DriveApiError } from '../../../lib/drive.ts';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function textResponse(body: string, status = 200): Response {
  return new Response(body, { status });
}

function mockFetch(handler: (url: string, init: RequestInit) => Response | Promise<Response>) {
  let calls: { url: string; init: RequestInit }[] = [];
  const fn = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const requestInit = init ?? {};
    calls.push({ url, init: requestInit });
    return handler(url, requestInit);
  }) as unknown as typeof fetch;
  return {
    fn,
    get calls() {
      return calls;
    },
    reset() {
      calls = [];
    },
  };
}

function headerValue(init: RequestInit, name: string): string | undefined {
  const headers = init.headers;
  if (!headers) return undefined;
  if (headers instanceof Headers) return headers.get(name) ?? undefined;
  if (Array.isArray(headers)) {
    return headers.find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];
  }
  return (headers as Record<string, string>)[name];
}

test('ensureFolder returns existing folder id and caches it', async () => {
  const mock = mockFetch(() => jsonResponse({ files: [{ id: 'folder-1', name: DRIVE_FOLDER_NAME }] }));
  const client = createGoogleDriveClient({
    getAccessToken: async () => 'token',
    fetchImpl: mock.fn,
  });

  assert.equal(await client.ensureFolder(), 'folder-1');
  assert.equal(await client.ensureFolder(), 'folder-1');
  assert.equal(mock.calls.length, 1);
  assert.equal(headerValue(mock.calls[0].init, 'Authorization'), 'Bearer token');
});

test('ensureFolder creates folder when missing', async () => {
  const mock = mockFetch((_url, init) => {
    if (init.method === 'POST') return jsonResponse({ id: 'folder-new' });
    return jsonResponse({ files: [] });
  });
  const client = createGoogleDriveClient({
    getAccessToken: async () => 'token',
    fetchImpl: mock.fn,
  });

  assert.equal(await client.ensureFolder(), 'folder-new');
  assert.equal(mock.calls.length, 2);
  assert.match(mock.calls[0].url, /q=/);
  const createCall = mock.calls[1];
  assert.equal(createCall.init.method, 'POST');
  const body = JSON.parse(String(createCall.init.body));
  assert.equal(body.name, DRIVE_FOLDER_NAME);
  assert.equal(body.mimeType, 'application/vnd.google-apps.folder');
});

test('listBackups queries folder children ordered by modifiedTime desc', async () => {
  const mock = mockFetch((url) => {
    if (url.includes('/files?')) {
      return jsonResponse({
        files: [
          { id: 'b', name: 'b.json', modifiedTime: '2026-12-02T00:00:00.000Z', size: '20' },
          { id: 'a', name: 'a.json', modifiedTime: '2026-12-01T00:00:00.000Z', size: '10' },
        ],
      });
    }
    return jsonResponse({ files: [{ id: 'folder-1' }] });
  });
  const client = createGoogleDriveClient({
    getAccessToken: async () => 'token',
    fetchImpl: mock.fn,
  });

  const files = await client.listBackups();
  assert.equal(files.length, 2);
  assert.equal(files[0].id, 'b');
  const listUrl = mock.calls.find((call) => call.url.includes("name%20contains"))?.url ?? '';
  assert.match(listUrl, /orderBy=modifiedTime%20desc/);
  assert.match(listUrl, /fields=files\(id%2Cname%2Csize%2CmodifiedTime\)/);
});

test('uploadBackup sends multipart body with metadata and content', async () => {
  const mock = mockFetch((url, init) => {
    if (url.includes('/upload/')) {
      return jsonResponse({
        id: 'file-1',
        name: 'backup.json',
        modifiedTime: '2026-12-26T00:00:00.000Z',
        size: '12',
      });
    }
    if (init.method === 'POST') return jsonResponse({ id: 'folder-1' });
    return jsonResponse({ files: [] });
  });
  const client = createGoogleDriveClient({
    getAccessToken: async () => 'token',
    fetchImpl: mock.fn,
  });

  const file = await client.uploadBackup('backup.json', '{"hello":1}');
  assert.equal(file.id, 'file-1');
  const uploadCall = mock.calls.find((call) => call.url.includes('/upload/'));
  assert.ok(uploadCall);
  assert.equal(uploadCall.init.method, 'POST');
  assert.match(String(headerValue(uploadCall.init, 'Content-Type')), /^multipart\/related; boundary=/);
  const body = String(uploadCall.init.body);
  assert.match(body, /"parents":\["folder-1"\]/);
  assert.match(body, /\{"hello":1\}/);
});

test('uploadBackup recreates folder once when upload returns 404', async () => {
  let uploadCount = 0;
  const mock = mockFetch((url, init) => {
    if (url.includes('/upload/')) {
      uploadCount += 1;
      if (uploadCount === 1) return jsonResponse({ error: 'not found' }, 404);
      return jsonResponse({ id: 'file-2', name: 'backup.json', modifiedTime: '2026-12-26T00:00:00.000Z' });
    }
    if (init.method === 'POST') return jsonResponse({ id: 'folder-2' });
    return jsonResponse({ files: [{ id: 'folder-1' }] });
  });
  const client = createGoogleDriveClient({
    getAccessToken: async () => 'token',
    fetchImpl: mock.fn,
  });

  const file = await client.uploadBackup('backup.json', '{}');
  assert.equal(file.id, 'file-2');
  assert.equal(uploadCount, 2);
});

test('downloadBackup requests alt=media and returns text', async () => {
  const mock = mockFetch(() => textResponse('{"backup":true}'));
  const client = createGoogleDriveClient({
    getAccessToken: async () => 'token',
    fetchImpl: mock.fn,
  });

  assert.equal(await client.downloadBackup('file-1'), '{"backup":true}');
  assert.match(mock.calls[0].url, /\/files\/file-1\?alt=media$/);
});

test('deleteBackup treats 404 as success', async () => {
  const mock = mockFetch(() => new Response(null, { status: 404 }));
  const client = createGoogleDriveClient({
    getAccessToken: async () => 'token',
    fetchImpl: mock.fn,
  });

  await client.deleteBackup('file-1');
  assert.equal(mock.calls[0].init.method, 'DELETE');
});

test('authorized request retries once with fresh token on 401', async () => {
  let tokenCalls = 0;
  let fetchCalls = 0;
  const mock = mockFetch(() => {
    fetchCalls += 1;
    if (fetchCalls === 1) return new Response(null, { status: 401 });
    return jsonResponse({ files: [{ id: 'folder-1' }] });
  });
  const client = createGoogleDriveClient({
    getAccessToken: async (force) => {
      tokenCalls += 1;
      return force ? 'fresh-token' : 'old-token';
    },
    fetchImpl: mock.fn,
  });

  assert.equal(await client.ensureFolder(), 'folder-1');
  assert.equal(tokenCalls, 2);
  assert.equal(headerValue(mock.calls[1].init, 'Authorization'), 'Bearer fresh-token');
});

test('request throws DriveApiError when still 401 after retry', async () => {
  const mock = mockFetch(() => new Response(null, { status: 401 }));
  const client = createGoogleDriveClient({
    getAccessToken: async () => 'token',
    fetchImpl: mock.fn,
  });

  await assert.rejects(client.listBackups(), (error: unknown) => {
    assert.ok(error instanceof DriveApiError);
    assert.equal(error.status, 401);
    return true;
  });
});

test('network failure maps to Indonesian connection message', async () => {
  const failingFetch = (async () => {
    throw new TypeError('Network request failed');
  }) as unknown as typeof fetch;
  const client = createGoogleDriveClient({
    getAccessToken: async () => 'token',
    fetchImpl: failingFetch,
  });

  await assert.rejects(client.listBackups(), /Tidak dapat terhubung ke Google Drive/);
});

test('pruneBackups deletes old files beyond max and swallows failures', async () => {
  const files = Array.from({ length: 12 }, (_, index) => ({
    id: `file-${index}`,
    name: `money-tracker-backup-${index}.json`,
    modifiedTime: `2026-12-${String(index + 1).padStart(2, '0')}T00:00:00.000Z`,
  }));
  const deleted: string[] = [];
  const mock = mockFetch((url, init) => {
    if (init.method === 'DELETE') {
      deleted.push(url);
      return new Response(null, { status: 204 });
    }
    if (url.includes('/files?')) return jsonResponse({ files });
    return jsonResponse({ files: [{ id: 'folder-1' }] });
  });
  const client = createGoogleDriveClient({
    getAccessToken: async () => 'token',
    fetchImpl: mock.fn,
  });

  const removed = await client.pruneBackups(10);
  assert.equal(removed, 2);
  assert.deepEqual(deleted, [
    'https://www.googleapis.com/drive/v3/files/file-0',
    'https://www.googleapis.com/drive/v3/files/file-1',
  ]);
});

test('pruneBackups returns zero when listing fails', async () => {
  const failingFetch = (async () => {
    throw new TypeError('offline');
  }) as unknown as typeof fetch;
  const client = createGoogleDriveClient({
    getAccessToken: async () => 'token',
    fetchImpl: failingFetch,
  });

  assert.equal(await client.pruneBackups(), 0);
});
