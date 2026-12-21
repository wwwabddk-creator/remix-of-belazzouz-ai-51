export type InteractiveHistoryMessage = { role: "user" | "assistant"; content: string };

const COMPLETE_FENCE = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g;
const RAW_HTML_DOCUMENT = /(?:<!doctype\s+html\b[^>]*>\s*)?<html\b[^>]*>[\s\S]*?<\/html\s*>/i;

export function isInteractiveHtml(code: string, language = ""): boolean {
  const normalizedLanguage = language.trim().toLowerCase();
  return ["html", "htm"].includes(normalizedLanguage) || /^(?:\s*<!doctype\s+html\b|\s*<html\b)/i.test(code);
}

export function isBuildingInteractiveApp(content: string): boolean {
  const remaining = content.replace(COMPLETE_FENCE, "");
  const openFence = /```([a-zA-Z0-9_-]*)\n?([\s\S]*)$/.exec(remaining);
  if (openFence && isInteractiveHtml(openFence[2] ?? "", openFence[1] ?? "")) return true;
  const trimmed = remaining.trimStart();
  return isInteractiveHtml(trimmed) && !/<\/html\s*>/i.test(trimmed);
}

export function compactInteractiveAppContent(content: string, placeholder: string): string {
  const compacted = content.replace(COMPLETE_FENCE, (fence, language: string, code: string) =>
    isInteractiveHtml(code, language) ? placeholder : fence,
  );
  const trimmed = compacted.trimStart();
  return isInteractiveHtml(trimmed) && RAW_HTML_DOCUMENT.test(compacted)
    ? compacted.replace(RAW_HTML_DOCUMENT, placeholder)
    : compacted;
}

export function compactInteractiveAppHistory(
  messages: InteractiveHistoryMessage[],
  lang: "en" | "ar",
): InteractiveHistoryMessage[] {
  const placeholder = lang === "ar" ? "[تم إنشاء الأداة التفاعلية]" : "[Interactive tool created]";
  return messages.map((message) => ({
    role: message.role,
    content: message.role === "assistant" ? compactInteractiveAppContent(message.content, placeholder) : message.content,
  }));
}
