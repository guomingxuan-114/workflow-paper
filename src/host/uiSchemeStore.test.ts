import { afterEach, describe, expect, it } from "vitest";
import { validateUiScheme } from "../core/uiScheme";
import {
  loadActiveUiSchemeId,
  loadCustomUiSchemes,
  saveActiveUiSchemeId,
  saveCustomUiSchemes,
} from "./uiSchemeStore";

afterEach(() => {
  window.localStorage.clear();
});

describe("UI scheme local persistence", () => {
  it("loads only valid custom schemes and remembers the active id", () => {
    const scheme = validateUiScheme({
      format: "workflow-ui-scheme",
      schemaVersion: 1,
      id: "workbuddy-local",
      name: "本地界面",
      mode: "dark",
      tokens: { "--paper": "#111111" },
    });
    saveCustomUiSchemes([scheme]);
    saveActiveUiSchemeId(scheme.id);

    expect(loadCustomUiSchemes()).toEqual([scheme]);
    expect(loadActiveUiSchemeId()).toBe("workbuddy-local");
  });

  it("falls back safely for corrupt storage", () => {
    window.localStorage.setItem("workflow-ui-schemes-v1", "{");
    expect(loadCustomUiSchemes()).toEqual([]);
    expect(loadActiveUiSchemeId()).toBe("default");
  });
});
