// The unit tests of the conversation as the plugin UI holds it: where the plugin stands with the
// server, the messages and replies of the run, and what the plugin UI tells the designer.
import "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import {
  command,
  connect,
  emptyTalk,
  entries,
  giveKey,
  judgeLayers,
  noticeOf,
  send,
  status,
} from "../../../../../figma/src/ui/state/conversation";
import { freePort, openIn, reachPort, settle, startServer } from "../browser";

const KEY = "AAAAAAAAAAAAAAAAAAAAAA";
const FILE = { name: "Landing page", selection: [{ id: "1:23", name: "Hero" }] };
// The file with a frame and a vector in it on its page "Home".
const DRAWN = {
  ...FILE,
  pages: [
    {
      id: "0:1",
      name: "Home",
      children: [
        {
          id: "1:1",
          name: "Hero",
          type: "FRAME",
          children: [{ id: "1:4", name: "Logo", type: "VECTOR", svg: "<svg/>" }],
        },
      ],
    },
  ],
};

// Asks the server a read of the layers of the ids `layers` of the file, as the mod does.
function read(
  server: { tell: (path: string, init?: RequestInit) => Promise<Response> },
  layers: string[],
) {
  return server.tell("/reads", {
    method: "POST",
    body: JSON.stringify({ file: "Landing page", layers }),
  });
}

// Connects, and gives once the plugin's status has settled.
async function connected(): Promise<void> {
  void connect();
  await settle();
  flush();
}

test("Given a plugin that keeps the server's key and a message of the run, when the plugin UI connects, then it stands connected with the message", async () => {
  startServer();
  openIn({ ...FILE, key: KEY });
  await connected();
  await send("Hello");
  await settle();

  await connected();

  expect(status()).toEqual({ is: "connected" });
  expect(entries()).toEqual([
    {
      id: expect.any(String),
      text: "Hello",
      file: "Landing page",
      layers: [{ id: "1:23", name: "Hero" }],
    },
  ]);
});

test("Given a plugin that keeps no key, when the plugin UI connects, then it asks the designer for the key", async () => {
  startServer();
  openIn(FILE);

  await connected();

  expect(status()).toEqual({ is: "asking-key", isRefused: false });
});

test("Given a plugin that keeps another key, when the plugin UI connects, then it asks the designer for the key, as the server refused the one it keeps", async () => {
  startServer();
  openIn({ ...FILE, key: "BBBBBBBBBBBBBBBBBBBBBB" });

  await connected();

  expect(status()).toEqual({ is: "asking-key", isRefused: true });
});

test("Given a plugin main of another version, when the plugin UI connects, then it stands refused for the version, with the server's words", async () => {
  startServer();
  openIn({ ...FILE, key: KEY }, { version: 1 });

  await connected();

  expect(status()).toEqual({
    is: "wrong-version",
    said: "utsushi: the plugin speaks version 1 of Utsushi's protocol, and the server speaks version 10",
  });
});

test("Given no server, when the plugin UI connects, then it stands lost, with what the browser said", async () => {
  reachPort(freePort());
  openIn({ ...FILE, key: KEY });

  await connected();

  expect(status()).toEqual({ is: "lost", said: expect.stringContaining("Unable to connect") });
});

test("Given a server that ends the stream, when the plugin UI has connected, then it stands lost, as the server ended the connection", async () => {
  window.fetch = (async () =>
    new Response(
      `event: ready\ndata: {"entries":[],"keys":{"submit":[],"newline":[]},"session":{"isBusy":false}}\n\n`,
    )) as unknown as typeof fetch;
  openIn({ ...FILE, key: KEY });

  await connected();

  expect(status()).toEqual({ is: "lost", said: "the server ended the connection" });
});

test("Given the plugin UI connected, when the designer sends words, then the server holds them with the file and the layers selected, and they show", async () => {
  const server = startServer();
  openIn({ ...FILE, key: KEY });
  await connected();

  await send("Is the padding even?");
  await settle();
  flush();

  const held = [
    {
      id: expect.any(String),
      text: "Is the padding even?",
      file: "Landing page",
      layers: [{ id: "1:23", name: "Hero" }],
    },
  ];
  expect(await (await server.tell("/messages")).json()).toEqual(held);
  expect(entries()).toEqual(held);
});

test("Given a message that shows, when the mod posts its reply, then the message shows with its reply", async () => {
  const server = startServer();
  openIn({ ...FILE, key: KEY });
  await connected();
  await send("Hello");
  await settle();
  const [message] = (await (await server.tell("/messages")).json()) as Array<{ id: string }>;

  await server.tell("/replies", {
    method: "POST",
    body: JSON.stringify({ id: message!.id, reply: "Hi" }),
  });
  await settle();
  flush();

  expect(entries()).toEqual([
    {
      id: message!.id,
      text: "Hello",
      file: "Landing page",
      layers: [{ id: "1:23", name: "Hero" }],
      reply: "Hi",
    },
  ]);
});

