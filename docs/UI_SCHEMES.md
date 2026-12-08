# UI 方案导入协议

## 入口

启动“流程稿纸”后，在最初的开始页右上角可以看到：

- “UI 方案”下拉框：在已安装方案之间即时切换。
- “导入 UI”按钮：读取本机 JSON 文件，校验成功后立即切换并保存到当前浏览器。

协议文件是普通 `.json`，不是 `.wflow` 工作流文件。导入 UI 方案不会修改工作流节点、关系、分组、来源、布局或 `.wflow` schema。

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
  "css": ".welcome { background-image: none; }"
}
```

`id` 是稳定标识，重新导入相同 `id` 会覆盖该自定义方案。内置方案 ID `default`、`bauhaus` 不能被覆盖。`tokens` 会写到根元素的 CSS 自定义属性，`css` 只在当前页面注入；两者均不写入工作流文件。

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

- 单个文件最大 200 KB，`css` 最大 50,000 字符。
- 禁止 `url()`、`@import`、`javascript:`、`expression()` 和 `</style>`。
- UI 方案只使用本地 JSON，不请求网络、不访问账号或云服务。
- 自定义方案保存在浏览器 `localStorage`；当前激活 ID 也会记住。
- 浏览器存储被清除或更换浏览器后，自定义方案需要重新导入。
- UI 方案只影响展示，不能新增工作流字段或改变文档语义。

## 给 UI 设计会话的交付格式

设计会话应输出一份符合上述 Schema 的 JSON。可以：

1. 只提供 `tokens`，复用现有布局。
2. 提供 `tokens` 与 `css`，按现有类名整体换肤。
3. 将新设计拆成多个方案，用不同 `id` 和 `name` 分别导入。

如果新设计需要新的 DOM 结构或新增交互，应先在本仓库中修改组件，而不是只提交 CSS 文件。
