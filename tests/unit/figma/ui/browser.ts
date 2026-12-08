// The plugin UI's world as a test of it sets it up: a browser's globals, happy-dom's, at the address
// where the server serves the plugin UI; fetch reaching a server of the test's own, run in the
// test's process on a free port; and Figma's window answering each ask of the plugin UI as the
// plugin main does, on a double of a Figma file. Import it before any module of the plugin UI.
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { join } from "node:path";
import { answerOf, askOf } from "../../../../figma/src/main/asks";
import { serve } from "../../../../plugins/utsushi/server/serve";
import { newFolder } from "../../folders";
import { figmaOf, type File } from "../file";

/** The key of the tests' servers. */
export const KEY = "AAAAAAAAAAAAAAAAAAAAAA";

// Bun's own fetch, which reaches a server on the machine, where happy-dom's would apply a page's
// rules to it, and Bun's own classes of fetch and of streams, which the server in the test's
// process answers with and the plugin UI reads, as a browser's own fetch gives its own.
const reach = fetch;
const BUN = {
  Request,
  Response,
  Headers,
  ReadableStream,
  WritableStream,
  TransformStream,
  TextDecoderStream,
  TextEncoderStream,
  AbortController,
  AbortSignal,
};
GlobalRegistrator.register({ url: "http://localhost:7468/" });
Object.assign(globalThis, BUN);

/** A server that the test started, as the mod reaches it. */
export type Server = {
  /** Sends the mod's request to `path` on the socket. */
  tell: (path: string, init?: RequestInit) => Promise<Response>;
};

/**
 * Starts a server with `key` on a free port, with Claude Code's keybindings file at `keybindings`,
 * none by default, and has the plugin UI's fetch reach it at its own address, as the plugin UI's
 * page does at the server that serves it.
 */
export function startServer(
  key = KEY,
  keybindings = join(newFolder(), "keybindings.json"),
): Server {
  const socket = join(newFolder(), "abc.sock");
  const port = serve(
    {
      key,
      socket,
      project: newFolder(),
      address: "127.0.0.1",
      keybindings,
    },
    0,
  );
  reachPort(port);
  return { tell: (path, init = {}) => reach(`http://utsushi${path}`, { ...init, unix: socket }) };
}

/** Has the plugin UI's fetch reach the port `port` of the machine at the plugin's host. */
export function reachPort(port: number): void {
  window.fetch = ((path: string, init: RequestInit = {}) =>
    reach(`http://127.0.0.1:${port}${path}`, {
      ...init,
      headers: { ...(init.headers as Record<string, string>), Host: "localhost:7468" },
    })) as typeof fetch;
}

/** Gives a port that nothing listens on now. */
export function freePort(): number {
  const probe = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: () => new Response() });
  const port = probe.port as number;
  probe.stop(true);
  return port;
}

/**
 * Has Figma's window answer each ask of the plugin UI as the plugin main does in the Figma file
 * `file`, with `more` in place of the fields of each answer that it names, as where a case's Given
 * names a plugin main of another version; gives the double of the file's Plugin API.
 */
export function openIn(file: File, more: Record<string, unknown> = {}) {
  const figma = figmaOf(file);
  window.postMessage = (async (message: { pluginMessage: unknown }) => {
    const ask = askOf(message.pluginMessage, location.origin)!;
    const { id, answer } = await answerOf(figma, ask);
    const data = { pluginMessage: { id, answer: { ...answer, ...more } } };
    window.dispatchEvent(new MessageEvent("message", { data, origin: "https://www.figma.com" }));
  }) as typeof window.postMessage;
  return figma;
}

/** Lets every task settle that the plugin UI left waiting on the server or on Figma's window. */
export async function settle(): Promise<void> {
  for (let round = 0; round < 20; round++) await new Promise((resolve) => setTimeout(resolve, 5));
}
