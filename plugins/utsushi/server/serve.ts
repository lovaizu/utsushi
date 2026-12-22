// Which answer each request gets: on the address at which the plugin reaches the server, and on the
// Unix socket that the mod reaches it on.
import { chmodSync, rmSync } from "node:fs";
import { join, normalize, sep } from "node:path";
import {
  ANSWERS_PATH,
  answerOf,
  captureAnswerOf,
  COMMANDS_PATH,
  CONDITIONS_PATH,
  commandOf,
  draftOf,
  EVENTS_PATH,
  FILE_HEADER,
  MESSAGES_PATH,
  readAskOf,
  interimOf,
  replyOf,
  stepAskOf,
  TALK_PATH,
  WrongMessage,
  type Answers,
  type Judgment,
  type ReadAsk,
  type SessionNews,
  type StepAsk,
} from "../protocol";
import { conditionsOf } from "./conditions";
import { Conversation } from "./conversation";
import { definitionsOf } from "./definitions";
import { readOf } from "./design";
import { capturedOf } from "./design/capture";
import { refusalOf } from "./guard";
import { keysOf } from "./keys";
import { Altering, Order, OutOfOrder, Unnamed, WrongChange } from "./organize";
import { Plugins, Unanswered } from "./plugins";
import { PROBE_PATH, proofOf } from "./probe";
import { readLayers, Unreadable } from "./read";
import type { Settings } from "./settings";
import { takeStep, Unstepped } from "./step";
import { Unkept } from "./work";

/** The plugin UI's page as built, where figma/build.ts writes it. */
export const PAGE = join(import.meta.dir, "..", "figma", "page");

// What a request that names no path and method of the server gets, on either side.
function noSuchRequest(): Response {
  return new Response("utsushi: no such request", { status: 404 });
}

async function answerMessage<T>(
  request: Request,
  read: (text: string) => T,
  answer: (value: T) => Response | Promise<Response>,
): Promise<Response> {
  let value: T;
  try {
    value = read(await request.text());
  } catch (error) {
    /* istanbul ignore if -- the protocol's readers throw WrongMessage alone */
    if (!(error instanceof WrongMessage)) throw error;
    return new Response(`utsushi: ${error.message}`, { status: 400 });
  }
  return answer(value);
}

// The path in the system that the request's path names, or undefined where it doesn't decode.
function pathOf(pathname: string): string | undefined {
  try {
    return normalize(join(PAGE, decodeURIComponent(pathname === "/" ? "/index.html" : pathname)));
  } catch (error) {
    /* istanbul ignore if -- decodeURIComponent() throws URIError alone */
    if (!(error instanceof URIError)) throw error;
    return undefined;
  }
}

// A file of the plugin UI's page, index.html for the page's own address, or 404 for a path that
// names no file of it or doesn't decode.
async function file(pathname: string): Promise<Response> {
  const path = pathOf(pathname);
  const found = path?.startsWith(PAGE + sep) ? Bun.file(path) : undefined;
  if (found === undefined || !(await found.exists())) {
    return new Response("utsushi: no such file", { status: 404 });
  }
  return new Response(found);
}

// The stream of events of the plugin UI that `request` connects, with the keys of the keybindings
// file at `keybindings`, or 400 where it names no file.
function follow(
  request: Request,
  keybindings: string,
  conversation: Conversation,
  plugins: Plugins,
): Response {
  const file = request.headers.get(FILE_HEADER);
  if (file === null) {
    return new Response(
      `utsushi: the plugin must name the file it's open in, in the header ${FILE_HEADER}, as encodeURIComponent() writes it`,
      { status: 400 },
    );
  }
  const events = conversation.stream(request.signal, keysOf(keybindings));
  return new Response(plugins.follow(decodeURIComponent(file), request.signal, events), {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store" },
  });
}

// Gives 204, once `done` did what the request asked.
function noContent(done: () => void): Response {
  done();
  return new Response(null, { status: 204 });
}

