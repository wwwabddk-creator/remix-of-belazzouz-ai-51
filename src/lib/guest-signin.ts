import type { Session } from "@supabase/supabase-js";

// Only a real anonymous Cloud session may open the signed-in application.
export async function enterAsGuest(
  signIn: () => Promise<{ data: { session: Session | null }; error: { message: string } | null }>,
  openChat: () => Promise<void>,
) {
  const result = await signIn();
  if (result.error) throw new Error(result.error.message);
  if (!result.data.session?.access_token || !result.data.session.user?.is_anonymous) {
    throw new Error("Guest session was not created.");
  }
  await openChat();
}