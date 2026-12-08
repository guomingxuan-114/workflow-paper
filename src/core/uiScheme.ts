import { PALETTES } from "./palettes";

export const UI_SCHEME_FORMAT = "workflow-ui-scheme";
export const UI_SCHEME_SCHEMA_VERSION = 1;
export const DEFAULT_UI_SCHEME_ID = "default";

export type UiSchemeAssetMime =
  | "image/png"
  | "image/jpeg"
  | "image/webp"
  | "image/gif";

export interface UiSchemeAsset {
  id: string;
  kind: "svg" | "image";
  svg?: string;
  mime?: UiSchemeAssetMime;
  data?: string;
}

export interface UiSchemeBrand {
  label?: string;
  markText?: string;
  markAssetId?: string;
}

export interface UiSchemeWelcomeAction {
  title?: string;
  description?: string;
}

export interface UiSchemeWelcome {
  eyebrow?: string;
  title?: string;
  description?: string;
  schemeLabel?: string;
  importLabel?: string;
  openLabel?: string;
  actions?: {
    new?: UiSchemeWelcomeAction;
    sample?: UiSchemeWelcomeAction;
    templates?: UiSchemeWelcomeAction;
  };
  footer?: string[];
}

export interface UiSchemeV1 {
  format: typeof UI_SCHEME_FORMAT;
  schemaVersion: typeof UI_SCHEME_SCHEMA_VERSION;
  id: string;
  name: string;
  inspiration?: string;
  mode: "light" | "dark";
  tokens: Record<`--${string}`, string>;
  assets?: UiSchemeAsset[];
  icons?: Record<string, string>;
  brand?: UiSchemeBrand;
  welcome?: UiSchemeWelcome;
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

const assetMimes: UiSchemeAssetMime[] = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
];

const safeSvgTags = new Set([
  "svg",
  "g",
  "path",
  "circle",
  "ellipse",
  "rect",
  "line",
  "polyline",
  "polygon",
]);

const safeSvgAttributes = new Set([
  "xmlns",
  "viewbox",
  "width",
  "height",
  "fill",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-dasharray",
  "stroke-dashoffset",
  "fill-rule",
  "clip-rule",
  "opacity",
  "d",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "points",
  "transform",
]);

