import { UNLOCK_TEXT } from "@learning-routes/core/copy/unlock";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { type Offer, Unlock } from "../app/app-pages/unlock";

// The moment a paid route asks to be paid for (Platform STEP 26): Polar's prices, in the reader's
// language and currency, the route first, and a plain line when nothing can be bought.

const OFFERS: Offer[] = [
  { offer: "plus-month", routeId: null, amount: 1200, currency: "usd" },
  { offer: "plus-year", routeId: null, amount: 9900, currency: "usd" },
  { offer: "route", routeId: "a-route", amount: 2900, currency: "usd" },
];
const render = (offers: Offer[], locale = "es") =>
  renderToString(<Unlock words={UNLOCK_TEXT.es} locale={locale} offers={offers} back="/x" />);

describe("the unlock moment", () => {
  it("offers Plus yearly, then monthly, with Polar's prices, and never a lifetime purchase", () => {
    const html = render(OFFERS, "en");
    const order = ["Empezar Plus anual", "Empezar Plus mensual"].map((label) =>
      html.indexOf(label),
    );
    expect(order.every((at) => at > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html).toContain("$99");
    expect(html).toContain("$8.25");
    expect(html).not.toContain("$29");
  });

  it("says what the year saves against twelve months, and nothing when there is no month to compare", () => {
    const prices: Offer[] = [
      { offer: "plus-month", routeId: null, amount: 1299, currency: "usd" },
      { offer: "plus-year", routeId: null, amount: 9900, currency: "usd" },
    ];
    // 99 against 12 × 12.99 = 155.88: 36% less.
    expect(render(prices)).toContain("Un 36 % menos que pagar mes a mes.");
    expect(render([prices[1] as Offer])).not.toContain("menos que pagar");
  });

  it("says plainly when nothing can be bought right now", () => {
    expect(render([])).toContain(UNLOCK_TEXT.es.unavailable);
  });
});
