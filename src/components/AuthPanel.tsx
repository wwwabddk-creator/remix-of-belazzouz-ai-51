import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { credentialsSchema } from "@/lib/auth-rules";
import { enterAsGuest } from "@/lib/guest-signin";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppPrefs } from "@/lib/app-prefs";
import { T } from "@/lib/i18n";

type Mode = "in" | "up";

export function AuthPanel() {
  const navigate = useNavigate();
  const { lang } = useAppPrefs();
  const t = T[lang];
  const ar = lang === "ar";
  const [mode, setMode] = useState<Mode>("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState<"in" | "up" | "guest" | null>(null);

  const switchMode = (next: Mode) => {
    if (next === mode || loading) return;
    setMode(next);
    setErr(null);
  };

  const submit = async () => {
    if (loading) return;
    setErr(null);
    const parsed = credentialsSchema(mode).safeParse({ email, password });
    if (!parsed.success) {
      setErr(mode === "up"
        ? ar ? "أدخل بريداً صحيحاً وكلمة مرور من 6 أحرف على الأقل." : "Enter a valid email and a password of at least 6 characters."
        : ar ? "أدخل بريدك الإلكتروني وكلمة المرور." : "Enter your email and password.");
      return;
    }
    setLoading(mode);
    try {
    const { data, error } = mode === "in"
      ? await supabase.auth.signInWithPassword(parsed.data)
      : await supabase.auth.signUp({ ...parsed.data, options: { emailRedirectTo: window.location.origin } });
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("invalid login")) setErr(ar ? "البريد أو كلمة المرور غير صحيحة." : "Invalid email or password.");
      else if (msg.includes("already registered")) {
        setMode("in");
        setErr(ar ? "هذا البريد مسجّل بالفعل. سجّل الدخول." : "This email is already registered. Please sign in.");
      }
      else if (msg.includes("fetch") || msg.includes("network")) setErr(ar ? "خدمة تسجيل الدخول غير متاحة حالياً. حاول لاحقاً." : "The sign-in service is currently unavailable. Please try again later.");
      else setErr(error.message);
      return;
    }
    if (data.session) {
      const { data: verified, error: verificationError } = await supabase.auth.getUser();
      if (verificationError || !verified.user) {
        setErr(ar ? "تعذر التحقق من الحساب. حاول تسجيل الدخول مجدداً." : "Could not verify your account. Please sign in again.");
        return;
      }
      await navigate({ to: "/chat" });
      return;
    }
    setErr(ar
      ? "لم تكتمل جلسة الدخول. حاول مجدداً؛ إذا استمرت المشكلة فإعدادات التسجيل تحتاج إلى مراجعة."
      : "No sign-in session was created. Try again; if this persists, signup settings need attention.");
    } catch {
      setErr(ar ? "تعذر الاتصال بخدمة تسجيل الدخول. حاول مجدداً لاحقاً." : "Could not reach the sign-in service. Please try again later.");
    } finally {
      setLoading(null);
    }
  };

  const guest = async () => {
    if (loading) return;
    setErr(null); setLoading("guest");
    try {
      await enterAsGuest(
        () => supabase.auth.signInAnonymously(),
        () => navigate({ to: "/chat", replace: true }),
      );
    } catch {
      setErr(ar ? "تعذر الدخول كضيف حالياً. حاول مجدداً عندما تصبح الخدمة متاحة." : "Guest sign-in is temporarily unavailable. Please try again when the service is ready.");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card/80 p-5 backdrop-blur">
      <div role="group" aria-label={ar ? "وضع تسجيل الدخول" : "Authentication mode"} className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-secondary/40 p-1">
        {(["in", "up"] as const).map((m) => {
          const active = mode === m;
          return (
            <Button
              key={m}
              type="button"
              variant="ghost"
              disabled={loading !== null}
              aria-pressed={active}
              onClick={() => switchMode(m)}
              className={
                "h-11 rounded-lg text-base font-semibold transition-colors " +
                (active
                  ? "bg-secondary text-secondary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground")
              }
            >
              {m === "in" ? (ar ? "تسجيل الدخول" : "Sign In") : (ar ? "إنشاء حساب" : "Create Account")}
            </Button>
          );
        })}
      </div>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Input type="email" aria-label={ar ? "البريد الإلكتروني" : "Email"} autoComplete="email" required disabled={loading !== null} value={email} onChange={(e) => setEmail(e.target.value)}
          placeholder={ar ? "البريد الإلكتروني" : "Email"} className="h-12 text-base" />
        <div className="relative">
          <Input type={showPassword ? "text" : "password"} aria-label={ar ? "كلمة المرور" : "Password"} autoComplete={mode === "in" ? "current-password" : "new-password"} required disabled={loading !== null} value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder={ar ? "كلمة المرور" : "Password"} className="h-12 pe-12 text-base" />
          <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? (ar ? "إخفاء كلمة المرور" : "Hide password") : (ar ? "إظهار كلمة المرور" : "Show password")} aria-pressed={showPassword}
            className="absolute inset-y-0 end-1 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground">
            {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </div>
        <Button type="submit" size="lg" variant="secondary" disabled={loading !== null} className="h-14 w-full text-base font-semibold">
          {loading === mode ? "…" : mode === "in" ? (ar ? "تسجيل الدخول" : "Sign In") : (ar ? "إنشاء حساب" : "Create Account")}
        </Button>
      </form>
      <Button type="button" size="lg" variant="outline" disabled={loading !== null} onClick={guest} className="h-12 w-full text-base font-semibold">
        {loading === "guest" ? "…" : t.signInGuest}
      </Button>
      {err && (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
          {err}
        </p>
      )}
    </div>
  );
}
