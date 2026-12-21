// How the plugin's window is laid out: three lanes side by side, the layer tree at the left, the
// details and the file's variables, styles, and components in the middle, and the chat at the
// right, which the designer folds away to keep the window narrow beside the canvas; and the size of
// the window that the lanes take.
import { Preferences } from "@ui-sdk/solid/preferences";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/solid/tabs";
import { createSignal, flush, Show, type Accessor } from "solid-js";
import { ask } from "./api/plugin";
import { Chat, focusMessage } from "./Chat";
import { Details } from "./Details";
import { t } from "./i18n/language";
import { Fold, Unfold } from "./Icons";
import { Layers } from "./Layers";
import { scheme } from "./state/preferences";

// The width of the window in which the three lanes show side by side, the tree and the chat at their
// own widths and the middle lane with room for a layer's details.
const LANES_WIDTH_PX = 1000;

// The width of the chat lane, open and folded, which the window gives up as the designer folds the
// chat, so that the other two lanes keep theirs.
const CHAT_WIDTH_PX = 360;
const FOLDED_CHAT_WIDTH_PX = 36;

// Asks Figma for a window `byPx` wider, or narrower where it's below 0, at the same height.
function widen(byPx: number): void {
  void ask("resize", { width: innerWidth + byPx, height: innerHeight });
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

// The middle lane, as tabs, so that the designer turns between the layer selected and what the file
// holds in the room between the tree and the chat; `openChat` unfolds the chat, where it's folded,
// as the designer turns to Claude Code from a layer.
function Inspect(props: { openChat: () => void }) {
  return (
    <Tabs class="lane inspect" defaultValue="details">
      <TabsList class="lane-title tabs" aria-label={t("lanes.inspect")}>
        <TabsTab value="details">{t("lanes.details")}</TabsTab>
        <TabsTab value="variables">{t("lanes.variables")}</TabsTab>
        <TabsTab value="styles">{t("lanes.styles")}</TabsTab>
        <TabsTab value="components">{t("lanes.components")}</TabsTab>
      </TabsList>
      <TabsPanel value="details" class="panel">
        <Details openChat={props.openChat} focusMessage={focusMessage} />
      </TabsPanel>
      <TabsPanel value="variables" class="panel">
        {/* TODO(rn@ccpm): the file's variables, each with its value, the count of layers that use
            it, and its condition, such as unused or the same value as another; selecting one marks
            in the tree each layer that uses it, and selecting a layer marks what it uses (task
            030). */}
      </TabsPanel>
      <TabsPanel value="styles" class="panel">
        {/* TODO(rn@ccpm): the file's styles, as the file's variables are, each with its look
            (task 030). */}
      </TabsPanel>
      <TabsPanel value="components" class="panel">
        {/* TODO(rn@ccpm): the file's components, as the file's variables are, each with its
            look (task 030). */}
      </TabsPanel>
    </Tabs>
  );
}

// The right lane: the chat under a button with the lane's name, which folds the chat away to a
// strip that keeps the button, and unfolds it again, as `turn` does, the chat being `folded`. The
// chat stays in the page while folded, so that what the designer wrote in its field waits for them.
function ChatLane(props: { folded: Accessor<boolean>; turn: () => void }) {
  return (
    <section
      class={props.folded() ? "lane chat folded" : "lane chat"}
      style={{ width: `${props.folded() ? FOLDED_CHAT_WIDTH_PX : CHAT_WIDTH_PX}px` }}
      aria-labelledby="chat-title"
    >
      <h2 class="lane-title">
        <button
          type="button"
          class="fold"
          aria-expanded={props.folded() ? "false" : "true"}
          aria-controls="chat-body"
          title={props.folded() ? t("lanes.unfold") : t("lanes.fold")}
          onClick={() => props.turn()}
        >
          <Show when={props.folded()} fallback={<Fold />}>
            <Unfold />
          </Show>
          <span id="chat-title">{t("lanes.chat")}</span>
        </button>
      </h2>
      <div id="chat-body" class="chat-body" hidden={props.folded()}>
        <Chat />
      </div>
    </section>
  );
}

/**
 * The plugin UI: the three lanes, and the grip that resizes the window. As it opens, it asks for a
 * window wide enough for the lanes, as the plugin main opens a narrower one, the plugin main's
 * size staying as it is so that the designer needn't import the plugin again.
 */
export default function App() {
  if (innerWidth < LANES_WIDTH_PX) widen(LANES_WIDTH_PX - innerWidth);
  const [folded, setFolded] = createSignal(false);
  // The window gives up or takes back the chat's width as the chat folds or unfolds.
  const turn = () => {
    const folding = !folded();
    setFolded(folding);
    widen((folding ? -1 : 1) * (CHAT_WIDTH_PX - FOLDED_CHAT_WIDTH_PX));
  };
  // The chat shows at once, so that the field for a message can take the focus.
  const openChat = () => {
    if (!folded()) return;
    turn();
    flush();
  };
  return (
    <Preferences preferences={[scheme]}>
      <main class="lanes">
        <Layers />
        <Inspect openChat={openChat} />
        <ChatLane folded={folded} turn={turn} />
        <Grip />
      </main>
    </Preferences>
  );
}
