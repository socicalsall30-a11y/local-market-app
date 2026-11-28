// Resize + compress photos in the browser so uploads stay tiny (good for 2G/3G users and free storage).
export async function compressImage(file: File, maxSize = 800, quality = 0.75): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Image compress failed"))),
      "image/jpeg",
      quality
    );
  });
}

import { getSupabase } from "./supabase";

// Compress then upload to the public "photos" bucket under <userId>/<name>.jpg. Returns public URL.
export async function uploadPhoto(file: File, userId: string, name: string): Promise<string> {
  const blob = await compressImage(file);
  const sb = getSupabase();
  const path = `${userId}/${name}.jpg`;
  const { error } = await sb.storage.from("photos").upload(path, blob, { upsert: true, contentType: "image/jpeg" });
  if (error) throw error;
  return `${sb.storage.from("photos").getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
}
