# UI 方案导入协议

## 入口

启动“流程稿纸”后，在最初的开始页右上角可以看到：

- “UI 方案”下拉框：在已安装方案之间即时切换。
- “导入 UI”按钮：读取本机 JSON 文件，校验成功后立即切换并保存到当前浏览器。

协议文件是普通 `.json`，不是 `.wflow` 工作流文件。导入 UI 方案不会修改工作流节点、关系、分组、来源、布局或 `.wflow` schema。

当前方案可修改：

- 全局配色、边框、阴影和文字层级。
- 编辑器、画布、节点、侧栏、弹窗和 PDF 的 CSS 外观与布局。
- 任意 Lucide 图标的替换，包括欢迎页、工具栏、侧栏、对话框和节点标记。
- 品牌名称、品牌标记文字或品牌图片。
- 欢迎页标题、说明、三个入口的文案、页脚和按钮名称。
- 欢迎页与编辑器中的本地 SVG/图片资源。

## 文件示例

- 协议 Schema：[examples/ui-scheme.v1.schema.json](../examples/ui-scheme.v1.schema.json)
- 可导入示例：[examples/ui-scheme.example.json](../examples/ui-scheme.example.json)

方案顶层结构：

```json
{
  "format": "workflow-ui-scheme",
  "schemaVersion": 1,
  "id": "workbuddy-demo",
  "name": "WorkBuddy 界面方案",
  "inspiration": "设计来源说明",
  "mode": "light",
  "tokens": {
    "--paper": "#f3f6f8",
    "--surface": "#ffffff",
    "--ink": "#17232c"
  },
  "assets": [
    {
      "id": "brand-mark",
      "kind": "svg",
      "svg": "<svg viewBox=\"0 0 24 24\"><path d=\"M12 2l10 20H2z\" fill=\"#287f84\"/></svg>"
    }
  ],
  "icons": {
    "save": "brand-mark",
    "sparkles": "brand-mark"
  },
  "brand": {
    "label": "我的工作台",
    "markAssetId": "brand-mark"
  },
  "welcome": {
    "eyebrow": "LOCAL DESIGN SYSTEM",
    "title": "把流程画成作品。",
    "description": "欢迎页内容、图标、品牌和布局都可以由 UI 方案控制。",
    "actions": {
      "new": {
        "title": "开始设计",
        "description": "创建新的流程稿纸"
      }
    },
    "footer": ["本地优先", "可完整换肤"]
  },
  "css": ".welcome { background-image: none; }"
}
```

`id` 是稳定标识，重新导入相同 `id` 会覆盖该自定义方案。内置方案 ID `default`、`bauhaus` 不能被覆盖。`tokens` 会写到根元素的 CSS 自定义属性，`css` 只在当前页面注入；两者均不写入工作流文件。

## 图标替换

`icons` 的键是 Lucide 图标 CSS 名称，不带 `lucide-` 前缀：

| 位置 | 常用键 |
| --- | --- |
| 欢迎页 | `palette`、`upload`、`folder-open`、`file-plus2`、`import`、`sparkles`、`arrow-up-right` |
| 顶栏 | `menu`、`layout-dashboard`、`list-tree`、`sun`、`moon`、`save`、`file-down`、`circle-help` |
| 工具栏与侧栏 | `search`、`maximize`、`star`、`undo2`、`redo2`、`panel-left-close`、`panel-left-open` |
| 节点与分组 | `flag`、`git-branch`、`git-fork`、`layers`、`folder`、`notebook-pen` |

键名是当前 Lucide 版本实际生成的 `.lucide-*` 类名后缀，例如 `FilePlus2` 对应 `file-plus2`，`Undo2` 对应 `undo2`，`CheckCircle2` 对应 `circle-check`。应在浏览器开发者工具中确认实际类名。值必须是 `assets` 中的资源 ID。单色图标通过 CSS mask 跟随当前文字颜色；需要保留多色效果时，可把图片用作 `brand.markAssetId` 或通过 CSS 背景使用。

## 本地资源

`assets` 最多 64 项：

