import { z } from "zod";

export function credentialsSchema(mode: "in" | "up") {
  return z.object({
    email: z.string().trim().email().max(255),
    password: z.string().min(mode === "up" ? 6 : 1).max(72),
  });
}