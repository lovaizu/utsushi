// The unit tests of the server's answers, on a free port in place of the plugin's: to the plugin, at
// the host and with the key that it gives, and to the mod, on its socket.
import { expect, test } from "bun:test";
import { readFileSync, writeFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { join } from "node:path";
import { PAGE, serve } from "../../../plugins/utsushi/server/serve";
import { newFolder } from "../folders";
import { escaped } from "../patterns";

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

// Starts the server on a free port, its socket in a folder of the test's, for the project at
// `project`, with Claude Code's keybindings file at `keybindings`.
function started(
  socket = join(newFolder(), "abc.sock"),
  project = newFolder(),
  keybindings = join(newFolder(), "keybindings.json"),
): Served {
  const port = serve(
    {
      key: KEY,
      socket,
      project,
      address: "127.0.0.1",
      keybindings,
    },
    0,
  );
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
    headers: { "X-Utsushi-Version": "10", "X-Utsushi-File": "Landing%20page" },
  });
  return response.body!.pipeThrough(new TextDecoderStream()).getReader();
}

test("Given the server, when anything asks its probe without the key or the plugin's host, then it answers the SHA-256 digest of its key", async () => {
  const served = started();

  const response = await served.ask("/utsushi", { headers: { Host: "host.docker.internal:7468" } });

  expect(await response.text()).toBe(new Bun.CryptoHasher("sha256").update(KEY).digest("hex"));
});

