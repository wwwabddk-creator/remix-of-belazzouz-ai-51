import { useEffect, useState } from "react";
import { Code2, LoaderCircle, Maximize2, Minimize2, Moon, PanelsTopLeft, Sun } from "lucide-react";
import { PrismLight as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import markup from "react-syntax-highlighter/dist/esm/languages/prism/markup";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

SyntaxHighlighter.registerLanguage("markup", markup);

const FULLSCREEN_HISTORY_KEY = "belazoInteractiveAppFullscreen";

export function InteractiveAppBuilding({ lang }: { lang: "en" | "ar" }) {
  return (
    <div role="status" aria-live="polite" data-testid="interactive-app-building" className="my-2 flex min-h-32 items-center justify-center gap-3 rounded-xl border border-border bg-card/60 px-5 py-8 text-sm text-muted-foreground">
      <LoaderCircle className="h-5 w-5 shrink-0 animate-spin text-primary" />
      <span>{lang === "ar" ? "جاري بناء التطبيق التفاعلي..." : "Building the interactive app..."}</span>
    </div>
  );
}

export function InteractiveAppCard({ code, lang, isVip, onUpgrade }: {
  code: string;
  lang: "en" | "ar";
  isVip: boolean;
  onUpgrade: () => void;
}) {
  const [showCode, setShowCode] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [whiteBackground, setWhiteBackground] = useState(true);
  const ar = lang === "ar";
  const codeLabel = showCode ? (ar ? "إخفاء الكود" : "Hide code") : (ar ? "عرض الكود" : "Show code");

  useEffect(() => {
    if (!fullscreenOpen) return;
    const closeOnBack = () => setFullscreenOpen(false);
    window.addEventListener("popstate", closeOnBack);
    return () => window.removeEventListener("popstate", closeOnBack);
  }, [fullscreenOpen]);

  const openFullscreen = () => {
    if (!isVip) { onUpgrade(); return; }
    if (fullscreenOpen) return;
    const current = window.history.state;
    const currentState = current && typeof current === "object" ? current as Record<string, unknown> : {};
    window.history.pushState({ ...currentState, [FULLSCREEN_HISTORY_KEY]: true }, "", window.location.href);
    setFullscreenOpen(true);
  };

  const closeFullscreen = () => {
    if (!fullscreenOpen) return;
    setFullscreenOpen(false);
    const current = window.history.state;
    const currentState = current && typeof current === "object" ? current as Record<string, unknown> : {};
    if (currentState[FULLSCREEN_HISTORY_KEY] === true) window.history.back();
  };

  const codeView = (
    <div dir="ltr" className="min-h-0 overflow-auto rounded-lg border border-border bg-[#1e1e1e]">
      <SyntaxHighlighter
        language="markup"
        style={vscDarkPlus}
        customStyle={{ margin: 0, minWidth: "max-content", padding: "1rem", background: "#1e1e1e", fontSize: "0.75rem", lineHeight: 1.6 }}
        codeTagProps={{ style: { fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" } }}
        PreTag="pre"
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );

  return (
    <div data-testid="interactive-app-preview" className="my-2 overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card/80 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2 text-xs font-medium">
          <PanelsTopLeft className="h-4 w-4 shrink-0 text-primary" />
          <span className="truncate">{ar ? "تطبيق تفاعلي" : "Interactive app"}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={() => setShowCode((value) => !value)} aria-pressed={showCode} className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground">
            <Code2 className="h-3.5 w-3.5" />
            <span>{codeLabel}</span>
          </button>
          <button type="button" onClick={openFullscreen} aria-label={ar ? "ملء الشاشة" : "Full screen"} title={ar ? "ملء الشاشة" : "Full screen"} className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground">
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {isVip ? (
        <iframe data-testid="interactive-app-inline-frame" title={ar ? "تشغيل التطبيق التفاعلي" : "Interactive app player"} sandbox="allow-scripts" srcDoc={code} className={`h-[24rem] max-h-[65dvh] min-h-72 w-full ${whiteBackground ? "bg-white" : "bg-background"}`} />
      ) : (
        <div className="flex min-h-48 items-center justify-center p-6 text-center">
          <Button variant="outline" onClick={onUpgrade}>
            <PanelsTopLeft className="h-4 w-4" />
            {ar ? "تشغيل المعاينة الحية · VIP" : "Run live preview · VIP"}
          </Button>
        </div>
      )}
      {showCode && <div className="border-t border-border p-2">{codeView}</div>}

      <Dialog open={fullscreenOpen} onOpenChange={(open) => { if (!open) closeFullscreen(); }}>
        <DialogContent dir={ar ? "rtl" : "ltr"} className="fixed inset-0 left-0 top-0 z-[100] flex h-[100dvh] w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 p-0 [&>button]:right-3 [&>button]:top-3 [&>button]:flex [&>button]:h-10 [&>button]:w-10 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-full [&>button]:bg-background/90 [&>button]:opacity-100">
          <DialogHeader className="shrink-0 space-y-1 px-4 py-3 pe-16 text-start">
            <DialogTitle>{ar ? "تشغيل التطبيق التفاعلي" : "Interactive app"}</DialogTitle>
            <DialogDescription>{ar ? "يعمل بملء الشاشة — استخدم زر الرجوع للعودة إلى المحادثة" : "Fullscreen preview — use Back to return to the conversation"}</DialogDescription>
          </DialogHeader>
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-y border-border px-3 py-2 pe-14">
            <button type="button" onClick={() => setWhiteBackground((value) => !value)} className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs hover:bg-accent" aria-pressed={!whiteBackground}>
              {whiteBackground ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              {whiteBackground ? (ar ? "خلفية بيضاء" : "White background") : (ar ? "خلفية متكيفة" : "Adaptive background")}
            </button>
            <button type="button" onClick={() => setShowCode((value) => !value)} aria-pressed={showCode} className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs hover:bg-accent">
              <Code2 className="h-4 w-4" />{codeLabel}
            </button>
            <button type="button" onClick={closeFullscreen} aria-label={ar ? "تصغير" : "Exit full screen"} className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs hover:bg-accent">
              <Minimize2 className="h-4 w-4" />{ar ? "تصغير" : "Exit full screen"}
            </button>
          </div>
          <div className={`grid min-h-0 flex-1 gap-2 p-2 ${showCode ? "grid-rows-2 md:grid-cols-2 md:grid-rows-1" : ""}`}>
            {showCode && codeView}
            <iframe data-testid="interactive-app-fullscreen-frame" title={ar ? "تشغيل التطبيق بملء الشاشة" : "Fullscreen interactive app"} sandbox="allow-scripts" srcDoc={code} className={`h-full min-h-0 w-full rounded-lg border border-border ${whiteBackground ? "bg-white" : "bg-background"}`} />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
