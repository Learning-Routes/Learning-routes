import { useMatches } from "react-router";
import type { AllPageWords, WordsKey } from "./page-words.server";

// What a page and its parts read their words from: the `pageWords` its loader sent
// (page-words.server). Asking for a table the loader did not send fails at once, loudly.

export function usePageWords<K extends WordsKey>(key: K): AllPageWords[K] {
  const matches = useMatches();
  for (let i = matches.length - 1; i >= 0; i -= 1) {
    const sent = (matches[i]?.loaderData as { pageWords?: Partial<AllPageWords> } | undefined)
      ?.pageWords;
    const words = sent?.[key];
    if (words) {
      return words as AllPageWords[K];
    }
  }
  throw new Error(`the page's loader did not send its "${key}" words`);
}
