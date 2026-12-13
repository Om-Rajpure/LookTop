import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { NextResponse } from 'next/server';

const MEDIA_DIR = path.join(os.tmpdir(), 'looktop-uploaded-media');

const MIME_BY_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const safeName = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, '');
  if (!safeName || safeName !== filename) {
    return NextResponse.json({ error: 'Invalid filename' }, { status: 400 });
  }

  const ext = path.extname(safeName).toLowerCase();
  const contentType = MIME_BY_EXT[ext];
  if (!contentType) {
    return NextResponse.json({ error: 'Unsupported media format' }, { status: 400 });
  }

  try {
    const mediaDir = process.env.LOOKTOP_MEDIA_DIR?.trim() || MEDIA_DIR;
    const filePath = path.join(/* webpackIgnore: true */ mediaDir, safeName);
    let bytes: Buffer;
    try {
      bytes = await fs.readFile(filePath);
    } catch {
      const fallbackPath = path.join(MEDIA_DIR, safeName);
      bytes = await fs.readFile(fallbackPath);
    }
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'",
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Media not found' }, { status: 404 });
  }
}
