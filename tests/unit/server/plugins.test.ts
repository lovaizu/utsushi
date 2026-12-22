// The unit tests of which plugin each ask of the server goes to, how long the server waits on its
// answer, and what the stream of each plugin UI carries.
import { expect, test } from "bun:test";
import { Plugins, Unanswered } from "../../../plugins/utsushi/server/plugins";

// A stream of the conversation's events that sends `text`, then stays open until `signal` aborts.
function eventsOf(signal: AbortSignal, text = "event: ready\ndata: {}\n\n") {
  return new ReadableStream<string>({
    start(page) {
      page.enqueue(text);
      signal.addEventListener("abort", () => page.close());
    },
  });
}

// A plugin UI open in `file`, which follows the plugins' streams until `stop` aborts.
function open(plugins: Plugins, file: string) {
  const stop = new AbortController();
  const reader = plugins.follow(file, stop.signal, eventsOf(stop.signal)).getReader();
  return { reader, stop };
}

// The next ask that the stream of `reader` carries, after the conversation's first event.
async function nextAsk(reader: ReadableStreamDefaultReader<string>) {
  for (;;) {
    const { value } = await reader.read();
    const [, data] = /^event: ask\ndata: (.*)\n\n$/.exec(value!) ?? [];
    if (data !== undefined) return JSON.parse(data);
  }
}

test("Given a plugin UI open in a file, when it follows the stream, then the stream carries the conversation's events", async () => {
  const { reader } = open(new Plugins(), "Landing page");

  expect((await reader.read()).value).toBe("event: ready\ndata: {}\n\n");
});

test("Given a plugin open in a file, when the server asks it a capture, then its stream carries the ask with an id and the layers", async () => {
  const plugins = new Plugins();
  const { reader } = open(plugins, "Landing page");

  void plugins.ask("Landing page", "capture", { layers: ["1:1"] });

  expect(await nextAsk(reader)).toEqual({
    id: expect.stringMatching(/^[0-9a-f-]{36}$/),
    ask: "capture",
    layers: ["1:1"],
  });
});

test("Given an ask that waits, when the plugin answers it, then the ask gives the answer as it came, and the answer is taken", async () => {
  const plugins = new Plugins();
  const { reader } = open(plugins, "Landing page");
  const asked = plugins.ask("Landing page", "capture", { layers: [] });
  const { id } = await nextAsk(reader);

  const taken = plugins.answer(id, { missing: ["1:9"] });

  expect(taken).toBe(true);
  expect(await asked).toEqual({ missing: ["1:9"] });
});

test("Given no plugin open in a file, when the server asks it, then it refuses, naming the file and asking the designer to open the plugin there", async () => {
  const plugins = new Plugins();
  open(plugins, "Other file");

  await expect(plugins.ask("Landing page", "capture", { layers: [] })).rejects.toThrow(
    new Unanswered(
      'no Utsushi plugin is open in the Figma file "Landing page"; ask the designer to open the plugin in that file',
    ),
  );
});

test("Given the plugin open twice in a file, when the server asks it, then it refuses, asking the designer to close it in each window but one", async () => {
  const plugins = new Plugins();
  open(plugins, "Landing page");
  open(plugins, "Landing page");

  await expect(plugins.ask("Landing page", "capture", { layers: [] })).rejects.toThrow(
    new Unanswered(
      'the Utsushi plugin is open more than once in the Figma file "Landing page"; ask the designer to close it in each window of that file but one',
    ),
  );
});

test("Given the plugin open twice in a file, when one of them closes, then the server's ask goes to the other", async () => {
  const plugins = new Plugins();
  const first = open(plugins, "Landing page");
  const second = open(plugins, "Landing page");
  first.stop.abort();

  void plugins.ask("Landing page", "images", { layers: ["1:4"], pictures: [] });

  expect(await nextAsk(second.reader)).toEqual({
    id: expect.any(String),
    ask: "images",
    layers: ["1:4"],
    pictures: [],
  });
});

test("Given the plugin that was open in a file closed, when the server asks it, then it refuses, as no plugin is open there", async () => {
  const plugins = new Plugins();
  const { stop } = open(plugins, "Landing page");
  stop.abort();

  await expect(plugins.ask("Landing page", "capture", { layers: [] })).rejects.toBeInstanceOf(
    Unanswered,
  );
});

test("Given a plugin UI that follows the stream, when its connection ends, then its stream ends", async () => {
  const { reader, stop } = open(new Plugins(), "Landing page");
  await reader.read();

  stop.abort();

  expect(await reader.read()).toEqual({ done: true, value: undefined });
});

test("Given a plugin that doesn't answer, when the time of an ask passes, then the ask is refused, asking the designer to keep the plugin open", async () => {
  const plugins = new Plugins(10);
  open(plugins, "Landing page");

  await expect(plugins.ask("Landing page", "capture", { layers: [] })).rejects.toThrow(
    new Unanswered(
      'the Utsushi plugin in the Figma file "Landing page" didn\'t answer within 0.01 seconds; ask the designer to keep the plugin open in that file, and try again',
    ),
  );
});

test("Given an ask whose time passed, when the plugin answers it late, then the answer isn't taken", async () => {
  const plugins = new Plugins(10);
  const { reader } = open(plugins, "Landing page");
  const asked = plugins.ask("Landing page", "capture", { layers: [] }).catch(() => undefined);
  const { id } = await nextAsk(reader);
  await asked;

  expect(plugins.answer(id, { missing: [] })).toBe(false);
});

test("Given no ask under an id, when an answer comes under it, then the answer isn't taken", () => {
  expect(new Plugins().answer("no-such-id", {})).toBe(false);
});

test("Given a plugin UI that follows the stream, when it stops reading it, then the stream of the conversation's events is cancelled too", async () => {
  let isCancelled = false;
  const events = new ReadableStream<string>({ cancel: () => void (isCancelled = true) });
  const stream = new Plugins().follow("Landing page", new AbortController().signal, events);

  await stream.cancel();

  expect(isCancelled).toBe(true);
});
