import { expect, it, vi } from "vitest";
import type { Session } from "@supabase/supabase-js";
import { enterAsGuest } from "./guest-signin";

const session: Session = {
  access_token: "test-token", refresh_token: "test-refresh", token_type: "bearer", expires_in: 3600,
  user: { id: "test-guest", aud: "authenticated", created_at: "2026-12-20", app_metadata: {}, user_metadata: {}, is_anonymous: true },
};

it("opens chat immediately after a real guest session is returned", async () => {
  const openChat = vi.fn(async () => {});
  await enterAsGuest(async () => ({ data: { session }, error: null }), openChat);
  expect(openChat).toHaveBeenCalledTimes(1);
});

it("does not open chat when Cloud rejects guest sign-in", async () => {
  const openChat = vi.fn(async () => {});
  await expect(enterAsGuest(async () => ({ data: { session: null }, error: { message: "Network unavailable" } }), openChat)).rejects.toThrow("Network unavailable");
  expect(openChat).not.toHaveBeenCalled();
});

it("does not pretend a missing guest session is signed in", async () => {
  const openChat = vi.fn(async () => {});
  await expect(enterAsGuest(async () => ({ data: { session: null }, error: null }), openChat)).rejects.toThrow("Guest session was not created");
  expect(openChat).not.toHaveBeenCalled();
});