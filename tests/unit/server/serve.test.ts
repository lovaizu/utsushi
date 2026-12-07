// The unit tests of the server's answers, on a free port in place of the plugin's: to the plugin, at
// the host and with the key that it gives, and to the mod, on its socket.
import { expect, test } from "bun:test";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PAGE, serve } from "../../../plugins/utsushi/server/serve";
import { newFolder } from "../folders";

const KEY = "AAAAAAAAAAAAAAAAAAAAAA";
const DRAFT = { text: "Hello", file: "Landing page", layers: [{ id: "1:23", name: "Hero" }] };

/** A server that the test started, as the plugin and the mod reach it. */
type Served = {
  /** Sends the plugin's request to `path`, naming the plugin's host, with `headers` besides. */
  ask: (path: string, init?: RequestInit) => Promise<Response>;
  /** Sends the plugin's request to `path` with the key, as the plugin UI does. */
  askWithKey: (path: string, init?: RequestInit) => Promise<Response>;
  /** Sends the mod's request to `path` on the socket. */
  tell: (path: string, init?: RequestInit) => Promise<Response>;
  /** The path of the mod's socket. */
  socket: string;
};

// Starts the server on a free port, its socket in a folder of the test's.
function started(socket = join(newFolder(), "abc.sock")): Served {
  const port = serve({ key: KEY, socket }, 0);
  const ask = (path: string, init: RequestInit = {}) =>
    fetch(`http://127.0.0.1:${port}${path}`, {
      ...init,
      headers: { Host: "localhost:7468", ...(init.headers as Record<string, string>) },
    });
  return {
    ask,
    askWithKey: (path, init = {}) =>
      ask(path, {
        ...init,
        headers: { "X-Utsushi-Key": KEY, ...(init.headers as Record<string, string>) },
      }),
    tell: (path, init = {}) => fetch(`http://utsushi${path}`, { ...init, unix: socket }),
    socket,
  };
}

// Posts the draft as the plugin UI does, and gives the id of the message.
async function posted(served: Served): Promise<string> {
  const response = await served.askWithKey("/api/messages", {
    method: "POST",
    body: JSON.stringify(DRAFT),
  });
  return ((await response.json()) as { id: string }).id;
}

// Reads the next `events` events of the stream.
async function read(reader: ReadableStreamDefaultReader<string>, events: number): Promise<string> {
  let text = "";
  while (text.split("\n\n").length <= events) text += (await reader.read()).value;
  return text;
}

// Opens the stream as the plugin UI does.
async function follow(served: Served): Promise<ReadableStreamDefaultReader<string>> {
  const response = await served.askWithKey("/api/events", {
    headers: { "X-Utsushi-Version": "1" },
  });
  return response.body!.pipeThrough(new TextDecoderStream()).getReader();
}

test("Given the server, when anything asks its probe without the key or the plugin's host, then it answers that it's Utsushi's", async () => {
  const served = started();

  const response = await served.ask("/utsushi", { headers: { Host: "127.0.0.1:7468" } });

  expect(await response.text()).toBe("utsushi");
});

test("Given the server, when the plugin's window loads its address without the key, then it gives the plugin UI's page", async () => {
  const served = started();

  const response = await served.ask("/");

  expect(await response.text()).toBe(readFileSync(join(PAGE, "index.html"), "utf8"));
});

test("Given the server, when the plugin UI's page loads its script, then it gives the script as built", async () => {
  const served = started();

  const response = await served.ask("/index.js");

  expect(await response.text()).toBe(readFileSync(join(PAGE, "index.js"), "utf8"));
});

test("Given the server, when a request names no file of the page, then it answers 404", async () => {
  const served = started();

  const response = await served.ask("/missing.js");

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 404,
    text: "utsushi: no such file",
  });
});

test("Given the server, when a request names a file outside the page's folder, then it answers 404", async () => {
  const served = started();

  const response = await served.ask("/..%2Fmanifest.json");

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 404,
    text: "utsushi: no such file",
  });
});

test("Given the server, when a request names a path that doesn't decode, then it answers 404", async () => {
  const served = started();

  const response = await served.ask("/%E0%A4%A");

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 404,
    text: "utsushi: no such file",
  });
});

test("Given the server, when the plugin UI posts a draft with the key, then it answers 202 with the message's id, and the mod takes the message", async () => {
  const served = started();

  const response = await served.askWithKey("/api/messages", {
    method: "POST",
    body: JSON.stringify(DRAFT),
  });
  const body = (await response.json()) as { id: string };

  expect({ status: response.status, body }).toEqual({
    status: 202,
    body: { id: expect.any(String) },
  });
  expect(await (await served.tell("/messages")).json()).toEqual([{ id: body.id, ...DRAFT }]);
});

