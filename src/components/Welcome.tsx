import {
  ArrowUpRight,
  FilePlus2,
  FolderOpen,
  Import,
  Palette,
  Sparkles,
  Upload,
} from "lucide-react";
import { useRef } from "react";
import { PRODUCT } from "../config/product";
import type { UiSchemeV1 } from "../core/uiScheme";
import type { WorkflowPalette, WorkflowTheme } from "../core/types";

interface WelcomeProps {
  onNew: () => void;
  onImportSample: () => void;
  onTemplates: () => void;
  onOpen: () => void;
  theme: WorkflowTheme;
  palette: WorkflowPalette;
  uiSchemes: UiSchemeV1[];
  activeUiSchemeId: string;
  onSelectUiScheme: (id: string) => void;
  onImportUiScheme: (file: File) => Promise<void>;
}

export function Welcome({
  onNew,
  onImportSample,
  onTemplates,
  onOpen,
  theme,
  palette,
  uiSchemes,
  activeUiSchemeId,
  onSelectUiScheme,
  onImportUiScheme,
}: WelcomeProps) {
  const uiInputRef = useRef<HTMLInputElement>(null);
  const activeScheme =
    uiSchemes.find((scheme) => scheme.id === activeUiSchemeId) ??
    uiSchemes[0];
  const brand = activeScheme?.brand;
  const welcome = activeScheme?.welcome;
  const brandLabel = brand?.label ?? PRODUCT.name;
  const brandMarkText = brand?.markText ?? "流";
  const brandMarkAssetId = brand?.markAssetId;
  const eyebrow =
    welcome?.eyebrow ?? "LOCAL-FIRST WORKFLOW NOTES";
  const title = welcome?.title ?? "把流程画下来，\n也把结构留清楚。";
  const description =
    welcome?.description ??
    "用键盘整理语义，用鼠标安排空间。所有内容保留在本机，可直接保存为可迁移的工作流文档。";
  const newAction = welcome?.actions?.new;
  const sampleAction = welcome?.actions?.sample;
  const templateAction = welcome?.actions?.templates;
  const footerItems =
    welcome?.footer && welcome.footer.length > 0
      ? welcome.footer
      : [
          activeScheme?.inspiration || activeScheme?.name || PRODUCT.name,
          "离线优先",
          "键鼠双通道编辑",
          "语义与布局分离",
          `.${PRODUCT.fileExtension} 单文件容器`,
        ];
  return (
    <main className="welcome" data-theme={theme} data-palette={palette}>
      <div className="welcome-ambient welcome-ambient--one" />
      <div className="welcome-ambient welcome-ambient--two" />
      <header className="welcome-header">
        <div className="brand">
          <span
            className={`brand-mark ${
              brandMarkAssetId ? "brand-mark--asset" : ""
            }`}
            style={
              brandMarkAssetId
                ? ({
                    "--brand-mark-image": `var(--ui-asset-${brandMarkAssetId})`,
                  } as React.CSSProperties)
                : undefined
            }
            data-ui-slot="brand-mark"
          >
            {brandMarkAssetId ? "" : brandMarkText}
          </span>
          <span data-ui-slot="brand-label">{brandLabel}</span>
        </div>
        <div className="welcome-header-actions">
          <label className="welcome-scheme-select">
            <Palette size={15} />
            <span>{welcome?.schemeLabel ?? "UI 方案"}</span>
            <select
              aria-label="界面方案"
              value={activeUiSchemeId}
              onChange={(event) => onSelectUiScheme(event.target.value)}
            >
              {uiSchemes.map((scheme) => (
                <option key={scheme.id} value={scheme.id}>
                  {scheme.name}
                </option>
              ))}
            </select>
          </label>
          <button
            className="button button--quiet"
            onClick={() => uiInputRef.current?.click()}
          >
            <Upload size={16} />
            {welcome?.importLabel ?? "导入 UI"}
          </button>
          <input
            ref={uiInputRef}
            data-testid="ui-scheme-input"
            hidden
            type="file"
            accept=".json,application/json"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void onImportUiScheme(file);
              event.target.value = "";
            }}
          />
          <button className="button button--quiet" onClick={onOpen}>
            <FolderOpen size={16} />
            {welcome?.openLabel ?? "打开本地文件"}
          </button>
        </div>
      </header>
      <section className="welcome-hero">
        <div className="eyebrow" data-ui-slot="welcome-eyebrow">
          {eyebrow}
        </div>
        <h1>
          {title.split("\n").map((line, index) => (
            <span key={`${line}-${index}`}>
              {index > 0 ? <br /> : null}
              {line}
            </span>
          ))}
        </h1>
        <p data-ui-slot="welcome-description">{description}</p>
      </section>
      <section className="welcome-actions" aria-label="开始方式">
        <button className="start-card start-card--primary" onClick={onNew}>
          <span className="start-icon">
            <FilePlus2 size={24} />
          </span>
          <span>
            <strong>{newAction?.title ?? "新建空白"}</strong>
            <small>
              {newAction?.description ?? "从空白画布开始梳理"}
            </small>
          </span>
          <ArrowUpRight size={18} />
        </button>
        <button className="start-card" onClick={onImportSample}>
          <span className="start-icon">
            <Import size={24} />
          </span>
          <span>
            <strong>{sampleAction?.title ?? "导入示例"}</strong>
            <small>
              {sampleAction?.description ??
                "读取结构化程序版本快照"}
            </small>
          </span>
          <ArrowUpRight size={18} />
        </button>
        <button className="start-card" onClick={onTemplates}>
          <span className="start-icon">
            <Sparkles size={24} />
          </span>
          <span>
            <strong>{templateAction?.title ?? "查看模板"}</strong>
            <small>
              {templateAction?.description ??
                "审批与故障响应流程"}
            </small>
          </span>
          <ArrowUpRight size={18} />
        </button>
      </section>
      <footer className="welcome-footer">
        {footerItems.map((item, index) => (
          <span key={`${item}-${index}`}>{item}</span>
        ))}
      </footer>
    </main>
  );
}

