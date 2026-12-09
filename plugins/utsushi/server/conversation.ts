// The conversation of this run: each message of the designer, held until the mod takes it, each
// reply, Claude Code's session, each command of the designer, held until the mod takes it, and what
// the plugin UIs that follow the stream of events are told of them.
import type {
  Command,
  Draft,
  Entry,
  Interim,
  Message,
  Reply,
  ServerEvents,
  Session,
  SessionNews,
} from "../protocol";

// One server-sent event, as the plugin UI's server.ts reads it.
function eventText<E extends keyof ServerEvents>(event: E, data: ServerEvents[E]): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

/** The messages and replies of this run, which the server keeps in memory alone. */
export class Conversation {
  #entries: Entry[] = [];
  #held: Message[] = [];
  #session: Session = {};
  #commands: Command[] = [];
  #pages = new Set<ReadableStreamDefaultController<string>>();

  /**
   * Takes the designer's draft as a message under a new id, which it gives, holds it for the mod,
   * and tells it to each plugin UI as the event `message`.
   */
  post(draft: Draft): Message {
    const message = { id: crypto.randomUUID(), ...draft };
    this.#entries.push(message);
    this.#held.push(message);
    this.#tell("message", message);
    return message;
  }

  /** Gives each message held, in the order the designer sent them, and holds none after. */
  take(): Message[] {
    return this.#held.splice(0);
  }

  /**
   * Keeps what Claude Code said at once under its message, which the mod took from this run, and
   * tells it to each plugin UI as the event `interim`.
   */
  interim(interim: Interim): void {
    this.#entries.find((each) => each.id === interim.id)!.interim = interim.interim;
    this.#tell("interim", interim);
  }

  /**
   * Keeps the reply under its message, which the mod took from this run, and tells it to each
   * plugin UI as the event `reply`.
   */
  reply(reply: Reply): void {
    this.#entries.find((each) => each.id === reply.id)!.reply = reply.reply;
    this.#tell("reply", reply);
  }

  /**
   * Holds the designer's command for the mod, where none runs, and tells each plugin UI the session
   * with it running, as the event `session`.
   */
  command(command: Command): void {
    if (this.#session.running !== undefined) return;
    this.#commands.push(command);
    this.#tell("session", (this.#session = { ...this.#session, running: command }));
  }

  /** Gives each command held, and holds none after. */
  takeCommands(): Command[] {
    return this.#commands.splice(0);
  }

  /**
   * Keeps what the mod tells of the session: the context used, and, where a command ended, that
   * none runs, with no messages left where it was `clear`, telling each plugin UI the event
   * `cleared`; then tells each plugin UI the session, as the event `session`.
   */
  news({ context, ended }: SessionNews): void {
    const { running } = this.#session;
    this.#session = {
      ...(context !== undefined && { context }),
      ...(ended === undefined && running !== undefined && { running }),
    };
    if (ended === "clear") {
      this.#entries = [];
      this.#held = [];
      this.#tell("cleared", {});
    }
    this.#tell("session", this.#session);
  }

  /**
   * Gives a plugin UI's stream of server-sent events, which starts with the event `ready`, holding
   * every message of this run with its reply, `keys`, and the session, and ends when `signal`
   * aborts.
   */
  stream(signal: AbortSignal, keys: ServerEvents["ready"]["keys"]): ReadableStream<string> {
    const pages = this.#pages;
    const ready = eventText("ready", {
      entries: structuredClone(this.#entries),
      keys,
      session: this.#session,
    });
    return new ReadableStream<string>({
      start(page) {
        pages.add(page);
        page.enqueue(ready);
        signal.addEventListener("abort", () => {
          pages.delete(page);
          page.close();
        });
      },
    });
  }

  #tell<E extends keyof ServerEvents>(event: E, data: ServerEvents[E]): void {
    const text = eventText(event, data);
    for (const page of this.#pages) page.enqueue(text);
  }
}
