// The unit tests of the conversation of a run: the messages held for the mod, the replies kept, and
// what the plugin UIs that follow the stream are told.
import { expect, test } from "bun:test";
import { Conversation } from "../../../plugins/utsushi/server/conversation";

const DRAFT = { text: "Hello", file: "Landing page", layers: [{ id: "1:23", name: "Hero" }] };

// The keys of Claude Code that the server tells each plugin UI as it connects.
const KEYS = { submit: ["enter"], newline: ["shift+enter", "ctrl+j"] };

// Reads what the stream has sent so far, as the text of its events.
async function sent(stream: ReadableStream<string>, events: number): Promise<string> {
  const reader = stream.getReader();
  let text = "";
  for (let read = 0; read < events; read++) text += (await reader.read()).value;
  reader.releaseLock();
  return text;
}

test("Given a draft of the designer, when the conversation takes it, then it gives it as a message under a new id", () => {
  const message = new Conversation().post(DRAFT);

  expect(message).toEqual({ id: expect.stringMatching(/^[0-9a-f-]{36}$/), ...DRAFT });
});

test("Given two drafts taken, when the mod takes the messages, then it gets both in the order sent, and none on the next take", () => {
  const conversation = new Conversation();
  const first = conversation.post(DRAFT);
  const second = conversation.post({ ...DRAFT, text: "And this?" });

  expect(conversation.take()).toEqual([first, second]);
  expect(conversation.take()).toEqual([]);
});

test("Given a message and its reply, when a plugin UI follows the stream, then the stream starts with the message and its reply, and the keys", async () => {
  const conversation = new Conversation();
  const message = conversation.post(DRAFT);
  conversation.reply({ id: message.id, reply: "Yes" });

  const text = await sent(conversation.stream(new AbortController().signal, KEYS), 1);

  expect(text).toBe(
    `event: ready\ndata: ${JSON.stringify({ entries: [{ ...message, reply: "Yes" }], keys: KEYS, session: {} })}\n\n`,
  );
});

test("Given a plugin UI that follows the stream, when the conversation takes a draft, then the stream tells the message", async () => {
  const conversation = new Conversation();
  const stream = conversation.stream(new AbortController().signal, KEYS);
  await sent(stream, 1);

  const message = conversation.post(DRAFT);

  expect(await sent(stream, 1)).toBe(`event: message\ndata: ${JSON.stringify(message)}\n\n`);
});

test("Given a plugin UI that follows the stream, when the mod gives a message its reply, then the stream tells the reply", async () => {
  const conversation = new Conversation();
  const message = conversation.post(DRAFT);
  const stream = conversation.stream(new AbortController().signal, KEYS);
  await sent(stream, 1);

  conversation.reply({ id: message.id, reply: "Yes" });

  expect(await sent(stream, 1)).toBe(
    `event: reply\ndata: ${JSON.stringify({ id: message.id, reply: "Yes" })}\n\n`,
  );
});

test("Given a plugin UI that follows the stream, when the mod gives a message Claude Code's first word, then the stream tells it, and a stream that starts later holds it", async () => {
  const conversation = new Conversation();
  const message = conversation.post(DRAFT);
  const stream = conversation.stream(new AbortController().signal, KEYS);
  await sent(stream, 1);

  conversation.interim({ id: message.id, interim: "On it" });

  expect(await sent(stream, 1)).toBe(
    `event: interim\ndata: ${JSON.stringify({ id: message.id, interim: "On it" })}\n\n`,
  );
  expect(await sent(conversation.stream(new AbortController().signal, KEYS), 1)).toBe(
    `event: ready\ndata: ${JSON.stringify({ entries: [{ ...message, interim: "On it" }], keys: KEYS, session: {} })}\n\n`,
  );
});

test("Given a plugin UI that stopped following the stream, when the conversation takes a draft, then its stream has ended", async () => {
  const conversation = new Conversation();
  const following = new AbortController();
  const stream = conversation.stream(following.signal, KEYS);
  await sent(stream, 1);
  following.abort();

  conversation.post(DRAFT);

  expect(await stream.getReader().read()).toEqual({ done: true, value: undefined });
});

const CONTEXT = { tokens: 44515, window: 1000000, percent: 4 };

test("Given a plugin UI that follows the stream, when the designer gives a command, then the mod takes it once and the stream tells the session with it running", async () => {
  const conversation = new Conversation();
  const stream = conversation.stream(new AbortController().signal, KEYS);
  await sent(stream, 1);

  conversation.command("compact");

  expect(conversation.takeCommands()).toEqual(["compact"]);
  expect(conversation.takeCommands()).toEqual([]);
  expect(await sent(stream, 1)).toBe(
    `event: session\ndata: ${JSON.stringify({ running: "compact" })}\n\n`,
  );
});

test("Given a command running, when the designer gives another, then the mod holds only the first", () => {
  const conversation = new Conversation();
  conversation.command("compact");

  conversation.command("clear");

  expect(conversation.takeCommands()).toEqual(["compact"]);
});

test("Given a command running, when the mod tells the context used and no command ended, then the session keeps it running with the context", async () => {
  const conversation = new Conversation();
  conversation.command("compact");

  conversation.news({ context: CONTEXT });

  const text = await sent(conversation.stream(new AbortController().signal, KEYS), 1);
  expect(text).toBe(
    `event: ready\ndata: ${JSON.stringify({ entries: [], keys: KEYS, session: { context: CONTEXT, running: "compact" } })}\n\n`,
  );
});

test("Given a compaction running, when the mod tells that it ended, then the stream tells the session with none running, and the messages stay", async () => {
  const conversation = new Conversation();
  const message = conversation.post(DRAFT);
  conversation.command("compact");
  const stream = conversation.stream(new AbortController().signal, KEYS);
  await sent(stream, 1);

  conversation.news({ context: CONTEXT, ended: "compact" });

  expect(await sent(stream, 1)).toBe(
    `event: session\ndata: ${JSON.stringify({ context: CONTEXT })}\n\n`,
  );
  expect(conversation.take()).toEqual([message]);
});

test("Given a message held and the clearing running, when the mod tells that it ended, then the stream tells that the conversation was cleared, and no message is left", async () => {
  const conversation = new Conversation();
  conversation.post(DRAFT);
  conversation.command("clear");
  const stream = conversation.stream(new AbortController().signal, KEYS);
  await sent(stream, 1);

  conversation.news({ ended: "clear" });

  expect(await sent(stream, 2)).toBe(`event: cleared\ndata: {}\n\nevent: session\ndata: {}\n\n`);
  expect(conversation.take()).toEqual([]);
  expect(await sent(conversation.stream(new AbortController().signal, KEYS), 1)).toBe(
    `event: ready\ndata: ${JSON.stringify({ entries: [], keys: KEYS, session: {} })}\n\n`,
  );
});
