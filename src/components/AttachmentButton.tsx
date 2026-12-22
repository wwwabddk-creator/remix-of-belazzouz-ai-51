import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Paperclip } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { checkUploadBatch } from "@/lib/client-limits";
import { useAppPrefs } from "@/lib/app-prefs";
import { toast } from "sonner";
import { prepareImageForAnalysis } from "@/lib/chat-images";

export type Attachment = { url: string; name: string; type: string; size: number; analysisDataUrl?: string };

export function AttachmentButton({
  onUploaded,
  disabled,
  isSubscriber = false,
  prepareForAnalysis = false,
}: {
  onUploaded: (atts: Attachment[]) => void;
  disabled?: boolean;
  isSubscriber?: boolean;
  prepareForAnalysis?: boolean;
}) {
  const { user } = useAuth();
  const { lang } = useAppPrefs();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const pick = () => inputRef.current?.click();

  const handle = async (files: FileList | null) => {
    if (!files || !files.length || !user) return;
    const list = Array.from(files);
    // Limit only images toward the daily cap
    const imageCount = list.filter((f) => f.type.startsWith("image/")).length;
    const gate = checkUploadBatch(imageCount, isSubscriber, lang);
    if (!gate.ok) { toast.warning(gate.reason); return; }

    setBusy(true);
    try {
      const out: Attachment[] = [];
      for (const file of list) {
        const prepared = prepareForAnalysis && file.type.startsWith("image/") ? await prepareImageForAnalysis(file) : null;
        const uploadFile = prepared?.blob ?? file;
        const ext = prepared && uploadFile.type !== file.type ? "jpg" : file.name.split(".").pop()?.toLowerCase() || "bin";
        const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const up = await supabase.storage
          .from("uploads")
          .upload(path, uploadFile, { contentType: uploadFile.type || "application/octet-stream" });
        if (up.error) throw new Error(lang === "ar" ? "تعذر رفع الملف؛ حاول مجدداً." : "Could not upload file; please try again.");
        const { data } = supabase.storage.from("uploads").getPublicUrl(path);
        out.push({ url: data.publicUrl, name: file.name, type: uploadFile.type, size: uploadFile.size, ...(prepared ? { analysisDataUrl: prepared.dataUrl } : {}) });
      }
      if (out.length) onUploaded(out);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : lang === "ar" ? "تعذر رفع الصورة." : "Could not upload image.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/*,video/*,audio/*,application/pdf,*/*"
        className="hidden"
        onChange={(e) => handle(e.target.files)}
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="h-12 w-12 shrink-0"
        onClick={pick}
        disabled={disabled || busy || !user}
        title={isSubscriber ? "Attach files (unlimited)" : "Attach up to 3 images"}
      >
        <Paperclip className="h-5 w-5" />
      </Button>
    </>
  );
}
