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
  const root = document.documentElement;
  for (const property of Array.from(root.style)) {
    if (property.startsWith("--ui-asset-")) {
      root.style.removeProperty(property);
    }
  }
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

  it("accepts custom assets, icons, brand and welcome content", () => {
    const scheme = validateUiScheme({
      ...validScheme,
      assets: [
        {
          id: "custom-mark",
          kind: "svg",
          svg: '<svg viewBox="0 0 24 24"><path d="M2 12h20" fill="none" stroke="#000"/></svg>',
        },
      ],
      icons: {
        save: "custom-mark",
        "file-plus-2": "custom-mark",
      },
      brand: {
        label: "自定义产品",
        markText: "新",
        markAssetId: "custom-mark",
      },
      welcome: {
        eyebrow: "CUSTOM ENTRY",
        title: "第一行\n第二行",
        description: "自定义欢迎说明",
        schemeLabel: "界面设计",
        importLabel: "导入设计",
        openLabel: "打开文档",
        actions: {
          new: {
            title: "开始",
            description: "开始说明",
          },
        },
        footer: ["本地", "可定制"],
      },
    });
    expect(scheme.assets?.[0].id).toBe("custom-mark");
    expect(scheme.icons).toEqual({
      save: "custom-mark",
      "file-plus-2": "custom-mark",
    });
    expect(scheme.brand).toMatchObject({
      label: "自定义产品",
      markAssetId: "custom-mark",
    });
    expect(scheme.welcome).toMatchObject({
      title: "第一行\n第二行",
      schemeLabel: "界面设计",
      footer: ["本地", "可定制"],
    });
  });

  it("rejects unsafe SVGs and broken asset references", () => {
    try {
      validateUiScheme({
        ...validScheme,
        assets: [
          {
            id: "unsafe-mark",
            kind: "svg",
            svg: '<svg><script>alert(1)</script></svg>',
          },
        ],
      });
      throw new Error("expected validation to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(UiSchemeValidationError);
      expect((error as UiSchemeValidationError).issues.join("\n")).toMatch(
        /不安全|不允许/,
      );
    }
    try {
      validateUiScheme({
        ...validScheme,
        icons: { save: "missing-asset" },
      });
      throw new Error("expected validation to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(UiSchemeValidationError);
      expect((error as UiSchemeValidationError).issues.join("\n")).toMatch(
        /不存在的资源/,
      );
    }
  });

  it("exposes assets to CSS and generates icon replacement rules", () => {
    const scheme = validateUiScheme({
      ...validScheme,
      assets: [
        {
          id: "custom-save",
          kind: "svg",
          svg: '<svg viewBox="0 0 24 24"><path d="M2 12h20" stroke="#000"/></svg>',
        },
      ],
      icons: { save: "custom-save" },
      css: ".welcome { border: 0; }",
    });
    const cleanup = applyUiScheme(scheme);
    const root = document.documentElement;
    expect(root.style.getPropertyValue("--ui-asset-custom-save")).toContain(
      "data:image/svg+xml",
    );
    const injected = document.querySelector(
      "style[data-workflow-ui-scheme]",
    )?.textContent;
    expect(injected).toContain(".lucide-save");
    expect(injected).toContain("--ui-asset-custom-save");
    expect(injected).toContain(".welcome { border: 0; }");
    cleanup();
    expect(root.style.getPropertyValue("--ui-asset-custom-save")).toBe("");
  });
});
