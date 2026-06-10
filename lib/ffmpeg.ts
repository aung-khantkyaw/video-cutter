import { spawn } from 'child_process';
import fs from 'fs/promises';
import path from 'path';

export function spawnFFmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', args);
    const segment_times = [];

    proc.stdout.on('data', (data) => console.log(`stdout: ${data}`));
    // proc.stderr.on('data', (data) => console.log(`FFmpeg: ${data.toString()}`));
    proc.stderr.on('data', (data) => {
      const str = data.toString();
      const timeMatch = str.match(/pts_time:([0-9.]+)/);
      if (timeMatch) {
        segment_times.push(timeMatch[1]);
        console.log(`Current segment time: ${timeMatch[1]}`);
      }
    });

    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg exited with code ${code}`));
    });
  });
}

export async function cut(
  inputPath: string,
  from: string,
  to: string,
  outputPath: string
): Promise<void> {
  await spawnFFmpeg([
    '-ss', from,
    '-to', to,
    '-i', inputPath,
    '-c', 'copy',
    outputPath,
  ]);
}

export async function concat(
  segmentPaths: string[],
  outputPath: string,
  listFilePath: string
): Promise<void> {
  const listContent = segmentPaths
    .map(p => {
      const safePath = p.replace(/\\/g, '/');
      return `file '${safePath}'`;
    })
    .join('\n');
    
  await fs.writeFile(listFilePath, listContent, 'utf-8');

  await spawnFFmpeg([
    '-f', 'concat',
    '-safe', '0',
    '-i', listFilePath,
    '-c', 'copy',
    '-y', 
    outputPath,
  ]);
}

export async function generateThumbnails(
  inputPath: string, 
  outputDir: string, 
  jobId: string
): Promise<string[]> {
  const thumbDir = path.join(outputDir, `${jobId}_thumbs`);
  await fs.mkdir(thumbDir, { recursive: true });

  const outputPattern = path.join(thumbDir, 'thumb_%04d.jpg');

  await spawnFFmpeg([
    '-i', inputPath,
    '-vf',  "select='gt(scene,0.3)',scale=160:90", 
    '-vsync', 'vfr', 
    '-frame_pts', '1',
    outputPattern
  ]);

  const files = await fs.readdir(thumbDir);

  const thumbnailsFolder = path.basename(outputDir);

  const thumbnails = files
    .filter(file => file.endsWith('.jpg'))
    .sort() 
    .map(file => `/api/media?path=${thumbnailsFolder}/${jobId}_thumbs/${file}`); 

  return thumbnails;
}