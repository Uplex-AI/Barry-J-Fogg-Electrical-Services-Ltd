export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_ENQUIRY_PHOTOS = 4;

export type ImageMime = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';

export function detectImageMime(bytes: Uint8Array): ImageMime | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'image/png';
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return 'image/gif';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

export function safeFileName(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? 'photo';
  const clean = base.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  return clean || 'photo';
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

export function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const out = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) out[index] = binary.charCodeAt(index);
  return out;
}

export async function readImageFile(file: File): Promise<{ bytes: Uint8Array; mimeType: ImageMime; name: string }> {
  if (file.size <= 0) throw new Error('Choose an image file.');
  if (file.size > MAX_PHOTO_BYTES) throw new Error('Each image must be 5 MB or smaller.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = detectImageMime(bytes);
  if (!mimeType) throw new Error('Upload a JPEG, PNG, WEBP or GIF image.');
  return { bytes, mimeType, name: safeFileName(file.name || 'photo') };
}
