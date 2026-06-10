import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import { generateThumbnails } from '@/lib/ffmpeg';

export async function POST(request: NextRequest) {
  try {
    const { filename } = await request.json();

    if (!filename) {
      return NextResponse.json({ error: 'Filename is required' }, { status: 400 });
    }

    const tmpDir = path.normalize(process.cwd() + '\\tmp\\video-cutter');
    const inputPath = path.join(tmpDir, filename);
    const outputDir = path.join(tmpDir, `${filename}-thumbnails`);
    const jobId = Date.now().toString();

    const imageUrls = await generateThumbnails(inputPath, outputDir, jobId);

    return NextResponse.json({ thumbnails: imageUrls });
  } catch (error) {
    console.error('Thumbnail generation error:', error);
    return NextResponse.json({ error: 'Failed to generate thumbnails' }, { status: 500 });
  }
}