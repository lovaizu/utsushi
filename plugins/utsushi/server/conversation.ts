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
  #session: Session = { isBusy: false };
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
   * Forgets each message whose reply has come, with its reply, and tells each plugin UI the messages
   * left as the event `emptied`. A message under way stays, so that its first word and its reply
   * find it and show.
   */
  empty(): void {
    this.#entries = this.#entries.filter((each) => each.reply === undefined);
    this.#tell("emptied", { entries: this.#entries });
  }

  /**
   * Holds the designer's command for the mod, where none runs, and tells each plugin UI the session
   * with it running, as the event `session`.
   */
  command(command: Command): void {
    if (this.#session.running !== undefined) return;
    this.#commands.push(command);
    this.#session = { ...this.#session, running: command, failed: undefined };
    this.#tell("session", this.#session);
  }

  /** Gives each command held, and holds none after. */
  takeCommands(): Command[] {
    return this.#commands.splice(0);
  }

  /**
   * Keeps what the mod tells of the session, the command that runs staying until the news names it
   * ended, and why the last one failed staying until the next one; and tells each plugin UI the
   * session, as the event `session`.
   */
  news({ context, isBusy, ended, failed }: SessionNews): void {
    const { running, failed: before } = this.#session;
    // A field left undefined goes unsaid on the stream, as JSON drops it.
    this.#session = {
      context,
      isBusy,
      ...(ended === undefined ? { running, failed: before } : { failed }),
    };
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
