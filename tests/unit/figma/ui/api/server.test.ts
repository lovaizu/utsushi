// The unit tests of how the plugin UI talks to the server: its messages, and the stream of the
// server's events, on a server of the test's own.
import "../browser";
import { expect, test } from "bun:test";
import { events, post, Refused, WrongVersion } from "../../../../../figma/src/ui/api/server";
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
  const stream = events(KEY, 1);

  const ready = await stream.next();
  await server.tell("/replies", { method: "POST", body: JSON.stringify({ id, reply: "Yes" }) });
  const reply = await stream.next();

  expect([ready.value, reply.value]).toEqual([
    { event: "ready", data: { entries: [{ id, ...DRAFT }] } },
    { event: "reply", data: { id, reply: "Yes" } },
  ]);
});

test("Given the server, when the plugin UI follows the stream with another key, then it throws Refused", async () => {
  startServer();

  await expect(events("BBBBBBBBBBBBBBBBBBBBBB", 1).next()).rejects.toBeInstanceOf(Refused);
});

test("Given the server, when the plugin UI follows the stream for a plugin main of another version, then it throws WrongVersion with the server's words", async () => {
  startServer();

  await expect(events(KEY, 2).next()).rejects.toThrow(
    new WrongVersion(
      "utsushi: the plugin speaks version 2 of Utsushi's protocol, and the server speaks version 1",
    ),
  );
});

test("Given a server that ends the stream after its ready event, when the plugin UI follows it, then the events end after the ready event", async () => {
  window.fetch = (async () =>
    new Response(`event: ready\ndata: {"entries":[]}\n\n`)) as unknown as typeof fetch;

  const given = [];
  for await (const event of events(KEY, 1)) given.push(event);

  expect(given).toEqual([{ event: "ready", data: { entries: [] } }]);
});
