import { expect, it } from "vitest";
import { credentialsSchema } from "./auth-rules";

it("requires six characters for a new account", () => {
  expect(credentialsSchema("up").safeParse({ email: "person@example.com", password: "12345" }).success).toBe(false);
  expect(credentialsSchema("up").safeParse({ email: "person@example.com", password: "123456" }).success).toBe(true);
});
it("passes nonempty existing passwords unchanged to Cloud Auth", () => {
  expect(credentialsSchema("in").parse({ email: " person@example.com ", password: "short" }))
    .toEqual({ email: "person@example.com", password: "short" });
  expect(credentialsSchema("in").safeParse({ email: "person@example.com", password: "" }).success).toBe(false);
});