function sanitizeSvgAsset(value: string): string {
  if (
    value.length > 100_000 ||
    /<!doctype|<!entity|<\?xml|<script|<style|<foreignobject|\son[a-z]+\s*=|(?:href|url\s*\(|javascript:|data:)/i.test(
      value,
    )
  ) {
    throw new Error("SVG 资源过长或包含不安全标签、属性");
  }
  const parsed = new DOMParser().parseFromString(value, "image/svg+xml");
  const root = parsed.documentElement;
  if (
    !root ||
    parsed.querySelector("parsererror") ||
    root.tagName.toLowerCase() !== "svg"
  ) {
    throw new Error("SVG 资源无法解析");
  }
  for (const element of [root, ...root.querySelectorAll("*")]) {
    if (!safeSvgTags.has(element.tagName.toLowerCase())) {
      throw new Error(`SVG 包含不允许的元素：${element.tagName}`);
    }
    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase();
      if (
        !safeSvgAttributes.has(name) ||
        /(?:href|url\s*\(|javascript:|expression\s*\(|data:)/i.test(
          attribute.value,
        )
      ) {
        throw new Error(`SVG 包含不允许的属性：${attribute.name}`);
      }
    }
  }
  return new XMLSerializer().serializeToString(root);
}

function validateAssets(
  input: unknown,
  issues: string[],
): { assets: UiSchemeAsset[]; assetIds: Set<string> } {
  const assets: UiSchemeAsset[] = [];
  const assetIds = new Set<string>();
  if (input === undefined) return { assets, assetIds };
  if (!Array.isArray(input)) {
    issues.push("assets 必须是数组");
    return { assets, assetIds };
  }
  if (input.length > 64) {
    issues.push("assets 最多包含 64 个资源");
  }
  let totalBytes = 0;
  for (const [index, raw] of input.entries()) {
    if (!isObject(raw)) {
      issues.push(`assets[${index}] 必须是对象`);
      continue;
    }
    const id = typeof raw.id === "string" ? raw.id.trim() : "";
    if (!/^[a-z0-9][a-z0-9-]{0,63}$/i.test(id)) {
      issues.push(`assets[${index}].id 无效`);
      continue;
    }
    if (assetIds.has(id)) {
      issues.push(`assets 中存在重复 ID：${id}`);
      continue;
    }
    if (raw.kind === "svg") {
      if (typeof raw.svg !== "string") {
        issues.push(`SVG 资源 ${id} 缺少 svg 字符串`);
        continue;
      }
      try {
        const svg = sanitizeSvgAsset(raw.svg);
        totalBytes += svg.length;
        assets.push({ id, kind: "svg", svg });
        assetIds.add(id);
      } catch (caught) {
        issues.push(
          `SVG 资源 ${id} 无效：${
            caught instanceof Error ? caught.message : "未知错误"
          }`,
        );
      }
      continue;
    }
    if (raw.kind === "image") {
      const mime = raw.mime as UiSchemeAssetMime;
      const data =
        typeof raw.data === "string"
          ? raw.data.replace(/\s+/g, "")
          : "";
      if (!assetMimes.includes(mime)) {
        issues.push(`图片资源 ${id} 的 mime 不受支持`);
        continue;
      }
      if (
        !data ||
        data.length > 600_000 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(data)
      ) {
        issues.push(`图片资源 ${id} 的 base64 数据无效或过大`);
        continue;
      }
      totalBytes += data.length;
      assets.push({ id, kind: "image", mime, data });
      assetIds.add(id);
      continue;
    }
    issues.push(`assets[${index}].kind 必须是 svg 或 image`);
  }
  if (totalBytes > 800_000) {
    issues.push("UI 方案内嵌资源总大小不能超过约 800 KB");
  }
  return { assets, assetIds };
}

function limitedString(
  value: unknown,
  field: string,
  max: number,
  issues: string[],
): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    issues.push(`${field} 必须是 1-${max} 个字符的字符串`);
    return undefined;
  }
  return value.trim();
}

