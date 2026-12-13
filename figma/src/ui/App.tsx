// How the plugin's window is laid out: three lanes side by side, the layer tree at the left, the
// details and the file's variables, styles, and components in the middle, and the chat at the
// right, which the designer folds away to keep the window narrow beside the canvas; and the size of
// the window that the lanes take.
import { Preferences } from "@ui-sdk/solid/preferences";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/solid/tabs";
import { createSignal, Show } from "solid-js";
import { ask } from "./api/plugin";
import { Chat } from "./Chat";
import { t } from "./i18n/language";
import { Fold, Unfold } from "./Icons";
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

// The left lane, under its name.
function Layers() {
  return (
    <section class="lane layers" aria-labelledby="layers-title">
      <h2 id="layers-title" class="lane-title">
        {t("lanes.layers")}
      </h2>
      {/* TODO(rn@ccpm): the layer tree of the frame selected in Figma, each layer marked with its
          condition for building by shape and words as well as color, each parent with the count of
          each condition inside it, a filter to show only layers with a problem, and a click that
          selects the layer in Figma (task 028). */}
    </section>
  );
}

// The middle lane, as tabs, so that the designer turns between the layer selected and what the file
// holds in the room between the tree and the chat.
function Inspect() {
  return (
    <Tabs class="lane inspect" defaultValue="details">
      <TabsList class="lane-title tabs" aria-label={t("lanes.inspect")}>
        <TabsTab value="details">{t("lanes.details")}</TabsTab>
        <TabsTab value="variables">{t("lanes.variables")}</TabsTab>
        <TabsTab value="styles">{t("lanes.styles")}</TabsTab>
        <TabsTab value="components">{t("lanes.components")}</TabsTab>
      </TabsList>
      <TabsPanel value="details" class="panel">
        {/* TODO(rn@ccpm): the selected layer's problems in the designer's words, and the
            variables, styles, and components it uses, with buttons that ask Claude Code to fix the
            layer or start a question about it (task 029). */}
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
// strip that keeps the button, and unfolds it again, the window giving up or taking back the
// chat's width. The chat stays in the page while folded, so that what the designer wrote in its
// field waits for them.
function ChatLane() {
  const [folded, setFolded] = createSignal(false);
  const turn = () => {
    const folding = !folded();
    setFolded(folding);
    widen((folding ? -1 : 1) * (CHAT_WIDTH_PX - FOLDED_CHAT_WIDTH_PX));
  };
  return (
    <section
      class={folded() ? "lane chat folded" : "lane chat"}
      style={{ width: `${folded() ? FOLDED_CHAT_WIDTH_PX : CHAT_WIDTH_PX}px` }}
      aria-labelledby="chat-title"
    >
      <h2 class="lane-title">
        <button
          type="button"
          class="fold"
          aria-expanded={folded() ? "false" : "true"}
          aria-controls="chat-body"
          title={folded() ? t("lanes.unfold") : t("lanes.fold")}
          onClick={turn}
        >
          <Show when={folded()} fallback={<Fold />}>
            <Unfold />
          </Show>
          <span id="chat-title">{t("lanes.chat")}</span>
        </button>
      </h2>
      <div id="chat-body" class="chat-body" hidden={folded()}>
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
  return (
    <Preferences preferences={[scheme]}>
      <main class="lanes">
        <Layers />
        <Inspect />
        <ChatLane />
        <Grip />
      </main>
    </Preferences>
  );
}
