import { afterEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ vip: true, anonymous: false }));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: { getClaims: async () => ({ data: { claims: { sub: "test-account", is_anonymous: state.anonymous } }, error: null }) },
    from: () => {
      let columns = "";
      const chain = {
        select: (value: string) => { columns = value; return chain; },
        eq: () => chain,
        order: () => chain,
        maybeSingle: async () => ({ data: columns === "is_vip" ? { is_vip: state.vip } : { user_memory: "Building a bookstore" } }),
        limit: async (count: number) => ({ data: Array.from({ length: count }, () => ({ role: "user", content: "Earlier bookstore conversation" })) }),
      };
      return chain;
    },
  }),
}));
import { handleChat } from "./chat.server";

afterEach(() => { vi.unstubAllGlobals(); state.vip = true; state.anonymous = false; });

async function captureChat() {
  let sent: { systemInstruction?: { parts: { text: string }[] }; contents?: { role: string }[] } = {};
  let endpoint = "";
  vi.stubGlobal("fetch", vi.fn(async (url: string, options: RequestInit) => {
    endpoint = url;
    sent = JSON.parse(String(options.body));
    return new Response('data: {"candidates":[{"content":{"parts":[{"text":"Hello"}]}}]}\n\n');
  }));
  const response = await handleChat(new Request("http://localhost/api/chat", {
    method: "POST", headers: { Authorization: "Bearer test.token.signature", "Content-Type": "application/json" },
    body: JSON.stringify({ messages: [{ role: "user", content: "Continue my project" }, { role: "assistant", content: "Sure" }], tone: "custom", customTone: "Answer in Algerian Arabic" }),
  }), { SUPABASE_URL: "https://test.invalid", SUPABASE_PUBLISHABLE_KEY: "test-only", GEMINI_API_KEY: "test-only" });
  return { response, endpoint, system: sent.systemInstruction?.parts.map((part) => part.text).join(""), contents: sent.contents };
}

it("sends a new VIP chat to Google Gemini 2.5 Flash with saved memory and selected custom tone", async () => {
  const result = await captureChat();
  expect(result.response.status).toBe(200);
  expect(result.endpoint).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse");
  expect(result.system).toContain("Building a bookstore");
  expect(result.system).toContain("Answer in Algerian Arabic");
  expect(result.system).toContain("Earlier bookstore conversation");
  expect(result.contents?.map((item) => item.role)).toEqual(["user", "model"]);
});

it("does not inject VIP memory or custom tone for free accounts", async () => {
  state.vip = false;
  const result = await captureChat();
  expect(result.system).not.toContain("Building a bookstore");
  expect(result.system).not.toContain("Answer in Algerian Arabic");
});

it("does not inject private memory for guest accounts", async () => {
  state.anonymous = true;
  expect((await captureChat()).system).not.toContain("Building a bookstore");
});

it("rejects unauthenticated callers before contacting Google", async () => {
  expect((await handleChat(new Request("http://localhost/api/chat", { method: "POST" }), {})).status).toBe(401);
});