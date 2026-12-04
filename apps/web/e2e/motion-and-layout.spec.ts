import { expect, test } from "@playwright/test";
import { DEV, SCREENS } from "./screens";
import { newAddress, signInContext } from "./session";

// Reduced motion, overflow and touch targets on every designed screen (Platform STEP 3
// §2.3, §5.3).

const CONTROLS =
  ".button, .theme-button, .nav-link, .brand, .field-input, .catalog-topic, .text-link, .lp-ideas a, .lp-ask input, .app-mode, .shell-me";

test.use({ locale: "es-ES" });

for (const [name, open] of Object.entries(SCREENS)) {
  test(`${name}: nothing animates under reduced motion`, async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", locale: "es-ES" });
    const page = await context.newPage();
    await open(page);
    const running = await page.evaluate(() =>
      document
        .getAnimations()
        .filter((animation) => animation.playState === "running")
        .map((animation) => (animation as CSSAnimation).animationName ?? "transition"),
    );
    expect(running).toEqual([]);
    await context.close();
  });

  test(`${name}: every control meets a 44 px target on a phone, and shows keyboard focus`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 800 },
      locale: "es-ES",
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    await open(page);
    // Styles in, and a hydrated page's own move of focus done, so neither lands mid-check.
    await page.waitForLoadState("load");
    await page.waitForFunction(
      () =>
        !("__reactRouterContext" in window) || document.documentElement.dataset.hydrated === "true",
    );
    const small = await page.evaluate(
      (controls) =>
        [...document.querySelectorAll<HTMLElement>(controls)]
          .filter((element) => element.offsetParent !== null)
          .map((element) => ({
            text: element.textContent?.trim(),
            rect: element.getBoundingClientRect(),
          }))
          .filter(({ rect }) => rect.height < 44 || rect.width < 44)
          .map(({ text, rect }) => `${text}: ${Math.round(rect.width)}x${Math.round(rect.height)}`),
      CONTROLS,
    );
    expect(small).toEqual([]);
    // Each of the first controls shows it. A page with fewer lets Tab leave it, back to the body.
    for (let press = 0; press < 3; press++) {
      await page.keyboard.press("Tab");
      const focus = await page.evaluate(() => {
        const element = document.activeElement as Element;
        const { outlineStyle, boxShadow } = getComputedStyle(element);
        return {
          onBody: element === document.body,
          shows: outlineStyle === "solid" || boxShadow !== "none",
        };
      });
      expect(focus.onBody && press === 0).toBe(false);
      if (focus.onBody) {
        break;
      }
      expect(focus.shows).toBe(true);
    }
    await context.close();
  });

  for (const width of [375, 390, 1280]) {
    test(`${name}: no sideways scroll at ${width} px`, async ({ browser }) => {
      const context = await browser.newContext({
        viewport: { width, height: 800 },
        locale: "es-ES",
      });
      const page = await context.newPage();
      await open(page);
      // Measured with the page's styles in: before they land, an unstyled row can be wider.
      await page.waitForLoadState("load");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      await context.close();
    });
  }
}

test("every control meets a 44 px touch target", async ({ page }) => {
  await page.goto(`${DEV}/studio/_design`);
  const small = await page.evaluate(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        ".button, .theme-button, .nav-link, .brand, .field-input",
      ),
    ]
      .filter((element) => element.offsetParent !== null)
      .map((element) => ({
        text: element.textContent?.trim(),
        rect: element.getBoundingClientRect(),
      }))
      .filter(({ rect }) => rect.height < 44 || rect.width < 44)
      .map(({ text, rect }) => `${text}: ${Math.round(rect.width)}x${Math.round(rect.height)}`),
  );
  expect(small).toEqual([]);
});

test("a focused control shows it, by keyboard", async ({ page }) => {
  await page.goto(`${DEV}/studio/_design`);
  await page.keyboard.press("Tab");
  const outline = await page.evaluate(
    () => getComputedStyle(document.activeElement as Element).outlineStyle,
  );
  expect(outline).toBe("solid");
});

test("an error appearing moves nothing: the field keeps its line for it", async ({ page }) => {
  await page.goto(`${DEV}/sign-in`);
  await page.evaluate(() => document.fonts.ready);
  const button = page.getByRole("button", { name: "Enviar enlace" });
  const before = await button.boundingBox();
  await page.getByLabel("Tu correo").fill("sin arroba");
  await button.click();
  await page.getByText("Escribe un correo con @").waitFor();
  expect((await button.boundingBox())?.y).toBe(before?.y);
});

// A real lesson is long: a title of a dozen words, code, options that are whole sentences. The
// preview card once let them spill over each other and over the conversation.
for (const [width, height] of [
  [1440, 900],
  [390, 844],
] as const) {
  test(`assistant: a long lesson's preview holds its text at ${width} px`, async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: "reduce",
      locale: "es-ES",
    });
    const page = await context.newPage();
    await signInContext(context, newAddress("leccion-larga"));
    await page.goto(`${DEV}/creador/asistente?demo=largo`);
    await page.getByRole("textbox").fill("Enseño Python a quien nunca ha programado");
    await page.keyboard.press("Enter");
    for (const answer of ["Desde cero", "Adultos que vuelven", "Así está bien"]) {
      await page.getByRole("button", { name: answer }).click();
    }
    const note = page.locator(".studio-note");
    await expect(note.locator(".studio-note-options li")).toHaveCount(4);
    await expect(note.locator("code").first()).toBeVisible();
    const faults = await note.evaluate((card) => {
      const found: string[] = [];
      const box = card.getBoundingClientRect();
      if (
        box.left < 0 ||
        box.right > window.innerWidth + 1 ||
        box.bottom > window.innerHeight + 1
      ) {
        found.push("the card leaves the screen");
      }
      const rows = [...card.querySelectorAll<HTMLElement>(".studio-note-options li")];
      rows.forEach((row, index) => {
        const here = row.getBoundingClientRect();
        if (row.scrollWidth > row.clientWidth + 1 || row.scrollHeight > row.clientHeight + 1) {
          found.push(`option ${index + 1} spills`);
        }
        const next = rows[index + 1]?.getBoundingClientRect();
        if (next && next.top < here.bottom - 1) {
          found.push(`option ${index + 1} runs into the next`);
        }
      });
      const title = card.querySelector<HTMLElement>(".studio-note-title");
      if (title && title.scrollWidth > title.clientWidth + 1) {
        found.push("the title spills");
      }
      return found;
    });
    expect(faults).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
    await context.close();
  });
}
