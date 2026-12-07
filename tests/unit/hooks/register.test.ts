// The unit tests of the mod's hooks, on the double of Claude Code's engine of engine.ts: the tool
// that /utsushi:up calls, the designer's messages submitted one turn at a time, and the replies
// posted back to the server.
import { expect, test } from "bun:test";
import { register } from "../../../plugins/utsushi/hooks/register";
import { engineFor, eventOf, settle } from "../../contract/claude-code/engine";
import { postedTo, pull, started, up } from "./mod";

const TOLD = [
  "Utsushi's server runs for this session.",
  "Key: 6N89em3bqm0f0w2DCaP33g",
  "Manifest: /home/user/.claude/plugins/data/utsushi-inline/figma/manifest.json",
  "Open the Utsushi plugin in the Figma desktop app. The first time, import it from the manifest above, by Plugins > Development > Import plugin from manifest. Where the plugin asks for the key, paste the key above; the plugin keeps it.",
].join("\n");

// The first message of the record, as the mod submits it.
const FIRST_PROMPT =
  '[Utsushi 702abb15-c1e3-457d-be88-c773a1e0ecc7] The designer wrote this in the Utsushi plugin in Figma, in the file "Landing page", with the layers selected: "Hero" (1:23), "Button" (4:56). Your reply that ends this turn shows to them in the plugin.\n\nWhat is 2 + 3? Answer with the number alone.';

test("Given a session that starts, when Claude Code raises its start, then the mod registers the tool start, which takes no input, and passes the start on", async () => {
  const engine = engineFor(register);
  engine.answer("tool.register", "tool.register");

  const passed = await engine.raise("session.start", eventOf("session.start"));

  expect(engine.argsOf("tool.register")).toEqual([
    [
      {
        name: "start",
        description:
          "Starts Utsushi's server for /utsushi:up, or finds the one this session runs, and gives what /utsushi:up tells the designer, for /utsushi:up to say in the designer's language. Call it only as /utsushi:up says.",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
      },
    ],
  ]);
  expect(passed).toEqual(eventOf("session.start"));
});

test("Given a session that runs no server, when /utsushi:up calls the tool start, then the mod readies Utsushi's data folder and gives the key, the manifest, and the designer's steps", async () => {
  const engine = await started();

  const result = await up(engine);

  expect(engine.argsOf("process.run")).toEqual([
    [
      [
        "bun",
        "/work/plugins/utsushi/scripts/prepare.ts",
        "/home/user/.claude/plugins/data/utsushi-inline",
      ],
    ],
  ]);
  expect(result).toEqual({ result: TOLD });
});

test("Given a session that runs no server, when /utsushi:up calls the tool start, then the mod starts the server with the key and a socket named by the session in the data folder", async () => {
  const engine = await started();

  await up(engine);

  expect(engine.argsOf("process.spawn")).toEqual([
    [
      {
        argv: ["bun", "/work/plugins/utsushi/server/index.ts"],
        env: {
          UTSUSHI_KEY: "6N89em3bqm0f0w2DCaP33g",
          UTSUSHI_SOCKET: "/home/user/.claude/plugins/data/utsushi-inline/5bc4503f.sock",
        },
      },
    ],
  ]);
});

test("Given a session that runs the server, when /utsushi:up calls the tool start again, then the mod gives the same key and steps and starts nothing", async () => {
  const engine = await started();
  await up(engine);
  const before = engine.calls.length;

  const result = await engine.raise("tool.run mcp__utsushi__start", eventOf("tool.run, start"));

  expect(result).toEqual({ result: TOLD });
  expect(engine.calls.length).toBe(before);
});

test("Given a computer without Bun, when /utsushi:up calls the tool start, then the mod refuses, naming what Claude Code said and that the designer installs Bun", async () => {
  const engine = await started();
  engine.answer("process.hookEnv", "process.hookEnv");
  engine.answer("process.run scripts/prepare.ts", "process.run, a command that isn't installed");

  const result = await engine.raise("tool.run mcp__utsushi__start", eventOf("tool.run, start"));

  expect(result).toEqual({
    deny: 'utsushi: Claude Code can\'t run Bun, which Utsushi runs on: utsushi: $.process.run(utsushi-no-such-command) failed to start: ENOENT: Executable not found in $PATH: "utsushi-no-such-command". Install Bun from https://bun.sh, and run /utsushi:up again.',
  });
  expect(engine.argsOf("process.spawn")).toEqual([]);
});

test("Given a key file in the data folder that holds no key, when /utsushi:up calls the tool start, then the mod refuses with what the script said and starts no server", async () => {
  const engine = await started();
  engine.answer("process.hookEnv", "process.hookEnv");
  engine.answer(
    "process.run scripts/prepare.ts",
    "process.run, scripts/prepare.ts, a key file that holds no key",
  );

  const result = await engine.raise("tool.run mcp__utsushi__start", eventOf("tool.run, start"));

  expect(result).toEqual({
    deny: "utsushi: /home/user/.claude/plugins/data/utsushi-inline/key holds no key of Utsushi; delete it and run /utsushi:up again, which makes a new key that you paste into the plugin once",
  });
  expect(engine.argsOf("process.spawn")).toEqual([]);
});

