import { PALETTES } from "./palettes";

export const UI_SCHEME_FORMAT = "workflow-ui-scheme";
export const UI_SCHEME_SCHEMA_VERSION = 1;
export const DEFAULT_UI_SCHEME_ID = "default";

export interface UiSchemeV1 {
  format: typeof UI_SCHEME_FORMAT;
  schemaVersion: typeof UI_SCHEME_SCHEMA_VERSION;
  id: string;
  name: string;
  inspiration?: string;
  mode: "light" | "dark";
  tokens: Record<`--${string}`, string>;
  css?: string;
  builtIn?: boolean;
}

export class UiSchemeValidationError extends Error {
  constructor(
    message: string,
    readonly issues: string[] = [],
  ) {
    super(message);
    this.name = "UiSchemeValidationError";
  }
}

function paletteTokens(palette: (typeof PALETTES)[keyof typeof PALETTES]) {
  return {
    "--paper": palette.colors.canvas,
    "--paper-deep": palette.colors.surface,
    "--surface": palette.colors.surface,
    "--ink": palette.colors.ink,
    "--ink-soft": palette.colors.muted,
    "--ink-faint": palette.colors.muted,
    "--line": palette.colors.muted,
    "--line-strong": palette.colors.ink,
    "--sage": palette.colors.node,
    "--sage-soft": palette.colors.decision,
    "--sand": palette.colors.milestone,
    "--sand-soft": palette.colors.note,
    "--rust": palette.colors.important,
  } satisfies Record<`--${string}`, string>;
}

export const BUILT_IN_UI_SCHEMES: UiSchemeV1[] = [
  {
    format: UI_SCHEME_FORMAT,
    schemaVersion: 1,
    id: DEFAULT_UI_SCHEME_ID,
    name: PALETTES.default.name,
    inspiration: PALETTES.default.inspiration,
    mode: "light",
    tokens: paletteTokens(PALETTES.default),
    builtIn: true,
  },
  {
    format: UI_SCHEME_FORMAT,
    schemaVersion: 1,
    id: "bauhaus",
    name: PALETTES.bauhaus.name,
    inspiration: PALETTES.bauhaus.inspiration,
    mode: "light",
    tokens: paletteTokens(PALETTES.bauhaus),
    builtIn: true,
  },
];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function containsUnsafeCss(value: string): boolean {
  const lowered = value.toLocaleLowerCase();
  return ["url(", "@import", "javascript:", "expression(", "</style"].some(
    (part) => lowered.includes(part),
  );
}

function isSafeTokenValue(value: string): boolean {
  return (
    value.trim().length > 0 &&
    value.length <= 500 &&
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value) &&
    !containsUnsafeCss(value)
  );
}

export function validateUiScheme(input: unknown): UiSchemeV1 {
  if (!isObject(input)) {
    throw new UiSchemeValidationError("UI 方案必须是 JSON 对象");
  }
  const issues: string[] = [];
  if (input.format !== UI_SCHEME_FORMAT) {
    issues.push(`format 必须为 "${UI_SCHEME_FORMAT}"`);
  }
  if (input.schemaVersion !== UI_SCHEME_SCHEMA_VERSION) {
    issues.push(`仅支持 schemaVersion ${UI_SCHEME_SCHEMA_VERSION}`);
  }
  const id = typeof input.id === "string" ? input.id.trim() : "";
  if (!/^[a-z0-9][a-z0-9._-]{1,63}$/i.test(id)) {
    issues.push("id 必须为 2-64 位字母、数字、点、下划线或连字符");
  }
  if (
    BUILT_IN_UI_SCHEMES.some(
      (scheme) => scheme.id.toLocaleLowerCase() === id.toLocaleLowerCase(),
    )
  ) {
    issues.push("不能覆盖内置 UI 方案 ID");
  }
  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (!name || name.length > 80) {
    issues.push("name 必填且不能超过 80 个字符");
  }
  if (input.mode !== "light" && input.mode !== "dark") {
    issues.push('mode 必须为 "light" 或 "dark"');
  }
  const tokens: Record<`--${string}`, string> = {};
  if (!isObject(input.tokens)) {
    issues.push("tokens 必须是 CSS 变量对象");
  } else {
    for (const [key, value] of Object.entries(input.tokens)) {
      if (!/^--[a-z0-9-]+$/i.test(key)) {
        issues.push(`CSS 变量名无效：${key}`);
        continue;
      }
      if (
        typeof value !== "string" ||
        !isSafeTokenValue(value)
      ) {
        issues.push(`CSS 变量 ${key} 的值无效或包含不安全内容`);
        continue;
      }
      tokens[key as `--${string}`] = value;
    }
  }
  const css =
    typeof input.css === "string" && input.css.trim()
      ? input.css
      : undefined;
  if (input.css !== undefined && typeof input.css !== "string") {
    issues.push("css 必须是字符串");
  } else if (css && (css.length > 50_000 || containsUnsafeCss(css))) {
    issues.push("css 无效、过长或包含外部资源指令");
  }
  const inspiration =
    typeof input.inspiration === "string"
      ? input.inspiration.trim().slice(0, 240)
      : undefined;
  if (input.inspiration !== undefined && typeof input.inspiration !== "string") {
    issues.push("inspiration 必须是字符串");
  }
  if (issues.length > 0) {
    throw new UiSchemeValidationError("UI 方案校验失败", issues);
  }
  return {
    format: UI_SCHEME_FORMAT,
    schemaVersion: 1,
    id,
    name,
    inspiration,
    mode: input.mode as "light" | "dark",
    tokens,
    ...(css ? { css } : {}),
  };
}

let managedTokens = new Set<string>();

export function applyUiScheme(scheme: UiSchemeV1): () => void {
  const root = document.documentElement;
  for (const token of managedTokens) root.style.removeProperty(token);
  managedTokens = new Set(Object.keys(scheme.tokens));
  for (const [token, value] of Object.entries(scheme.tokens)) {
    root.style.setProperty(token, value);
  }
  root.dataset.uiScheme = scheme.id;
  root.style.colorScheme = scheme.mode;

  const styleId = `ui-scheme-${scheme.id}`;
  document
    .querySelectorAll("style[data-workflow-ui-scheme]")
    .forEach((element) => element.remove());
  if (scheme.css) {
    const style = document.createElement("style");
    style.dataset.workflowUiScheme = styleId;
    style.textContent = scheme.css;
    document.head.append(style);
  }

  return () => {
    for (const token of managedTokens) root.style.removeProperty(token);
    managedTokens = new Set();
    document
      .querySelectorAll("style[data-workflow-ui-scheme]")
      .forEach((element) => element.remove());
    if (root.dataset.uiScheme === scheme.id) {
      delete root.dataset.uiScheme;
    }
  };
}