function validateWelcomeAction(
  value: unknown,
  field: string,
  issues: string[],
): UiSchemeWelcomeAction | undefined {
  if (value === undefined) return undefined;
  if (!isObject(value)) {
    issues.push(`${field} 必须是对象`);
    return undefined;
  }
  return {
    title: limitedString(value.title, `${field}.title`, 80, issues),
    description: limitedString(
      value.description,
      `${field}.description`,
      180,
      issues,
    ),
  };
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
  const { assets, assetIds } = validateAssets(input.assets, issues);
  const icons: Record<string, string> = {};
  if (input.icons !== undefined) {
    if (!isObject(input.icons)) {
      issues.push("icons 必须是图标到资源 ID 的对象");
    } else if (Object.keys(input.icons).length > 100) {
      issues.push("icons 最多包含 100 项");
    } else {
      for (const [key, value] of Object.entries(input.icons)) {
        if (!/^[a-z0-9][a-z0-9-]{0,63}$/i.test(key)) {
          issues.push(`图标键无效：${key}`);
          continue;
        }
        if (typeof value !== "string" || !assetIds.has(value)) {
          issues.push(`图标 ${key} 引用了不存在的资源`);
          continue;
        }
        icons[key] = value;
      }
    }
  }
  let brand: UiSchemeBrand | undefined;
  if (input.brand !== undefined) {
    if (!isObject(input.brand)) {
      issues.push("brand 必须是对象");
    } else {
      const markAssetId = limitedString(
        input.brand.markAssetId,
        "brand.markAssetId",
        64,
        issues,
      );
      if (markAssetId && !assetIds.has(markAssetId)) {
        issues.push("brand.markAssetId 引用了不存在的资源");
      }
      brand = {
        label: limitedString(input.brand.label, "brand.label", 80, issues),
        markText: limitedString(
          input.brand.markText,
          "brand.markText",
          8,
          issues,
        ),
        markAssetId,
      };
    }
  }
  let welcome: UiSchemeWelcome | undefined;
  if (input.welcome !== undefined) {
    if (!isObject(input.welcome)) {
      issues.push("welcome 必须是对象");
    } else {
      let footer: string[] | undefined;
      if (input.welcome.footer !== undefined) {
        if (
          !Array.isArray(input.welcome.footer) ||
          input.welcome.footer.length > 12 ||
          input.welcome.footer.some(
            (item) => typeof item !== "string" || item.length > 120,
          )
        ) {
          issues.push("welcome.footer 必须是最多 12 项的字符串数组");
        } else {
          footer = input.welcome.footer
            .map((item) => item.trim())
            .filter(Boolean);
        }
      }
      let actions: UiSchemeWelcome["actions"];
      if (input.welcome.actions !== undefined) {
        if (!isObject(input.welcome.actions)) {
          issues.push("welcome.actions 必须是对象");
        } else {
          actions = {
            new: validateWelcomeAction(
              input.welcome.actions.new,
              "welcome.actions.new",
              issues,
            ),
            sample: validateWelcomeAction(
              input.welcome.actions.sample,
              "welcome.actions.sample",
              issues,
            ),
            templates: validateWelcomeAction(
              input.welcome.actions.templates,
              "welcome.actions.templates",
              issues,
            ),
          };
        }
      }
      welcome = {
        eyebrow: limitedString(
          input.welcome.eyebrow,
          "welcome.eyebrow",
          120,
          issues,
        ),
        title: limitedString(
          input.welcome.title,
          "welcome.title",
          240,
          issues,
        ),
        description: limitedString(
          input.welcome.description,
          "welcome.description",
          600,
          issues,
        ),
        schemeLabel: limitedString(
          input.welcome.schemeLabel,
          "welcome.schemeLabel",
          80,
          issues,
        ),
        importLabel: limitedString(
          input.welcome.importLabel,
          "welcome.importLabel",
          80,
          issues,
        ),
        openLabel: limitedString(
          input.welcome.openLabel,
          "welcome.openLabel",
          80,
          issues,
        ),
        actions,
        footer,
      };
    }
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
    ...(assets.length > 0 ? { assets } : {}),
    ...(Object.keys(icons).length > 0 ? { icons } : {}),
    ...(brand ? { brand } : {}),
    ...(welcome ? { welcome } : {}),
    ...(css ? { css } : {}),
  };
}

let managedTokens = new Set<string>();

function assetValue(asset: UiSchemeAsset): string {
  if (asset.kind === "svg") {
    return `url("data:image/svg+xml,${encodeURIComponent(asset.svg ?? "")}")`;
  }
  return `url("data:${asset.mime};base64,${asset.data}")`;
}

function iconCss(scheme: UiSchemeV1): string {
  return Object.entries(scheme.icons ?? {})
    .map(([key, assetId]) => {
      const mask = `var(--ui-asset-${assetId})`;
      return `.lucide-${key} {
  background-color: currentColor !important;
  stroke: none !important;
  fill: none !important;
  -webkit-mask: ${mask} center / contain no-repeat !important;
  mask: ${mask} center / contain no-repeat !important;
}
.lucide-${key} > * {
  opacity: 0 !important;
}`;
    })
    .join("\n");
}

export function applyUiScheme(scheme: UiSchemeV1): () => void {
  const root = document.documentElement;
  for (const token of managedTokens) root.style.removeProperty(token);
  const assets = scheme.assets ?? [];
  managedTokens = new Set([
    ...Object.keys(scheme.tokens),
    ...assets.map((asset) => `--ui-asset-${asset.id}`),
  ]);
  for (const [token, value] of Object.entries(scheme.tokens)) {
    root.style.setProperty(token, value);
  }
  for (const asset of assets) {
    root.style.setProperty(`--ui-asset-${asset.id}`, assetValue(asset));
  }
  root.dataset.uiScheme = scheme.id;
  root.style.colorScheme = scheme.mode;

  const styleId = `ui-scheme-${scheme.id}`;
  document
    .querySelectorAll("style[data-workflow-ui-scheme]")
    .forEach((element) => element.remove());
  const generatedCss = iconCss(scheme);
  if (generatedCss || scheme.css) {
    const style = document.createElement("style");
    style.dataset.workflowUiScheme = styleId;
    style.textContent = [generatedCss, scheme.css].filter(Boolean).join("\n");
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
