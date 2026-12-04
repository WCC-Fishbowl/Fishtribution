import { createHash } from 'node:crypto';
import { Files } from 'files-sdk';
import { neon } from 'files-sdk/neon';
import sharp from 'sharp';
import { authServer } from '@/lib/auth/guard';
import { getUserProfile, provisionUser, saveProfileImage } from '@/lib/db';

const files = new Files({ adapter: neon({ bucket: 'private-user-catch-photos' }) });
const headers = { 'Cache-Control': 'private, no-store' };
const maxFileSize = 4 * 1024 * 1024;

export async function GET() {
  const session = await authServer();
  const profile = session && await getUserProfile(session);
  if (!profile?.profile_image_key) return new Response(null, { status: 404, headers });
  const photo = await files.download(profile.profile_image_key);
  return new Response(await photo.arrayBuffer(), { headers: { ...headers, 'Content-Type': 'image/jpeg' } });
}

export async function POST(request: Request) {
  const session = await authServer();
  if (!session) return new Response(null, { status: 401, headers });
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return new Response(null, { status: 403, headers });
  }
  const size = Number(request.headers.get('content-length'));
  if (!size || size > maxFileSize + 8192) return new Response(null, { status: 413, headers });

  let bytes: Buffer;
  try {
    const file = (await request.formData()).get('photo');
    if (!(file instanceof File) || file.size > maxFileSize || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      return new Response(null, { status: 400, headers });
    }
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 25_000_000 });
    if (!['jpeg', 'png', 'webp'].includes((await image.metadata()).format ?? '')) {
      return new Response(null, { status: 400, headers });
    }
    bytes = await image.rotate().resize(256, 256).jpeg({ quality: 82 }).toBuffer();
  } catch {
    return new Response(null, { status: 400, headers });
  }

  const key = `profile/${createHash('sha256').update(session.user.id).digest('hex')}.jpg`;
  await provisionUser(session);
  if (!(await getUserProfile(session))?.photo_supported) {
    return new Response(null, { status: 503, headers });
  }
  await files.upload(key, bytes, { contentType: 'image/jpeg' });
  await saveProfileImage(session, key);
  return new Response(null, { status: 204, headers });
}
