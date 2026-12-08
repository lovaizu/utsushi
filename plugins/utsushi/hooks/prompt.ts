// How a message of the designer reads as a prompt in the session, and how the mod finds the message
// again in the prompt of a turn.
import type { Message } from "../protocol";

// The start of each prompt of the plugin's, which names the message's id. Claude Code puts words of
// its own before a prompt that a plugin submits, as the turn's text shows it.
const HEADER = /\[Utsushi ([0-9a-f-]{36})\]/;

/**
 * Gives the layers of the message as a prompt names them, each by its name in quotes and its id,
 * or that none was selected.
 */
export function layersOf(message: Message): string {
  if (message.layers.length === 0) return "with no layer selected";
  const named = message.layers.map(({ id, name }) => `${JSON.stringify(name)} (${id})`);
  return `with the layers selected: ${named.join(", ")}`;
}

/**
 * Gives the prompt that the message goes into the session as: a first line that names the message's
 * id, the Figma file by its name, and each layer selected by its name and id, and that tells Claude
 * Code where its reply goes; then a blank line and the designer's words as they wrote them.
 */
export function promptOf(message: Message): string {
  return (
    `[Utsushi ${message.id}] The designer wrote this in the Utsushi plugin in Figma, in the file ` +
    `${JSON.stringify(message.file)}, ${layersOf(message)}. Your reply that ends this turn shows ` +
    `to them in the plugin.\n\n${message.text}`
  );
}

/**
 * Gives the id of the message whose prompt `text` holds, as promptOf writes it, wherever it stands
 * in the text, or undefined where it holds none.
 */
export function idOfPrompt(text: string): string | undefined {
  return HEADER.exec(text)?.[1];
}
