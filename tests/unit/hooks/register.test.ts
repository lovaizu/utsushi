// The unit tests of the mod's hooks, on the double of Claude Code's engine of engine.ts: the tool
// that /utsushi:up calls, the tool with which Claude Code reads layers, the designer's messages
// submitted one turn at a time, and the replies posted back to the server.
import { expect, test } from "bun:test";
import { register } from "../../../plugins/utsushi/hooks/register";
import { engineFor, eventOf, resultOf, settle } from "../../contract/claude-code/engine";
import { postedTo, pull, started, up } from "./mod";

// What /utsushi:up tells the designer inside the sbx sandbox my-sandbox, before what `port` says of
// the host's port.
function toldInside(port: string[]): string {
  return [
    "Utsushi's server runs for this session, inside the Docker Sandbox (sbx) my-sandbox, whose folders the Figma desktop app on the host doesn't see.",
    "Key: 6N89em3bqm0f0w2DCaP33g",
    "Plugin setup: /work/plugins/utsushi/scripts/setup.sh",
    ...port,
    "Open the Utsushi plugin in the Figma desktop app. The first time, import it from the manifest that the plugin setup puts in a folder shared with the host, by Plugins > Development > Import plugin from manifest. Where the plugin asks for the key, paste the key above; the plugin keeps it.",
  ].join("\n");
}

const TOLD_UNPUBLISHED = toldInside([
  "The Figma desktop app reaches the server through port 7468 of the host, which isn't published yet. On the host, run:",
  "",
  "sbx port publish my-sandbox 7468:7468",
  "",
]);

const TOLD_PUBLISHED = toldInside(["Port 7468 of the host reaches the server."]);

const TOLD = [
  "Utsushi's server runs for this session.",
  "Key: 6N89em3bqm0f0w2DCaP33g",
  "Manifest: /home/user/.claude/plugins/data/utsushi-inline/figma/manifest.json",
  "Open the Utsushi plugin in the Figma desktop app. The first time, import it from the manifest above, by Plugins > Development > Import plugin from manifest. Where the plugin asks for the key, paste the key above; the plugin keeps it.",
].join("\n");

// The first message of the record, as the mod submits it.
const FIRST_PROMPT =
  '[Utsushi 702abb15-c1e3-457d-be88-c773a1e0ecc7] The designer wrote this in the Utsushi plugin in Figma, in the file "Landing page", with the layers selected: "Hero" (1:23), "Button" (4:56). Your reply that ends this turn shows to them in the plugin.\n\nWhat is 2 + 3? Answer with the number alone.';

