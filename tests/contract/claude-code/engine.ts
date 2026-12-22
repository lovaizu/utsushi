// The double of Claude Code's engine that Utsushi's mod runs in: an `on` that takes the mod's hooks,
// which a test raises with the events that a real session raised, and a `$` whose every call gives
// what the real engine gave, each from a record of claude-code-2.1.337.json, which says how
// it was recorded, or with a field of the case's own where its Given names it. A call that the test
// gave no answer fails, naming the call, so that a body that calls the engine once too often shows
// it.
import type { EngineInterface, Register } from "claude-code";
import recorded from "./claude-code-2.1.337.json";

/** A call that the mod made on `$`, by its noun and verb, with what it was given. */
type Call = { call: string; args: unknown[] };

type Answer =
  | { result: unknown }
  | { error: { name: string; message: string } }
  | { chunks: unknown[] };

/** The name of a recorded call's answer. */
export type CallName = keyof typeof recorded.calls;
/** The name of a recorded event. */
export type EventName = keyof typeof recorded.events;

/**
 * Gives the event `name` as the real session raised it, with `more` in it, as where a case's Given
 * names a field of its own, such as a turn's answer.
 */
export function eventOf(name: EventName, more: Record<string, unknown> = {}): any {
  return { ...structuredClone(recorded.events[name]), ...more };
}

/** Gives the value of the recorded call `name`, as the caller of `$` gets it. */
export function resultOf(name: CallName): any {
  return structuredClone((recorded.calls[name] as { result: unknown }).result);
}

// The error that the engine rejects a call with, by the record: an Error named HooksError.
function errorOf(error: { name: string; message: string }): Error {
  return Object.assign(new Error(error.message), { name: error.name });
}

// Which answers a call takes, by its noun and verb and what tells its calls apart: the script that
// bun runs for process.run, and the path that http.fetch asks.
function routeOf(call: string, args: unknown[]): string {
  if (call === "process.run") {
    const argv = args[0] as string[];
    return `process.run ${argv[1]?.match(/scripts\/\w+\.ts$/)?.[0] ?? argv[0]}`;
  }
  if (call === "http.fetch") return `http.fetch ${new URL(args[0] as string).pathname}`;
  return call;
}

/** The engine as a test drives it. */
export type Engine = {
  /** The engine interface that the mod's hooks get. */
  $: EngineInterface;
  /** Each call that the mod made on `$`, in order. */
  calls: Call[];
  /**
   * Has the next calls of `route` answer with the recorded `names`, one each, in order, before the
   * answer that `always` gave. `route` is the call's noun and verb, such as `prompt.submit`, then,
   * for process.run, `scripts/<script>.ts`, and for http.fetch, the path, such as
   * `http.fetch /replies`.
   */
  answer: (route: string, ...names: CallName[]) => void;
  /**
   * Has the next call of `route`, after those that `answer` already queued, answer with the recorded
   * `name`, with `more` in its result, as where a case's Given names a field of its own, such as
   * the body of a fetch.
   */
  answerWith: (route: string, name: CallName, more: Record<string, unknown>) => void;
  /** Has every call of `route` that no `answer` is left for answer with the recorded `name`. */
  always: (route: string, name: CallName) => void;
  /**
   * Raises the event `name`, or, for tool.run, `tool.run <tool>`, with `e`, and gives what the
   * mod's hook gave; `next(e)` gives the event as the hook passed it on.
   */
  raise: (name: string, e: unknown) => Promise<unknown>;
  /** Runs, once, each timer that `$.clock.every` set and that wasn't cancelled. */
  tick: () => void;
  /** Gives each call of `call`'s arguments, in order. */
  argsOf: (call: string) => unknown[][];
  /**
   * Runs `act` as each call of `route` comes, before it's answered, as where the session raises an
   * event while the mod waits for the call, such as a turn that starts before a submission resolves.
   */
  during: (route: string, act: () => Promise<unknown> | unknown) => void;
  /**
   * Ends each process that `$.process.spawn` started from a record of a server that ran until it
   * was stopped, as Claude Code ends it with the session.
   */
  stopProcesses: () => void;
};

