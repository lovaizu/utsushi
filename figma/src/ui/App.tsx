// What the designer sees and does in the plugin's window, laid out as a talk: the conversation, what to do where the plugin can't connect, the field for the key, and the field
// for a message.
import type { JSX } from "@solidjs/web";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/solid/menu";
import { Meter, MeterIndicator, MeterTrack, MeterValue } from "@ui-sdk/solid/meter";
import { Preferences } from "@ui-sdk/solid/preferences";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/solid/tooltip";
import { createEffect, createSignal, For, Match, Show, Switch } from "solid-js";
import type { Command, Entry, Layer } from "../../../plugins/utsushi/protocol";
import { ask } from "./api/plugin";
import {
  command,
  emptyTalk,
  entries,
  giveKey,
  noticeOf,
  send,
  session,
  status,
} from "./state/conversation";
import { LANGUAGE_NAMES, nextLanguage, t } from "./i18n/language";
import { Eraser, Globe, Moon, Screen, Sun } from "./Icons";
import { htmlOf } from "./markdown";
import { actionOf, keysShown, keysUnread } from "./state/keys";
import { nextScheme, scheme, useLanguage, useScheme } from "./state/preferences";

// Claude Code's words on the message, under its name: its reply once the turn has ended; until then,
// from the moment the message shows, a spinner, the sign that Claude Code got the message and works
// on it, with what Claude Code said at once of the message beside it once that comes, so that the
// designer never waits without a sign. Claude Code's words show as the Markdown that it writes.
function Reply(props: { entry: Entry }) {
  return (
    <div class="theirs">
      <span class="name">Claude Code</span>
      <Show
        when={props.entry.reply}
        fallback={
          <div class="pending">
            <span class="spinner" role="img" aria-label={t("talk.working")} />
            <Show when={props.entry.interim}>
              {(interim) => <div class="reply interim" innerHTML={htmlOf(interim())} />}
            </Show>
          </div>
        }
      >
        {(reply) => <div class="reply" innerHTML={htmlOf(reply())} />}
      </Show>
    </div>
  );
}

// A message of the designer at the right, and Claude Code's words at the left, under its name, so
// that who said what shows at a glance.
function Exchange(props: { entry: Entry }) {
  return (
    <li>
      <div class="mine">
        <p class="message">{props.entry.text}</p>
      </div>
      <Reply entry={props.entry} />
    </li>
  );
}

// Breaks the line where the caret is, as Enter does in a textarea, and tells the textarea's onInput
// of it as of what the designer types. The field leaves and takes the focus again, as Chromium
// scrolls a textarea to its caret as it takes the focus but not as setRangeText() moves the caret,
// so that the new line shows as one the designer types does.
function breakLine(field: HTMLTextAreaElement): void {
  field.setRangeText("\n", field.selectionStart, field.selectionEnd, "end");
  field.blur();
  field.focus();
  field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertLineBreak" }));
}

