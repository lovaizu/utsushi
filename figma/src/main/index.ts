// The only part of Utsushi that reaches into the Figma file: the plugin's window, which shows the
// page of ui.html, and which of the plugin UI's messages reach the answers of asks.ts.
import { ADDRESS } from "../../../plugins/utsushi/protocol";
import { answerOf, askOf, windowOf } from "./asks";

// The window opens at the size that the designer last made it.
void windowOf(figma).then((size) => figma.showUI(__html__, { ...size, title: "Utsushi" }));
figma.ui.onmessage = async (message: unknown, { origin }) => {
  const ask = askOf(message, origin);
  if (ask === undefined) return;
  // The plugin UI's page has the origin of the server, so the answer names it.
  figma.ui.postMessage(await answerOf(figma, ask), { origin: ADDRESS });
};
