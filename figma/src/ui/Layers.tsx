// What the designer sees and does in the layer lane: the layers of the frames selected in Figma as a
// tree, each marked with its condition for building by its shape and its words as well as its
// color, each that holds layers with the count of each condition inside it, each that uses what the
// designer picked of the file marked so, a filter that leaves the layers with a problem, and a click that selects a layer in Figma.
import { Tree, TreeGroup, TreeItem, TreeItemIndicator, TreeItemLabel } from "@ui-sdk/solid/tree";
import { For, Match, onCleanup, Show, Switch } from "solid-js";
import type { Condition, LayerCondition } from "../../../plugins/utsushi/protocol";
import { t } from "./i18n/language";
import {
  expanded,
  follow,
  isFiltered,
  lane,
  picked,
  selectLayer,
  type Lane,
  selected,
  setExpanded,
  setFiltered,
} from "./state/layers";

// The shape of each condition's mark, which tells the conditions apart without their colors.
const MARKS: Record<Condition, string> = { blocks: "✕", improve: "▲", fine: "✓" };

const CONDITIONS = Object.keys(MARKS) as Condition[];

/**
 * The mark of `condition`, which a screen reader reads as its words, so that the designer knows it
 * wherever it shows.
 */
export function Mark(props: { condition: Condition }) {
  return (
    <span
      class={`mark ${props.condition}`}
      role="img"
      aria-label={t(`layers.conditions.${props.condition}`)}
    >
      {MARKS[props.condition]}
    </span>
  );
}

/** The mark that ties a layer to what it uses of the file, in the tree and in the tabs alike. */
export const USE_MARK = "◆";

// The marks with their words, so that the designer reads what each shape stands for.
function Legend() {
  return (
    <ul class="legend" aria-label={t("layers.legend")}>
      <For each={CONDITIONS}>
        {(condition) => (
          <li>
            <span class={`mark ${condition}`} aria-hidden="true">
              {MARKS[condition]}
            </span>
            {t(`layers.conditions.${condition}`)}
          </li>
        )}
      </For>
      <Show when={picked()}>
        {(definition) => (
          <li>
            <span class="mark use" aria-hidden="true">
              {USE_MARK}
            </span>
            {t("layers.uses", definition().name)}
          </li>
        )}
      </Show>
    </ul>
  );
}

// The count of each condition inside the layer, each that isn't 0 by its mark.
function Counts(props: { inside: LayerCondition["inside"] }) {
  const said = () =>
    t("layers.inside", props.inside.blocks, props.inside.improve, props.inside.fine);
  return (
    <span class="counts" role="img" aria-label={said()} title={said()}>
      <For each={CONDITIONS.filter((condition) => props.inside[condition] > 0)}>
        {(condition) => (
          <span class={`count ${condition}`}>
            {MARKS[condition]}
            {props.inside[condition]}
          </span>
        )}
      </For>
    </span>
  );
}

// The layer's condition and each reason for it, a line each, as a tooltip.
function reasonsOf(layer: LayerCondition): string {
  const reasons = layer.reasons.map((reason) => t(`layers.rules.${reason}`));
  return [t(`layers.conditions.${layer.condition}`), ...reasons].join("\n");
}

/** Whether the layer holds layers in the file, whether or not the filter shows them. */
export function holdsLayers(layer: LayerCondition): boolean {
  return CONDITIONS.some((condition) => layer.inside[condition] > 0);
}

// A layer of the tree, with its layers under it, where it shows any.
function Row(props: { layer: LayerCondition }) {
  return (
    <TreeItem value={props.layer.id} label={props.layer.name} class="row">
      <div class="line">
        <Show when={props.layer.children.length > 0} fallback={<span class="twisty" />}>
          <TreeItemIndicator class="twisty" />
        </Show>
        <TreeItemLabel class="label" title={reasonsOf(props.layer)}>
          <Mark condition={props.layer.condition} />
          <span class="layer-name">{props.layer.name}</span>
          <Show when={picked()?.layers.includes(props.layer.id)}>
            <span class="mark use" role="img" aria-label={t("layers.uses", picked()!.name)}>
              {USE_MARK}
            </span>
          </Show>
          <Show when={holdsLayers(props.layer)}>
            <Counts inside={props.layer.inside} />
          </Show>
        </TreeItemLabel>
      </div>
      <Show when={props.layer.children.length > 0}>
        <TreeGroup class="group">
          <For each={props.layer.children}>{(child) => <Row layer={child} />}</For>
        </TreeGroup>
      </Show>
    </TreeItem>
  );
}

function hasProblem(layer: LayerCondition): boolean {
  return layer.condition !== "fine" || layer.inside.blocks + layer.inside.improve > 0;
}

// The layers with a problem, each with those of its layers that have one or hold one.
function problemsOf(layers: LayerCondition[]): LayerCondition[] {
  return layers
    .filter(hasProblem)
    .map((layer) => ({ ...layer, children: problemsOf(layer.children) }));
}

// The tree of `frames`, each layer of which the designer selects in Figma by a click, or by Enter or
// Space once the arrow keys bring the focus to it; with a filter that leaves the layers with a
// problem and the layers that hold them.
function LayerTree(props: { frames: LayerCondition[] }) {
  const shown = () => (isFiltered() ? problemsOf(props.frames) : props.frames);
  return (
    <>
      <div class="filter-bar">
        <Legend />
        <label class="filter">
          <input
            type="checkbox"
            checked={isFiltered()}
            onChange={(event) => setFiltered(event.currentTarget.checked)}
          />
          {t("layers.problemsOnly")}
        </label>
      </div>
      <Show when={shown().length > 0} fallback={<p class="notice">{t("layers.noProblems")}</p>}>
        <Tree
          class="tree"
          aria-label={t("layers.tree")}
          value={selected()}
          onValueChange={(value) => {
            if (value !== null) void selectLayer(value);
          }}
          expanded={expanded()}
          onExpandedChange={setExpanded}
          expandOnPress={false}
        >
          <For each={shown()}>{(frame) => <Row layer={frame} />}</For>
        </Tree>
      </Show>
    </>
  );
}

// What the lane shows, where it's of the kind `is`, or undefined where it's of another.
function shownAs<K extends Lane["is"]>(is: K): Extract<Lane, { is: K }> | undefined {
  const shown = lane();
  return shown.is === is ? (shown as Extract<Lane, { is: K }>) : undefined;
}

/**
 * The layer lane: under its name, the tree of the frames selected in Figma, which it follows while
 * it shows; or what keeps it from showing them, such as no frame selected.
 */
export function Layers() {
  onCleanup(follow());
  return (
    <section class="lane layers" aria-labelledby="layers-title">
      <h2 id="layers-title" class="lane-title">
        {t("lanes.layers")}
      </h2>
      <div class="panel">
        <Switch>
          <Match when={shownAs("offline")}>
            <p class="notice">{t("layers.offline")}</p>
          </Match>
          <Match when={shownAs("none")}>
            <p class="notice">{t("layers.none")}</p>
          </Match>
          <Match when={shownAs("reading")}>
            {(reading) => (
              <p class="notice">
                {t(
                  "layers.reading",
                  reading()
                    .frames.map(({ name }) => name)
                    .join(" · "),
                )}
              </p>
            )}
          </Match>
          <Match when={shownAs("failed")}>
            {(failed) => <p class="notice">{t("layers.failed", failed().said)}</p>}
          </Match>
          <Match when={shownAs("read")}>{(read) => <LayerTree frames={read().frames} />}</Match>
        </Switch>
      </div>
    </section>
  );
}
