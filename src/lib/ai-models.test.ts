import { beforeEach, describe, expect, it, vi } from "vitest";
const sdk = vi.hoisted(() => ({ generateImage: vi.fn(), editImage: vi.fn(), generateResponse: vi.fn() }));
vi.mock("@lovable.dev/ai-gateway", () => sdk);
import { editGatewayImage, extractGatewayMemory, gatewayImageSize, generateGatewayImage } from "./ai-models.server";

beforeEach(() => vi.resetAllMocks());
describe("approved Gateway model migration", () => {
  it("generates PNG data through Sunburst on the image generation surface", async () => {
    sdk.generateImage.mockResolvedValue({ data: [{ b64_json: "encoded-image" }] });
    expect(await generateGatewayImage("draw a cat")).toBe("data:image/png;base64,encoded-image");
    expect(sdk.generateImage).toHaveBeenCalledWith({ model: "openai/gpt-image-2.5-sunburst", prompt: "draw a cat", size: "1024x1024", quality: "low", n: 1, output_format: "png" });
  });
  it("retains Flare as the generation fallback", async () => {
    sdk.generateImage.mockRejectedValueOnce(new Error("unavailable")).mockResolvedValueOnce({ data: [{ url: "https://example.org/result.png" }] });
    expect(await generateGatewayImage("draw a cat")).toBe("https://example.org/result.png");
    expect(sdk.generateImage.mock.calls[1]?.[0]).toMatchObject({ model: "openai/gpt-image-2.5-flare" });
  });
  it("edits the actual uploaded image using multipart Blob input", async () => {
    sdk.editImage.mockResolvedValue({ data: [{ b64_json: "edited" }] });
    expect(await editGatewayImage("make it green", "data:image/png;base64,aGVsbG8=")).toBe("data:image/png;base64,edited");
    const payload = sdk.editImage.mock.calls[0]?.[0];
    expect(payload).toMatchObject({ model: "openai/gpt-image-2.5-sunburst", prompt: "make it green" });
    expect(payload.image).toBeInstanceOf(Blob);
    expect(await payload.image.text()).toBe("hello");
  });
  it("extracts structured facts through Terra while preserving all exchange context", async () => {
    sdk.generateResponse.mockResolvedValue({ output: [{ type: "message", content: [{ type: "output_text", text: '{"facts":["Likes tea"]}' }] }] });
    expect(await extractGatewayMemory("Builds apps", "I like tea", "Noted")).toBe('{"facts":["Likes tea"]}');
    expect(sdk.generateResponse).toHaveBeenCalledWith(expect.objectContaining({ model: "openai/gpt-6.1-terra", input: JSON.stringify({ existingMemory: "Builds apps", userMessage: "I like tea", assistantReply: "Noted" }), text: { format: expect.objectContaining({ type: "json_schema", strict: true }) } }));
  });
  it("uses auto for dimensions the new provider cannot accept", () => {
    expect(gatewayImageSize(512, 512)).toBe("auto");
    expect(gatewayImageSize(2048, 256)).toBe("auto");
    expect(gatewayImageSize(1024, 1024)).toBe("1024x1024");
    expect(gatewayImageSize(1000, 1000)).toBe("1008x1008");
  });
});
