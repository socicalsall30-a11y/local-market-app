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
      (blob) => (blob ? resolve(blob) : reject(new Error("Image compress failed"))),
      "image/jpeg",
      quality
    );
  });
}

import { getSupabase } from "./supabase";

// Registration uses a stable key so the same owner can replace a staged photo before saving.
export async function uploadPhoto(file: File, userId: string, name: string): Promise<string> {
  const blob = await compressImage(file);
  const sb = getSupabase();
  const path = `${userId}/${name}.jpg`;
  const { error } = await sb.storage.from("photos").upload(path, blob, { upsert: true, contentType: "image/jpeg" });
  if (error) throw error;
  return `${sb.storage.from("photos").getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
}

// Profile edits use immutable object paths, so cached public URLs refresh immediately.
// The database trigger remains authoritative for the owner-photo cooldown.
export async function uploadPhotoVersioned(file: File, userId: string, kind: "owner" | "shop"): Promise<string> {
  const blob = await compressImage(file);
  const sb = getSupabase();
  const uniqueId = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const path = `${userId}/${kind}-${uniqueId}.jpg`;
  const { error } = await sb.storage.from("photos").upload(path, blob, { upsert: false, contentType: "image/jpeg" });
  if (error) throw error;
  return sb.storage.from("photos").getPublicUrl(path).data.publicUrl;
}
