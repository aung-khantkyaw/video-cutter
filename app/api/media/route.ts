import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const imagePath = searchParams.get('path');

  if (!imagePath || imagePath.includes('..')) {
    return new NextResponse('Invalid file', { status: 400 });
  }

  const fullPath = path.join(path.normalize(process.cwd() + '\\tmp\\video-cutter'), imagePath);

  if (!fs.existsSync(fullPath)) {
    return new NextResponse('File not found', { status: 404 });
  }

  const fileBuffer = fs.readFileSync(fullPath);

  return new NextResponse(fileBuffer, {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000',
    },
  });
}