import { backgroundPath, popupPath, settingsPath, test, expect } from "./fixtures.js";

test("loads the unpacked MV3 extension and opens an extension page", async ({ context, extensionId, serviceWorker, extensionPage }) => {
  expect(context.serviceWorkers()).toContain(serviceWorker);
  expect(serviceWorker.url()).toBe(`chrome-extension://${extensionId}/${backgroundPath}`);

  const settingsPage = await extensionPage(settingsPath);
  await expect(settingsPage).toHaveURL(`chrome-extension://${extensionId}/${settingsPath}`);
  await expect(settingsPage.getByRole("heading", { name: "SumTabs Settings" })).toBeVisible();
});

test("loads the popup page modules and core controls inside the extension origin", async ({ context, extensionId }) => {
  const pageErrors = [];
  const popupPage = await context.newPage();
  popupPage.on("pageerror", (error) => pageErrors.push(error));
  await popupPage.goto(`chrome-extension://${extensionId}/${popupPath}`);

  await expect(popupPage).toHaveURL(`chrome-extension://${extensionId}/${popupPath}`);
  await expect(popupPage.getByRole("heading", { name: "SumTabs" })).toBeVisible();
  await expect(popupPage.getByRole("button", { name: "Open settings" })).toBeVisible();
  await expect(popupPage.getByRole("button", { name: "Reapply rules to open tabs" })).toBeVisible();
  await expect(popupPage.locator("#popupFeedback")).toHaveAttribute("role", "status");
  const currentTab = popupPage.getByRole("region", { name: "Current tab" });
  await expect(currentTab).toBeVisible();
  await expect(popupPage.getByText("Custom bundles", { exact: true })).toBeVisible();
  await expect(popupPage.getByText("Current window", { exact: true })).toBeVisible();
  await expect(popupPage.getByText("Window actions", { exact: true })).toBeVisible();
  await expect(popupPage.getByRole("checkbox", { name: "Ignore this hostname", includeHidden: true })).toBeAttached();
  for (const id of [
    "bundleActionsCard",
    "bundleSelect",
    "bundleHostScope",
    "bundlePathScope",
    "bundleRuleSelect",
    "bundleRulePreview",
    "bundleActionStatus",
    "applyBundleAction",
    "removeBundleAction",
  ]) {
    await expect(popupPage.locator(`#${id}`), `${id} should be present in the popup bundle disclosure`).toBeAttached();
  }
  await expect(popupPage.locator("#bundleActionStatus")).toHaveAttribute("role", "status");

  const sectionIds = await popupPage
    .locator(".popup__sections > .popup__section")
    .evaluateAll((sections) => sections.map((section) => section.id));
  expect(sectionIds).toEqual(["quickActionsCard", "bundleActionsCard", "windowSummarySection", "windowActionsSection"]);

  const currentWindowSection = popupPage.locator("#windowSummarySection");
  const moreActionsSection = popupPage.locator("#windowActionsSection");
  await expect(currentWindowSection.locator(".popup__window-summary")).toBeAttached();
  await expect(moreActionsSection.locator(".popup__window-summary")).toHaveCount(0);
  await moreActionsSection.locator("summary").click();
  const closeAllUnpinnedTabs = moreActionsSection.locator("#closeAllUnpinnedTabs");
  await expect(closeAllUnpinnedTabs).toBeVisible();
  await expect(closeAllUnpinnedTabs).toHaveAccessibleName(
    /^(?:Close all \d+ unpinned tabs?|No unpinned tabs to close)$/,
  );
  await expect(currentTab.locator("#activeHostname")).toBeVisible();
  await expect(currentTab.locator("#groupingTarget")).toBeVisible();
  expect(pageErrors, "popup page should not throw uncaught page errors while loading directly").toEqual([]);
});
