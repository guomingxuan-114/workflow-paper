import { expect, test, type Locator, type Page } from "@playwright/test";
import path from "node:path";

const schemePath = path.resolve("output/arknights-terminal.ui-scheme.json");

async function expectCustomMask(locator: Locator) {
  await expect(locator).toBeVisible();
  const mask = await locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return style.maskImage || style.webkitMaskImage;
  });
  expect(mask).toContain("data:image/svg+xml");
}

async function expectNoCustomMask(locator: Locator) {
  const mask = await locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return style.maskImage || style.webkitMaskImage;
  });
  expect(mask).toBe("none");
}

async function expectOverflowFree(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

test("FLOW ARCHIVE applies complete assets and cleans up on default", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto("/");
  await page.getByTestId("ui-scheme-input").setInputFiles(schemePath);

  await expect(
    page.getByText("FLOW ARCHIVE · 流程档案终端", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /归档每一次流程/ }),
  ).toBeVisible();
  await expect(page.getByText("完全本地运行", { exact: true })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute(
    "data-ui-scheme",
    "arknights-terminal",
  );
  expect(
    await page.evaluate(() =>
      document.documentElement.style.getPropertyValue("--ui-asset-fa-brand"),
    ),
  ).toContain("data:image/svg+xml");

  await expectCustomMask(
    page.locator(".welcome-scheme-select .lucide-palette"),
  );
  await expectCustomMask(
    page.locator(".start-card--primary .lucide-file-plus2"),
  );
  await expectCustomMask(
    page.locator(".welcome-header-actions .lucide-upload"),
  );
  expect(
    await page
      .locator(".brand-mark--asset")
      .evaluate((element) => getComputedStyle(element).backgroundImage),
  ).toContain("data:image/svg+xml");

  await page.screenshot({
    path: path.resolve("output/screenshots/32-flow-archive-welcome.png"),
  });

  await page.getByTestId("ui-scheme-input").setInputFiles(schemePath);
  await expect(
    page.getByLabel("界面方案").locator("option[value='arknights-terminal']"),
  ).toHaveCount(1);

  await page.getByRole("button", { name: /打开模板库/ }).click();
  const templateDialog = page.getByRole("dialog", { name: "从模板开始" });
  await expect(templateDialog).toBeVisible();
  await expectCustomMask(templateDialog.locator(".lucide-arrow-right").first());
  await expectCustomMask(templateDialog.locator(".lucide-x"));
  await templateDialog.getByRole("button", { name: "关闭" }).click();

  await page.getByLabel("界面方案").selectOption("default");
  await expect(page.locator("html")).toHaveAttribute(
    "data-ui-scheme",
    "default",
  );
  await expect(page.getByText("流程稿纸", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /把流程画下来/ }),
  ).toBeVisible();
  await expect(
    page.locator("style[data-workflow-ui-scheme]"),
  ).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      document.documentElement.style.getPropertyValue("--ui-asset-fa-brand"),
    ),
  ).toBe("");
  await expectNoCustomMask(
    page.locator(".welcome-scheme-select .lucide-palette"),
  );

  await page.getByTestId("ui-scheme-input").setInputFiles(schemePath);
  await page.reload();
  await expect(page.getByLabel("界面方案")).toHaveValue("arknights-terminal");
  await expect(
    page.getByText("FLOW ARCHIVE · 流程档案终端", { exact: true }),
  ).toBeVisible();

  await page.setViewportSize({ width: 390, height: 840 });
  await expectOverflowFree(page);
  await page.screenshot({
    path: path.resolve("output/screenshots/33-flow-archive-390.png"),
  });
  await page.setViewportSize({ width: 1440, height: 920 });

  await page.getByRole("button", { name: /载入历史版本/ }).click();
  await expect(page.getByLabel("工作流画布")).toBeVisible();
  await expectCustomMask(page.locator(".topbar-center .lucide-layout-dashboard"));
  await expectCustomMask(page.locator(".topbar-center .lucide-list-tree"));
  await expectCustomMask(page.locator(".topbar-actions .lucide-save"));
  await expectCustomMask(page.locator(".topbar-actions .lucide-file-down"));
  await expectCustomMask(page.locator(".topbar-actions .lucide-circle-help"));
  await expectCustomMask(page.locator(".commandbar .lucide-undo2"));
  await expectCustomMask(page.locator(".commandbar .lucide-redo2"));
  await expectCustomMask(page.locator(".commandbar .lucide-git-compare-arrows"));
  await expectCustomMask(page.locator(".sidebar .lucide-git-branch").first());
  await expectCustomMask(page.locator(".sidebar .lucide-flag").first());
  await expectCustomMask(page.locator(".workflow-group .lucide-folder").first());
  await expectCustomMask(page.locator(".workflow-node .lucide-play").first());
  await expectCustomMask(
    page.locator(".workflow-node .lucide-git-branch").first(),
  );
  await expectCustomMask(page.locator(".workflow-node .lucide-square").first());
  await expectCustomMask(page.locator(".workflow-node .lucide-flag").first());

  const pane = await page.locator(".react-flow__pane").boundingBox();
  if (!pane) throw new Error("Canvas unavailable");
  await page.mouse.click(
    pane.x + pane.width * 0.88,
    pane.y + pane.height * 0.78,
    { button: "right" },
  );
  await page.getByRole("menuitem", { name: "新建分叉点" }).click();
  await expectCustomMask(page.locator(".workflow-node--fork .lucide-git-fork"));
  await page.mouse.click(
    pane.x + pane.width * 0.76,
    pane.y + pane.height * 0.84,
    { button: "right" },
  );
  await page.getByRole("menuitem", { name: "新建备注" }).click();
  await expectCustomMask(page.locator(".workflow-node--note .lucide-notebook-pen"));

  const decision = page.locator(
    '.workflow-node[data-testid="node-import:example-release-pipeline:approve"]',
  );
  await expect(decision).toHaveAttribute("data-node-shape", "ellipse");
  const approvalEdge = page.locator(
    '.workflow-edge-hitarea[data-edge-source="import:example-release-pipeline:approve"][data-edge-target="import:example-release-pipeline:deploy"]',
  );
  const endpoint = await approvalEdge.evaluate((path) => {
    const element = path as SVGPathElement;
    const point = element.getPointAtLength(
      Math.max(0, element.getTotalLength() - 4),
    );
    const matrix = element.getScreenCTM();
    if (!matrix) throw new Error("Edge has no screen matrix");
    return {
      x: point.x * matrix.a + point.y * matrix.c + matrix.e,
      y: point.x * matrix.b + point.y * matrix.d + matrix.f,
    };
  });
  await page.mouse.click(endpoint.x, endpoint.y);
  await expect(page.locator(".react-flow__edge.selected")).toHaveCount(1);
  await decision.getByRole("heading").click();
  await expectCustomMask(page.locator(".inspector .lucide-copy"));
  await expectCustomMask(page.locator(".inspector .lucide-layers"));
  await expectCustomMask(page.locator(".inspector .lucide-trash2").first());

  await decision.getByRole("heading").dblclick();
  const editor = page.getByRole("dialog", { name: "编辑节点内容" });
  await expect(editor).toBeVisible();
  await expectCustomMask(editor.locator(".lucide-x"));
  await editor.getByRole("button", { name: "关闭" }).click();

  await page.getByLabel("操作帮助").click();
  const helpDialog = page.getByRole("dialog", { name: "键盘操作" });
  await expect(helpDialog).toBeVisible();
  await expectCustomMask(helpDialog.locator(".lucide-x"));
  await helpDialog.getByRole("button", { name: "关闭" }).click();

  await page.screenshot({
    path: path.resolve("output/screenshots/34-flow-archive-editor.png"),
  });
});
