// Utsushi in the Claude Code session: the tool that /utsushi:up calls, which readies Utsushi's data
// folder, starts the server on the address that fits whether the session runs inside a Docker
// Sandbox (sbx), and gives what /utsushi:up tells the designer; the tool with which
// Claude Code reads layers of a Figma file, and how much of the read one tool result takes; the
// tool with which it takes a step of organizing a file; the
// order in which the designer's messages reach the session, one turn at a time; what Claude Code
// says at once of each; which reply goes back to each; how much of the context the session uses;
// the designer's commands to compact or clear the conversation; and that the conversation was
// cleared, which empties the talk in the plugin. The server runs as a process that the session spawned, which Claude Code ends
// as the session's process ends, before the session's end reaches the mod, as the record in
// tests/contract/claude-code/ shows.
import type {
  EngineInterface,
  HttpResponse,
  Register,
  Timer,
  TurnCompleteInput,
} from "claude-code";
import {
  PORT,
  STEPS,
  TEXT_FIELDS,
  type Command,
  type Message,
  type SessionNews,
} from "../protocol";
import { PROBE_PATH, proofOf } from "../server/probe";
import { interimAsk, interimText } from "./interim";
import { idOfPrompt, promptOf } from "./prompt";

// How often the mod asks the server for the designer's messages.
const PULL_MS = 250;
// The host that the mod's requests name; the Unix socket, not the name, reaches the server.
const SOCKET_URL = "http://utsushi";
// A name of a sandbox that the command of sbx in the tool start's result holds as one word of the
// host's shell, as spot's mod takes it.
const SANDBOX_NAME = /^[A-Za-z0-9][A-Za-z0-9_.-]*$/;
// The address at which a sandbox of sbx reaches the host's ports, the published ones among them.
const HOST_URL = "http://host.docker.internal";
// What the server prints once it listens.
const READY = /^ready$/m;
// The input schema of the tool start, which takes no input.
const NO_INPUT = { type: "object", properties: {}, additionalProperties: false };
// The input schema of the tool read: the file, by its name, and the ids of its layers.
const READ_INPUT = {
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
};
// The input schema of the tool organize: the file, by its name, the step's kind, and its changes,
// each of the forms of protocol's Change that a step takes from Claude Code.
const ORGANIZE_INPUT = {
  type: "object",
  properties: {
    file: {
      type: "string",
      description: "The name of the Figma file, as the designer's message names it.",
    },
    step: {
      type: "string",
      enum: [...STEPS],
      description:
        "The kind of the step. Within a turn, the steps go variables, then styles, then components.",
    },
    changes: {
      type: "array",
      description:
        "The step's changes, in the order to make them: a variables step takes collection, variable, and bind; a styles step takes text-style, effect-style, and apply; a components step takes component, variants, and instance. Each change that makes something names it by a ref of your own, which a later change of the step names in place of an id. A change names a variable, a collection, or a style that the file holds by its name as the design read gives it, or by its id, and a component of the file by its id.",
      items: {
        oneOf: [
          {
            type: "object",
            description: "Makes a collection of variables, with one Figma mode.",
            properties: {
              change: { const: "collection" },
              ref: { type: "string" },
              name: { type: "string" },
            },
            required: ["change", "ref", "name"],
            additionalProperties: false,
          },
          {
            type: "object",
            description:
              "Makes a variable in a collection, holding its value in each Figma mode of the collection, or standing for another variable by { alias: <its ref, or its name or id in the file> }, and offered for its scopes.",
            properties: {
              change: { const: "variable" },
              ref: { type: "string" },
              collection: { type: "string" },
              name: { type: "string" },
              type: { enum: ["COLOR", "FLOAT", "STRING"] },
              value: {},
              scopes: { type: "array", items: { type: "string" } },
            },
            required: ["change", "ref", "collection", "name", "type", "value", "scopes"],
            additionalProperties: false,
          },
          {
            type: "object",
            description:
              "Ties a variable of the same value to a field of a layer: a paint's color, as fills/<index> or strokes/<index>, or a number, by Figma's name of the field, such as itemSpacing.",
            properties: {
              change: { const: "bind" },
              layer: { type: "string" },
              field: { type: "string" },
              variable: { type: "string" },
            },
            required: ["change", "layer", "field", "variable"],
            additionalProperties: false,
          },
          {
            type: "object",
            description:
              "Makes a text style of the text values of a text layer whose characters share them, and ties each field of variables, such as fontSize, to a variable of the value that the text holds there, each length in pixels.",
            properties: {
              change: { const: "text-style" },
              ref: { type: "string" },
              name: { type: "string" },
              layer: { type: "string" },
              variables: {
                type: "object",
                properties: Object.fromEntries(
                  TEXT_FIELDS.map((field) => [field, { type: "string" }]),
                ),
                additionalProperties: false,
              },
            },
            required: ["change", "ref", "name", "layer"],
            additionalProperties: false,
          },
          {
            type: "object",
            description:
              "Makes an effect style of the effects of a layer whose effects are all shadows.",
            properties: {
              change: { const: "effect-style" },
              ref: { type: "string" },
              name: { type: "string" },
              layer: { type: "string" },
            },
            required: ["change", "ref", "name", "layer"],
            additionalProperties: false,
          },
          {
            type: "object",
            description:
              "Gives a layer a text style or an effect style of the same values: a text style only to a text.",
            properties: {
              change: { const: "apply" },
              layer: { type: "string" },
              style: { type: "string" },
            },
            required: ["change", "layer", "style"],
            additionalProperties: false,
          },
          {
            type: "object",
            description:
              "Makes a component of a copy of a frame, beside the page's frames, so that the frame stays as drawn. Name a component that goes into a component set by its variant, such as State=Hover.",
            properties: {
              change: { const: "component" },
              ref: { type: "string" },
              name: { type: "string" },
              layer: { type: "string" },
            },
            required: ["change", "ref", "name", "layer"],
            additionalProperties: false,
          },
          {
            type: "object",
            description:
              "Puts components that the step makes into one component set, each component's name giving its variant with the same properties, such as State=Default and State=Hover.",
            properties: {
              change: { const: "variants" },
              ref: { type: "string" },
              name: { type: "string" },
              components: { type: "array", items: { type: "string" } },
            },
            required: ["change", "ref", "name", "components"],
            additionalProperties: false,
          },
          {
            type: "object",
            description:
              "Puts a use of a component in the place of a layer inside a frame whose values the component gives, keeping the layer's name, its place and size, and the characters of its texts; the layer is removed once the step is kept.",
            properties: {
              change: { const: "instance" },
              ref: { type: "string" },
              layer: { type: "string" },
              component: { type: "string" },
            },
            required: ["change", "ref", "layer", "component"],
            additionalProperties: false,
          },
        ],
      },
    },
  },
  required: ["file", "step", "changes"],
  additionalProperties: false,
};
// The longest text of a read that the tool gives whole: the room that Claude Code's mod engine gives
// a tool result's text beside an image, as its types say; a longer read goes by the path of its file.
const READ_CHARACTERS = 50_000;
// How long the mod waits on a read: the three asks that a read makes of the plugin, each of which
// the server waits on for 30 seconds, server/plugins.ts's ASK_MS, and the time to read and keep the
// answers.
const READ_MS = 100_000;
// How long the mod waits on a step: the five asks that a step makes of the plugin at most, each of
// which the server waits on for 30 seconds, server/plugins.ts's ASK_MS, and the time to judge them.
const STEP_MS = 180_000;

