// What the designer sees and does in the Variables, Styles, and Components tabs: what the file
// defines, each with its value or its look, how many layers it reaches, and its condition; tied both
// ways with the tree, which marks the layers of the one picked, as the tabs mark what the layer
// selected uses.
import type { JSX } from "@solidjs/web";
import { createSignal, For, Show, untrack } from "solid-js";
import type {
  Color,
  ComponentDefinition,
  Definitions,
  ShownValue,
  StyleDefinition,
  VariableDefinition,
} from "../../../plugins/utsushi/protocol";
import { ask } from "./api/plugin";
import { t } from "./i18n/language";
import { USE_MARK } from "./Layers";
import { framesRead, pick, picked, selectedLayer, selectedUse } from "./state/layers";

type Definition = Definitions[keyof Definitions][number];

// The layer of the tree whose uses the tabs mark: the one selected, or the use of a component that
// holds it, as the counts take the use for the layers inside it.
function markedLayer() {
  return selectedLayer() ?? selectedUse();
}

// The layer whose uses the tabs mark, where it uses any of `listed`.
function userAmong(listed: Definition[]) {
  const layer = markedLayer();
  return layer !== undefined && listed.some(({ layers }) => layers.includes(layer.id))
    ? layer
    : undefined;
}

// Figma keeps a number in 32 bits, so 1.2 comes as 1.2000000476837158.
function rounded(value: number): number {
  return Math.round(value * 100) / 100;
}

function ColorValue(props: { color: Color }) {
  const channels = () =>
    [props.color.r, props.color.g, props.color.b].map((c) => Math.round(c * 255));
  const hex = () =>
    channels()
      .map((channel) => channel.toString(16).padStart(2, "0"))
      .join("");
  const percent = () => rounded(props.color.a * 100);
  return (
    <>
      <span
        class="swatch"
        aria-hidden="true"
        style={{ background: `rgb(${channels().join(" ")} / ${percent()}%)` }}
      />
      {`#${hex().toUpperCase()}${percent() < 100 ? ` ${percent()}%` : ""}`}
    </>
  );
}

function wordsOf(value: number | string | boolean): string {
  return String(typeof value === "number" ? rounded(value) : value);
}

function Value(props: { value: NonNullable<ShownValue["value"]> }) {
  const color = () => (typeof props.value === "object" ? props.value : undefined);
  return (
    <Show when={color()} fallback={wordsOf(props.value as number | string | boolean)}>
      {(given) => <ColorValue color={given()} />}
    </Show>
  );
}

// The value of a variable in each mode of its collection, the mode named where there are several.
function Values(props: { variable: VariableDefinition }) {
  return (
    <For each={props.variable.values}>
      {(shown) => (
        <span class="value">
          {props.variable.values.length > 1 ? t("definitions.inMode", shown.mode) : ""}
          <Show when={shown.value !== undefined} fallback={t("definitions.ofLibrary")}>
            <Value value={shown.value!} />
          </Show>
          {shown.standsFor === undefined ? "" : t("definitions.standsFor", shown.standsFor)}
        </span>
      )}
    </For>
  );
}

// The part of the values of Figma's TextStyle that tells the designer the style.
type TextValues = {
  fontName: { family: string; style: string };
  fontSize: number;
  lineHeight: Length;
  letterSpacing: Length;
};
type Length = { unit: "AUTO" } | { unit: "PIXELS" | "PERCENT"; value: number };

function lengthOf(length: Length): string {
  if (length.unit === "AUTO") return t("definitions.autoHeight");
  return `${rounded(length.value)}${length.unit === "PIXELS" ? " px" : "%"}`;
}

function textLookOf(values: TextValues): string {
  const { fontName, fontSize, lineHeight, letterSpacing } = values;
  return t(
    "definitions.textStyle",
    `${fontName.family} ${fontName.style}`,
    rounded(fontSize),
    lengthOf(lineHeight),
    lengthOf(letterSpacing),
  );
}

// The part of Figma's Effect that tells the designer the effect: a shadow's offset and color, and
// the radius of a shadow or a blur.
type Effect = {
  type:
    | "DROP_SHADOW"
    | "INNER_SHADOW"
    | "LAYER_BLUR"
    | "BACKGROUND_BLUR"
    | "NOISE"
    | "TEXTURE"
    | "GLASS"
    | "SHADER";
  visible: boolean;
  offset?: { x: number; y: number };
  color?: Color;
  radius?: number;
  spread?: number;
};

function EffectLook(props: { effect: Effect }) {
  const words = () => {
    const { type, offset, radius = 0, spread = 0 } = props.effect;
    const name = t(`definitions.effects.${type}`);
    if (offset !== undefined) {
      const [x, y, blur, by] = [offset.x, offset.y, radius, spread].map(rounded) as [
        number,
        number,
        number,
        number,
      ];
      return t("definitions.shadow", name, x, y, blur, by);
    }
    return radius > 0 ? t("definitions.blur", name, rounded(radius)) : name;
  };
  return (
    <span class="value">
      {words()}
      <Show when={props.effect.offset && props.effect.color}>
        {(color) => <ColorValue color={color()} />}
      </Show>
    </span>
  );
}

