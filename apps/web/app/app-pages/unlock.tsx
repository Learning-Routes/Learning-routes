import type { UnlockText } from "@learning-routes/core/copy/unlock";
import { useState } from "react";
import { Button } from "../ui/button";
import "./unlock.css";

// The moment a paid route asks to be paid for (Platform STEP 26): Plus, yearly or monthly, what it
// opens and costs, one action each, and the payment opens on Polar. Nothing here counts down or
// hurries anyone. There is no lifetime purchase: access is Plus, while it lasts.

export interface Offer {
  offer: "route" | "plus-month" | "plus-year";
  routeId: string | null;
  amount: number;
  currency: string;
}

interface Props {
  words: UnlockText;
  locale: string;
  offers: Offer[];
  /** Where to come back after paying: this topic. */
  back: string;
}

const money = (locale: string, amount: number, currency: string) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: amount % 100 === 0 ? 0 : 2,
  }).format(amount / 100);

const fill = (line: string, values: Record<string, string>) =>
  line.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");

/** What the year saves against twelve months, when both are offered in one currency. */
function savesOf(year: Offer, month: Offer | undefined, words: UnlockText): string {
  if (!month || month.currency !== year.currency || month.amount <= 0) {
    return "";
  }
  const save = Math.round((1 - year.amount / (month.amount * 12)) * 100);
  return save > 0 ? fill(words.yearSaves, { save: String(save) }) : "";
}

async function openCheckout(offer: Offer["offer"], back: string) {
  const answer = await fetch("/api/billing/checkout", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ offer, back }),
  });
  const body = (await answer.json().catch(() => null)) as { url?: string } | null;
  if (!answer.ok || typeof body?.url !== "string") {
    throw new Error("no checkout");
  }
  window.location.assign(body.url);
}

export function Unlock({ words, locale, offers, back }: Props) {
  const [opening, setOpening] = useState<Offer["offer"] | null>(null);
  const [failed, setFailed] = useState(false);
  const month = offers.find((o) => o.offer === "plus-month");
  const year = offers.find((o) => o.offer === "plus-year");
  const choose = (offer: Offer["offer"]) => {
    setFailed(false);
    setOpening(offer);
    openCheckout(offer, back).catch(() => {
      setOpening(null);
      setFailed(true);
    });
  };
  const options = [
    year && {
      key: year.offer,
      name: words.yearName,
      line: [
        fill(words.yearLine, {
          price: money(locale, year.amount, year.currency),
          monthly: money(locale, Math.round(year.amount / 12), year.currency),
        }),
        savesOf(year, month, words),
      ]
        .filter(Boolean)
        .join(" "),
      action: words.yearAction,
    },
    month && {
      key: month.offer,
      name: words.monthName,
      line: fill(words.monthLine, { price: money(locale, month.amount, month.currency) }),
      action: words.monthAction,
    },
  ].filter((option): option is NonNullable<typeof option> => Boolean(option));

  return (
    <section className="unlock settle-2" aria-labelledby="unlock-title">
      <h2 id="unlock-title" className="unlock-title">
        {words.title}
      </h2>
      <p className="unlock-body">{words.body}</p>
      {options.length === 0 ? (
        <p className="unlock-fine">{words.unavailable}</p>
      ) : (
        <ul className="unlock-options">
          {options.map((option, index) => (
            <li key={option.key} className="unlock-option">
              <div className="unlock-option-text">
                <h3 className="unlock-option-name">{option.name}</h3>
                <p className="unlock-option-line">{option.line}</p>
              </div>
              <Button
                emphasis={index === 0 ? "primary" : "secondary"}
                loading={opening === option.key}
                loadingLabel={words.opening}
                disabled={opening !== null && opening !== option.key}
                onClick={() => choose(option.key)}
              >
                {option.action}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {failed ? (
        <p className="unlock-failed" role="alert">
          {words.failed}
        </p>
      ) : null}
      <p className="unlock-fine">{words.fine}</p>
    </section>
  );
}
