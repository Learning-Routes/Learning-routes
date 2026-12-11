import { expect, test } from "@playwright/test";
import { SCREENS } from "./screens";

// A route's map, full screen: every module and topic on one path, the learner's place on it,
// and a camera that moves over it without ever scrolling the page.

test.use({ locale: "es-ES" });

const FIRST_READING = /\/mis-rutas\/[^/]+\/tema\/1$/;
const LIVE = /is-live/;
const A_MAP = /\/mis-rutas\/[^/]+\/mapa$/;
const camera = (page: import("@playwright/test").Page) =>
  page.locator(".jm-world").evaluate((world) => (world as HTMLElement).style.transform);

test("the map shows the route, where the learner is, and carries on", async ({ page }) => {
  await SCREENS["route-map"]?.(page);
  await expect(
    page.getByRole("heading", { level: 1, name: "Portugués para viajar" }),
  ).toBeVisible();
  await expect(page.locator(".jm-node--current")).toHaveCount(1);
  await expect(page.locator(".jm-card__title")).toHaveText("Lo primero");
  await page.locator(".jm-card").getByRole("link", { name: "Continuar" }).click();
  await expect(page).toHaveURL(FIRST_READING);
});

test("a topic's card says where it is and opens it", async ({ page }) => {
  await SCREENS["route-map"]?.(page);
  await page.locator("a.jm-node--current").hover();
  const card = page.getByRole("tooltip");
  await expect(card).toBeVisible();
  await expect(card).toContainText("Primeros pasos · paso 1 de 5");
  await expect(card).toContainText("Estás aquí");
});

test("the buttons, a drag and the keyboard move the camera", async ({ page }) => {
  await SCREENS["route-map"]?.(page);
  const opening = await camera(page);
  await page.getByRole("button", { name: "Acercar" }).click();
  await expect.poll(() => camera(page)).not.toBe(opening);
  const near = await camera(page);
  await page.mouse.move(700, 500);
  await page.mouse.down();
  await page.mouse.move(700, 300, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => camera(page)).not.toBe(near);
  const dragged = await camera(page);
  await page.locator(".jm-viewport").focus();
  await page.keyboard.press("ArrowUp");
  await expect.poll(() => camera(page)).not.toBe(dragged);
  await page.keyboard.press("0");
  await expect.poll(() => camera(page)).toBe(opening);
});

test("the page itself never scrolls, on a phone either", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await SCREENS["route-map"]?.(page);
  await page.waitForLoadState("load");
  const overflow = await page.evaluate(() => ({
    x: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    y: document.documentElement.scrollHeight - document.documentElement.clientHeight,
  }));
  expect(overflow.x).toBeLessThanOrEqual(0);
  expect(overflow.y).toBeLessThanOrEqual(0);
});

test("without scripts every topic is still there, as a list", async ({ page, browser }) => {
  await SCREENS["route-map"]?.(page);
  const plain = await browser.newContext({
    javaScriptEnabled: false,
    locale: "es-ES",
    storageState: await page.context().storageState(),
  });
  const still = await plain.newPage();
  await still.goto(page.url());
  await expect(still.locator(".jm")).not.toHaveClass(LIVE);
  await expect(still.locator("a.jm-node").first()).toBeVisible();
  await plain.close();
});

test("each route on the shelf opens its own map", async ({ page }) => {
  await SCREENS["my-routes"]?.(page);
  const card = page.locator(".my-route", { hasText: "Portugués para viajar" });
  await card.getByRole("link", { name: "Mapa: Portugués para viajar" }).click();
  await expect(page).toHaveURL(A_MAP);
  await expect(page.locator(".jm-node--current")).toHaveCount(1);
});
