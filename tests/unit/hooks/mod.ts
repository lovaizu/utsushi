// Utsushi's mod as the tests of its hooks drive it, on the double of Claude Code's engine: a session
// started, /utsushi:up run, the designer's messages pulled, and what the mod posted to the server.
import { register } from "../../../plugins/utsushi/hooks/register";
import {
  engineFor,
  eventOf,
  settle,
  type CallName,
  type Engine,
} from "../../contract/claude-code/engine";

/** What the mod posted to the server's `path`, each body read from its JSON, in order. */
export function postedTo(engine: Engine, path: string): unknown[] {
  return engine
    .argsOf("http.fetch")
    .filter(([url]) => url === `http://utsushi${path}`)
    .map(([, init]) => JSON.parse((init as { body: string }).body));
}

/**
 * Gives the engine with the mod, as a session has started outside a Docker Sandbox (sbx), each
 * reply, each start of a turn, each clear of the conversation, and each news of the session
 * reaching the server, with no command of the designer held,
 * and with no turn yet that a fork of the session may share or that filled the context.
 */
export async function started(): Promise<Engine> {
  const engine = engineFor(register);
  engine.answer("tool.register", "tool.register", "tool.register, read");
  engine.answerWith("tool.register", "tool.register, read", { tool: "mcp__utsushi__organize" });
  engine.always("env.get", "env.get, SANDBOX_NAME unset");
  engine.always("http.fetch /replies", "http.fetch, a post to the server");
  engine.always("model.fork", "model.fork, nothing to fork");
  engine.always("http.fetch /session", "http.fetch, a post to the server");
  engine.always("http.fetch /turns", "http.fetch, a post to the server");
  engine.always("http.fetch /clears", "http.fetch, a post to the server");
  engine.always("http.fetch /commands", "http.fetch, the commands, none");
  engine.always("session.usage", "session.usage, before any turn");
  await engine.raise("session.start", eventOf("session.start"));
  return engine;
}

/**
 * Has /utsushi:up ready the data folder and start the server, with `spawned` as its process, and
 * gives what the tool gave.
 */
export async function up(
  engine: Engine,
  spawned: CallName = "process.spawn, the server ready, then stopped",
): Promise<unknown> {
  engine.answer("process.hookEnv", "process.hookEnv");
  engine.answer("process.run scripts/prepare.ts", "process.run, scripts/prepare.ts");
  engine.answer("process.spawn", spawned);
  const result = await engine.raise("tool.run mcp__utsushi__start", eventOf("tool.run, start"));
  await settle();
  return result;
}

/** Has the mod pull the designer's messages once, which the server answers with the record `pulled`. */
export async function pull(engine: Engine, pulled: CallName): Promise<void> {
  engine.answer("http.fetch /messages", pulled);
  engine.tick();
  await settle();
}