test("Given the server, when the plugin UI posts what isn't a draft, then it answers 400, naming what a draft takes", async () => {
  const served = started();

  const response = await served.askWithKey("/api/messages", { method: "POST", body: "Hello" });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 400,
    text: "utsushi: a message must be JSON",
  });
});

test("Given the server, when the plugin asks for a path of the API that it doesn't serve, then it answers 404", async () => {
  const served = started();

  const response = await served.askWithKey("/api/other");

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 404,
    text: "utsushi: no such request",
  });
});

test("Given the server, when the plugin posts to a path of the page, then it answers 404", async () => {
  const served = started();

  const response = await served.ask("/index.js", { method: "POST" });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 404,
    text: "utsushi: no such request",
  });
});

test("Given the server, when the plugin UI connects, then it answers 200 with a stream of events that no cache keeps", async () => {
  const served = started();

  const response = await served.askWithKey("/api/events", {
    headers: { "X-Utsushi-Version": "1" },
  });

  expect({
    status: response.status,
    type: response.headers.get("Content-Type"),
    cache: response.headers.get("Cache-Control"),
  }).toEqual({ status: 200, type: "text/event-stream", cache: "no-store" });
  await response.body!.cancel();
});

// Longer than the 10 seconds that Bun's server waits on a quiet connection before it closes it.
const QUIET = 15_000;

test(
  "Given a plugin UI that follows the stream, when no event goes for longer than Bun's idle timeout, then the stream stays open and tells the next reply",
  async () => {
    const served = started();
    const id = await posted(served);
    const reader = await follow(served);
    await read(reader, 1);
    await Bun.sleep(QUIET);

    await served.tell("/replies", { method: "POST", body: JSON.stringify({ id, reply: "Yes" }) });

    expect(await read(reader, 1)).toBe(
      `event: reply\ndata: ${JSON.stringify({ id, reply: "Yes" })}\n\n`,
    );
  },
  QUIET + 10_000,
);

test("Given a message of the run, when the plugin UI connects, then the stream starts with the message", async () => {
  const served = started();
  const id = await posted(served);

  const reader = await follow(served);

  expect(await read(reader, 1)).toBe(
    `event: ready\ndata: ${JSON.stringify({ entries: [{ id, ...DRAFT }] })}\n\n`,
  );
});

test("Given a plugin UI that follows the stream, when the mod posts a reply, then the server answers 204 and the stream tells the reply", async () => {
  const served = started();
  const id = await posted(served);
  const reader = await follow(served);
  await read(reader, 1);

  const response = await served.tell("/replies", {
    method: "POST",
    body: JSON.stringify({ id, reply: "Yes" }),
  });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 204,
    text: "",
  });
  expect(await read(reader, 1)).toBe(
    `event: reply\ndata: ${JSON.stringify({ id, reply: "Yes" })}\n\n`,
  );
});

test("Given the server, when the mod posts a reply to no message of the run, then it answers 404, naming the id", async () => {
  const served = started();

  const response = await served.tell("/replies", {
    method: "POST",
    body: JSON.stringify({ id: "no-such-id", reply: "Yes" }),
  });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 404,
    text: "utsushi: no message of this run has the id no-such-id",
  });
});

test("Given the server, when the mod posts what isn't a reply, then it answers 400, naming what a reply takes", async () => {
  const served = started();

  const response = await served.tell("/replies", { method: "POST", body: JSON.stringify({}) });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 400,
    text: "utsushi: a reply's \"id\" must be a message's id",
  });
});

test("Given the server, when the mod asks for a path that it doesn't serve, then it answers 404", async () => {
  const served = started();

  const response = await served.tell("/other");

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 404,
    text: "utsushi: no such request",
  });
});

test("Given a file where the socket goes, when the server starts, then it serves the mod there in its place", async () => {
  const socket = join(newFolder(), "abc.sock");
  writeFileSync(socket, "left by a server that ended");
  const served = started(socket);

  const response = await served.tell("/messages");

  expect(await response.json()).toEqual([]);
});

test("Given another program on the port, when the server starts on it, then it throws the error whose code is EADDRINUSE", () => {
  const other = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: () => new Response() });

  expect(() =>
    serve({ key: KEY, socket: join(newFolder(), "abc.sock") }, other.port as number),
  ).toThrow(expect.objectContaining({ code: "EADDRINUSE" }));
  other.stop(true);
});
