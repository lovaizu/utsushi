// What the designer sees and does in the plugin's window, laid out as a talk: the conversation, what to do where the plugin can't connect, the field for the key, and the field
// for a message.
import type { JSX } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import type { Command, Entry, Layer } from "../../../plugins/utsushi/protocol";
import { ask } from "./api/plugin";
import {
  command,
  entries,
  giveKey,
  noticeOf,
  send,
  session,
  status,
} from "./state/conversation";
import { htmlOf } from "./markdown";
import { actionOf, keysShown, keysUnread } from "./state/keys";

// Claude Code's reply, or, until it comes, what Claude Code said at once of the message, or nothing
// before that, each shown as the Markdown that Claude Code writes.
function Reply(props: { entry: Entry }) {
  const said = () => props.entry.reply ?? props.entry.interim;
  return (
    <Show when={said()}>
      {(text) => (
        <div class="theirs">
          <span class="name">Claude Code</span>
          <div
            class={props.entry.reply === undefined ? "reply interim" : "reply"}
            innerHTML={htmlOf(text())}
          />
        </div>
      )}
    </Show>
  );
}

// A message of the designer at the right, and Claude Code's words at the left, under its name, so
// that who said what shows at a glance; the newest one scrolled into view.
function Exchange(props: { entry: Entry }) {
  return (
    <li ref={(element) => queueMicrotask(() => element.scrollIntoView({ block: "end" }))}>
      <div class="mine">
        <p class="message">{props.entry.text}</p>
      </div>
      <Reply entry={props.entry} />
    </li>
  );
}

// Breaks the line where the caret is, as Enter does in a textarea, and tells the textarea's onInput
// of it as of what the designer types.
function breakLine(field: HTMLTextAreaElement): void {
  field.setRangeText("\n", field.selectionStart, field.selectionEnd, "end");
  field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertLineBreak" }));
}

// The keys as one phrase, such as "Shift+Enter or Ctrl+J", each in a <kbd>.
function KeyList(props: { keys: string[] }) {
  return (
    <For each={props.keys}>
      {(key, index) => (
        <>
          <Show when={index() > 0}>{" or "}</Show>
          <kbd>{key}</kbd>
        </>
      )}
    </For>
  );
}

// A quiet line under the field naming the keys that send and those that break a line, as
// actionOf() takes them, and nothing of an action that no key does; or why the server can't read
// the keys of Claude Code.
function KeysHint() {
  const phrases = () => {
    const keys = keysShown();
    return [
      { keys: keys.send, does: "to send" },
      { keys: keys.newline, does: "for a new line" },
    ].filter((phrase) => phrase.keys.length > 0);
  };
  return (
    <Show
      when={keysUnread()}
      fallback={
        <Show when={phrases().length > 0}>
          <p class="keys">
            <For each={phrases()}>
              {(phrase, index) => (
                <>
                  <Show when={index() > 0}>{" · "}</Show>
                  <KeyList keys={phrase.keys} /> {phrase.does}
                </>
              )}
            </For>
          </p>
        </Show>
      }
    >
      {(unread) => (
        <p class="keys">{`Claude Code's keys can't be read, so the button sends: ${unread()}`}</p>
      )}
    </Show>
  );
}

// A field that sends its words with `act`, where they hold more than spaces, and then empties. Where
// `byKeys` is set, a key with which Claude Code submits a prompt sends, one with which it inserts a
// newline breaks the line, and a quiet line under the field names them; the button sends where no
// key does, as where the server can't read the keys. Where `byKeys` is set, any `under` shows under
// the field at the left, with the keys' line at the right.
function Form(props: {
  label: string;
  placeholder: string;
  button: string;
  byKeys?: boolean;
  under?: JSX.Element;
  act: (words: string) => Promise<void>;
}) {
  const [words, setWords] = createSignal("");
  const send = () => {
    const given = words();
    if (given.trim() === "") return;
    setWords("");
    void props.act(given);
  };
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    send();
  };
  const press = (event: KeyboardEvent & { currentTarget: HTMLTextAreaElement }) => {
    if (!props.byKeys) return;
    const action = actionOf(event);
    if (action === undefined) return;
    event.preventDefault();
    if (action === "send") send();
    else breakLine(event.currentTarget);
  };
  return (
    <form onSubmit={submit}>
      <textarea
        aria-label={props.label}
        placeholder={props.placeholder}
        rows={1}
        value={words()}
        onInput={(event) => setWords(event.currentTarget.value)}
        onKeyDown={press}
      />
      <Show when={!props.byKeys || keysShown().send.length === 0}>
        <button type="submit">{props.button}</button>
      </Show>
      <Show when={props.byKeys}>
        <div class="under">
          {props.under}
          <KeysHint />
        </div>
      </Show>
    </form>
  );
}

// What the designer can ask of Claude Code at a press, each as the words that the press sends with
// the layers selected, so that what the plugin does shows without the designer having to ask.
const ACTIONS = [
  {
    label: "Refactor",
    words:
      "Check whether the selected layers use this file's variables, styles, and components, and suggest a fix for each place that doesn't.",
  },
  { label: "Implement", words: "Write the selected layers as HTML and CSS." },
];
type Action = (typeof ACTIONS)[number];

