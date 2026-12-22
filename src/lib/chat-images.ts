export const MAX_CHAT_IMAGES = 4;
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_IMAGE_DATA_LENGTH = Math.ceil(MAX_IMAGE_BYTES / 3) * 4 + 64;
export const MAX_CHAT_BODY_LENGTH = MAX_CHAT_IMAGES * MAX_IMAGE_DATA_LENGTH + 4_000_000;

export type ChatImageMessage = { role: "user" | "assistant"; content: string; images?: string[] };
type ImageAttachment = { url: string; name: string; type: string; size: number; analysisDataUrl?: string };

export function imageDimensions(width: number, height: number) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) throw new Error("Invalid image dimensions");
  const scale = Math.min(1, 4096 / Math.max(width, height), Math.sqrt(12_000_000 / (width * height)));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export function imageOnlyPrompt(lang: "en" | "ar") {
  return lang === "ar" ? "حلّل الصور المرفقة بعمق: صف التفاصيل والعناصر البصرية، واستخرج النصوص الظاهرة بدقة، وقدّم شرحاً منظماً مع توضيح أي أجزاء غير مقروءة." : "Analyze the attached images in depth: describe visual details and elements, accurately transcribe visible text, and provide an organized explanation noting anything unreadable.";
}

function asDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read image"));
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.readAsDataURL(blob);
  });
}

// Called only from upload/send handlers; no browser globals during SSR.
export async function prepareImageForAnalysis(file: Blob): Promise<{ blob: Blob; dataUrl: string }> {
  if (file.size > 40 * 1024 * 1024) throw new Error("الصورة كبيرة جداً؛ اختر صورة أصغر من 40 MB. Image must be smaller than 40 MB.");
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => { throw new Error("تعذر قراءة الصورة. استخدم JPEG أو PNG أو WebP. Could not read image; use JPEG, PNG or WebP."); });
  try {
    const dimensions = imageDimensions(bitmap.width, bitmap.height);
    if (dimensions.width === bitmap.width && dimensions.height === bitmap.height && file.size <= MAX_IMAGE_BYTES && ["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      return { blob: file, dataUrl: await asDataUrl(file) };
    }
    const canvas = document.createElement("canvas");
    canvas.width = dimensions.width; canvas.height = dimensions.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare image");
    context.fillStyle = "white"; context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingEnabled = true; context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.95, 0.9, 0.85]) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob && blob.size <= MAX_IMAGE_BYTES) return { blob, dataUrl: await asDataUrl(blob) };
    }
    throw new Error("تعذر تهيئة الصورة مع الحفاظ على وضوحها؛ اختر صورة أصغر. Please choose a smaller image.");
  } finally { bitmap.close(); }
}

export function readImageAttachments(value: unknown): ImageAttachment[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is ImageAttachment => item !== null && typeof item === "object" && typeof item.url === "string" && typeof item.name === "string" && typeof item.type === "string" && typeof item.size === "number");
}

export async function withChatImages(
  messages: ChatImageMessage[],
  originals: { attachments?: ImageAttachment[] }[],
  lang: "en" | "ar",
  ownedUploadPrefix: string,
): Promise<ChatImageMessage[]> {
  const result = messages.map((message) => ({ ...message }));
  let remaining = MAX_CHAT_IMAGES;
  for (let i = result.length - 1; i >= 0 && remaining > 0; i--) {
    const message = result[i];
    if (!message || message.role !== "user") continue;
    const attachments = originals[i]?.attachments?.filter((a) => a.type.startsWith("image/")) ?? [];
    const images: string[] = [];
    for (const attachment of attachments.slice(0, remaining)) {
      if (!attachment.url.startsWith(ownedUploadPrefix)) throw new Error("Invalid image attachment");
      if (attachment.analysisDataUrl) images.push(attachment.analysisDataUrl);
      else {
        const response = await fetch(attachment.url);
        if (!response.ok) throw new Error("تعذر تحميل الصورة؛ أعد رفعها. Could not load image; please attach it again.");
        images.push((await prepareImageForAnalysis(await response.blob())).dataUrl);
      }
    }
    if (images.length) {
      message.images = images;
      if (!message.content.trim() || /^📎 \d+ file\(s\)$/.test(message.content)) message.content = imageOnlyPrompt(lang);
      remaining -= images.length;
    }
  }
  return result;
}