test("Given a message that shows, when the mod posts Claude Code's first word on it, then the message shows with it", async () => {
  const server = startServer();
  openIn({ ...FILE, key: KEY });
  await connected();
  await send("Hello");
  await settle();
  const [message] = (await (await server.tell("/messages")).json()) as Array<{ id: string }>;

  await server.tell("/interims", {
    method: "POST",
    body: JSON.stringify({ id: message!.id, interim: "On it" }),
  });
  await settle();
  flush();

  expect(entries()).toEqual([
    {
      id: message!.id,
      text: "Hello",
      file: "Landing page",
      layers: [{ id: "1:23", name: "Hero" }],
      interim: "On it",
    },
  ]);
});

test("Given two messages that show, when the mod posts Claude Code's first word on the second, then the second shows with it and the first shows none", async () => {
  const server = startServer();
  openIn({ ...FILE, key: KEY });
  await connected();
  await send("First");
  await send("Second");
  await settle();
  const [first, second] = (await (await server.tell("/messages")).json()) as Array<{ id: string }>;

  await server.tell("/interims", {
    method: "POST",
    body: JSON.stringify({ id: second!.id, interim: "On it" }),
  });
  await settle();
  flush();

  expect(entries().map((entry) => [entry.id, entry.interim])).toEqual([
    [first!.id, undefined],
    [second!.id, "On it"],
  ]);
});

test("Given two messages that show, when the mod posts the reply of the second, then the second shows with it and the first still waits", async () => {
  const server = startServer();
  openIn({ ...FILE, key: KEY });
  await connected();
  await send("First");
  await send("Second");
  await settle();
  const [first, second] = (await (await server.tell("/messages")).json()) as Array<{ id: string }>;

  await server.tell("/replies", {
    method: "POST",
    body: JSON.stringify({ id: second!.id, reply: "Hi" }),
  });
  await settle();
  flush();

  expect(entries().map((entry) => [entry.id, entry.reply])).toEqual([
    [first!.id, undefined],
    [second!.id, "Hi"],
  ]);
});

test("Given the plugin UI connected, when a server of another key takes the next words, then it asks the designer for the key", async () => {
  startServer();
  openIn({ ...FILE, key: KEY });
  await connected();
  startServer("BBBBBBBBBBBBBBBBBBBBBB");

  await send("Hello");
  flush();

  expect(status()).toEqual({ is: "asking-key", isRefused: true });
});

test("Given the plugin UI connected, when the server has gone as the designer sends words, then it stands lost", async () => {
  startServer();
  openIn({ ...FILE, key: KEY });
  await connected();
  reachPort(freePort());

  await send("Hello");
  flush();

  expect(status()).toEqual({ is: "lost", said: expect.stringContaining("Unable to connect") });
});

test("Given the plugin UI connected, when it sends words of spaces alone, then the send rejects with the server's words", async () => {
  startServer();
  openIn({ ...FILE, key: KEY });
  await connected();

  await expect(send(" ")).rejects.toThrow(
    "the server answered 400: utsushi: a message's \"text\" must be the designer's words",
  );
});

test("Given the plugin UI asking for the key, when the designer gives the server's key with spaces around it, then the plugin keeps the key alone and connects", async () => {
  startServer();
  const figma = openIn(FILE);
  await connected();

  void giveKey(`  ${KEY}\n`);
  await settle();
  flush();

  expect(figma.storage.get("key")).toBe(KEY);
  expect(status()).toEqual({ is: "connected" });
});

test("Given the plugin UI connecting, when it tells the designer, then it says that it's connecting to Claude Code", () => {
  expect(noticeOf({ is: "connecting" })).toBe("Connecting to Claude Code…");
});

test("Given a plugin that keeps no key, when the plugin UI tells the designer, then it asks for the key that /utsushi:up gave", () => {
  expect(noticeOf({ is: "asking-key", isRefused: false })).toBe(
    "Paste the key that /utsushi:up gave in Claude Code.",
  );
});

test("Given a key that the server refused, when the plugin UI tells the designer, then it says so and asks for the key that /utsushi:up gave", () => {
  expect(noticeOf({ is: "asking-key", isRefused: true })).toBe(
    "Utsushi's server refused the key that the plugin kept. Paste the key that /utsushi:up gave in Claude Code.",
  );
});

test("Given a plugin main of another version, when the plugin UI tells the designer, then it gives the server's words and asks them to import the plugin again", () => {
  expect(noticeOf({ is: "wrong-version", said: "utsushi: versions 2 and 1" })).toBe(
    "utsushi: versions 2 and 1. Import the plugin again in the Figma desktop app, from the manifest that /utsushi:up named, and open it again.",
  );
});