function StyleLook(props: { style: StyleDefinition }) {
  const effects = () => (props.style.values.effects as Effect[]).filter(({ visible }) => visible);
  return (
    <Show
      when={props.style.type === "EFFECT"}
      fallback={<span class="value">{textLookOf(props.style.values as TextValues)}</span>}
    >
      <For each={effects()} fallback={<span class="value">{t("definitions.noEffect")}</span>}>
        {(effect) => <EffectLook effect={effect} />}
      </For>
    </Show>
  );
}

// The component as Figma draws it, each asked for on its own, so that one that Figma fails to draw
// leaves the others shown.
function ComponentLook(props: { component: ComponentDefinition }) {
  // null where Figma drew none, and undefined until it answers.
  const [png, setPng] = createSignal<string | null | undefined>(undefined);
  void ask("look", { layers: [untrack(() => props.component.id)] }).then((answer) =>
    setPng("failed" in answer ? null : answer.layers[0]!.png),
  );
  return (
    <>
      <Show when={png()}>
        {(data) => <img class="look" alt="" src={`data:image/png;base64,${data()}`} />}
      </Show>
      <Show when={png() === null}>
        <span class="value">{t("definitions.notDrawn")}</span>
      </Show>
      <Show when={props.component.variants.length > 0}>
        <span class="value">{t("definitions.variants", props.component.variants.join(" · "))}</span>
      </Show>
    </>
  );
}

// One of what the file defines, its value or look in `children`, which a click picks.
function Item(props: { definition: Definition; same: string[]; children: JSX.Element }) {
  return (
    <li>
      <button
        type="button"
        class="definition"
        aria-pressed={picked()?.id === props.definition.id ? "true" : "false"}
        onClick={() => pick(props.definition)}
      >
        <span class="head">
          <Show when={userAmong([props.definition])}>
            {(layer) => (
              <span class="mark use" role="img" aria-label={t("definitions.usedBy", layer().name)}>
                {USE_MARK}
              </span>
            )}
          </Show>
          <span class="definition-name">{props.definition.name}</span>
          <span class="count">{t("definitions.layers", props.definition.layers.length)}</span>
        </span>
        {props.children}
        <Show when={props.definition.layers.length === 0}>
          <span class="state">{t("definitions.unused")}</span>
        </Show>
        <Show when={props.same.length > 0}>
          <span class="state">{t("definitions.same", props.same.join(" · "))}</span>
        </Show>
      </button>
    </li>
  );
}

// What the tab `kind` lists and what its counts cover, over the list `children` makes of what the
// file defines.
function Tab<K extends keyof Definitions>(props: {
  kind: K;
  children: (listed: Definitions[K]) => JSX.Element;
}) {
  const kind = (): keyof Definitions => props.kind;
  return (
    <Show when={framesRead()} fallback={<p class="notice">{t("definitions.notShown")}</p>}>
      {(read) => (
        <div class="definitions">
          <p class="scope">{t(`definitions.lists.${kind()}`)}</p>
          <p class="scope">
            {t(
              "definitions.counts",
              read()
                .frames.map(({ name }) => name)
                .join(" · "),
            )}
          </p>
          <Show when={userAmong(read().definitions[kind()])}>
            {(layer) => (
              <p class="scope">
                <span class="mark use" aria-hidden="true">
                  {USE_MARK}
                </span>
                {t("definitions.usedBy", layer().name)}
              </p>
            )}
          </Show>
          <Show
            when={read().definitions[props.kind].length > 0}
            fallback={<p>{t(`definitions.empty.${kind()}`)}</p>}
          >
            {props.children(read().definitions[props.kind])}
          </Show>
        </div>
      )}
    </Show>
  );
}

// The things of `listed` under a heading for each group that `groupOf` gives, in their order.
function Groups<T>(props: {
  listed: T[];
  groupOf: (thing: T) => string;
  children: (thing: T) => JSX.Element;
}) {
  const names = () => [...new Set(props.listed.map((thing) => props.groupOf(thing)))];
  return (
    <For each={names()}>
      {(name) => (
        <>
          <h4>{name}</h4>
          <ul>
            <For each={props.listed.filter((thing) => props.groupOf(thing) === name)}>
              {(thing) => props.children(thing)}
            </For>
          </ul>
        </>
      )}
    </For>
  );
}

/** The Variables tab: every variable of the file, by its collection. */
export function Variables() {
  return (
    <Tab kind="variables">
      {(listed) => (
        <Groups listed={listed} groupOf={({ collection }) => collection}>
          {(variable) => (
            <Item definition={variable} same={variable.same}>
              <Values variable={variable} />
            </Item>
          )}
        </Groups>
      )}
    </Tab>
  );
}

/** The Styles tab: every text style and effect style of the file, by its type. */
export function Styles() {
  return (
    <Tab kind="styles">
      {(listed) => (
        <Groups listed={listed} groupOf={({ type }) => t(`definitions.styleTypes.${type}`)}>
          {(style) => (
            <Item definition={style} same={style.same}>
              <StyleLook style={style} />
            </Item>
          )}
        </Groups>
      )}
    </Tab>
  );
}

/** The Components tab: each component that the frames shown use. */
export function Components() {
  return (
    <Tab kind="components">
      {(listed) => (
        <ul>
          <For each={listed}>
            {(component) => (
              <Item definition={component} same={[]}>
                <ComponentLook component={component} />
              </Item>
            )}
          </For>
        </ul>
      )}
    </Tab>
  );
}
