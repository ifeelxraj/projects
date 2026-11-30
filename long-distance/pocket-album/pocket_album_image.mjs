const PREFIX = 'data:image/jpeg;base64,';
export function jpegData(url) {
  if (typeof url !== 'string' || url.length > 290000 || !url.startsWith(PREFIX))
    throw new Error('Expected a resized JPEG keepsake.');
  const b64 = url.slice(PREFIX.length);
  if (b64.length % 4 || !/^\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(b64))
    throw new Error('Invalid photo encoding.');
  const tail = atob(b64.slice(-8));
  if (!tail.endsWith('\xff\xd9')) throw new Error('Incomplete JPEG keepsake.');
  return url;
}

export function fit(width, height, max = 960) {
  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    width * height > 48_000_000
  )
    throw new Error('Image dimensions are too large or invalid.');
  const ratio = Math.min(1, max / Math.max(width, height));
  return [Math.max(1, Math.round(width * ratio)), Math.max(1, Math.round(height * ratio))];
}

export async function rasterFile(file) {
  if (!file || file.size < 8 || file.size > 10_000_000)
    throw new Error('Choose a JPEG, PNG or WebP up to 10 MB.');
  const h = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const hex = [...h].map((x) => x.toString(16).padStart(2, '0')).join('');
  if (
    hex.startsWith('ffd8ff') ||
    hex.startsWith('89504e470d0a1a0a') ||
    (hex.startsWith('52494646') && hex.slice(16, 24) === '57454250')
  )
    return file;
  throw new Error('Use an actual JPEG, PNG or WebP photo.');
}

export async function preparePhoto(file) {
  await rasterFile(file);
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('The browser could not decode this photo. Try another JPEG or PNG.');
  }
  try {
    const canvas = document.createElement('canvas');
    for (const edge of [960, 720, 480]) {
      [canvas.width, canvas.height] = fit(bitmap.width, bitmap.height, edge);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas is unavailable.');
      ctx.fillStyle = '#fffaf3';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL('image/jpeg', 0.78);
      if (url.length <= 290000) return jpegData(url);
    }
    throw new Error('Could not make a small enough keepsake.');
  } finally {
    bitmap.close();
  }
}