// The action that a button pressed with no layer selected asks layers for, with the layers at the
// top of the page to pick from, until a press finds layers.
const [asking, setAsking] = createSignal<{ action: Action; frames: Layer[] }>();

// Sends the action's words with the layers selected, or, where none is, asks which in the talk.
async function act(action: Action): Promise<void> {
  const { layers, frames } = await ask("selection", {});
  if (layers.length === 0) {
    setAsking({ action, frames });
    return;
  }
  setAsking(undefined);
  await send(action.words);
}

// Selects the frame in Figma, and sends the action's words with it.
async function pick(action: Action, frame: Layer): Promise<void> {
  await ask("select", { layers: [frame.id] });
  await act(action);
}

// A row of buttons under the field for a message, one for each of ACTIONS.
function Actions() {
  return (
    <nav class="actions" aria-label="Ask Claude Code">
      <For each={ACTIONS}>
        {(action) => (
          <button type="button" onClick={() => void act(action)}>
            {action.label}
          </button>
        )}
      </For>
    </nav>
  );
}

// The plugin's question of which layers, at the left of the talk as a reply is, with a button for
// each layer at the top of the page and one that takes the question back, scrolled into view.
function Asking() {
  return (
    <Show when={asking()}>
      {(asked) => (
        <div
          class="theirs asking"
          ref={(element) => queueMicrotask(() => element.scrollIntoView({ block: "end" }))}
        >
          <span class="name">Utsushi</span>
          <p class="reply">{`Which layers to ${asked().action.label.toLowerCase()}? Pick one, or select them in Figma.`}</p>
          <div class="choices">
            <For each={asked().frames}>
              {(frame) => (
                <button type="button" onClick={() => void pick(asked().action, frame)}>
                  {frame.name}
                </button>
              )}
            </For>
            <button type="button" class="cancel" onClick={() => setAsking(undefined)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </Show>
  );
}

// Tokens in short, such as 44K or 1M, as Claude Code counts its context so.
function short(tokens: number): string {
  return new Intl.NumberFormat("en", { notation: "compact" }).format(tokens);
}

// What each command is called on its button, and what shows in its place while it runs.
const COMMAND_WORDS: Record<Command, { name: string; runs: string }> = {
  compact: { name: "Compact", runs: "Compacting…" },
  clear: { name: "Clear", runs: "Clearing…" },
};

// Claude Code's session at the top: how much of its context is used, and the buttons that compact
// and clear its conversation, as /compact and /clear do, or what runs, until it ends.
function Session() {
  const used = () => {
    const context = session().context;
    return context === undefined
      ? "Context: none used yet"
      : `Context: ${context.percent}% · ${short(context.tokens)} / ${short(context.window)}`;
  };
  return (
    <header class="session">
      <span class="used">{used()}</span>
      <Show
        when={session().running}
        fallback={
          <For each={Object.keys(COMMAND_WORDS) as Command[]}>
            {(each) => (
              <button type="button" onClick={() => void command(each)}>
                {COMMAND_WORDS[each].name}
              </button>
            )}
          </For>
        }
      >
        {(running) => <span class="runs">{COMMAND_WORDS[running()].runs}</span>}
      </Show>
    </header>
  );
}

// A grip at the window's bottom right corner, which the designer drags to make the window larger or
// smaller, as Figma's window has no edge of its own to drag.
function Grip() {
  const start = (event: PointerEvent & { currentTarget: HTMLElement }) => {
    const grip = event.currentTarget;
    grip.setPointerCapture(event.pointerId);
    const from = { x: event.screenX, y: event.screenY, width: innerWidth, height: innerHeight };
    const move = (moved: PointerEvent) =>
      void ask("resize", {
        width: from.width + moved.screenX - from.x,
        height: from.height + moved.screenY - from.y,
      });
    const end = () => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", end);
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", end);
  };
  return <div class="grip" title="Drag to resize" aria-hidden="true" onPointerDown={start} />;
}

/**
 * The plugin UI, as a talk: once connected, Claude Code's session at the top; what to do next where
 * the plugin isn't connected, the field for the key
 * while the plugin asks for it, and each message of this run with its reply; and, once connected,
 * the field in which the designer writes to Claude Code, at the bottom, with the buttons that ask Claude Code what the plugin does under it; and the grip that resizes
 * the window.
 */
export default function App() {
  return (
    <main>
      <Show when={status().is === "connected"}>
        <Session />
      </Show>
      <section class="talk">
        <Show when={noticeOf(status())}>{(notice) => <p role="status">{notice()}</p>}</Show>
        <Show when={status().is === "asking-key"}>
          <Form label="Key" placeholder="Paste the key" button="Connect" act={giveKey} />
        </Show>
        <ol>
          <For each={entries()}>{(entry) => <Exchange entry={entry} />}</For>
        </ol>
        <Asking />
      </section>
      <Show when={status().is === "connected"}>
        <Form
          label="Message to Claude Code"
          placeholder="Message"
          button="Send"
          byKeys
          under={<Actions />}
          act={send}
        />
      </Show>
      <Grip />
    </main>
  );
}