test("Given the server on the address 0.0.0.0, when the plugin reaches it at an address of the machine other than the loopback one, as a port published from sbx does, then it answers", async () => {
  const other = Object.values(networkInterfaces())
    .flat()
    .find((each) => each?.family === "IPv4" && !each.internal)!.address;
  const port = serve(
    {
      key: KEY,
      socket: join(newFolder(), "abc.sock"),
      project: newFolder(),
      address: "0.0.0.0",
      keybindings: join(newFolder(), "keybindings.json"),
    },
    0,
  );

  // Over TCP itself, as a proxy that the environment names for HTTP would take a fetch elsewhere.
  const answer = await new Promise<string>((resolve) => {
    let text = "";
    void Bun.connect({
      hostname: other,
      port,
      socket: {
        open: (socket) =>
          void socket.write("GET / HTTP/1.1\r\nHost: localhost:7468\r\nConnection: close\r\n\r\n"),
        data: (_socket, data) => void (text += data.toString()),
        close: () => resolve(text),
      },
    });
  });

  expect(answer.split("\r\n")[0]).toBe("HTTP/1.1 200 OK");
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
    headers: { "X-Utsushi-Version": "10", "X-Utsushi-File": "Landing%20page" },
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

test("Given a message of the run and no keybindings file, when the plugin UI connects, then the stream starts with the message and Claude Code's default keys", async () => {
  const served = started();
  const id = await posted(served);

  const reader = await follow(served);

  expect(await read(reader, 1)).toBe(
    `event: ready\ndata: ${JSON.stringify({ entries: [{ id, ...DRAFT }], keys: { submit: ["enter"], newline: ["shift+enter", "ctrl+j"] }, session: { isBusy: false } })}\n\n`,
  );
});

test("Given a keybindings file changed after the server started, when the plugin UI connects, then the stream tells the keys as the file sets them now", async () => {
  const keybindings = join(newFolder(), "keybindings.json");
  const served = started(undefined, undefined, keybindings);
  writeFileSync(
    keybindings,
    JSON.stringify({ bindings: [{ context: "Chat", bindings: { "ctrl+enter": "chat:submit" } }] }),
  );

  const reader = await follow(served);

  expect(await read(reader, 1)).toBe(
    `event: ready\ndata: ${JSON.stringify({ entries: [], keys: { submit: ["enter", "ctrl+enter"], newline: ["shift+enter", "ctrl+j"] }, session: { isBusy: false } })}\n\n`,
  );
});

test("Given a keybindings file that isn't JSON, when the plugin UI connects, then the stream tells why the keys can't be read", async () => {
  const keybindings = join(newFolder(), "keybindings.json");
  writeFileSync(keybindings, "{");
  const served = started(undefined, undefined, keybindings);

  const reader = await follow(served);
  const ready = (await read(reader, 1)).split("data: ")[1]!;

  expect(JSON.parse(ready).keys).toEqual({
    unread: expect.stringMatching(new RegExp(`^${escaped(keybindings)} isn't JSON: `)),
  });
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

test("Given a plugin UI that follows the stream, when the mod posts Claude Code's first word, then the server answers 204 and the stream tells it", async () => {
  const served = started();
  const id = await posted(served);
  const reader = await follow(served);
  await read(reader, 1);

  const response = await served.tell("/interims", {
    method: "POST",
    body: JSON.stringify({ id, interim: "On it" }),
  });

  expect(response.status).toBe(204);
  expect(await read(reader, 1)).toBe(
    `event: interim\ndata: ${JSON.stringify({ id, interim: "On it" })}\n\n`,
  );
});

test("Given a plugin UI that follows the stream, when it posts the designer's command, then the server answers 202, the mod takes the command, and the stream tells it running", async () => {
  const served = started();
  const reader = await follow(served);
  await read(reader, 1);

  const response = await served.askWithKey("/api/commands", {
    method: "POST",
    body: JSON.stringify({ command: "clear" }),
  });

  expect(response.status).toBe(202);
  expect(await (await served.tell("/commands")).json()).toEqual(["clear"]);
  expect(await read(reader, 1)).toBe(
    `event: session\ndata: ${JSON.stringify({ isBusy: false, running: "clear" })}\n\n`,
  );
});

test("Given the server, when the plugin UI posts what isn't a command, then it answers 400, naming the commands", async () => {
  const served = started();

  const response = await served.askWithKey("/api/commands", { method: "POST", body: "{}" });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 400,
    text: 'utsushi: a command\'s "command" must be one of compact, clear',
  });
});

test("Given a plugin UI that follows the stream, when the mod posts the session, then the server answers 204 and the stream tells it", async () => {
  const served = started();
  const reader = await follow(served);
  await read(reader, 1);
  const context = { tokens: 44515, window: 1000000, percent: 4 };

  const response = await served.tell("/session", {
    method: "POST",
    body: JSON.stringify({ context, isBusy: true }),
  });

  expect(response.status).toBe(204);
  expect(await read(reader, 1)).toBe(
    `event: session\ndata: ${JSON.stringify({ context, isBusy: true })}\n\n`,
  );
});

test("Given a message with its reply and a plugin UI that follows the stream, when it deletes the talk, then the server answers 204 and the stream tells the talk emptied", async () => {
  const served = started();
  const id = await posted(served);
  await served.tell("/replies", { method: "POST", body: JSON.stringify({ id, reply: "Yes" }) });
  const reader = await follow(served);
  await read(reader, 1);

  const response = await served.askWithKey("/api/talk", { method: "DELETE" });

  expect(response.status).toBe(204);
  expect(await read(reader, 1)).toBe(
    `event: emptied\ndata: ${JSON.stringify({ entries: [] })}\n\n`,
  );
});

test("Given a message with its reply and a plugin UI that follows the stream, when the mod posts that Claude Code's conversation was cleared, then the server answers 204 and the stream tells the talk emptied", async () => {
  const served = started();
  const id = await posted(served);
  await served.tell("/replies", { method: "POST", body: JSON.stringify({ id, reply: "Yes" }) });
  const reader = await follow(served);
  await read(reader, 1);

  const response = await served.tell("/clears", { method: "POST", body: "{}" });

  expect(response.status).toBe(204);
  expect(await read(reader, 1)).toBe(
    `event: emptied\ndata: ${JSON.stringify({ entries: [] })}\n\n`,
  );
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
    serve(
      {
        key: KEY,
        socket: join(newFolder(), "abc.sock"),
        project: newFolder(),
        address: "127.0.0.1",
        keybindings: join(newFolder(), "keybindings.json"),
      },
      other.port as number,
    ),
  ).toThrow(expect.objectContaining({ code: "EADDRINUSE" }));
  other.stop(true);
});

const HERO = { id: "1:1", name: "Hero", type: "FRAME" };
const CAPTURE = {
  file: "Landing page",
  page: { id: "0:1", name: "Home", frames: [{ id: "1:1", name: "Hero" }] },
  layers: [{ id: "1:1", top: "1:1", json: { document: HERO } }],
  components: [],
  variables: [],
  collections: [],
  styles: [],
  modes: "",
};

// Has the plugin UI that follows the stream of `reader` answer the next ask of the server with
// `answer`, as the plugin UI posts the plugin main's answer, and gives the server's response.
async function answerNext(
  served: Served,
  reader: ReadableStreamDefaultReader<string>,
  answer: unknown,
): Promise<Response> {
  let text = "";
  while (!text.includes("event: ask")) text += (await reader.read()).value;
  const [, data] = /event: ask\ndata: (.*)\n\n/.exec(text)!;
  const { id } = JSON.parse(data!) as { id: string };
  return served.askWithKey("/api/answers", {
    method: "POST",
    body: JSON.stringify({ id, answer }),
  });
}

// Asks a read of the frame HERO of the file "Landing page" as the mod does.
function askRead(served: Served): Promise<Response> {
  return served.tell("/reads", {
    method: "POST",
    body: JSON.stringify({ file: "Landing page", layers: ["1:1"] }),
  });
}

test("Given a plugin UI that connects without naming its file, when the server takes the connection, then it answers 400, naming the header", async () => {
  const served = started();

  const response = await served.askWithKey("/api/events", {
    headers: { "X-Utsushi-Version": "10" },
  });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 400,
    text: "utsushi: the plugin must name the file it's open in, in the header X-Utsushi-File, as encodeURIComponent() writes it",
  });
});

