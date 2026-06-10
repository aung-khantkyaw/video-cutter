import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import { Readable } from 'stream';
import path from 'path';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const fileName = searchParams.get('file');

  if (!fileName || fileName.includes('..')) {
    return new NextResponse('Invalid file', { status: 400 });
  }

  const tmpDir = path.normalize(process.cwd() + '\\tmp\\video-cutter');
  const filePath = path.join(tmpDir, fileName);

  if (!fs.existsSync(filePath)) {
    return new NextResponse('File not found', { status: 404 });
  }

  const stat = fs.statSync(filePath);
  const fileStream = fs.createReadStream(filePath);

  const readableStream = Readable.toWeb(fileStream) as ReadableStream;

  return new NextResponse(readableStream, {
    headers: {
      'Content-Disposition': `attachment; filename="${fileName}"`,
      'Content-Type': 'video/mp4',
      'Content-Length': stat.size.toString(),
    },
  });
}