// What the designer sees of the frames that the plugin main's answer `answer` captured, or
// 422 naming why the frames can't be judged and what the designer does next.
function judge(answer: Answers["capture"]): Response {
  const captured = capturedOf(answer);
  if ("missing" in captured) {
    return new Response(
      `utsushi: the Figma file holds no layer of the ids ${captured.missing.join(", ")} any longer; select the frame again`,
      { status: 422 },
    );
  }
  if ("failed" in captured) {
    return new Response(
      `utsushi: Figma failed to capture the frame, saying: ${captured.failed}; mend its layers in Figma, and select it again`,
      { status: 422 },
    );
  }
  const { read } = readOf(captured);
  return Response.json({
    layers: conditionsOf(read),
    definitions: definitionsOf(captured, read),
  } satisfies Judgment);
}

function servePlugin(
  settings: Settings,
  port: number,
  conversation: Conversation,
  plugins: Plugins,
): number {
  const server = Bun.serve({
    hostname: settings.address,
    port,
    async fetch(request) {
      const { pathname } = new URL(request.url);
      // The mod's check through the host of sbx names the host's name, not the plugin's.
      if (pathname === PROBE_PATH) return new Response(await proofOf(settings.key));
      const refusal = refusalOf(request, settings.key);
      if (refusal !== undefined) return refusal;
      if (pathname === EVENTS_PATH && request.method === "GET") {
        // The stream stays open for as long as the plugin UI follows it.
        server.timeout(request, 0);
        return follow(request, settings.keybindings, conversation, plugins);
      }
      if (pathname === ANSWERS_PATH && request.method === "POST") {
        return answerMessage(request, answerOf, ({ id, answer }) =>
          plugins.answer(id, answer)
            ? new Response(null, { status: 204 })
            : new Response(`utsushi: no ask waits on an answer under the id ${id}`, {
                status: 404,
              }),
        );
      }
      if (pathname === MESSAGES_PATH && request.method === "POST") {
        return answerMessage(request, draftOf, (draft) =>
          Response.json({ id: conversation.post(draft).id }, { status: 202 }),
        );
      }
      if (pathname === COMMANDS_PATH && request.method === "POST") {
        return answerMessage(request, commandOf, (command) => {
          conversation.command(command);
          return new Response(null, { status: 202 });
        });
      }
      if (pathname === CONDITIONS_PATH && request.method === "POST") {
        return answerMessage(request, captureAnswerOf, judge);
      }
      if (pathname === TALK_PATH && request.method === "DELETE") {
        return noContent(() => conversation.empty());
      }
      if (pathname.startsWith("/api/") || request.method !== "GET") {
        return noSuchRequest();
      }
      return file(pathname);
    },
  });
  // Bun types the port as undefined for a server on a Unix socket, which this one isn't.
  return server.port as number;
}

// The errors that refuse a read: the file can't give it, the plugin can't be asked, or the work
// folder can't keep it.
const REFUSALS = [Unreadable, Unanswered, Unkept];

async function read(settings: Settings, plugins: Plugins, ask: ReadAsk): Promise<Response> {
  try {
    return Response.json(await readLayers(plugins, settings.project, ask));
  } catch (error) {
    /* istanbul ignore if -- readLayers() refuses with REFUSALS's errors alone; any other is a fault of the code */
    if (!REFUSALS.some((refusal) => error instanceof refusal)) throw error;
    return new Response(`utsushi: ${(error as Error).message}`, { status: 422 });
  }
}

// The errors that refuse a step, each named with what Claude Code does next.
const STEP_REFUSALS = [OutOfOrder, Unnamed, Altering, Unstepped, Unanswered];

async function step(plugins: Plugins, order: Order, ask: StepAsk): Promise<Response> {
  try {
    return new Response(await takeStep(plugins, order, ask));
  } catch (error) {
    if (error instanceof WrongChange) {
      return new Response(`utsushi: ${error.message}`, { status: 400 });
    }
    /* istanbul ignore if -- takeStep() refuses with STEP_REFUSALS's errors and WrongChange alone; any other is a fault of the code */
    if (!STEP_REFUSALS.some((refusal) => error instanceof refusal)) throw error;
    return new Response(`utsushi: ${(error as Error).message}`, { status: 422 });
  }
}