/**
 * The server that this session runs: the key and the path of the manifest in Utsushi's data folder
 * that /utsushi:up tells the designer of, the sbx sandbox that the session runs in, or undefined
 * outside sbx, the mod's socket, and the pull of the designer's messages.
 */
type Running = {
  key: string;
  manifest: string;
  sandbox: string | undefined;
  socket: string;
  pull: Timer;
};

/**
 * The server that this session runs, where /utsushi:up started one; whether a pull is under way;
 * the designer's messages waiting to go to the session; the id of the one in the session whose turn
 * hasn't ended; the id of the message that each turn under way started, by the turn's id; and
 * whether a turn of the main conversation runs.
 */
type State = {
  running?: Running;
  isPulling: boolean;
  isBusy: boolean;
  waiting: Message[];
  inSession?: string;
  turns: Map<string, string>;
};

/**
 * Starts the server, resolving once it prints `ready`, and rejecting with what it wrote on its
 * standard error, which names Utsushi, where it stops before that. `stopped` runs once the server
 * stops after it was ready.
 */
function spawnServer(
  $: EngineInterface,
  env: Record<string, string>,
  stopped: () => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    let isReady = false;
    let printed = "";
    let said = "";
    // Bun started the script before it, so the spawn of the server starts.
    void (async () => {
      const server = $.process.spawn({ argv: ["bun", `${$.plugin.root}/server/index.ts`], env });
      for await (const { stream, text } of server) {
        if (stream === "stderr") said += text;
        else printed += text;
        if (!isReady && READY.test(printed)) {
          isReady = true;
          resolve();
        }
      }
      if (isReady) stopped();
      else reject(new Error(said.trim()));
    })();
  });
}

