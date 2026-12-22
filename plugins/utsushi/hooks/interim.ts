// What Claude Code says at once of a message of the designer, before the message's turn ends: what
// a tool-less fork of the session's own conversation is asked of the message, and which of its
// replies goes to the plugin.
import type { ModelForkResult } from "claude-code";
import type { Message } from "../protocol";
import { layersOf } from "./prompt";

/**
 * Gives what the fork is asked of the message: one or two sentences to the designer, in the
 * language of the message, in which Claude Code says in the first person what it does for the
 * message, and, where it's busy with a turn, that it gets to the message once that's done. The
 * designer's words are quoted, so that no line of them reads as an ask of the mod.
 */
export function interimAsk(message: Message): string {
  const quoted = message.text
    .split("\n")
    .map((line) => (line === "" ? ">" : `> ${line}`))
    .join("\n");
  return [
    `This message came in from the designer in the Utsushi plugin in Figma, in the file ${JSON.stringify(message.file)}, ${layersOf(message)}. It goes to you as a turn of its own, once any turn under way ends:`,
    quoted,
    "You have no tools here. Answer the designer straight away, without thinking it over, in one or two short sentences of plain text in the language of the message, speaking as yourself in the first person: say what you'll do for the message, and, where you're busy with a turn now, that you'll get to it once that's done. Don't answer the message itself.",
  ].join("\n\n");
}

/**
 * Gives the text that goes to the plugin of the fork's result `forked`, its spaces at either end
 * left off, or undefined where the fork gave no text, as where the session held nothing to fork
 * yet.
 */
export function interimText(forked: ModelForkResult): string | undefined {
  if (!forked.isAnswered) return undefined;
  const text = forked.text.trim();
  return text === "" ? undefined : text;
}
