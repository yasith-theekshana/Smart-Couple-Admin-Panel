import type { SupabaseClient } from '@supabase/supabase-js';

const bucket = 'article-covers';
const imageTypes = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const;

export const acceptedCoverTypes = Object.keys(imageTypes).join(',');
export const maxCoverBytes = 5 * 1024 * 1024;

export function coverFileError(file: File) {
  if (!Object.hasOwn(imageTypes, file.type)) return 'coverUploadType';
  if (!file.size || file.size > maxCoverBytes) return 'coverUploadSize';
}

export async function uploadCover(client: SupabaseClient, file: File) {
  const issue = coverFileError(file);
  if (issue) throw new Error(issue);

  const storage = client.storage.from(bucket);
  const extension = imageTypes[file.type as keyof typeof imageTypes];
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await storage.upload(path, file, {
    contentType: file.type,
    cacheControl: '86400',
    upsert: false,
  });
  if (error) {
    const code = error.statusCode;
    if (String(code) === '404' || error.message.toLowerCase().includes('bucket not found')) {
      throw new Error('coverUploadSetup');
    }
    throw new Error('coverUploadFailed');
  }
  return storage.getPublicUrl(path).data.publicUrl;
}
