export function captureCompressedSelfieFromVideo(
  video: HTMLVideoElement,
  maxWidth = 420,
  quality = 0.65
): string {
  const vw = video.videoWidth || 640;
  const vh = video.videoHeight || 480;
  const scale = Math.min(1, maxWidth / vw);
  const width = Math.round(vw * scale);
  const height = Math.round(vh * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Kanvas kamera tidak tersedia di perangkat ini.');
  }

  // Mirror horizontally to match front-facing selfie preview
  ctx.translate(width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, width, height);

  return canvas.toDataURL('image/jpeg', quality);
}

export async function compressImageFileToSelfie(
  file: File,
  maxWidth = 420,
  quality = 0.65
): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Format gambar tidak valid.'));
    el.src = dataUrl;
  });

  const scale = Math.min(1, maxWidth / (img.width || maxWidth));
  const width = Math.round((img.width || maxWidth) * scale);
  const height = Math.round((img.height || maxWidth) * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Kanvas kompresi tidak tersedia.');
  }
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

export function createVerifiedSnapshotPlaceholder(
  employeeName: string,
  badgeLabel: string,
  accentHex = '#4F46E5'
): string {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 270;
  const ctx = canvas.getContext('2d');
  if (!ctx) return 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';

  const grad = ctx.createLinearGradient(0, 0, 360, 270);
  grad.addColorStop(0, '#0F172A');
  grad.addColorStop(1, '#1E293B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 360, 270);

  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(180, 108, 44, 0, Math.PI * 2);
  ctx.fill();

  const initials = employeeName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'ST';

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initials, 180, 110);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 15px sans-serif';
  ctx.fillText(employeeName, 180, 178);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 12px monospace';
  ctx.fillText(badgeLabel, 180, 204);

  return canvas.toDataURL('image/jpeg', 0.72);
}
