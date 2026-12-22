import { afterEach, expect, it, vi } from "vitest";
import { imageDimensions, imageOnlyPrompt, readImageAttachments, withChatImages } from "./chat-images";

afterEach(() => vi.unstubAllGlobals());

it("bounds high-resolution photos while preserving their aspect ratio", () => {
  const size = imageDimensions(8000, 6000);
  expect(size).toEqual({ width: 4000, height: 3000 });
  expect(imageDimensions(6000, 1000)).toEqual({ width: 4096, height: 683 });
});

it("does not upscale small images or discard their text resolution", () => {
  expect(imageDimensions(1200, 1800)).toEqual({ width: 1200, height: 1800 });
  expect(() => imageDimensions(0, 100)).toThrow();
});

it("sends actual images and the user's question rather than filenames", async () => {
  const image = "data:image/png;base64,YWJj";
  const messages = await withChatImages([{ role: "user", content: "ما هو السعر المكتوب؟" }], [{ attachments: [{ url: "https://uploads.test/me/photo.png", name: "photo.png", type: "image/png", size: 3, analysisDataUrl: image }] }], "ar", "https://uploads.test/me/");
  expect(messages[0]).toEqual({ role: "user", content: "ما هو السعر المكتوب؟", images: [image] });
});

it("asks for organized OCR and description when an image has no text", async () => {
  const messages = await withChatImages([{ role: "user", content: "📎 1 file(s)" }], [{ attachments: [{ url: "https://uploads.test/me/photo.png", name: "photo.png", type: "image/png", size: 3, analysisDataUrl: "data:image/png;base64,YWJj" }] }], "ar", "https://uploads.test/me/");
  expect(messages[0]?.content).toBe(imageOnlyPrompt("ar"));
  expect(messages[0]?.images).toHaveLength(1);
});

it("keeps images in follow-up context and caps the request at four recent images", async () => {
  const originals = Array.from({ length: 6 }, (_, i) => ({ attachments: [{ url: `https://uploads.test/me/${i}.png`, name: "image.png", type: "image/png", size: 3, analysisDataUrl: `data:image/png;base64,YWJ${i}` }] }));
  const result = await withChatImages([...originals.map(() => ({ role: "user" as const, content: "Look" })), { role: "user", content: "What about its color?" }], [...originals, {}], "en", "https://uploads.test/me/");
  expect(result.flatMap((message) => message.images ?? [])).toHaveLength(4);
  expect(result[0]?.images).toBeUndefined();
  expect(result[5]?.images).toHaveLength(1);
  expect(result[6]?.content).toBe("What about its color?");
});

it("rejects external attachment fetches and does not invent an image on load failure", async () => {
  const fetchMock = vi.fn().mockResolvedValue(new Response("missing", { status: 404 }));
  vi.stubGlobal("fetch", fetchMock);
  const message = [{ role: "user" as const, content: "Look" }];
  const attachment = { name: "image.png", type: "image/png", size: 3 };
  await expect(withChatImages(message, [{ attachments: [{ ...attachment, url: "https://external.test/image.png" }] }], "en", "https://uploads.test/me/")).rejects.toThrow("Invalid image attachment");
  expect(fetchMock).not.toHaveBeenCalled();
  await expect(withChatImages(message, [{ attachments: [{ ...attachment, url: "https://uploads.test/me/image.png" }] }], "en", "https://uploads.test/me/")).rejects.toThrow("Could not load image");
});

it("restores only valid attachment metadata from saved conversations", () => {
  const attachment = { url: "https://uploads.test/me/image.png", name: "image.png", type: "image/png", size: 3 };
  expect(readImageAttachments([null, {}, attachment])).toEqual([attachment]);
});