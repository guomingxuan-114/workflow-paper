import { afterEach, describe, expect, it } from "vitest";
import {
  applyUiScheme,
  UiSchemeValidationError,
  validateUiScheme,
} from "./uiScheme";

const validScheme = {
  format: "workflow-ui-scheme",
  schemaVersion: 1,
  id: "workbuddy-test",
  name: "测试界面",
  inspiration: "测试来源",
  mode: "light",
  tokens: {
    "--paper": "#f4f7f9",
    "--ink": "#17232c",
  },
  css: ".welcome { letter-spacing: 0; }",
};

afterEach(() => {
  document
    .querySelectorAll("style[data-workflow-ui-scheme]")
    .forEach((element) => element.remove());
  document.documentElement.removeAttribute("data-ui-scheme");
  document.documentElement.style.removeProperty("color-scheme");
  document.documentElement.style.removeProperty("--paper");
  document.documentElement.style.removeProperty("--ink");
});

describe("UI scheme protocol v1", () => {
  it("accepts a valid custom scheme", () => {
    expect(validateUiScheme(validScheme)).toMatchObject({
      id: "workbuddy-test",
      name: "测试界面",
      mode: "light",
      tokens: validScheme.tokens,
      css: validScheme.css,
    });
  });

  it("rejects incompatible protocol versions and built-in ids", () => {
    expect(() =>
      validateUiScheme({ ...validScheme, schemaVersion: 2 }),
    ).toThrow(UiSchemeValidationError);
    try {
      validateUiScheme({ ...validScheme, id: "default" });
      throw new Error("expected validation to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(UiSchemeValidationError);
      expect((error as UiSchemeValidationError).issues.join("\n")).toMatch(
        /内置 UI 方案 ID/,
      );
    }
  });

  it("rejects external resources and unsafe CSS", () => {
    try {
      validateUiScheme({
        ...validScheme,
        css: ".welcome { background: url(https://example.com/a.png); }",
      });
      throw new Error("expected validation to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(UiSchemeValidationError);
      expect((error as UiSchemeValidationError).issues.join("\n")).toMatch(
        /不安全|外部资源/,
      );
    }
    try {
      validateUiScheme({
        ...validScheme,
        tokens: { "--paper": "@import 'https://example.com/a.css';" },
      });
      throw new Error("expected validation to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(UiSchemeValidationError);
      expect((error as UiSchemeValidationError).issues.join("\n")).toMatch(
        /不安全/,
      );
    }
  });

  it("applies tokens and replaces the previous injected CSS", () => {
    const root = document.documentElement;
    const cleanupFirst = applyUiScheme(validateUiScheme(validScheme));
    expect(root.dataset.uiScheme).toBe("workbuddy-test");
    expect(root.style.getPropertyValue("--paper")).toBe("#f4f7f9");
    expect(
      document.querySelectorAll("style[data-workflow-ui-scheme]"),
    ).toHaveLength(1);

    const second = validateUiScheme({
      ...validScheme,
      id: "workbuddy-second",
      tokens: { "--paper": "#ffffff" },
      css: ".welcome { border: 0; }",
    });
    const cleanupSecond = applyUiScheme(second);
    expect(root.style.getPropertyValue("--paper")).toBe("#ffffff");
    expect(root.style.getPropertyValue("--ink")).toBe("");
    expect(root.dataset.uiScheme).toBe("workbuddy-second");
    expect(
      document.querySelectorAll("style[data-workflow-ui-scheme]"),
    ).toHaveLength(1);

    cleanupFirst();
    cleanupSecond();
    expect(root.dataset.uiScheme).toBeUndefined();
    expect(
      document.querySelectorAll("style[data-workflow-ui-scheme]"),
    ).toHaveLength(0);
  });
});
