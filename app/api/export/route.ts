import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { cut, concat } from '@/lib/ffmpeg';
import { ExportRequest } from '@/lib/types';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body: ExportRequest = await request.json();
    const { filename, segments } = body;

    if (!filename || !segments || segments.length === 0) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const tmpDir = path.normalize(process.cwd() + '\\tmp\\video-cutter');
    const jobId = Date.now().toString();
    
    await fs.mkdir(tmpDir, { recursive: true });

    const inputPath = path.join(tmpDir, filename);
    const segmentPaths: string[] = [];

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const segFileName = `${jobId}_seg_${i}.mp4`;
      const segOutPath = path.join(tmpDir, segFileName);
      
      await cut(inputPath, seg.from, seg.to, segOutPath);
      segmentPaths.push(segOutPath);
    }

    const listFilePath = path.join(tmpDir, `${jobId}_list.txt`);
    const outputPath = path.join(tmpDir, `${jobId}_output.mp4`);
    await concat(segmentPaths, outputPath, listFilePath);

    return NextResponse.json({ downloadUrl: `/api/download?file=${jobId}_output.mp4` });
  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json({ error: 'Export failed' }, { status: 500 });
  }
}