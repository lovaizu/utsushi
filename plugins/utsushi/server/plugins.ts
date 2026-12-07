// Which plugin each ask of the server goes to, and how long the server waits on its answer: the
// plugin UIs that follow the stream of events, by the file that each is open in, and each ask that
// waits on an answer, by its id.
import type { ServerAsk, ServerAsks, ServerEvents } from "../protocol";

/**
 * How long the server waits on the answer of an ask: long enough for Figma to capture a large frame
 * or draw its images, and short enough that the tool call that waits on it ends while the designer
 * still waits on the reply. Also in hooks/register.ts, whose READ_MS waits on three asks.
 */
export const ASK_MS = 30_000;

/** An ask that no plugin answers, named with what the designer or Claude Code does next. */
export class Unanswered extends Error {}

type Page = ReadableStreamDefaultController<string>;

type Waiting = { hear: (answer: unknown) => void; timer: ReturnType<typeof setTimeout> };

function askText(ask: ServerAsk): string {
  const data: ServerEvents["ask"] = ask;
  return `event: ask\ndata: ${JSON.stringify(data)}\n\n`;
}

/** The plugin UIs that follow the server, and the asks that wait on their answers. */
export class Plugins {
  #pages = new Map<string, Set<Page>>();
  #waiting = new Map<string, Waiting>();
  #askMs: number;

  /** Waits `askMs` milliseconds on the answer of each ask. */
  constructor(askMs = ASK_MS) {
    this.#askMs = askMs;
  }

  /**
   * Gives the stream of the plugin UI open in the file `file`: what `events` sends, and each ask to
   * the plugin in that file, as a server-sent event `ask`. The plugin UI stays among those of the
   * file until `signal` aborts, and the stream ends with the stream of `events`, which ends with
   * `signal` too.
   */
  follow(
    file: string,
    signal: AbortSignal,
    events: ReadableStream<string>,
  ): ReadableStream<string> {
    const pages = this.#pages;
    const reader = events.getReader();
    let isCancelled = false;
    return new ReadableStream<string>({
      start(page) {
        const ofFile = pages.get(file) ?? new Set();
        pages.set(file, ofFile.add(page));
        signal.addEventListener("abort", () => {
          ofFile.delete(page);
          if (ofFile.size === 0) pages.delete(file);
        });
        // The stream of `events` ends with `signal`, and the page's stream with it.
        void (async () => {
          for (let read = await reader.read(); !read.done; read = await reader.read()) {
            page.enqueue(read.value);
          }
          if (!isCancelled) page.close();
        })();
      },
      // The plugin UI's connection ended before the server saw it end.
      cancel() {
        isCancelled = true;
        return reader.cancel();
      },
    });
  }

  /**
   * Sends the ask `kind` with its `fields` to the plugin open in the file `file`, and gives the
   * plugin's answer as it came, for the asker to read. Throws Unanswered, naming the file and what
   * the designer does, where no plugin or more than one is open in the file, and where none answers
   * within the time that the constructor took.
   */
  ask<K extends keyof ServerAsks>(file: string, kind: K, fields: ServerAsks[K]): Promise<unknown> {
    const ofFile = this.#pages.get(file);
    if (ofFile === undefined) {
      return Promise.reject(
        new Unanswered(
          `no Utsushi plugin is open in the Figma file "${file}"; ask the designer to open the plugin in that file`,
        ),
      );
    }
    if (ofFile.size > 1) {
      return Promise.reject(
        new Unanswered(
          `the Utsushi plugin is open more than once in the Figma file "${file}"; ask the designer to close it in each window of that file but one`,
        ),
      );
    }
    const id = crypto.randomUUID();
    const page = [...ofFile][0]!;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.#waiting.delete(id);
        reject(
          new Unanswered(
            `the Utsushi plugin in the Figma file "${file}" didn't answer within ${this.#askMs / 1000} seconds; ask the designer to keep the plugin open in that file, and try again`,
          ),
        );
      }, this.#askMs);
      this.#waiting.set(id, { hear: resolve, timer });
      page.enqueue(askText({ id, ask: kind, ...fields } as ServerAsk));
    });
  }

  /**
   * Gives `answer` to the ask `id` that waits on it, and gives true; gives false, giving nothing,
   * where no ask waits under that id, as one that the server stopped waiting on.
   */
  answer(id: string, answer: unknown): boolean {
    const waiting = this.#waiting.get(id);
    if (waiting === undefined) return false;
    this.#waiting.delete(id);
    clearTimeout(waiting.timer);
    waiting.hear(answer);
    return true;
  }
}
