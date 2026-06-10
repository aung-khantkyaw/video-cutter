export function ts2s(t: string): number {
  const p = t.split(":").map(Number);
  return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1];
}

export function durLabel(a: string, b: string): string {
  const d = ts2s(b) - ts2s(a);
  if (d < 60) return d + "s";
  const m = Math.floor(d / 60);
  const s = d % 60;
  return s ? m + "m " + s + "s" : m + "m";
}

export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
  const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
}