/** Posts `body` to the server's `path`, where the server runs. */
async function postToServer(
  $: EngineInterface,
  state: State,
  path: string,
  body: object,
): Promise<void> {
  if (state.running === undefined) return;
  await $.http.fetch(`${SOCKET_URL}${path}`, {
    method: "POST",
    body: JSON.stringify(body),
    socketPath: state.running.socket,
  });
}

/** Posts the reply to the message `id` to the server. */
function postReply($: EngineInterface, state: State, id: string, reply: string): Promise<void> {
  return postToServer($, state, "/replies", { id, reply });
}

/**
 * Asks a tool-less fork of the session's own conversation what it does for the message, and posts
 * its words to the server as what Claude Code said at once of the message, so that the designer
 * hears from it before the message's turn ends. Posts nothing where the fork gives no text or
 * fails, as the reply comes all the same.
 */
async function postInterim($: EngineInterface, state: State, message: Message): Promise<void> {
  // No effort named, as a level other than the session's may write the whole conversation to the
  // cache again; the ask asks for haste in its place.
  const forked = await $.model.fork({ prompt: interimAsk(message) }).catch(() => undefined);
  const interim = forked === undefined ? undefined : interimText(forked);
  if (interim === undefined) return;
  await postToServer($, state, "/interims", { id: message.id, interim });
}

/**
 * Submits the first message that waits, where none is in the session, so that each has a turn of its
 * own, as Claude Code may take prompts queued together in one turn. The next goes once that turn
 * ends, or, where Claude Code dropped the prompt, at the next pull, the drop going back as the
 * message's reply.
 */
async function submitNext($: EngineInterface, state: State): Promise<void> {
  if (state.inSession !== undefined) return;
  const next = state.waiting.shift();
  if (next === undefined) return;
  // The turn may start before the submission resolves.
  state.inSession = next.id;
  const submitted = await $.prompt.submit({ text: promptOf(next) });
  if (submitted.drop === undefined) return;
  state.inSession = undefined;
  await postReply(
    $,
    state,
    next.id,
    `utsushi: Claude Code didn't take the message: ${submitted.drop}`,
  );
}

/**
 * Posts to the server how much of the context the session uses, as Claude Code counts it, whether
 * a turn of the main conversation runs, and the command that ended, with why it failed, where one
 * did.
 */
async function postSession(
  $: EngineInterface,
  state: State,
  ended?: Pick<SessionNews, "ended" | "failed">,
): Promise<void> {
  const { tokens, window, percent } = (await $.session.usage()).context;
  const news: SessionNews = {
    ...(tokens !== undefined && percent !== undefined && { context: { tokens, window, percent } }),
    isBusy: state.isBusy,
    ...ended,
  };
  await postToServer($, state, "/session", news);
}

/**
 * Runs the designer's command as its slash command, which Claude Code holds until the session is
 * idle, and posts the session once it ends, with why Claude Code refused it, where it did.
 */
async function runCommand($: EngineInterface, state: State, command: Command): Promise<void> {
  const failed = await $.command.run({ command }).then(
    () => undefined,
    (error: Error) => error.message,
  );
  await postSession($, state, { ended: command, ...(failed !== undefined && { failed }) });
}

async function pull($: EngineInterface, state: State, socket: string): Promise<void> {
  if (state.isPulling) return;
  state.isPulling = true;
  try {
    const taken = await $.http.fetch(`${SOCKET_URL}/messages`, { socketPath: socket });
    const messages = JSON.parse(taken.text) as Message[];
    for (const message of messages) void postInterim($, state, message);
    state.waiting.push(...messages);
    await submitNext($, state);
    const ordered = await $.http.fetch(`${SOCKET_URL}/commands`, { socketPath: socket });
    for (const command of JSON.parse(ordered.text) as Command[]) {
      void runCommand($, state, command);
    }
  } finally {
    state.isPulling = false;
  }
}

