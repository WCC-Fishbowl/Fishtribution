import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';
import sharp from 'sharp';

const require = createRequire(import.meta.url);

function fixture(user) {
  const photoKey = 'profile/fixture.jpg';
  const operations = [];
  const mocks = {
    'files-sdk': {
      Files: class {
        async download(key) {
          operations.push(['download', key]);
          return new Blob(['photo']);
        }
        async upload(key) { operations.push(['upload', key]); }
      },
    },
    'files-sdk/neon': { neon: options => options },
    '@/lib/auth/guard': { authServer: async () => user && { user } },
    '@/lib/db': {
      getUserProfile: async session => session.user.id === 'owner'
        ? { profile_image_key: photoKey, photo_supported: true } : null,
      provisionUser: async () => {},
      saveProfileImage: async (session, key) => { operations.push(['save', session.user.id, key]); },
    },
  };
  const source = readFileSync(new URL('../app/api/profile/photo/route.ts', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, target: ts.ScriptTarget.ES2022 },
  });
  const route = { exports: {} };
  new Function('require', 'module', 'exports', outputText)(id => mocks[id] ?? require(id), route, route.exports);
  return { ...route.exports, operations };
}

const url = 'http://localhost/api/profile/photo';

test('profile picture access is session scoped and cross-origin requests cannot upload', async () => {
  const guest = fixture(null);
  const other = fixture({ id: 'other' });
  const owner = fixture({ id: 'owner' });
  assert.equal((await guest.GET()).status, 404);
  assert.equal((await other.GET()).status, 404);
  assert.equal((await guest.POST(new Request(url, { method: 'POST' }))).status, 401);
  assert.equal((await owner.POST(new Request(url, { method: 'POST' }))).status, 403);
  assert.deepEqual([...guest.operations, ...other.operations, ...owner.operations], []);
  const image = await owner.GET();
  assert.equal(image.status, 200);
  assert.equal(image.headers.get('cache-control'), 'private, no-store');
});

test('profile picture upload rejects mislabeled data and persists an owner-derived key', async () => {
  const owner = fixture({ id: 'owner' });
  const png = await sharp({ create: { width: 2, height: 2, channels: 3, background: 'red' } }).png().toBuffer();
  function upload(bytes) {
    const form = new FormData();
    form.set('photo', new File([bytes], 'profile.png', { type: 'image/png' }));
    return owner.POST(new Request(url, { method: 'POST', headers: { origin: 'http://localhost', 'content-length': '512' }, body: form }));
  }
  assert.equal((await upload('not an image')).status, 400);
  assert.deepEqual(owner.operations, []);
  assert.equal((await upload(png)).status, 204);
  const [, key] = owner.operations[0];
  assert.match(key, /^profile\/[a-f0-9]{64}\.jpg$/);
  assert.deepEqual(owner.operations, [['upload', key], ['save', 'owner', key]]);
});
