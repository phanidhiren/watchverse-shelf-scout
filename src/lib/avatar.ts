/* Profile photo: crop to a centred square, shrink to 320px WebP, upload to the
   public "avatars" bucket under <user id>/, then save the URL on the profile. */
import { supabase } from "@/integrations/supabase/client";

const SIZE = 320;

async function toSquareWebp(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const sx = (bmp.width - side) / 2;
  const sy = (bmp.height - side) / 2;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, sx, sy, side, side, 0, 0, SIZE, SIZE);
  bmp.close?.();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/webp", 0.86));
  if (blob) return blob;
  return new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.88));
}

export async function uploadAvatar(userId: string, file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Pick an image file (JPG, PNG or WebP).");
  if (file.size > 15 * 1024 * 1024) throw new Error("That image is over 15 MB — pick a smaller one.");
  const blob = await toSquareWebp(file);
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/avatar-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("avatars").upload(path, blob, { contentType: blob.type, upsert: false });
  if (error) throw error;
  const url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  const { data: old } = await supabase.from("profiles").select("avatar_url").eq("id", userId).maybeSingle();
  const { error: pErr } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", userId);
  if (pErr) throw pErr;
  await removeStored(old?.avatar_url ?? null, userId);
  return url;
}

export async function removeAvatar(userId: string, current: string | null) {
  const { error } = await supabase.from("profiles").update({ avatar_url: null }).eq("id", userId);
  if (error) throw error;
  await removeStored(current, userId);
}

async function removeStored(url: string | null, userId: string) {
  const marker = "/storage/v1/object/public/avatars/";
  if (!url || !url.includes(marker)) return;
  const path = decodeURIComponent(url.split(marker)[1]!.split("?")[0]!);
  if (path.startsWith(userId + "/")) await supabase.storage.from("avatars").remove([path]);
}
