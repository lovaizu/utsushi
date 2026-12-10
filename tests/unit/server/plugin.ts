// A plugin open in a Figma file as the server's tests drive it: it follows the server's plugins, and
// answers each ask that the server sends it with what the test gives, as the plugin UI carries the
// plugin main's answer back.
import type { ServerAsk } from "../../../plugins/utsushi/protocol";
import type { Plugins } from "../../../plugins/utsushi/server/plugins";

/** The plugin, as a test reads what the server asked of it. */
export type Plugin = {
  /** Each ask that the server sent the plugin, in order. */
  asks: ServerAsk[];
  /** Closes the plugin, as the designer closes its window. */
  close: () => void;
};

/**
 * Opens a plugin in the file `file` among `plugins`, which answers each ask with what `answer`
 * gives for it, or leaves the ask unanswered where it gives undefined.
 */
export function openPlugin(
  plugins: Plugins,
  file: string,
  answer: (ask: ServerAsk) => unknown,
): Plugin {
  const stop = new AbortController();
  const events = new ReadableStream<string>({
    start: (page) => stop.signal.addEventListener("abort", () => page.close()),
  });
  const reader = plugins.follow(file, stop.signal, events).getReader();
  const asks: ServerAsk[] = [];
  void (async () => {
    for (let read = await reader.read(); !read.done; read = await reader.read()) {
      const ask = JSON.parse(/^event: ask\ndata: (.*)\n\n$/.exec(read.value)![1]!) as ServerAsk;
      asks.push(ask);
      const given = answer(ask);
      if (given !== undefined) plugins.answer(ask.id, given);
    }
  })();
  return { asks, close: () => stop.abort() };
}
