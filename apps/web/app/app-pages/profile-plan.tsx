import type { ProfileText } from "@learning-routes/core/copy/profile";
import { useState } from "react";
import { filled } from "../storefront/words";
import { Button } from "../ui/button";

// The profile's plan (Platform STEP 26): free or Plus, whether Plus renews or until when it stays
// open, and the way to manage or cancel it, which is Polar's own page. The unlock page promises
// Plus is canceled from here.

export interface PlanView {
  status: "active" | "canceled";
  /** Already written in the page's language, on the server. */
  ends: string | null;
}

async function openPortal() {
  const answer = await fetch("/api/billing/portal", { method: "POST" });
  const body = (await answer.json().catch(() => null)) as { url?: string } | null;
  if (!answer.ok || typeof body?.url !== "string") {
    throw new Error("no portal");
  }
  window.location.assign(body.url);
}

export function Plan({ plus, words }: { plus: PlanView | null; words: ProfileText }) {
  const [opening, setOpening] = useState(false);
  const [failed, setFailed] = useState(false);
  if (plus === null) {
    return <p className="app-copy pf-plan">{words.planFree}</p>;
  }
  const open = () => {
    setFailed(false);
    setOpening(true);
    openPortal().catch(() => {
      setOpening(false);
      setFailed(true);
    });
  };
  return (
    <div className="pf-plan">
      <p className="app-copy">
        <b>{words.planPlus}</b>{" "}
        {plus.status === "canceled" && plus.ends
          ? filled(words.planEnds, { date: plus.ends })
          : words.planRenews}
      </p>
      <Button
        size="small"
        emphasis="secondary"
        loading={opening}
        loadingLabel={words.planOpening}
        onClick={open}
      >
        {words.managePlan}
      </Button>
      {failed ? (
        <p className="pf-plan-failed" role="alert">
          {words.planFailed}
        </p>
      ) : null}
    </div>
  );
}
