// Fills {name} slots. Apart from the word tables, so code that only fills text never pulls a
// language's table into the browser.

export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? `{${name}}`));
}
