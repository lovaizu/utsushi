// What the designer sees and does in the plugin's window: the conversation, what to do where the
// plugin can't connect, the field for the key, and the field for a message.
import { createSignal, For, Show } from "solid-js";
import type { Entry } from "../../../plugins/utsushi/protocol";
import { entries, giveKey, noticeOf, send, status } from "./state/conversation";

// The layers that a message named, by their names, or nothing where none was selected.
function Layers(props: { entry: Entry }) {
  return (
    <Show when={props.entry.layers.length > 0}>
      <p class="layers">{props.entry.layers.map((layer) => layer.name).join(", ")}</p>
    </Show>
  );
}

// A message of the designer, and Claude Code's reply under it, or that the reply hasn't come yet.
function Exchange(props: { entry: Entry }) {
  return (
    <li>
      <p class="message">{props.entry.text}</p>
      <Layers entry={props.entry} />
      <p class="reply">{props.entry.reply ?? "Claude Code is working on it…"}</p>
    </li>
  );
}

// A field and a button that send its words with `act`, where they hold more than spaces, and then
// empty the field.
function Form(props: { label: string; button: string; act: (words: string) => Promise<void> }) {
  const [words, setWords] = createSignal("");
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const given = words();
    if (given.trim() === "") return;
    setWords("");
    void props.act(given);
  };
  return (
    <form onSubmit={submit}>
      <textarea
        aria-label={props.label}
        value={words()}
        onInput={(event) => setWords(event.currentTarget.value)}
      />
      <button type="submit">{props.button}</button>
    </form>
  );
}

/**
 * The plugin UI: what to do next where the plugin isn't connected, the field for the key while the
 * plugin asks for it, each message of this run with its reply, and, once connected, the field in
 * which the designer writes to Claude Code.
 */
export default function App() {
  return (
    <main>
      <Show when={noticeOf(status())}>{(notice) => <p role="status">{notice()}</p>}</Show>
      <Show when={status().is === "asking-key"}>
        <Form label="Key" button="Connect" act={giveKey} />
      </Show>
      <ol>
        <For each={entries()}>{(entry) => <Exchange entry={entry} />}</For>
      </ol>
      <Show when={status().is === "connected"}>
        <Form label="Message to Claude Code" button="Send" act={send} />
      </Show>
    </main>
  );
}