test("Given the server lost, when the plugin UI tells the designer, then it says what was said and to run /utsushi:up and open the plugin again", () => {
  expect(noticeOf({ is: "lost", said: "the server ended the connection" })).toBe(
    "Utsushi's server stopped answering: the server ended the connection. Run /utsushi:up in Claude Code in your project, then open this plugin again.",
  );
});

test("Given the plugin UI connected, when it tells the designer, then it tells nothing", () => {
  expect(noticeOf({ is: "connected" })).toBeUndefined();
});

test("Given the plugin UI connected in a file, when the mod asks a read of a frame with a vector, then the plugin UI carries the capture and the image from the plugin main, and the mod gets the read", async () => {
  const server = startServer();
  openIn({ ...DRAWN, key: KEY });
  await connected();

  const response = await read(server, ["1:1"]);
  const { read: given } = (await response.json()) as {
    read: { layers: Array<{ id: string }>; images: Array<{ layer: string; file: string }> };
  };

  expect(given.layers.map(({ id }) => id)).toEqual(["1:1"]);
  expect(given.images).toEqual([{ layer: "1:4", file: expect.stringMatching(/1-4\.svg$/) }]);
});

test("Given the plugin UI connected, when a server of another key takes the answer to an ask, then it asks the designer for the key", async () => {
  const server = startServer();
  openIn({ ...DRAWN, key: KEY });
  await connected();
  startServer("BBBBBBBBBBBBBBBBBBBBBB");

  void read(server, ["1:1"]);
  await settle();
  flush();

  expect(status()).toEqual({ is: "asking-key", isRefused: true });
});

test("Given the plugin UI connected, when a server of another key takes the designer's command, then it asks the designer for the key", async () => {
  startServer();
  openIn({ ...FILE, key: KEY });
  await connected();
  startServer("BBBBBBBBBBBBBBBBBBBBBB");

  await command("compact");
  flush();

  expect(status()).toEqual({ is: "asking-key", isRefused: true });
});

test("Given a message with its reply that shows, when the designer empties the talk, then the talk shows no message", async () => {
  const server = startServer();
  openIn({ ...FILE, key: KEY });
  await connected();
  await send("Hello");
  await settle();
  const [message] = (await (await server.tell("/messages")).json()) as Array<{ id: string }>;
  await server.tell("/replies", {
    method: "POST",
    body: JSON.stringify({ id: message!.id, reply: "Hi" }),
  });
  await settle();

  await emptyTalk();
  await settle();
  flush();

  expect(entries()).toEqual([]);
});

test("Given the plugin UI connected, when a server of another key takes the emptying of the talk, then it asks the designer for the key", async () => {
  startServer();
  openIn({ ...FILE, key: KEY });
  await connected();
  startServer("BBBBBBBBBBBBBBBBBBBBBB");

  await emptyTalk();
  flush();

  expect(status()).toEqual({ is: "asking-key", isRefused: true });
});

// The plugin main's capture of the frame Hero, which holds no layer.
const HERO_CAPTURED = {
  capture: {
    file: "Landing page",
    page: { id: "0:1", name: "Home", frames: [{ id: "1:1", name: "Hero" }] },
    layers: [
      { id: "1:1", top: "1:1", json: { document: { id: "1:1", name: "Hero", type: "FRAME" } } },
    ],
    components: [],
    variables: [],
    collections: [],
    styles: [],
    modes: "",
  },
};

test("Given the plugin UI connected, when it has the server judge the capture of a frame, then it gives the frame with its condition, and what the file defines", async () => {
  startServer();
  openIn({ ...FILE, key: KEY });
  await connected();

  expect(await judgeLayers(HERO_CAPTURED)).toEqual({
    layers: [
      {
        id: "1:1",
        name: "Hero",
        condition: "fine",
        reasons: [],
        inside: { blocks: 0, improve: 0, fine: 0 },
        children: [],
      },
    ],
    definitions: { variables: [], styles: [], components: [] },
  });
});

test("Given the plugin UI connected, when a server of another key takes the capture to judge, then it gives nothing, and asks the designer for the key", async () => {
  startServer();
  openIn({ ...FILE, key: KEY });
  await connected();
  startServer("BBBBBBBBBBBBBBBBBBBBBB");

  const judged = await judgeLayers(HERO_CAPTURED);
  flush();

  expect(judged).toBeUndefined();
  expect(status()).toEqual({ is: "asking-key", isRefused: true });
});

test("Given the plugin UI connected, when it has the server judge what Figma failed to capture, then it rejects with the server's words", async () => {
  startServer();
  openIn({ ...FILE, key: KEY });
  await connected();

  await expect(judgeLayers({ failed: "Error: export failed" })).rejects.toThrow(
    new Error(
      "the server answered 422: utsushi: Figma failed to capture the frame, saying: Error: export failed; mend its layers in Figma, and select it again",
    ),
  );
});