/**
 * Gives the sbx sandbox that the session runs in, by SANDBOX_NAME, which sbx sets in the session's
 * environment, or undefined where it's unset, outside sbx; or a refusal, naming the value and what
 * it takes, where it names no sandbox.
 */
async function sandboxOf(
  $: EngineInterface,
): Promise<{ sandbox: string | undefined } | { deny: string }> {
  const sandbox = await $.env.get("SANDBOX_NAME");
  if (sandbox === undefined || SANDBOX_NAME.test(sandbox)) return { sandbox };
  return {
    deny: `utsushi: SANDBOX_NAME must be the name of the Docker Sandbox (sbx) that this session runs in, of letters, digits, "_", ".", and "-", or unset outside one, not ${JSON.stringify(sandbox)}`,
  };
}

/**
 * Gives whether PORT of the host reaches this session's server: true only where the answer there
 * is the server's proof of `key`, and false where another server answers, or where nothing does, as
 * where the designer hasn't published the port.
 */
async function isPublished($: EngineInterface, key: string): Promise<boolean> {
  const answer = await $.http.fetch(`${HOST_URL}:${PORT}${PROBE_PATH}`);
  return answer.ok && answer.text === (await proofOf(key));
}

// The steps that open the plugin, for a manifest that `where` names.
function openStep(where: string): string {
  return `Open the Utsushi plugin in the Figma desktop app. The first time, import it from ${where}, by Plugins > Development > Import plugin from manifest. Where the plugin asks for the key, paste the key above; the plugin keeps it.`;
}

/**
 * What /utsushi:up tells the designer once the server runs: outside sbx, the key and the manifest
 * in Utsushi's data folder; inside sbx, the key, the plugin setup that puts the manifest in a folder
 * shared with the host, and, unless `isPortPublished`, the command that publishes the port.
 */
function toldOf(
  { key, manifest, sandbox }: Running,
  root: string,
  isPortPublished: boolean,
): string {
  if (sandbox === undefined) {
    return [
      "Utsushi's server runs for this session.",
      `Key: ${key}`,
      `Manifest: ${manifest}`,
      openStep("the manifest above"),
    ].join("\n");
  }
  const told = [
    `Utsushi's server runs for this session, inside the Docker Sandbox (sbx) ${sandbox}, whose folders the Figma desktop app on the host doesn't see.`,
    `Key: ${key}`,
    `Plugin setup: ${root}/scripts/setup.sh`,
  ];
  const port = isPortPublished
    ? [`Port ${PORT} of the host reaches the server.`]
    : [
        `The Figma desktop app reaches the server through port ${PORT} of the host, which isn't published yet. On the host, run:`,
        "",
        `sbx port publish ${sandbox} ${PORT}:${PORT}`,
        "",
      ];
  return [
    ...told,
    ...port,
    openStep("the manifest that the plugin setup puts in a folder shared with the host"),
  ].join("\n");
}

/**
 * Readies Utsushi's data folder, starts the server with the key, a socket of this session's, the
 * project's folder, where it keeps the work folder, and the address that fits where the session
 * runs, and gives what /utsushi:up tells the designer; or, where this session already runs the
 * server, gives the same again, inside sbx with the port checked again, as the designer publishes
 * it once an earlier answer said to. Gives a refusal, with what failed, where SANDBOX_NAME names no
 * sandbox, where the folder can't be readied, or where the server
 * doesn't start.
 */
async function runStart(
  $: EngineInterface,
  state: State,
): Promise<{ result: string } | { deny: string }> {
  const running = state.running ?? (await startServer($, state));
  if ("deny" in running) return running;
  const isPortPublished = running.sandbox !== undefined && (await isPublished($, running.key));
  return { result: toldOf(running, $.plugin.root, isPortPublished) };
}

/**
 * Starts the server for runStart(), and gives it, kept as `state.running`; or the refusal, as
 * runStart() says, where it can't.
 */