test("Given another program on the port that the plugin reaches, when /utsushi:up calls the tool start, then the mod refuses with what the server said", async () => {
  const engine = await started();

  const result = await up(engine, "process.spawn, another program holds the port");

  expect(result).toEqual({
    deny: "utsushi: another program holds port 7468 of 127.0.0.1, which the Figma plugin reaches Utsushi at; end that program, and run /utsushi:up again",
  });
});

test("Given the server of another session on the port, when /utsushi:up calls the tool start, then the mod refuses with what the server said", async () => {
  const engine = await started();

  const result = await up(engine, "process.spawn, another session's server holds the port");

  expect(result).toEqual({
    deny: "utsushi: the Utsushi server of another Claude Code session holds port 7468; end that session, or talk to Claude Code from it",
  });
});

test("Given a refused start, when /utsushi:up calls the tool start again, then the mod starts the server", async () => {
  const engine = await started();
  await up(engine, "process.spawn, another program holds the port");

  const result = await up(engine);

  expect(result).toEqual({ result: TOLD });
});

test("Given the server running, when the server holds a message of the designer, then the mod submits it as its prompt", async () => {
  const engine = await started();
  await up(engine);
  engine.always("prompt.submit", "prompt.submit, taken");

  await pull(engine, "http.fetch, the messages, one");

  expect(engine.argsOf("prompt.submit")).toEqual([[{ text: FIRST_PROMPT }]]);
});

test("Given the server running, when the server holds no message, then the mod submits nothing", async () => {
  const engine = await started();
  await up(engine);

  await pull(engine, "http.fetch, the messages, none");

  expect(engine.argsOf("prompt.submit")).toEqual([]);
});

test("Given a pull under way, when the next pull comes before it ends, then the mod asks the server once", async () => {
  const engine = await started();
  await up(engine);
  engine.during("http.fetch /messages", () => engine.tick());

  await pull(engine, "http.fetch, the messages, none");

  expect(
    engine.argsOf("http.fetch").filter(([url]) => url === "http://utsushi/messages"),
  ).toHaveLength(1);
});

test("Given a message in the session, when its turn ends with Claude Code's answer, then the mod posts the answer as the message's reply", async () => {
  const engine = await started();
  await up(engine);
  engine.always("prompt.submit", "prompt.submit, taken");
  await pull(engine, "http.fetch, the messages, one");
  await engine.raise("turn.start", eventOf("turn.start, a message of Utsushi's"));

  await engine.raise("turn.complete", eventOf("turn.complete, a message of Utsushi's"));

  expect(postedTo(engine, "/replies")).toEqual([
    { id: "702abb15-c1e3-457d-be88-c773a1e0ecc7", reply: "5" },
  ]);
});

test("Given a message in the session, when the designer interrupts its turn in Claude Code, then the mod posts that the turn was interrupted as the message's reply", async () => {
  const engine = await started();
  await up(engine);
  engine.always("prompt.submit", "prompt.submit, taken");
  await pull(engine, "http.fetch, the messages, the next, to be interrupted");
  await engine.raise("turn.start", eventOf("turn.start, a message of Utsushi's interrupted"));

  await engine.raise("turn.complete", eventOf("turn.complete, a message of Utsushi's interrupted"));

  expect(postedTo(engine, "/replies")).toEqual([
    {
      id: "21fbddea-19d6-4164-a21f-8e89901ed49e",
      reply: "utsushi: the turn was interrupted in Claude Code before it replied.",
    },
  ]);
});

test("Given a message in the session, when its turn ends with no text, then the mod posts why the turn ended as the message's reply", async () => {
  const engine = await started();
  await up(engine);
  engine.always("prompt.submit", "prompt.submit, taken");
  await pull(engine, "http.fetch, the messages, one");
  await engine.raise("turn.start", eventOf("turn.start, a message of Utsushi's"));

  await engine.raise(
    "turn.complete",
    eventOf("turn.complete, a message of Utsushi's", { answer: "" }),
  );

  expect(postedTo(engine, "/replies")).toEqual([
    {
      id: "702abb15-c1e3-457d-be88-c773a1e0ecc7",
      reply: "utsushi: the turn ended without a reply, by answer.",
    },
  ]);
});