test("Given a plugin open in the file, when the mod asks a read of a frame and the plugin answers its capture, then the server takes the answer with 204, and gives the mod the read and the path of read.json", async () => {
  const project = newFolder();
  const served = started(join(newFolder(), "abc.sock"), project);
  const reader = await follow(served);

  const reading = askRead(served);
  const answered = await answerNext(served, reader, { capture: CAPTURE });
  const response = await reading;
  const body = (await response.json()) as { path: string; read: { layers: unknown[] } };

  expect(answered.status).toBe(204);
  expect(response.status).toBe(200);
  expect(body.path).toStartWith(join(project, ".utsushi", "reads"));
  expect(body.read.layers).toEqual([HERO]);
});

test("Given a frame that the file no longer holds, when the mod asks a read of it, then the server answers 422, naming the frame", async () => {
  const served = started();
  const reader = await follow(served);

  const reading = askRead(served);
  await answerNext(served, reader, { missing: ["1:1"] });
  const response = await reading;

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 422,
    text: 'utsushi: the Figma file "Landing page" holds no layer of the ids 1:1 any longer; ask the designer to select the layers again',
  });
});

// Posts the plugin main's answer `answer` to an ask of a capture, as the plugin UI does for the
// layers' conditions.
function judged(served: Served, answer: unknown): Promise<Response> {
  return served.askWithKey("/api/conditions", { method: "POST", body: JSON.stringify(answer) });
}

test("Given the capture of a frame without Auto Layout that holds a text, when the plugin UI posts it for the layers' conditions, then the server answers 200 with the condition of each layer and what the file defines", async () => {
  const served = started();
  const title = { id: "1:2", name: "Title", type: "TEXT", style: { lineHeightPx: 24 } };
  const hero = { ...HERO, children: [title] };
  const capture = { ...CAPTURE, layers: [{ id: "1:1", top: "1:1", json: { document: hero } }] };

  const response = await judged(served, { capture });

  expect({ status: response.status, body: await response.json() }).toEqual({
    status: 200,
    body: {
      layers: [
        {
          id: "1:1",
          name: "Hero",
          condition: "blocks",
          reasons: ["no-auto-layout"],
          inside: { blocks: 0, improve: 1, fine: 0 },
          children: [
            {
              id: "1:2",
              name: "Title",
              condition: "improve",
              reasons: ["no-text-style"],
              inside: { blocks: 0, improve: 0, fine: 0 },
              children: [],
            },
          ],
        },
      ],
      definitions: { variables: [], styles: [], components: [] },
    },
  });
});

test("Given a frame that the file no longer holds, when the plugin UI posts the plugin main's answer for the layers' conditions, then the server answers 422, naming the frame", async () => {
  const served = started();

  const response = await judged(served, { missing: ["1:1"] });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 422,
    text: "utsushi: the Figma file holds no layer of the ids 1:1 any longer; select the frame again",
  });
});