/** Lets every task that the hooks left running settle, as the double answers each call at once. */
export async function settle(): Promise<void> {
  for (let round = 0; round < 1000; round++) await Promise.resolve();
}

/** Gives the engine, with the mod registered on it. */
export function engineFor(register: Register): Engine {
  const hooks = new Map<string, (...args: any[]) => unknown>();
  const calls: Call[] = [];
  const once = new Map<string, { name: CallName; more?: Record<string, unknown> }[]>();
  const fallback = new Map<string, CallName>();
  const timers = new Set<() => void>();
  const acts = new Map<string, () => Promise<unknown> | unknown>();
  const running = new Set<() => void>();

  function answerOf(call: string, args: unknown[]): { name: CallName; answer: Answer } {
    calls.push({ call, args });
    const route = routeOf(call, args);
    const { name, more } = once.get(route)?.shift() ?? { name: fallback.get(route) };
    if (name === undefined) throw new Error(`the engine's double has no answer for ${route}`);
    const answer = structuredClone(recorded.calls[name]) as Answer;
    if (more !== undefined && "result" in answer) {
      answer.result = { ...(answer.result as Record<string, unknown>), ...more };
    }
    return { name, answer };
  }

  async function respond(call: string, ...args: unknown[]): Promise<unknown> {
    const { answer } = answerOf(call, args);
    await acts.get(routeOf(call, args))?.();
    if ("error" in answer) throw errorOf(answer.error);
    // A record holds null where the engine gave nothing, as JSON holds no undefined.
    return (answer as { result: unknown }).result ?? undefined;
  }

  const spawn = (request: unknown) => {
    const { name, answer } = answerOf("process.spawn", [request]);
    const { chunks } = answer as Extract<Answer, { chunks: unknown[] }>;
    // A record of a server that ran until it was stopped ends only once the test stops it.
    const stopped = name.includes("then stopped")
      ? new Promise<void>((resolve) => running.add(resolve))
      : Promise.resolve();
    return (async function* () {
      for (const chunk of chunks) yield chunk;
      await stopped;
    })();
  };

  const $ = {
    plugin: { root: "/work/plugins/utsushi" },
    tool: { register: (tool: unknown) => respond("tool.register", tool) },
    process: {
      // A call keeps the arguments that the mod gave, and no more, so that a case reads each as given.
      run: (...args: unknown[]) => respond("process.run", ...args),
      spawn,
      hookEnv: () => respond("process.hookEnv"),
    },
    http: { fetch: (...args: unknown[]) => respond("http.fetch", ...args) },
    env: { get: (name: unknown) => respond("env.get", name) },
    prompt: { submit: (request: unknown) => respond("prompt.submit", request) },
    model: { fork: (request: unknown) => respond("model.fork", request) },
    session: { usage: () => respond("session.usage") },
    command: { run: (request: unknown) => respond("command.run", request) },
    clock: {
      every: (ms: unknown, run: () => void) => {
        calls.push({ call: "clock.every", args: [ms] });
        timers.add(run);
        return { cancel: () => timers.delete(run) };
      },
    },
  } as unknown as EngineInterface;

  const on = (name: string, ...rest: any[]) => {
    const hook = rest.pop();
    hooks.set(rest.length > 0 ? `${name} ${rest[0].tool}` : name, hook);
  };
  register(on as never, {});

  return {
    $,
    calls,
    answer: (route, ...names) =>
      once.set(route, [...(once.get(route) ?? []), ...names.map((name) => ({ name }))]),
    answerWith: (route, name, more) =>
      once.set(route, [...(once.get(route) ?? []), { name, more }]),
    always: (route, name) => fallback.set(route, name),
    raise: async (name, e) => {
      const hook = hooks.get(name);
      if (hook === undefined) throw new Error(`the mod has no hook on ${name}`);
      return hook($, e, async (given: unknown) => given);
    },
    tick: () => {
      for (const run of timers) run();
    },
    argsOf: (call) => calls.filter((each) => each.call === call).map((each) => each.args),
    during: (route, act) => acts.set(route, act),
    stopProcesses: () => {
      for (const stop of running) stop();
      running.clear();
    },
  };
}
