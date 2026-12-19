import { getSupabase } from "@/lib/supabase";
import { pageLang } from "@/lib/i18n";

/** An error message in the page's language. */
const say = (en: string, ja: string) => (pageLang() === "ja" ? ja : en);

/** A photo or file sent with a message, stored privately in Supabase Storage. Same shape as the app's. */
export type Attachment = { path: string; name: string; type: string; size: number | null };

const BUCKET = "ora-files";
const MAX_BYTES = 20 * 1024 * 1024;
const MAX_SIDE = 2048;

/** File types Ora (ElevenLabs) can read. */
const READABLE = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "application/pdf",
  "text/plain",
]);

/** What the file picker offers. */
export const ACCEPT = "image/*,application/pdf,text/plain,.pdf,.txt";

/**
 * Photos are saved as JPEG, no bigger than 2048 px on their longest side, so every photo is a type
 * Ora can read and uploads stay small. Browsers that can't open a format (HEIC outside Safari) say so.
 */
async function asJpeg(file: File): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(say("This browser can’t open that photo. Please choose a JPEG or PNG.", "このブラウザではその写真を開けません。JPEGかPNGを選んでください。"));
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error(say("That photo didn’t open. Please try another.", "その写真を開けませんでした。別の写真をお試しください。"));
  // JPEG has no transparency: put see-through parts on white instead of black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new Error(say("That photo didn’t open. Please try another.", "その写真を開けませんでした。別の写真をお試しください。"));
  const base = file.name.replace(/\.[^.]+$/, "") || "photo";
  return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
}

/** Photos become JPEGs; other files must already be a type Ora can read. */
export async function prepareFile(file: File): Promise<File> {
  const type = file.type || (/\.txt$/i.test(file.name) ? "text/plain" : /\.pdf$/i.test(file.name) ? "application/pdf" : "");
  const ready = type.startsWith("image/")
    ? await asJpeg(file)
    : READABLE.has(type)
      ? type === file.type
        ? file
        : new File([file], file.name, { type })
      : null;
  if (!ready) throw new Error(say("Ora can read photos, PDFs and text files.", "Oraが読めるのは、写真、PDF、テキストファイルです。"));
  if (ready.size > MAX_BYTES) throw new Error(say("That file is over 20 MB.", "ファイルが20MBを超えています。"));
  return ready;
}

/** Save the file privately in Supabase Storage, under the person's own folder. */
export async function storeAttachment(userId: string, file: File): Promise<Attachment> {
  const supabase = getSupabase();
  if (!supabase) throw new Error(say("You need to be logged in to send files.", "ファイルを送るにはログインが必要です。"));
  const safeName = file.name.replace(/[^\w.-]+/g, "_").slice(-80) || "file";
  const path = `${userId}/${crypto.randomUUID()}-${safeName}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error(error.message);
  return { path, name: file.name, type: file.type, size: file.size };
}

/** A short-lived link to show or open a stored file. */
export async function attachmentUrl(path: string): Promise<string> {
  const supabase = getSupabase();
  if (!supabase) throw new Error(say("Not logged in.", "ログインしていません。"));
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60);
  if (error) throw new Error(error.message);
  return data.signedUrl;
}
