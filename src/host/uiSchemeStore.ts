import {
  DEFAULT_UI_SCHEME_ID,
  UiSchemeValidationError,
  validateUiScheme,
  type UiSchemeV1,
} from "../core/uiScheme";

const registryKey = "workflow-ui-schemes-v1";
const activeKey = "workflow-active-ui-scheme";

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // UI scheme persistence is optional when storage is unavailable.
  }
}

export function loadCustomUiSchemes(): UiSchemeV1[] {
  const raw = readStorage(registryKey);
  if (!raw) return [];
  try {
    const values = JSON.parse(raw) as unknown;
    if (!Array.isArray(values)) return [];
    return values.flatMap((value) => {
      try {
        return [validateUiScheme(value)];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}

export function saveCustomUiSchemes(schemes: UiSchemeV1[]): void {
  writeStorage(registryKey, JSON.stringify(schemes));
}

export function loadActiveUiSchemeId(): string {
  return readStorage(activeKey) || DEFAULT_UI_SCHEME_ID;
}

export function saveActiveUiSchemeId(id: string): void {
  writeStorage(activeKey, id);
}

export async function readUiSchemeFile(file: File): Promise<UiSchemeV1> {
  if (file.size > 1_500_000) {
    throw new UiSchemeValidationError("UI 方案文件不能超过 1.5 MB");
  }
  let raw: unknown;
  try {
    raw = JSON.parse(await file.text());
  } catch {
    throw new UiSchemeValidationError("UI 方案文件不是有效 JSON");
  }
  return validateUiScheme(raw);
}
