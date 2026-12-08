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
    `event: ready\ndata: ${JSON.stringify({ entries: [{ ...message, reply: "Yes" }], keys: KEYS })}\n\n`,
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

  const kept = conversation.reply({ id: message.id, reply: "Yes" });

  expect(kept).toBe(true);
  expect(await sent(stream, 1)).toBe(
    `event: reply\ndata: ${JSON.stringify({ id: message.id, reply: "Yes" })}\n\n`,
  );
});

test("Given a plugin UI that follows the stream, when the mod gives a message Claude Code's first word, then the stream tells it, and a stream that starts later holds it", async () => {
  const conversation = new Conversation();
  const message = conversation.post(DRAFT);
  const stream = conversation.stream(new AbortController().signal, KEYS);
  await sent(stream, 1);

  const kept = conversation.interim({ id: message.id, interim: "On it" });

  expect(kept).toBe(true);
  expect(await sent(stream, 1)).toBe(
    `event: interim\ndata: ${JSON.stringify({ id: message.id, interim: "On it" })}\n\n`,
  );
  expect(await sent(conversation.stream(new AbortController().signal, KEYS), 1)).toBe(
    `event: ready\ndata: ${JSON.stringify({ entries: [{ ...message, interim: "On it" }], keys: KEYS })}\n\n`,
  );
});

test("Given no message of the id, when the mod gives a first word, then the conversation keeps and tells nothing", async () => {
  const conversation = new Conversation();

  const kept = conversation.interim({ id: "no-such-id", interim: "On it" });

  expect(kept).toBe(false);
  expect(await sent(conversation.stream(new AbortController().signal, KEYS), 1)).toBe(
    `event: ready\ndata: ${JSON.stringify({ entries: [], keys: KEYS })}\n\n`,
  );
});

test("Given no message of the id, when the mod gives a reply, then the conversation keeps and tells nothing", async () => {
  const conversation = new Conversation();

  const kept = conversation.reply({ id: "no-such-id", reply: "Yes" });

  expect(kept).toBe(false);
  expect(await sent(conversation.stream(new AbortController().signal, KEYS), 1)).toBe(
    `event: ready\ndata: ${JSON.stringify({ entries: [], keys: KEYS })}\n\n`,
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
