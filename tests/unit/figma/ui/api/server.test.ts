// The unit tests of how the plugin UI talks to the server: its messages, and the stream of the
// server's events, on a server of the test's own.
import "../browser";
import { expect, test } from "bun:test";
import {
  answer,
  events,
  judge,
  post,
  Refused,
  WrongVersion,
} from "../../../../../figma/src/ui/api/server";
import { freePort, KEY, reachPort, startServer } from "../browser";

const DRAFT = { text: "Hello", file: "Landing page", layers: [{ id: "1:23", name: "Hero" }] };

test("Given the server, when the plugin UI posts a draft with the key, then it gives the id of the message that the server holds", async () => {
  const server = startServer();

  const id = await post(KEY, DRAFT);

  expect(await (await server.tell("/messages")).json()).toEqual([{ id, ...DRAFT }]);
});

test("Given the server, when the plugin UI posts a draft with another key, then it throws Refused with the server's words", async () => {
  startServer();

  await expect(post("BBBBBBBBBBBBBBBBBBBBBB", DRAFT)).rejects.toThrow(
    new Refused("utsushi: refused a request without this server's key"),
  );
});

test("Given the server, when the plugin UI posts words of spaces alone, then it throws Error, naming the status and the server's words", async () => {
  startServer();

  await expect(post(KEY, { ...DRAFT, text: " " })).rejects.toThrow(
    new Error(
      "the server answered 400: utsushi: a message's \"text\" must be the designer's words",
    ),
  );
});

test("Given no server, when the plugin UI posts a draft, then it throws TypeError", async () => {
  reachPort(freePort());

  await expect(post(KEY, DRAFT)).rejects.toBeInstanceOf(TypeError);
});

test("Given a message of the run and its reply, when the plugin UI follows the stream, then it gives the ready event, then each event as the server tells it", async () => {
  const server = startServer();
  const id = await post(KEY, DRAFT);
  const stream = events(KEY, 10, "Landing page");

  const ready = await stream.next();
  await server.tell("/replies", { method: "POST", body: JSON.stringify({ id, reply: "Yes" }) });
  const reply = await stream.next();

  expect([ready.value, reply.value]).toEqual([
    {
      event: "ready",
      data: {
        entries: [{ id, ...DRAFT }],
        keys: { submit: ["enter"], newline: ["shift+enter", "ctrl+j"] },
        session: { isBusy: false },
      },
    },
    { event: "reply", data: { id, reply: "Yes" } },
  ]);
});

test("Given the server, when the plugin UI follows the stream with another key, then it throws Refused", async () => {
  startServer();

  await expect(events("BBBBBBBBBBBBBBBBBBBBBB", 10, "Landing page").next()).rejects.toBeInstanceOf(
    Refused,
  );
});

test("Given the server, when the plugin UI follows the stream for a plugin main of another version, then it throws WrongVersion with the server's words", async () => {
  startServer();

  await expect(events(KEY, 1, "Landing page").next()).rejects.toThrow(
    new WrongVersion(
      "utsushi: the plugin speaks version 1 of Utsushi's protocol, and the server speaks version 10",
    ),
  );
});

test("Given a server that ends the stream after its ready event, when the plugin UI follows it, then the events end after the ready event", async () => {
  window.fetch = (async () =>
    new Response(
      `event: ready\ndata: {"entries":[],"keys":{"submit":[],"newline":[]},"session":{"isBusy":false}}\n\n`,
    )) as unknown as typeof fetch;

  const given = [];
  for await (const event of events(KEY, 10, "Landing page")) given.push(event);

  expect(given).toEqual([
    {
      event: "ready",
      data: { entries: [], keys: { submit: [], newline: [] }, session: { isBusy: false } },
    },
  ]);
});

test("Given the plugin UI following the stream in a file, when the mod asks a read of that file, then the stream gives the server's ask", async () => {
  const server = startServer();
  const stream = events(KEY, 10, "Landing page");
  await stream.next();

  void server.tell("/reads", {
    method: "POST",
    body: JSON.stringify({ file: "Landing page", layers: ["1:1"] }),
  });
  const asked = await stream.next();

  expect(asked.value).toEqual({
    event: "ask",
    data: { id: expect.any(String), ask: "capture", layers: ["1:1"] },
  });
});

test("Given an ask of the server that waits, when the plugin UI posts the answer under its id, then the server's read takes it", async () => {
  const server = startServer();
  const stream = events(KEY, 10, "Landing page");
  await stream.next();
  const reading = server.tell("/reads", {
    method: "POST",
    body: JSON.stringify({ file: "Landing page", layers: ["1:9"] }),
  });
  const asked = (await stream.next()).value as { data: { id: string } };

  await answer(KEY, asked.data.id, { missing: ["1:9"] });

  expect((await reading).status).toBe(422);
});

test("Given no ask under an id, when the plugin UI posts an answer under it, then it throws Error, naming the status and the server's words", async () => {
  startServer();

  await expect(answer(KEY, "no-such-id", {})).rejects.toThrow(
    new Error(
      "the server answered 404: utsushi: no ask waits on an answer under the id no-such-id",
    ),
  );
});

test("Given the server, when the plugin UI posts an answer with another key, then it throws Refused", async () => {
  startServer();

  await expect(answer("BBBBBBBBBBBBBBBBBBBBBB", "a1", {})).rejects.toBeInstanceOf(Refused);
});

// The plugin main's answer that the frame 1:1 is gone.
const GONE = { missing: ["1:1"] };

test("Given the server, when the plugin UI has it judge the capture of a frame, then it gives the frame with its condition, and what the file defines", async () => {
  startServer();
  const capture = {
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
  };

  expect(await judge(KEY, { capture })).toEqual({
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

test("Given the server, when the plugin UI has it judge a capture with another key, then it throws Refused with the server's words", async () => {
  startServer();

  await expect(judge("BBBBBBBBBBBBBBBBBBBBBB", GONE)).rejects.toThrow(
    new Refused("utsushi: refused a request without this server's key"),
  );
});

test("Given the server, when the plugin UI has it judge a frame that the file no longer holds, then it throws Error, naming the status and the server's words", async () => {
  startServer();

  await expect(judge(KEY, GONE)).rejects.toThrow(
    new Error(
      "the server answered 422: utsushi: the Figma file holds no layer of the ids 1:1 any longer; select the frame again",
    ),
  );
});

test("Given no server, when the plugin UI has a capture judged, then it throws TypeError", async () => {
  reachPort(freePort());

  await expect(judge(KEY, GONE)).rejects.toBeInstanceOf(TypeError);
});