function serveMod(settings: Settings, conversation: Conversation, plugins: Plugins): void {
  // The order of the steps runs within the turn of each request of the designer.
  const order = new Order();
  // The answer to each request of the mod, by its method and path.
  const routes: Record<string, (request: Request) => Response | Promise<Response>> = {
    "POST /reads": (request) =>
      answerMessage(request, readAskOf, (ask) => read(settings, plugins, ask)),
    "POST /steps": (request) =>
      answerMessage(request, stepAskOf, (ask) => step(plugins, order, ask)),
    "GET /messages": () => Response.json(conversation.take()),
    "GET /commands": () => Response.json(conversation.takeCommands()),
    "POST /turns": () => noContent(() => order.startTurn()),
    "POST /clears": () => noContent(() => conversation.empty()),
    "POST /session": async (request) => {
      const news = (await request.json()) as SessionNews;
      return noContent(() => conversation.news(news));
    },
    "POST /interims": (request) =>
      answerMessage(request, interimOf, (interim) =>
        noContent(() => conversation.interim(interim)),
      ),
    "POST /replies": (request) =>
      answerMessage(request, replyOf, (reply) => noContent(() => conversation.reply(reply))),
  };
  rmSync(settings.socket, { force: true });
  Bun.serve({
    unix: settings.socket,
    fetch(request) {
      const route = routes[`${request.method} ${new URL(request.url).pathname}`];
      return route === undefined ? noSuchRequest() : route(request);
    },
  });
  // Only the designer's user reaches the side that puts words into the session.
  chmodSync(settings.socket, 0o600);
}

/**
 * Serves the plugin on the address of `settings` at `port`, 0 taking a free one, and the mod on the
 * Unix socket of `settings`, in place of any file there, which only the designer's user may open;
 * gives the port that the plugin's side listens on. Each ask of the server to the plugin waits
 * `askMs` milliseconds on its answer, as Plugins's ASK_MS where it's left out.
 *
 * The plugin's side answers probe.ts's proofOf() of the key at PROBE_PATH, and refuses every other
 * request as guard.ts's refusalOf says. It gives the plugin UI's page from PAGE with no key; at GET
 * /api/events, the stream of the conversation's events and of the asks to the plugin in the file
 * that the header X-Utsushi-File names, or 400 where it names none; at POST /api/messages, takes a
 * draft of the protocol's form, giving 202 with `{ "id": <the message's id> }`, or 400 naming what
 * it takes; and, at POST /api/answers, takes the plugin's answer to an ask, giving 204, 404 where no
 * ask waits under its id, or 400 naming what it takes; and, at POST /api/commands, takes a command
 * of the designer of the protocol's form, giving 202, which runs where none does, or 400 naming
 * what it takes; at POST /api/conditions, takes the plugin main's answer to an ask `capture`,
 * giving, as JSON of protocol's Judgment, the condition of each layer of the frames captured, as
 * conditions.ts's conditionsOf() gives it, and what the file defines, as definitions.ts's
 * definitionsOf() gives it, 422 naming why where the plugin main captured nothing, or 400 naming what it
 * takes; and, at DELETE /api/talk, empties the talk, giving 204. Any other path under
 * /api/ or method gets 404, as does a path that names no file of the page or doesn't decode.
 *
 * The mod's side gives, at GET /messages, the messages held as JSON, and at GET /commands, the
 * commands held, holding none after either; takes, at POST /turns, the start of a turn of the
 * designer's request, which starts the order of steps anew, giving 204; at POST /clears, that
 * Claude Code's conversation was cleared, which empties the talk, giving 204; at POST /session,
 * what the mod tells of the session, as SessionNews, giving 204; takes,
 * at POST /interims, what Claude Code said at once of a message, and at POST /replies, a reply,
 * each of the protocol's form, giving 204, or 400 naming what it takes; at POST /reads, reads
 * the layers of a read of the protocol's form as read.ts's readLayers() does, giving `{ "path":
 * <read.json's path>, "read": <the design read> }` as JSON; 422 where readLayers() refuses, naming
 * why and what to do; or 400 naming what a read takes; and, at POST /steps, takes a step of the
 * protocol's form as step.ts's takeStep() does, giving what the session hears of it as text; 422
 * where takeStep() refuses, naming why and what to do; or 400 naming what a step or its change
 * takes. Any other request gets 404.
 *
 * Throws Bun's error, whose code is EADDRINUSE, where another program holds `port`, before it
 * serves the mod.
 */
export function serve(settings: Settings, port: number, askMs?: number): number {
  const conversation = new Conversation();
  const plugins = new Plugins(askMs);
  const served = servePlugin(settings, port, conversation, plugins);
  serveMod(settings, conversation, plugins);
  return served;
}