// The keys as one phrase, such as "Shift+Enter or Ctrl+J", each in a <kbd>.
function KeyList(props: { keys: string[] }) {
  return (
    <For each={props.keys}>
      {(key, index) => (
        <>
          <Show when={index() > 0}>{t("message.or")}</Show>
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
      { keys: keys.send, does: t("message.toSend") },
      { keys: keys.newline, does: t("message.forNewLine") },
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
      {(unread) => <p class="keys">{t("message.unread", unread())}</p>}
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
// the layers selected, in the plugin UI's language, so that what the plugin does shows without the
// designer having to ask, and Claude Code answers in the designer's language.
const ACTIONS = [{ label: "refactor" }, { label: "implement" }] as const;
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
  await send(t(`actions.sends.${action.label}`));
}

// Selects the frame in Figma, and sends the action's words with it.
async function pick(action: Action, frame: Layer): Promise<void> {
  await ask("select", { layers: [frame.id] });
  await act(action);
}

// A row of buttons under the field for a message, one for each of ACTIONS.
function Actions() {
  return (
    <nav class="actions" aria-label={t("actions.label")}>
      <For each={ACTIONS}>
        {(action) => (
          <button type="button" onClick={() => void act(action)}>
            {t(`actions.${action.label}`)}
          </button>
        )}
      </For>
    </nav>
  );
}

// The plugin's question of which layers, at the left of the talk as a reply is, with a button for
// each layer at the top of the page and one that takes the question back.
function Asking() {
  return (
    <Show when={asking()}>
      {(asked) => (
        <div class="theirs asking">
          <span class="name">Utsushi</span>
          <p class="reply">{t("actions.which", t(`actions.${asked().action.label}`))}</p>
          <div class="choices">
            <For each={asked().frames}>
              {(frame) => (
                <button type="button" onClick={() => void pick(asked().action, frame)}>
                  {frame.name}
                </button>
              )}
            </For>
            <button type="button" class="cancel" onClick={() => setAsking(undefined)}>
              {t("actions.cancel")}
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

// Past this percentage of the context used, the header warns, as Claude Code compacts on its own
// once the context runs full; as spot's header does.
const COMPACT_PAST = 85;

// What each command is called in the menu, what it does, and what shows beside the bar while it
// waits for Claude Code to be idle and while it runs, in spot's words.
const COMMAND_WORDS = {
  compact: {
    name: "context.compact",
    does: "context.compactDoes",
    waits: "context.compactWaits",
    runs: "context.compacting",
  },
  clear: {
    name: "context.clear",
    does: "context.clearDoes",
    waits: "context.clearWaits",
    runs: "context.clearing",
  },
} as const satisfies Record<Command, Record<string, string>>;

// The bar of the context used against the model's window, with its tokens, in `warn` past
// COMPACT_PAST, or that it isn't known yet.
function UsedGauge() {
  return (
    <Show when={session().context} fallback={<span class="unknown">{t("context.unknown")}</span>}>
      {(used) => {
        const isFull = () => used().percent > COMPACT_PAST;
        const text = () => `${short(used().tokens)} / ${short(used().window)}`;
        const said = () => t("context.said", text(), used().percent, isFull());
        return (
          <Meter
            aria-label={t("context.used")}
            title={t("context.hint", said())}
            value={used().tokens}
            max={used().window}
            format={() => text()}
            getValueLabel={() => said()}
            class={isFull() ? "gauge full" : "gauge"}
          >
            <MeterTrack class="track">
              <MeterIndicator class="fill" />
            </MeterTrack>
            <MeterValue class="figure" />
          </Meter>
        );
      }}
    </Show>
  );
}

// Claude Code's session, as spot's header shows it: that the last command waits while a turn runs,
// and that it runs after, or why it failed, where it did; and how much of its context is used, as a
// bar that opens a menu of Compact conversation and Clear conversation, which have Claude Code run
// /compact or /clear once it's idle.
function Session() {
  return (
    <>
      <Show when={session().running}>
        {(running) => (
          <span class="runs" role="status">
            {session().isBusy
              ? t(COMMAND_WORDS[running()].waits)
              : `${t(COMMAND_WORDS[running()].runs)}…`}
          </span>
        )}
      </Show>
      <Show when={session().failed}>
        {(failed) => (
          <span class="failed" role="alert">
            {failed()}
          </span>
        )}
      </Show>
      <Menu onAction={(value) => void command(value as Command)}>
        <MenuTrigger aria-label={t("context.menu")} class="opener">
          <UsedGauge />
        </MenuTrigger>
        <MenuContent class="menu">
          <For each={Object.keys(COMMAND_WORDS) as Command[]}>
            {(each) => (
              <MenuItem
                value={each}
                label={t(COMMAND_WORDS[each].name)}
                disabled={session().running !== undefined}
                class="item"
              >
                <span class="item-name">{t(COMMAND_WORDS[each].name)}</span>
                <span class="item-does">{t(COMMAND_WORDS[each].does)}</span>
              </MenuItem>
            )}
          </For>
        </MenuContent>
      </Menu>
    </>
  );
}

// A button showing `children`, an icon, followed by `code` where given, a short word of the state
// in use, such as EN, named by `label` to screen readers and in a tooltip, as spot's are.
function IconButton(props: {
  label: string;
  code?: string;
  onClick: () => void;
  children: JSX.Element;
}) {
  return (
    <Tooltip type="label">
      <TooltipTrigger aria-label={props.label} class="icon-button" onClick={props.onClick}>
        {props.children}
        <Show when={props.code}>{(code) => <span>{code()}</span>}</Show>
      </TooltipTrigger>
      <TooltipContent class="tooltip">{props.label}</TooltipContent>
    </Tooltip>
  );
}

// The header, at the right as spot's is: once connected, Claude Code's session, and the button that
// empties the talk, an eraser, beside the bar whose menu clears Claude Code's conversation, so that
// the designer finds the two together and tells them apart by their names; and the button of the
// language, a globe with the short code of the language in use, EN or JP, which turns the
// plugin UI's words to the next, and the button of the scheme, a screen for System, a sun for
// Light, and a moon for Dark, which turns the plugin UI to the next of them.
function Header() {
  const [inUse, turnScheme] = useScheme();
  const [language, turnLanguage] = useLanguage();
  const nameOfScheme = (name: "system" | "light" | "dark") => t(`header.${name}`);
  return (
    <header class="session">
      <Show when={status().is === "connected"}>
        <Session />
        <IconButton label={t("header.emptyTalk")} onClick={() => void emptyTalk()}>
          <Eraser />
        </IconButton>
      </Show>
      <div class="looks">
        <IconButton
          label={t(
            "header.language",
            LANGUAGE_NAMES[language()],
            LANGUAGE_NAMES[nextLanguage(language())],
          )}
          code={t("header.languageCode")}
          onClick={turnLanguage}
        >
          <Globe />
        </IconButton>
        <IconButton
          label={t("header.scheme", nameOfScheme(inUse()), nameOfScheme(nextScheme(inUse())))}
          onClick={turnScheme}
        >
          <Switch>
            <Match when={inUse() === "system"}>
              <Screen />
            </Match>
            <Match when={inUse() === "light"}>
              <Sun />
            </Match>
            <Match when={inUse() === "dark"}>
              <Moon />
            </Match>
          </Switch>
        </IconButton>
      </div>
    </header>
  );
}

// A grip at the window's bottom right corner, which the designer drags to make the window larger or
// smaller, as Figma's window has no edge of its own to drag. The size goes in whole pixels, as Figma
// takes no other, while a pointer moves by fractions of one.
function Grip() {
  const start = (event: PointerEvent & { currentTarget: HTMLElement }) => {
    const grip = event.currentTarget;
    grip.setPointerCapture(event.pointerId);
    const from = { x: event.screenX, y: event.screenY, width: innerWidth, height: innerHeight };
    const move = (moved: PointerEvent) =>
      void ask("resize", {
        width: Math.round(from.width + moved.screenX - from.x),
        height: Math.round(from.height + moved.screenY - from.y),
      });
    const end = () => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", end);
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", end);
  };
  return <div class="grip" title={t("grip")} aria-hidden="true" onPointerDown={start} />;
}

/**
 * The plugin UI, as a talk: the header at the top, which shows Claude Code's session once connected,
 * and the buttons of the language and the scheme; what to do next where
 * the plugin isn't connected, the field for the key
 * while the plugin asks for it, and each message of this run with its reply; and, once connected,
 * the field in which the designer writes to Claude Code, at the bottom, with the buttons that ask Claude Code what the plugin does under it; and the grip that resizes
 * the window.
 */
export default function App() {
  let talk!: HTMLElement;
  // The talk scrolls to its end, the room under its last words with it, each time a message, Claude
  // Code's words on one, or the plugin's question of which layers comes, as words that come into a
  // message already shown make no new element to scroll into view; and scrollIntoView() would bring
  // the last words to the very edge above the field for a message, without that room.
  createEffect(
    () => [entries(), asking()],
    () => {
      talk.scrollTop = talk.scrollHeight;
    },
  );
  return (
    <Preferences preferences={[scheme]}>
      <main>
        <Header />
        <section class="talk" ref={(element) => (talk = element)}>
          <Show when={noticeOf(status())}>{(notice) => <p role="status">{notice()}</p>}</Show>
          <Show when={status().is === "asking-key"}>
            <Form
              label={t("key.label")}
              placeholder={t("key.placeholder")}
              button={t("key.button")}
              act={giveKey}
            />
          </Show>
          <ol>
            <For each={entries()}>{(entry) => <Exchange entry={entry} />}</For>
          </ol>
          <Asking />
        </section>
        <Show when={status().is === "connected"}>
          <Form
            label={t("message.label")}
            placeholder={t("message.placeholder")}
            button={t("message.button")}
            byKeys
            under={<Actions />}
            act={send}
          />
        </Show>
        <Grip />
      </main>
    </Preferences>
  );
}
