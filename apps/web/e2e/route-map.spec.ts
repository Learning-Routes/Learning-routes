import { expect, test } from "@playwright/test";
import { SCREENS } from "./screens";

// A route's map: every module and topic drawn as one path, with the learner's place on it.

test.use({ locale: "es-ES" });

const world = ".rm-world";
const FIRST_TOPIC = /\/mis-rutas\/[^/]+\?tema=1$/;
const FIRST_READING = /\/mis-rutas\/[^/]+\/tema\/1$/;
const LIVE = /is-live/;

test("the map shows the route, where the learner is, and opens a topic", async ({ page }) => {
  await SCREENS["route-map"]?.(page);
  await expect(
    page.getByRole("heading", { level: 1, name: "Portugués para viajar" }),
  ).toBeVisible();
  await expect(page.locator(".rm-step.is-here")).toHaveCount(1);
  const first = page.locator("a.rm-step").first();
  await expect(first).toHaveAttribute("href", FIRST_TOPIC);
  await page.getByRole("link", { name: "Seguir", exact: true }).first().click();
  await expect(page).toHaveURL(FIRST_READING);
});

test("the buttons and the keyboard move the map", async ({ page }) => {
  await SCREENS["route-map"]?.(page);
  const view = () => page.locator(world).getAttribute("viewBox");
  const opening = await view();
  await page.getByRole("button", { name: "Acercar" }).click();
  await expect.poll(view).not.toBe(opening);
  const near = await view();
  await page.getByRole("button", { name: "Ver toda la ruta" }).click();
  await expect.poll(view).not.toBe(near);
  const whole = await view();
  await page.locator("a.rm-step").first().focus();
  await page.keyboard.press("ArrowDown");
  await expect.poll(view).not.toBe(whole);
});

test("on a phone the map never scrolls the page sideways", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await SCREENS["route-map"]?.(page);
  await page.waitForLoadState("load");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("without scripts the whole drawing is still there to read", async ({ page, browser }) => {
  await SCREENS["route-map"]?.(page);
  const plain = await browser.newContext({
    javaScriptEnabled: false,
    locale: "es-ES",
    storageState: await page.context().storageState(),
  });
  const still = await plain.newPage();
  await still.goto(page.url());
  await expect(still.locator(".rm")).not.toHaveClass(LIVE);
  await expect(still.locator("a.rm-step").first()).toBeVisible();
  await plain.close();
});