test("Given a frame that Figma failed to capture, when the plugin UI posts the plugin main's answer for the layers' conditions, then the server answers 422 with what Figma said", async () => {
  const served = started();

  const response = await judged(served, { failed: "Error: export failed" });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 422,
    text: "utsushi: Figma failed to capture the frame, saying: Error: export failed; mend its layers in Figma, and select it again",
  });
});

test("Given the server, when the plugin UI posts what isn't a capture for the layers' conditions, then it answers 400, naming what a capture takes", async () => {
  const served = started();

  const response = await judged(served, { layers: [] });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 400,
    text: 'utsushi: a capture must be the plugin main\'s answer to an ask "capture": { "capture": { "layers": [...], ... } }, { "missing": [<id>, ...] }, or { "failed": <what Figma said> }',
  });
});

test("Given the server, when the plugin UI posts a capture that lacks its components for the layers' conditions, then it answers 400, naming the components and their form", async () => {
  const served = started();
  const { components: _components, ...capture } = CAPTURE;

  const response = await judged(served, { capture });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 400,
    text: 'utsushi: a capture\'s "components" must be [{ "document": {...}, ... }, ...]',
  });
});

test("Given the server, when the mod asks what isn't a read, then it answers 400, naming what a read takes", async () => {
  const served = started();

  const response = await served.tell("/reads", {
    method: "POST",
    body: JSON.stringify({ layers: [] }),
  });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 400,
    text: 'utsushi: a read\'s "file" must be the name of the Figma file',
  });
});

test("Given no ask under an id, when the plugin UI posts an answer under it, then the server answers 404, naming the id", async () => {
  const served = started();

  const response = await served.askWithKey("/api/answers", {
    method: "POST",
    body: JSON.stringify({ id: "no-such-id", answer: {} }),
  });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 404,
    text: "utsushi: no ask waits on an answer under the id no-such-id",
  });
});

test("Given the server, when the plugin UI posts what isn't an answer, then it answers 400, naming what an answer takes", async () => {
  const served = started();

  const response = await served.askWithKey("/api/answers", {
    method: "POST",
    body: JSON.stringify({ id: "a" }),
  });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 400,
    text: 'utsushi: an answer must hold the plugin\'s "answer"',
  });
});

// Posts the step of the kind `step`, with no change, to the mod's side.
function stepped(served: Served, step: string, changes: unknown[] = []): Promise<Response> {
  return served.tell("/steps", {
    method: "POST",
    body: JSON.stringify({ file: "Landing page", step, changes }),
  });
}

test("Given the server, when the mod asks a step of no change, then it answers 200 with what the session hears of the step kept", async () => {
  const response = await stepped(started(), "variables");

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 200,
    text: [
      'The variables step is made and kept in the Figma file "Landing page", as one step of Figma\'s undo.',
      "It touched no layer, so no image was compared.",
      "It made nothing.",
    ].join("\n"),
  });
});

test("Given a turn that took a styles step, when the mod asks a variables step, then the server answers 422, naming the order", async () => {
  const served = started();
  await stepped(served, "styles");

  const response = await stepped(served, "variables");

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 422,
    text: "utsushi: a variables step can't come after the styles step of this turn, as the steps go variables, then styles, then components; take it in the designer's next request",
  });
});

test("Given a turn that took a styles step, when the mod posts the start of the designer's next request, then the server answers 204, and takes a variables step", async () => {
  const served = started();
  await stepped(served, "styles");

  const turn = await served.tell("/turns", { method: "POST", body: "{}" });
  const response = await stepped(served, "variables");

  expect([turn.status, response.status]).toEqual([204, 200]);
});

test("Given the server, when the mod asks a step with a change out of its form, then it answers 400, naming the change", async () => {
  const response = await stepped(started(), "variables", [{ change: "style" }]);

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 400,
    text: 'utsushi: change 1 of the variables step: its "change" must be one of collection, variable, bind',
  });
});

test("Given the server, when the mod asks what isn't a step, then it answers 400, naming what a step takes", async () => {
  const response = await stepped(started(), "colors");

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 400,
    text: 'utsushi: a step\'s "step" must be one of variables, styles, components',
  });
});
