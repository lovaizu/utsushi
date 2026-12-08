// The conversation of this run: each message of the designer, held until the mod takes it, each
// reply, and what the plugin UIs that follow the stream of events are told of them.
import type { Draft, Entry, Interim, Message, Reply, ServerEvents } from "../protocol";

// One server-sent event, as the plugin UI's server.ts reads it.
function eventText<E extends keyof ServerEvents>(event: E, data: ServerEvents[E]): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

/** The messages and replies of this run, which the server keeps in memory alone. */
export class Conversation {
  #entries: Entry[] = [];
  #held: Message[] = [];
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
   * Keeps what Claude Code said at once under its message, and tells it to each plugin UI as the
   * event `interim`. Gives false, keeping and telling nothing, where no message of this run has its
   * id.
   */
  interim(interim: Interim): boolean {
    const entry = this.#entries.find((each) => each.id === interim.id);
    if (entry === undefined) return false;
    entry.interim = interim.interim;
    this.#tell("interim", interim);
    return true;
  }

  /**
   * Keeps the reply under its message, and tells it to each plugin UI as the event `reply`. Gives
   * false, keeping and telling nothing, where no message of this run has the reply's id.
   */
  reply(reply: Reply): boolean {
    const entry = this.#entries.find((each) => each.id === reply.id);
    if (entry === undefined) return false;
    entry.reply = reply.reply;
    this.#tell("reply", reply);
    return true;
  }

  /**
   * Gives a plugin UI's stream of server-sent events, which starts with the event `ready`, holding
   * every message of this run with its reply, and `keys`, and ends when `signal` aborts.
   */
  stream(signal: AbortSignal, keys: ServerEvents["ready"]["keys"]): ReadableStream<string> {
    const pages = this.#pages;
    const ready = eventText("ready", { entries: structuredClone(this.#entries), keys });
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
