// How the plugin UI asks the plugin main: each ask goes to Figma's window, which holds the plugin UI,
// with the plugin's id, as Figma's docs give for a plugin UI at an address of its own, and its answer
// comes back under the ask's id.
import type { Answer, Answers, Asks } from "../../../../plugins/utsushi/protocol";

/** The plugin's id, as figma/manifest.json names it, which Figma takes each ask of the UI by. */
export const PLUGIN_ID = "utsushi";

// The origin of Figma's window, the only one that the plugin UI's asks may reach.
const FIGMA = "https://www.figma.com";

// The id of the last ask, and what hears the answer of each ask not yet answered, by its id.
let last = 0;
const waiting = new Map<number, (answer: Answer["answer"]) => void>();

// Figma's origin alone hands the plugin main's answers to the plugin UI: they come from a window of
// Figma's other than the one that the plugin UI asks.
window.addEventListener("message", (event: MessageEvent) => {
  if (event.origin !== FIGMA) return;
  const answer = (event.data as { pluginMessage?: Partial<Answer> } | null)?.pluginMessage;
  const hear = typeof answer?.id === "number" ? waiting.get(answer.id) : undefined;
  if (hear === undefined) return;
  waiting.delete(answer!.id!);
  hear(answer!.answer!);
});

/**
 * Asks the plugin main an ask of the kind `kind`, with its fields `fields`, such as `{ key }` for
 * `keep-key`, and gives its answer once it comes, as protocol's Answers gives it for the kind.
 */
export function ask<K extends keyof Asks>(kind: K, fields: Asks[K]): Promise<Answers[K]> {
  const id = ++last;
  return new Promise((resolve) => {
    waiting.set(id, resolve as (answer: Answer["answer"]) => void);
    const pluginMessage = { ...fields, id, ask: kind };
    window.parent.postMessage({ pluginMessage, pluginId: PLUGIN_ID }, FIGMA);
  });
}
