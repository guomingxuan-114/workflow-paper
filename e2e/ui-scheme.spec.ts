import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

test("welcome imports, switches and persists a UI scheme", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /把流程画下来/ })).toBeVisible();

  const select = page.getByLabel("界面方案");
  await expect(select.locator("option")).toHaveCount(2);
  await expect(select.locator("option", { hasText: "安静稿纸" })).toHaveCount(1);
  await expect(
    select.locator("option", { hasText: "构成主义 · 蓝红黄" }),
  ).toHaveCount(1);

  await page
    .getByTestId("ui-scheme-input")
    .setInputFiles(path.resolve("examples/ui-scheme.example.json"));
  await expect(page.getByText("已导入 UI 方案：WorkBuddy 界面方案")).toBeVisible();
  await expect(select).toHaveValue("workbuddy-demo");
  await expect(page.locator("html")).toHaveAttribute(
    "data-ui-scheme",
    "workbuddy-demo",
  );
  expect(
    await page.evaluate(() =>
      document.documentElement.style.getPropertyValue("--paper"),
    ),
  ).toBe("#f3f6f8");
  expect(
    await page.evaluate(() =>
      document.documentElement.style.getPropertyValue(
        "--ui-asset-workbuddy-mark",
      ),
    ),
  ).toContain("data:image/svg+xml");
  await select.focus();
  expect(
    await page
      .locator(".welcome-scheme-select")
      .evaluate((element) => getComputedStyle(element).borderTopColor),
  ).toBe("rgb(40, 127, 132)");
  await expect(
    page.getByRole("heading", { name: /把复杂流程/ }),
  ).toBeVisible();
  await expect(page.getByText("WorkBuddy 工坊", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: /开始创作/ }),
  ).toBeVisible();
  await expect(
    page.getByText("WorkBuddy UI Scheme v1", { exact: true }),
  ).toBeVisible();
  expect(
    await page
      .locator(".welcome-scheme-select .lucide-palette")
      .evaluate((element) => getComputedStyle(element).maskImage),
  ).toContain("data:image/svg+xml");
  expect(
    await page
      .locator(".start-card--primary .lucide-file-plus2")
      .evaluate((element) => getComputedStyle(element).maskImage),
  ).toContain("data:image/svg+xml");
  expect(
    await page
      .locator(".brand-mark--asset")
      .evaluate((element) => getComputedStyle(element).backgroundImage),
  ).toContain("data:image/svg+xml");
  await page.screenshot({
    path: path.resolve("output/screenshots/31-custom-ui-scheme-welcome.png"),
  });

  await page.reload();
  await expect(page.getByLabel("界面方案")).toHaveValue("workbuddy-demo");
  await expect(page.locator("html")).toHaveAttribute(
    "data-ui-scheme",
    "workbuddy-demo",
  );
  expect(
    await page.evaluate(() =>
      document.documentElement.style.getPropertyValue("--paper"),
    ),
  ).toBe("#f3f6f8");

  const invalidPath = path.resolve("tmp/validation/invalid-ui-scheme.json");
  fs.mkdirSync(path.dirname(invalidPath), { recursive: true });
  fs.writeFileSync(
    invalidPath,
    JSON.stringify({
      format: "workflow-ui-scheme",
      schemaVersion: 1,
      id: "unsafe",
      name: "不安全方案",
      mode: "light",
      tokens: { "--paper": "url(https://example.com/a.png)" },
    }),
  );
  await page.getByTestId("ui-scheme-input").setInputFiles(invalidPath);
  const errorDialog = page.getByRole("dialog", { name: "导入 UI 方案失败" });
  await expect(errorDialog).toBeVisible();
  await expect(errorDialog.getByText(/不安全内容/)).toBeVisible();
  await errorDialog.getByRole("button", { name: "关闭" }).click();

  await page.setViewportSize({ width: 390, height: 840 });
  await expect(page.getByRole("button", { name: "导入设计" })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("imported UI keeps shape geometry and canvas hit targets usable", async ({
  page,
}) => {
  const schemePath = path.resolve("tmp/validation/geometry-safe-ui-scheme.json");
  fs.mkdirSync(path.dirname(schemePath), { recursive: true });
  fs.writeFileSync(
    schemePath,
    JSON.stringify({
      format: "workflow-ui-scheme",
      schemaVersion: 1,
      id: "geometry-safe-demo",
      name: "交互回归方案",
      mode: "dark",
      tokens: {
        "--ink": "#e6ecf2",
        "--focus-ring": "#4ec9dd",
      },
      css: [
        '.app-shell .workflow-node { border-radius: 2px !important; background: #1e2832 !important; }',
        '.app-shell .workflow-node--decision { border-color: #8a6a2f !important; }',
        '.app-shell .workflow-edge-hitarea { cursor: pointer; }',
      ].join("\n"),
    }),
  );

  await page.goto("/");
  await page.getByTestId("ui-scheme-input").setInputFiles(schemePath);
  await page.getByRole("button", { name: "导入示例" }).click();
  await expect(page.getByLabel("工作流画布")).toBeVisible();
  const collapseInspector = page.getByLabel("收起详情栏");
  if (await collapseInspector.isVisible().catch(() => false)) {
    await collapseInspector.click();
  }
  await page.getByRole("button", { name: "Fit View" }).click();
  await page.waitForTimeout(350);

  const decision = page.locator(
    '.workflow-node[data-testid="node-import:example-release-pipeline:approve"]',
  );
  await expect(decision).toHaveAttribute("data-node-shape", "ellipse");
  expect(
    await decision.evaluate(
      (element) => getComputedStyle(element).borderTopLeftRadius,
    ),
  ).toBe("50%");

  const pane = await page.locator(".react-flow__pane").boundingBox();
  if (!pane) throw new Error("Canvas unavailable");
  await page.mouse.click(
    pane.x + pane.width * 0.92,
    pane.y + pane.height * 0.82,
    { button: "right" },
  );
  await expect(page.getByRole("menuitem", { name: "新建备注" })).toBeVisible();
  await expect(
    page.getByRole("menuitem", { name: "新建里程碑" }),
  ).toHaveCount(0);
  await page.mouse.click(
    pane.x + pane.width * 0.08,
    pane.y + pane.height * 0.84,
  );
  await expect(page.locator(".context-menu")).toHaveCount(0);

  const approvalEdge = page.locator(
    '.workflow-edge-hitarea[data-edge-source="import:example-release-pipeline:approve"][data-edge-target="import:example-release-pipeline:deploy"]',
  );
  await expect(approvalEdge).toHaveCount(1);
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
});