async function startServer($: EngineInterface, state: State): Promise<Running | { deny: string }> {
  const judged = await sandboxOf($);
  if ("deny" in judged) return judged;
  const hooked = await $.process.hookEnv();
  const data =
    hooked.CLAUDE_PLUGIN_DATA ??
    /* istanbul ignore next -- Claude Code names each plugin's data folder */ "";
  const prepared = await $.process.run(["bun", `${$.plugin.root}/scripts/prepare.ts`, data]);
  if (prepared.exitCode !== 0) return { deny: prepared.stderr.trim() };
  const { key, manifest } = JSON.parse(prepared.stdout) as { key: string; manifest: string };
  // The session's id in full would take the socket's path past the 103 bytes that a Unix socket's
  // path takes on macOS.
  const socket = `${data}/${hooked.CLAUDE_CODE_SESSION_ID?.slice(0, 8)}.sock`;
  try {
    const project =
      hooked.CLAUDE_PROJECT_DIR ??
      /* istanbul ignore next -- Claude Code names the project's folder */ "";
    await spawnServer(
      $,
      {
        UTSUSHI_KEY: key,
        UTSUSHI_SOCKET: socket,
        UTSUSHI_PROJECT: project,
        // Inside sbx, a port published to the host reaches every address of the sandbox but its
        // loopback. Also in server/settings.ts, which the mod can't import, as it runs without Node.
        UTSUSHI_ADDRESS: judged.sandbox === undefined ? "127.0.0.1" : "0.0.0.0",
      },
      () => {
        state.running?.pull.cancel();
        state.running = undefined;
      },
    );
  } catch (error) {
    return { deny: (error as Error).message };
  }
  const pulling = $.clock.every(PULL_MS, () => void pull($, state, socket));
  state.running = { key, manifest, sandbox: judged.sandbox, socket, pull: pulling };
  void postSession($, state);
  return state.running;
}

// What a tool that reaches the file gives where this session runs no server.
const NO_SERVER = {
  deny: "utsushi: Utsushi's server doesn't run in this session; ask the designer to run /utsushi:up and open the plugin in Figma",
};

/** What the tool read gives Claude Code of the server's answer to a read. */
function resultOfRead(text: string): string {
  const { path, read } = JSON.parse(text) as { path: string; read: unknown };
  const whole = JSON.stringify(read);
  return whole.length <= READ_CHARACTERS
    ? `The design read, kept at ${path}:\n${whole}`
    : `The design read is too large for one tool result. Read it from ${path}, a JSON file of ${whole.length} characters.`;
}

/**
 * Asks the server for a read of the layers of the ids `layers` in the file `file`, or of the layers
 * selected where `layers` is left out, and gives the read, as resultOfRead() gives it; or a refusal
 * that names what to do where this session runs no server,
 * where the server can't be reached, and, with the server's words, where it refuses the read.
 */
async function runRead(
  $: EngineInterface,
  state: State,
  input: { readonly [field: string]: unknown },
): Promise<{ result: string } | { deny: string }> {
  const { file, layers = [] } = input as { file: string; layers?: string[] };
  if (state.running === undefined) return NO_SERVER;
  let answered: HttpResponse;
  try {
    answered = await $.http.fetch(`${SOCKET_URL}/reads`, {
      method: "POST",
      body: JSON.stringify({ file, layers }),
      socketPath: state.running.socket,
      timeoutMs: READ_MS,
    });
  } catch (error) {
    return { deny: `utsushi: the read didn't reach Utsushi's server: ${(error as Error).message}` };
  }
  return answered.ok ? { result: resultOfRead(answered.text) } : { deny: answered.text };
}

/**
 * Asks the server to take a step of organizing the Figma file `file`, of the kind `step`, with the
 * changes `changes`, and gives what the server says of the step kept; or a refusal that names what
 * to do where this session runs no server, where the server can't be reached, and, with the
 * server's words, where it refuses the step or takes it back.
 */
async function runOrganize(
  $: EngineInterface,
  state: State,
  input: { readonly [field: string]: unknown },
): Promise<{ result: string } | { deny: string }> {
  const { file, step, changes } = input as { file: string; step: string; changes: unknown[] };
  if (state.running === undefined) return NO_SERVER;
  let answered: HttpResponse;
  try {
    answered = await $.http.fetch(`${SOCKET_URL}/steps`, {
      method: "POST",
      body: JSON.stringify({ file, step, changes }),
      socketPath: state.running.socket,
      timeoutMs: STEP_MS,
    });
  } catch (error) {
    return { deny: `utsushi: the step didn't reach Utsushi's server: ${(error as Error).message}` };
  }
  return answered.ok ? { result: answered.text } : { deny: answered.text };
}

/**
 * The reply that the turn `e` ends with: Claude Code's last text, or why the turn ended without
 * one, as where the designer interrupted it in Claude Code.
 */
function replyOfTurn(e: TurnCompleteInput): string {
  if (e.reason === "aborted")
    return "utsushi: the turn was interrupted in Claude Code before it replied.";
  return e.answer === "" ? `utsushi: the turn ended without a reply, by ${e.reason}.` : e.answer;
}

