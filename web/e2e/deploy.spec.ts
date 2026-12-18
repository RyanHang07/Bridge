import { expect, test } from "@playwright/test";

// What a public build must and must not serve.
test("production: the prototype, the design board and the chat route are closed", async ({ request }) => {
  for (const path of ["/demo", "/designs"]) expect((await request.get(path)).status(), path).toBe(404);
  const chat = await request.post("/api/chat", {
    data: { messages: [{ id: "1", role: "user", parts: [{ type: "text", text: "hi" }] }] },
  });
  expect(chat.status()).toBe(404);
  expect((await request.get("/references")).status()).toBe(200);
});

test("production: security headers are set", async ({ request }) => {
  const h = (await request.get("/")).headers();
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["content-security-policy"]).toContain("default-src 'self'");
});
