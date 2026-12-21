import { afterEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ vip: true, anonymous: false }));
const gateway = vi.hoisted(() => ({ stream: vi.fn() }));
vi.mock("@lovable.dev/ai-gateway", () => ({ streamChatCompletion: gateway.stream, GatewayError: class extends Error {} }));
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

afterEach(() => { vi.unstubAllGlobals(); gateway.stream.mockReset(); state.vip = true; state.anonymous = false; });

async function captureChat(failure?: "start" | "stream") {
  gateway.stream.mockResolvedValue((async function* () {
    yield { choices: [{ delta: { content: "Hello" } }] };
    if (failure === "stream") throw new Error("private provider details");
    yield { choices: [{ delta: { content: " again" } }] };
  })());
  if (failure === "start") gateway.stream.mockRejectedValue(new Error("private provider details"));
  const response = await handleChat(new Request("http://localhost/api/chat", {
    method: "POST", headers: { Authorization: "Bearer test.token.signature", "Content-Type": "application/json" },
    body: JSON.stringify({ messages: [{ role: "user", content: "Continue my project" }, { role: "assistant", content: "Sure" }], tone: "custom", customTone: "Answer in Algerian Arabic" }),
  }), { SUPABASE_URL: "https://test.invalid", SUPABASE_PUBLISHABLE_KEY: "test-only" });
  const sent = gateway.stream.mock.calls[0][0];
  return { response, model: sent.model, system: sent.messages[0].content, contents: sent.messages.slice(1), text: await response.text() };
}

it("streams VIP chat through Lovable without a Google key, preserving memory and custom tone", async () => {
  const result = await captureChat();
  expect(result.response.status).toBe(200);
  expect(result.model).toBe("google/gemini-3.8-flash");
  expect(result.system).toContain("Building a bookstore");
  expect(result.system).toContain("Answer in Algerian Arabic");
  expect(result.system).toContain("Earlier bookstore conversation");
  expect(result.contents.map((item: { role: string }) => item.role)).toEqual(["user", "assistant"]);
  expect(result.text).toContain('"text":"Hello"');
  expect(result.text).toContain('"text":" again"');
  expect(result.text).toContain("data: [DONE]");
});

it("instructs Gemini to build single-file responsive apps with graphics, sound, and touch controls", async () => {
  const result = await captureChat();
  expect(result.system).toContain("one complete HTML file");
  expect(result.system).toContain("Canvas for 2D games or Three.js");
  expect(result.system).toContain("Web Audio API sound effects");
  expect(result.system).toContain("large touch controls");
  expect(result.system).toContain("fully responsive to phone screens");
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
  expect(gateway.stream).not.toHaveBeenCalled();
});

it("returns a safe error when generation cannot start", async () => {
  const result = await captureChat("start");
  expect(result.response.status).toBe(502);
  expect(result.text).toContain("temporarily unavailable");
  expect(result.text).not.toContain("private provider details");
});

it("preserves partial text and emits a safe terminal error when streaming fails", async () => {
  const result = await captureChat("stream");
  expect(result.text).toContain('"text":"Hello"');
  expect(result.text).toContain('"error":');
  expect(result.text).not.toContain("private provider details");
  expect(result.text).not.toContain("[DONE]");
});