test("Given a session that starts, when Claude Code raises its start, then the mod registers the tool start, which takes no input, and the tool read, which takes the file and the layers, and passes the start on", async () => {
  const engine = engineFor(register);
  engine.answer("tool.register", "tool.register", "tool.register, read");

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
    [
      {
        name: "read",
        description:
          "Reads layers of a Figma file through the Utsushi plugin open in it, and gives their design read as JSON, or the path of its file where it's too large: Figma's values of each layer, under Figma's names and units, with the name that the file gives each value; the tokens that the values use, in every width and theme; the components that the layers use, with every variant; where each image that Figma drew lies; each value that couldn't be read; and, in lacks, each fact that the code needs and the file doesn't hold, which you ask the designer for. Call it for the file and the layers that the designer's message names, or with no layers to read those selected now.",
        inputSchema: {
          type: "object",
          properties: {
            file: {
              type: "string",
              description: "The name of the Figma file, as the designer's message names it.",
            },
            layers: {
              type: "array",
              items: { type: "string" },
              description:
                "The ids of the layers to read, as the designer's message names them, such as 1:23. Leave it out to read the layers selected now.",
            },
          },
          required: ["file"],
          additionalProperties: false,
        },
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

test("Given a session that runs no server, when /utsushi:up calls the tool start, then the mod starts the server with the key, a socket named by the session in the data folder, the project's folder, and the loopback address", async () => {
  const engine = await started();

  await up(engine);

  expect(engine.argsOf("process.spawn")).toEqual([
    [
      {
        argv: ["bun", "/work/plugins/utsushi/server/index.ts"],
        env: {
          UTSUSHI_KEY: "6N89em3bqm0f0w2DCaP33g",
          UTSUSHI_SOCKET: "/home/user/.claude/plugins/data/utsushi-inline/5bc4503f.sock",
          UTSUSHI_PROJECT: "/work/project",
          UTSUSHI_ADDRESS: "127.0.0.1",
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

test("Given a session inside sbx whose port isn't published to the host, when /utsushi:up calls the tool start, then the mod asks its server's proof through the host's port, and gives the key, the plugin setup, and the command that publishes the port", async () => {
  const engine = await started();
  engine.answer("env.get", "env.get, SANDBOX_NAME inside sbx");
  engine.answer("http.fetch /utsushi", "http.fetch, the host's port, not published");

  const result = await up(engine);

  expect(engine.argsOf("env.get")).toEqual([["SANDBOX_NAME"]]);
  expect(
    engine
      .argsOf("http.fetch")
      .filter(([url]) => url === "http://host.docker.internal:7468/utsushi"),
  ).toEqual([["http://host.docker.internal:7468/utsushi"]]);
  expect(result).toEqual({ result: TOLD_UNPUBLISHED });
});

test("Given a session inside sbx, when /utsushi:up calls the tool start, then the mod starts the server on every address of the sandbox", async () => {
  const engine = await started();
  engine.answer("env.get", "env.get, SANDBOX_NAME inside sbx");
  engine.answer("http.fetch /utsushi", "http.fetch, the host's port, not published");

  await up(engine);

  expect(engine.argsOf("process.spawn")).toEqual([
    [
      {
        argv: ["bun", "/work/plugins/utsushi/server/index.ts"],
        env: {
          UTSUSHI_KEY: "6N89em3bqm0f0w2DCaP33g",
          UTSUSHI_SOCKET: "/home/user/.claude/plugins/data/utsushi-inline/5bc4503f.sock",
          UTSUSHI_PROJECT: "/work/project",
          UTSUSHI_ADDRESS: "0.0.0.0",
        },
      },
    ],
  ]);
});

test("Given a session inside sbx whose port the host reaches its server at, when /utsushi:up calls the tool start, then the mod gives the key and the plugin setup, and no command", async () => {
  const engine = await started();
  engine.answer("env.get", "env.get, SANDBOX_NAME inside sbx");
  engine.answer("http.fetch /utsushi", "http.fetch, the host's port, published");

  const result = await up(engine);

  expect(result).toEqual({ result: TOLD_PUBLISHED });
});

test("Given a session inside sbx whose host's port another server answers at, when /utsushi:up calls the tool start, then the mod gives the command that publishes the port", async () => {
  const engine = await started();
  engine.answer("env.get", "env.get, SANDBOX_NAME inside sbx");
  engine.answerWith("http.fetch /utsushi", "http.fetch, the host's port, published", {
    text: "other",
  });

  const result = await up(engine);

  expect(result).toEqual({ result: TOLD_UNPUBLISHED });
});

test("Given a session inside sbx that runs the server, when /utsushi:up calls the tool start again after the designer published the port, then the mod asks the host's port again and gives no command", async () => {
  const engine = await started();
  engine.answer("env.get", "env.get, SANDBOX_NAME inside sbx");
  engine.answer("http.fetch /utsushi", "http.fetch, the host's port, not published");
  await up(engine);
  engine.answer("http.fetch /utsushi", "http.fetch, the host's port, published");

  const result = await engine.raise("tool.run mcp__utsushi__start", eventOf("tool.run, start"));

  expect(result).toEqual({ result: TOLD_PUBLISHED });
  expect(engine.argsOf("process.spawn")).toHaveLength(1);
});

test("Given SANDBOX_NAME set to a value that names no sandbox, when /utsushi:up calls the tool start, then the mod refuses, naming the value and what it takes, and starts no server", async () => {
  const engine = await started();
  engine.answer("env.get", "env.get, SANDBOX_NAME of no name");

  const result = await engine.raise("tool.run mcp__utsushi__start", eventOf("tool.run, start"));

  expect(result).toEqual({
    deny: 'utsushi: SANDBOX_NAME must be the name of the Docker Sandbox (sbx) that this session runs in, of letters, digits, "_", ".", and "-", or unset outside one, not "my sandbox"',
  });
  expect(engine.argsOf("process.run")).toEqual([]);
  expect(engine.argsOf("process.spawn")).toEqual([]);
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

test("Given the server running, when the server holds a message of the designer, then the mod asks a fork of the session what it does for the message, and posts the fork's words as Claude Code's first word on it", async () => {
  const engine = await started();
  await up(engine);
  engine.always("prompt.submit", "prompt.submit, taken");
  engine.answer("model.fork", "model.fork, answered");
  engine.always("http.fetch /interims", "http.fetch, a post to the server");

  await pull(engine, "http.fetch, the messages, one");

  expect(engine.argsOf("model.fork")).toEqual([
    [{ prompt: expect.stringContaining("> What is 2 + 3? Answer with the number alone.") }],
  ]);
  expect(postedTo(engine, "/interims")).toEqual([
    {
      id: "702abb15-c1e3-457d-be88-c773a1e0ecc7",
      interim: resultOf("model.fork, answered").text,
    },
  ]);
});

test("Given a session with nothing to fork, when the server holds a message of the designer, then the mod posts no first word", async () => {
  const engine = await started();
  await up(engine);
  engine.always("prompt.submit", "prompt.submit, taken");

  await pull(engine, "http.fetch, the messages, one");

  expect(postedTo(engine, "/interims")).toEqual([]);
});

test("Given a fork that Claude Code refuses, when the server holds a message of the designer, then the mod tells the designer in Claude Code what it said, and still submits the message", async () => {
  const engine = await started();
  await up(engine);
  engine.always("prompt.submit", "prompt.submit, taken");
  engine.answer("model.fork", "model.fork, refused");

  await pull(engine, "http.fetch, the messages, one");

  expect(engine.argsOf("ui.toast")).toEqual([
    [
      "utsushi: Claude Code's first word to the Figma plugin failed: HooksError: utsushi: model.fork: takes { prompt, effort? } (a non-empty prompt) (host check)",
    ],
  ]);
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

test("Given the server running, when Claude Code reads the layers selected in a file, then the mod asks the server a read of the file with no layers over the session's socket, waiting up to 100 seconds, and gives the read whole with the path of its file", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("http.fetch /reads", "http.fetch, a read");

  const result = await engine.raise(
    "tool.run mcp__utsushi__read",
    eventOf("tool.run, read, the layers selected"),
  );

  const { path, read } = JSON.parse(resultOf("http.fetch, a read").text);
  expect(engine.argsOf("http.fetch").filter(([url]) => url === "http://utsushi/reads")).toEqual([
    [
      "http://utsushi/reads",
      {
        method: "POST",
        body: JSON.stringify({ file: "Landing page", layers: [] }),
        socketPath: "/home/user/.claude/plugins/data/utsushi-inline/5bc4503f.sock",
        timeoutMs: 100_000,
      },
    ],
  ]);
  expect(result).toEqual({
    result: `The design read, kept at ${path}:\n${JSON.stringify(read)}`,
  });
  expect(path).toBe("/work/project/.utsushi/reads/196f15f0-2b3f-4b8e-b2f3-087071fac5a5/read.json");
});

test("Given the server running, when Claude Code reads a layer whose read is too large for one tool result, then the mod gives the path of its file and its size in place of the read", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("http.fetch /reads", "http.fetch, a read too large for one tool result");

  const result = await engine.raise(
    "tool.run mcp__utsushi__read",
    eventOf("tool.run, read, a layer of a large read"),
  );

  expect(postedTo(engine, "/reads")).toEqual([{ file: "Large file", layers: ["1:1"] }]);
  expect(result).toEqual({
    result:
      "The design read is too large for one tool result. Read it from /work/project/.utsushi/reads/70911e85-726e-444c-8b3c-b710f71f3cd1/read.json, a JSON file of 109826 characters.",
  });
});

// The recorded read, with a field of its own that pads its JSON to `characters` characters.
function readOf(characters: number): { path: string; read: Record<string, unknown> } {
  const { path, read } = JSON.parse(resultOf("http.fetch, a read").text);
  const padded = { ...read, pad: "" };
  padded.pad = "x".repeat(characters - JSON.stringify(padded).length);
  return { path, read: padded };
}

test("Given the server running, when Claude Code reads layers whose read is 50,000 characters, the most that one tool result takes, then the mod gives the read whole with the path of its file", async () => {
  const engine = await started();
  await up(engine);
  const { path, read } = readOf(50_000);
  engine.answerWith("http.fetch /reads", "http.fetch, a read", {
    text: JSON.stringify({ path, read }),
  });

  const result = await engine.raise(
    "tool.run mcp__utsushi__read",
    eventOf("tool.run, read, the layers selected"),
  );

  expect(JSON.stringify(read)).toHaveLength(50_000);
  expect(result).toEqual({
    result: `The design read, kept at ${path}:\n${JSON.stringify(read)}`,
  });
});

test("Given the server running, when Claude Code reads layers whose read is 50,001 characters, one past what one tool result takes, then the mod gives the path of its file and its size in place of the read", async () => {
  const engine = await started();
  await up(engine);
  const { path, read } = readOf(50_001);
  engine.answerWith("http.fetch /reads", "http.fetch, a read", {
    text: JSON.stringify({ path, read }),
  });

  const result = await engine.raise(
    "tool.run mcp__utsushi__read",
    eventOf("tool.run, read, the layers selected"),
  );

  expect(result).toEqual({
    result: `The design read is too large for one tool result. Read it from ${path}, a JSON file of 50001 characters.`,
  });
});

test("Given the server running, when Claude Code reads a layer of a file where no plugin is open, then the mod refuses with the server's words", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("http.fetch /reads", "http.fetch, a read of a file where no plugin is open");

  const result = await engine.raise(
    "tool.run mcp__utsushi__read",
    eventOf("tool.run, read, a file where no plugin is open"),
  );

  expect(result).toEqual({
    deny: 'utsushi: no Utsushi plugin is open in the Figma file "Closed file"; ask the designer to open the plugin in that file',
  });
});

test("Given the server's socket gone, when Claude Code reads a layer, then the mod refuses, naming what Claude Code said", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("http.fetch /reads", "http.fetch, a read over a socket that isn't there");

  const result = await engine.raise(
    "tool.run mcp__utsushi__read",
    eventOf("tool.run, read, a layer, after the socket is gone"),
  );

  expect(result).toEqual({
    deny: "utsushi: the read didn't reach Utsushi's server: utsushi: $.http.fetch(http://utsushi/reads) over /home/user/.claude/plugins/data/utsushi-inline/0fcffe56.sock failed: ENOENT: ENOENT: Was there a typo in the url or port?",
  });
});

test("Given a session that runs no server, when Claude Code reads a layer, then the mod refuses, asking the designer to run /utsushi:up and open the plugin, and asks nothing", async () => {
  const engine = await started();

  const result = await engine.raise(
    "tool.run mcp__utsushi__read",
    eventOf("tool.run, read, the layers selected"),
  );

  expect(result).toEqual({
    deny: "utsushi: Utsushi's server doesn't run in this session; ask the designer to run /utsushi:up and open the plugin in Figma",
  });
  expect(engine.argsOf("http.fetch")).toEqual([]);
});

// The engine's type of a tool's input holds any field, so the mod checks the input's form itself.
test.each([
  ["no file", { file: undefined }],
  ["layers that aren't a list", { layers: "1:1" }],
  ["a layer that isn't an id", { layers: [1] }],
])(
  "Given the server running, when the tool read is called with %s, then the mod refuses, naming what the read takes, and asks nothing",
  async (_, more) => {
    const engine = await started();
    await up(engine);

    const result = await engine.raise(
      "tool.run mcp__utsushi__read",
      eventOf("tool.run, read, the layers selected", more),
    );

    expect(result).toEqual({
      deny: 'utsushi: the read takes "file", the name of the Figma file, and "layers", a list of the ids of its layers, or none',
    });
    expect(postedTo(engine, "/reads")).toEqual([]);
  },
);
