const ALLOWED_RASTER_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

/**
 * Compresses an uploaded raster image (PNG/JPEG/WebP/GIF) directly in the browser
 * using a canvas so team logos stay lightweight (~10-35 KB) inside PostgreSQL.
 */
export async function compressLogoToDataUrl(file: File, maxSize = 256): Promise<string> {
  if (!ALLOWED_RASTER_TYPES.has(file.type)) {
    throw new Error('Usa una imagen PNG, JPG, WebP o GIF.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('La imagen original debe pesar menos de 5 MB.');
  }

  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer la imagen.'));
      }
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('No se pudo procesar la imagen.'));
    el.src = rawUrl;
  });

  const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
  const targetW = Math.max(1, Math.round((img.width || maxSize) * scale));
  const targetH = Math.max(1, Math.round((img.height || maxSize) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Tu navegador no permite optimizar imágenes.');
  }
  ctx.clearRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  // Prefer WebP with transparency support; fall back to PNG if needed.
  const webp = canvas.toDataURL('image/webp', 0.86);
  const out = webp.startsWith('data:image/webp;base64,')
    ? webp
    : canvas.toDataURL('image/png');

  if (out.length > 420_000) {
    return canvas.toDataURL('image/jpeg', 0.78);
  }
  return out;
}
