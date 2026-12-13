import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { authorizeAdminRequest, extractClientIp, recordAdminAuditEvent } from '@/lib/admin-auth';

const MEDIA_DIR = path.join(os.tmpdir(), 'looktop-uploaded-media');
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

function detectImageExtension(buf: Uint8Array): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return { ext: '.png', mime: 'image/png' };
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  // WEBP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }
  return null;
}

export async function POST(request: Request) {
  const auth = await authorizeAdminRequest(request, {
    anyPermissions: ['catalog:write', 'store:cms'],
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_MULTIPART', message: 'Expected multipart image upload.' } },
      { status: 400 }
    );
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: { code: 'FILE_REQUIRED', message: 'Image file is required.' } },
      { status: 400 }
    );
  }

  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: { code: 'FILE_SIZE_INVALID', message: 'Image must be between 1 byte and 5 MB.' } },
      { status: 400 }
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const detected = detectImageExtension(bytes);
  if (!detected) {
    return NextResponse.json(
      {
        error: {
          code: 'UNSUPPORTED_FILE_TYPE',
          message: 'Only valid PNG, JPEG, and WEBP images are allowed.',
        },
      },
      { status: 400 }
    );
  }

  const mediaDir = process.env.LOOKTOP_MEDIA_DIR?.trim() || MEDIA_DIR;
  await fs.mkdir(mediaDir, { recursive: true });
  const safeName = `lt_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${detected.ext}`;
  const targetPath = path.join(/* webpackIgnore: true */ mediaDir, safeName);
  await fs.writeFile(targetPath, bytes);

  await recordAdminAuditEvent({
    actorStaffId: auth.context.staffId,
    actorEmail: auth.context.email,
    actorRole: auth.context.activeRole,
    action: 'MEDIA_UPLOADED',
    targetType: 'MEDIA',
    targetId: safeName,
    previousValue: null,
    updatedValue: { mime: detected.mime, sizeBytes: file.size },
    ipAddress: extractClientIp(request),
  });

  return NextResponse.json(
    {
      url: `/api/media/${safeName}`,
      mime: detected.mime,
      sizeBytes: file.size,
    },
    { status: 201 }
  );
}