/**
 * Gives the session the tool mcp__utsushi__start, which /utsushi:up's skill calls, the tool
 * mcp__utsushi__read, with which Claude Code reads layers of a Figma file, and the tool
 * mcp__utsushi__organize, with which it takes a step of organizing a file, and serves each; once
 * the server runs, submits the designer's messages one at a time, each as a prompt that
 * prompt.ts writes, and posts to the server, under each message's id, what a fork of the session
 * says at once of it, as interim.ts asks, and the reply that ends the turn
 * that the message started, or the session's refusal of its prompt; posts how much of the context
 * the session uses and whether a turn runs, once the server starts and as each turn of the main
 * loop starts and ends; posts the start of each turn of the main loop, as the start of a request
 * of the designer; runs
 * each command of the designer, as its slash command; and posts each clear of the conversation.
 */
export const register: Register = (on) => {
  const state: State = { isPulling: false, isBusy: false, waiting: [], turns: new Map() };

  on("session.start", async ($, e, next) => {
    await $.tool.register({
      name: "start",
      description:
        "Starts Utsushi's server for /utsushi:up, or finds the one this session runs, and gives what /utsushi:up tells the designer, for /utsushi:up to say in the designer's language. Call it only as /utsushi:up says.",
      inputSchema: NO_INPUT,
    });
    await $.tool.register({
      name: "read",
      description:
        "Reads layers of a Figma file through the Utsushi plugin open in it, and gives their design read as JSON, or the path of its file where it's too large: Figma's values of each layer, under Figma's names and units, with the name that the file gives each value; the tokens that the values use, in every width and theme; the components that the layers use, with every variant; where each image that Figma drew lies; each value that couldn't be read; in lacks, each fact that the code needs and the file doesn't hold, which you ask the designer for; and, in collections, each collection of the file's variables with each variable in it, used or not, by its id and its name. Call it for the file and the layers that the designer's message names, or with no layers to read those selected now.",
      inputSchema: READ_INPUT,
    });
    await $.tool.register({
      name: "organize",
      description:
        "Takes one step of organizing a Figma file through the Utsushi plugin open in it, as the skill utsushi:organize leads: makes the step's changes as one step of Figma's undo, where each keeps every value that the file's look rests on, and keeps the step only where Figma's images of each frame it touches are the same before and after it, by every pixel, taking it back otherwise. Gives the frames compared and the id of each collection, variable, style, component, component set, and use of a component made, by its ref, or the refusal, naming why and what to do.",
      inputSchema: ORGANIZE_INPUT,
    });
    return next(e);
  });

  on("tool.run", { tool: "mcp__utsushi__start" }, ($) => runStart($, state));

  on("tool.run", { tool: "mcp__utsushi__read" }, ($, e) => runRead($, state, e));

  on("tool.run", { tool: "mcp__utsushi__organize" }, ($, e) => runOrganize($, state, e));

  // A turn of the main loop that a message started names the message's id in its prompt. Each turn
  // of the main loop is a request of the designer, from the plugin or typed in Claude Code, which
  // starts the order of the organizing steps anew before any step of it reaches the server; it keeps
  // the session busy until it ends, and fills the context.
  on("turn.start", async ($, e, next) => {
    if (e.agentId !== undefined) return next(e);
    await postToServer($, state, "/turns", {});
    state.isBusy = true;
    void postSession($, state);
    const id = idOfPrompt(e.text);
    if (id !== undefined && id === state.inSession) state.turns.set(e.turnId, id);
    return next(e);
  });

  // Claude Code starts its conversation anew on a /clear, whether the designer's command ran it or
  // it was typed in Claude Code, and the talk in the plugin then starts anew with it.
  on("classic.SessionStart", ($, e, next) => {
    if (e.source === "clear") void postToServer($, state, "/clears", {});
    return next(e);
  });

  // Only the turn of the message in the session is kept, so the next message goes once it ends.
  on("turn.complete", async ($, e, next) => {
    if (e.agentId === undefined) {
      state.isBusy = false;
      void postSession($, state);
    }
    const id = state.turns.get(e.turnId);
    if (id === undefined) return next(e);
    state.turns.delete(e.turnId);
    await postReply($, state, id, replyOfTurn(e));
    state.inSession = undefined;
    void submitNext($, state);
    return next(e);
  });
};
