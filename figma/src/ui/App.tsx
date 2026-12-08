// What the designer sees and does in the plugin's window, laid out as a talk: the conversation, what to do where the plugin can't connect, the field for the key, and the field
// for a message.
import { createSignal, For, Show } from "solid-js";
import type { Entry, Layer } from "../../../plugins/utsushi/protocol";
import { ask } from "./api/plugin";
import { entries, giveKey, noticeOf, send, status } from "./state/conversation";
import { actionOf, keysShown, keysUnread } from "./state/keys";

// The layers that a message named, by their names, or nothing where none was selected.
function Layers(props: { entry: Entry }) {
  return (
    <Show when={props.entry.layers.length > 0}>
      <p class="layers">{props.entry.layers.map((layer) => layer.name).join(", ")}</p>
    </Show>
  );
}

// Claude Code's reply in its bubble; or, while it works, what it said at once of the message, where
// it has, and three moving dots, which a screen reader reads as words.
function Reply(props: { entry: Entry }) {
  return (
    <Show
      when={props.entry.reply}
      fallback={
        <>
          <Show when={props.entry.interim}>
            {(interim) => <p class="reply interim">{interim()}</p>}
          </Show>
          <p class="reply pending">
            <span class="dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span class="unseen">Claude Code is working on it…</span>
          </p>
        </>
      }
    >
      {(reply) => <p class="reply">{reply()}</p>}
    </Show>
  );
}

// A message of the designer at the right, with the layers it named, and Claude Code's reply at the
// left, under its name, so that who said what shows at a glance; the newest one scrolled into view.
function Exchange(props: { entry: Entry }) {
  return (
    <li ref={(element) => queueMicrotask(() => element.scrollIntoView({ block: "end" }))}>
      <div class="mine">
        <p class="message">{props.entry.text}</p>
        <Layers entry={props.entry} />
      </div>
      <div class="theirs">
        <span class="name">Claude Code</span>
        <Reply entry={props.entry} />
      </div>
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
// key does, as where the server can't read the keys.
function Form(props: {
  label: string;
  placeholder: string;
  button: string;
  byKeys?: boolean;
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
        <KeysHint />
      </Show>
    </form>
  );
}

// What the designer can ask of Claude Code at a press, each as the words that the press sends with
// the layers selected, so that what the plugin does shows without the designer having to ask.
const ACTIONS = [
  {
    label: "Check",
    words:
      "Check whether the selected layers follow this file's rules, and list each that doesn't.",
  },
  {
    label: "Refactor",
    words: "Suggest how to tidy the variables, styles, and components of the selected layers.",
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

// A row of buttons above the field for a message, one for each of ACTIONS.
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
 * The plugin UI, as a talk: what to do next where the plugin isn't connected, the field for the key
 * while the plugin asks for it, and each message of this run with its reply; and, once connected,
 * the buttons that ask Claude Code what the plugin does, and the field in which the designer writes to Claude Code, at the bottom; and the grip that resizes
 * the window.
 */
export default function App() {
  return (
    <main>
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
        <Actions />
        <Form
          label="Message to Claude Code"
          placeholder="Message"
          button="Send"
          byKeys
          act={send}
        />
      </Show>
      <Grip />
    </main>
  );
}