test("Given a message whose turn runs, when the server holds the next message, then the mod holds it until that turn ends", async () => {
  const engine = await started();
  await up(engine);
  engine.always("prompt.submit", "prompt.submit, taken");
  await pull(engine, "http.fetch, the messages, one");
  await engine.raise("turn.start", eventOf("turn.start, a message of Utsushi's"));

  await pull(engine, "http.fetch, the messages, the next, to be interrupted");

  expect(engine.argsOf("prompt.submit")).toEqual([[{ text: FIRST_PROMPT }]]);
});

test("Given a message held behind a turn, when that turn ends, then the mod submits the held message", async () => {
  const engine = await started();
  await up(engine);
  engine.always("prompt.submit", "prompt.submit, taken");
  await pull(engine, "http.fetch, the messages, one");
  await engine.raise("turn.start", eventOf("turn.start, a message of Utsushi's"));
  await pull(engine, "http.fetch, the messages, the next, to be interrupted");

  await engine.raise("turn.complete", eventOf("turn.complete, a message of Utsushi's"));
  await settle();

  expect(engine.argsOf("prompt.submit")[1]).toEqual([
    {
      text: '[Utsushi 21fbddea-19d6-4164-a21f-8e89901ed49e] The designer wrote this in the Utsushi plugin in Figma, in the file "Landing page", with no layer selected. Your reply that ends this turn shows to them in the plugin.\n\nCount from 1 to 300 in words, one number per line, with no tool.',
    },
  ]);
});

test("Given a session stopped by an interrupt, when Claude Code drops the next message, then the mod posts the drop as the message's reply", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("prompt.submit", "prompt.submit, dropped after an interrupt");

  await pull(engine, "http.fetch, the messages, the next after the interrupt");

  expect(postedTo(engine, "/replies")).toEqual([
    {
      id: "d0db0ee6-c165-4c59-bec2-fa67980ba227",
      reply:
        "utsushi: Claude Code didn't take the message: the session was stopped and nobody has sent input since",
    },
  ]);
});

test("Given the designer's own prompt in Claude Code, when its turn ends, then the mod posts no reply", async () => {
  const engine = await started();
  await up(engine);
  await engine.raise("turn.start", eventOf("turn.start, the user's prompt"));

  await engine.raise("turn.complete", eventOf("turn.complete, the user's prompt"));

  expect(postedTo(engine, "/replies")).toEqual([]);
});

test("Given a message in the session, when a subagent's turn names it, then the mod posts no reply as that turn ends", async () => {
  const engine = await started();
  await up(engine);
  engine.always("prompt.submit", "prompt.submit, taken");
  await pull(engine, "http.fetch, the messages, one");
  await engine.raise(
    "turn.start",
    eventOf("turn.start, a message of Utsushi's", { agentId: "a1" }),
  );

  await engine.raise(
    "turn.complete",
    eventOf("turn.complete, a message of Utsushi's", { agentId: "a1" }),
  );

  expect(postedTo(engine, "/replies")).toEqual([]);
});

test("Given the server running, when its process ends, then the mod tells the designer in Claude Code to run /utsushi:up again", async () => {
  const engine = await started();
  await up(engine);

  engine.stopProcesses();
  await settle();

  expect(engine.argsOf("ui.toast")).toEqual([
    ["utsushi: the server stopped. Run /utsushi:up to start it again."],
  ]);
});

test("Given the server's process ended, when the pull's time comes, then the mod asks the server nothing", async () => {
  const engine = await started();
  await up(engine);
  engine.stopProcesses();
  await settle();

  engine.tick();
  await settle();

  expect(engine.argsOf("http.fetch")).toEqual([]);
});

test("Given a message in the session and the server's process ended, when the message's turn ends, then the mod posts no reply", async () => {
  const engine = await started();
  await up(engine);
  engine.always("prompt.submit", "prompt.submit, taken");
  await pull(engine, "http.fetch, the messages, one");
  await engine.raise("turn.start", eventOf("turn.start, a message of Utsushi's"));
  engine.stopProcesses();
  await settle();

  await engine.raise("turn.complete", eventOf("turn.complete, a message of Utsushi's"));

  expect(postedTo(engine, "/replies")).toEqual([]);
});

test("Given a message in the session, when its reply can't reach the server, then the mod tells the designer in Claude Code what Claude Code said", async () => {
  const engine = await started();
  await up(engine);
  engine.always("prompt.submit", "prompt.submit, taken");
  await pull(engine, "http.fetch, the messages, one");
  await engine.raise("turn.start", eventOf("turn.start, a message of Utsushi's"));
  engine.answer("http.fetch /replies", "http.fetch, a socket that isn't there");

  await engine.raise("turn.complete", eventOf("turn.complete, a message of Utsushi's"));

  expect(engine.argsOf("ui.toast")).toEqual([
    [
      "utsushi: a reply didn't reach the Figma plugin: HooksError: utsushi: $.http.fetch(http://utsushi/replies) over /nonexistent/utsushi.sock failed: ENOENT: ENOENT: Was there a typo in the url or port?",
    ],
  ]);
});
