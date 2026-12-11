export async function compressImageFile(
  file: File,
  maxDimension = 1000
): Promise<{ dataUrl: string; mimeType: 'image/webp' | 'image/jpeg' }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona un archivo de imagen válido (JPG, PNG o WebP).');
  }

  const imageBitmap = await loadImageFromFile(file);
  const scale = Math.min(1, maxDimension / Math.max(imageBitmap.width, imageBitmap.height));
  const targetWidth = Math.max(1, Math.round(imageBitmap.width * scale));
  const targetHeight = Math.max(1, Math.round(imageBitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo procesar la imagen en el navegador.');
  }

  ctx.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);

  const tryEncode = (mime: 'image/webp' | 'image/jpeg', quality: number) =>
    canvas.toDataURL(mime, quality);

  let mimeType: 'image/webp' | 'image/jpeg' = 'image/webp';
  let dataUrl = tryEncode('image/webp', 0.85);
  if (!dataUrl.startsWith('data:image/webp')) {
    mimeType = 'image/jpeg';
    dataUrl = tryEncode('image/jpeg', 0.85);
  }

  let quality = 0.78;
  while (dataUrl.length > 330000 && quality >= 0.4) {
    dataUrl = tryEncode(mimeType, quality);
    quality -= 0.12;
  }

  if (dataUrl.length > 345000) {
    throw new Error('La imagen sigue siendo demasiado pesada tras comprimirla. Prueba con una más pequeña.');
  }

  return { dataUrl, mimeType };
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo local.'));
    reader.readAsDataURL(file);
  });
}

export function resolveImageSrc(
  ref: string,
  mediaCache: Record<string, string>
): string {
  if (!ref) return '';
  if (ref.startsWith('media:')) {
    const id = ref.slice('media:'.length);
    return mediaCache[id] || '';
  }
  return ref;
}

export function isValidImageInput(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= 500 &&
    /^(https?:\/\/.+|\/src\/assets\/.+|media:[a-zA-Z0-9_-]+)$/.test(trimmed)
  );
}

export function normalizeWebUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.includes('@') && !trimmed.includes('/')) {
    return `mailto:${trimmed}`;
  }
  return `https://${trimmed}`;
}
