import { describe, expect, it } from "vitest";
import { compactInteractiveAppHistory, isBuildingInteractiveApp } from "./interactive-app";

const completeApp = "```html\n<!doctype html><html><body><canvas></canvas></body></html>\n```";

describe("interactive app messages", () => {
  it("recognizes an HTML app while its fence is still streaming", () => {
    expect(isBuildingInteractiveApp("```html\n<!doctype html><html><body>")).toBe(true);
    expect(isBuildingInteractiveApp("<!doctype html><html><body>")).toBe(true);
  });

  it("stops the building state when the HTML app is complete", () => {
    expect(isBuildingInteractiveApp(completeApp)).toBe(false);
    expect(isBuildingInteractiveApp("```ts\nconst answer = 42;")).toBe(false);
  });

  it("replaces previous app code with the Arabic continuation placeholder", () => {
    const result = compactInteractiveAppHistory([
      { role: "assistant", content: `تم الإنشاء:\n${completeApp}` },
      { role: "user", content: "أضف زر إعادة اللعب" },
    ], "ar");
    expect(result[0]?.content).toBe("تم الإنشاء:\n[تم إنشاء الأداة التفاعلية]");
    expect(result[0]?.content).not.toContain("<canvas>");
    expect(result[1]?.content).toBe("أضف زر إعادة اللعب");
  });

  it("keeps ordinary code and uses an English placeholder for app history", () => {
    const result = compactInteractiveAppHistory([
      { role: "assistant", content: completeApp + "\n```js\nconst keep = true;\n```" },
      { role: "user", content: completeApp },
    ], "en");
    expect(result[0]?.content).toContain("[Interactive tool created]");
    expect(result[0]?.content).toContain("const keep = true;");
    expect(result[1]?.content).toBe(completeApp);
  });
});