- `kind: "svg"`：允许常见 SVG 图形元素和几何属性；拒绝脚本、外链、`href`、`style`、`foreignObject` 和事件属性。
- `kind: "image"`：支持 PNG、JPEG、WebP、GIF 的 base64 数据。
- 单张图片 base64 最多约 600 KB，单方案内嵌资源总计约 800 KB。

每个资源都会生成根变量 `--ui-asset-<id>`。可在 CSS 中作为欢迎页或编辑器背景：

```css
.welcome-hero::after {
  content: "";
  background: var(--ui-asset-hero-art) center / contain no-repeat;
}
```

## 欢迎页内容

`brand` 和 `welcome` 是安全的结构化内容槽位，不使用任意 HTML/JavaScript：

- `brand.label`：品牌名称。
- `brand.markText`：文字标记。
- `brand.markAssetId`：图片或 SVG 品牌标记。
- `welcome.title`：使用 `\n` 控制标题换行。
- `welcome.eyebrow`、`welcome.description`：眉题与说明。
- `welcome.schemeLabel`、`importLabel`、`openLabel`：右上角按钮文案。
- `welcome.actions.new/sample/templates`：三张入口卡片的标题与说明。
- `welcome.footer`：页脚项目。

更复杂的布局可在 `css` 中选择 `.welcome`、`.welcome-hero`、`.welcome-actions`、`.start-card` 和 `data-ui-slot` 稳定槽位。

建议至少覆盖：

| 用途 | 变量 |
| --- | --- |
| 页面底色 | `--paper`、`--paper-deep` |
| 面板与节点表面 | `--surface` |
| 主文字、辅助文字、弱文字 | `--ink`、`--ink-soft`、`--ink-faint` |
| 分隔线与强边框 | `--line`、`--line-strong` |
| 普通强调、强调浅色 | `--sage`、`--sage-soft` |
| 里程碑与提示色 | `--sand`、`--sand-soft` |
| 重要或危险色 | `--rust` |
| 阴影 | `--shadow-sm`、`--shadow` |
| 键盘焦点边框（可选） | `--focus-ring` |

完整界面覆盖还可通过 `css` 覆盖现有类名，例如 `.welcome`、`.topbar`、`.sidebar`、`.inspector`、`.workflow-node`、`.workflow-edge`、`.modal-card` 和 `.print-page`。

`.workflow-node` 可以用作普通节点皮肤。判断椭圆、开始/结束胶囊和备注外形由产品中的形状类保护，通用圆角不会把判断节点改成矩形，也不会改变其连线命中边界。UI 方案不应覆盖节点、边框和连线的 `pointer-events`；导入时会受产品自身的边框与连线命中规则约束。

关系箭头进入目标节点后，点击目标点附近约 14px 会优先选择关系，而不是选中覆盖在其上的目标节点；离开箭头末端后，节点内部仍按普通选择与拖动处理。

## 安全与存储

- 单个 JSON 文件最大 1.5 MB，`css` 最大 50,000 字符。
- 禁止 `url()`、`@import`、`javascript:`、`expression()` 和 `</style>`。
- UI 方案只使用本地 JSON，不请求网络、不访问账号或云服务。
- 自定义方案保存在浏览器 `localStorage`；当前激活 ID 也会记住。
- 浏览器存储被清除或更换浏览器后，自定义方案需要重新导入。
- UI 方案只影响展示，不能新增工作流字段或改变文档语义。

## 给 UI 设计会话的交付格式

设计会话应输出一份符合上述 Schema 的 JSON。可以：

1. 只提供 `tokens`，复用现有布局。
2. 提供 `tokens` 与 `css`，按现有类名整体换肤。
3. 增加 `assets` 与 `icons`，替换图标、品牌和背景素材。
4. 增加 `welcome`，重写欢迎页全部文字内容。
5. 将新设计拆成多个方案，用不同 `id` 和 `name` 分别导入。

当前不允许导入任意 HTML、JavaScript 或新的业务交互。如果设计需要新的组件结构或新行为，应先在本仓库中修改 React 组件；如果需要新增可配置文字或图标槽位，应扩展本协议。
