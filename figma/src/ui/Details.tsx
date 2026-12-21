// What the designer sees and does in the Details tab: why the layer selected has its mark, in their
// words, what it uses of the file, and the buttons that bring it to Claude Code.
import { For, Show } from "solid-js";
import { USE_KINDS, type LayerCondition, type Use } from "../../../plugins/utsushi/protocol";
import { t } from "./i18n/language";
import { holdsLayers, Mark } from "./Layers";
import { send } from "./state/conversation";
import { selectedLayer, selectedUse, selection } from "./state/layers";

function nameOf(use: Use): string {
  return use.kind === "component" && use.variant !== undefined
    ? t("details.variant", use.name, use.variant)
    : use.name;
}

// Where the condition of the layer selected shows, as it lies inside the use of a component `use`,
// whose layers the tree doesn't show; or that the designer selects a layer, where none such is.
function NotShown() {
  return (
    <Show when={selectedUse()} fallback={<p class="notice">{t("details.none")}</p>}>
      {(use) => <p class="notice">{t("details.insideUse", selection()[0]!.name, use().name)}</p>}
    </Show>
  );
}

// Each problem of the layer: what it is, as the tree's tooltip says it, and what it means for the
// code, with how the designer mends it.
function Problems(props: { layer: LayerCondition }) {
  return (
    <Show when={props.layer.reasons.length > 0}>
      <h4>{t("details.problems")}</h4>
      <ul class="problems">
        <For each={props.layer.reasons}>
          {(reason) => (
            <li>
              <strong>{t(`layers.rules.${reason}`)}</strong>
              <p>{t(`details.rules.${reason}`)}</p>
            </li>
          )}
        </For>
      </ul>
    </Show>
  );
}

// What the layer uses, under the name of the tab that lists each kind of the file's, each kind that
// it uses none of left out.
function Uses(props: { uses: Use[] }) {
  const kinds = () => USE_KINDS.filter((kind) => props.uses.some((use) => use.kind === kind));
  return (
    <>
      <h4>{t("details.uses")}</h4>
      <Show when={props.uses.length > 0} fallback={<p class="none">{t("details.usesNone")}</p>}>
        <dl class="uses">
          <For each={kinds()}>
            {(kind) => (
              <>
                <dt>{t(`lanes.${kind}s`)}</dt>
                <For each={props.uses.filter((use) => use.kind === kind)}>
                  {(use) => <dd>{nameOf(use)}</dd>}
                </For>
              </>
            )}
          </For>
        </dl>
      </Show>
    </>
  );
}

/**
 * The Details tab, which `openChat` lets show the chat, and `focusMessage` lets the designer write
 * in it at once, as the chat may be folded away when they turn to Claude Code from a layer.
 */
export function Details(props: { openChat: () => void; focusMessage: () => void }) {
  const fix = (layer: LayerCondition) => {
    props.openChat();
    const problems = layer.reasons.map((reason) => t(`layers.rules.${reason}`));
    void send(t("details.sends.fix", layer.name, problems), [{ id: layer.id, name: layer.name }]);
  };
  const ask = () => {
    props.openChat();
    props.focusMessage();
  };
  return (
    <Show when={selectedLayer()} fallback={<NotShown />}>
      {(layer) => (
        <article class="details">
          <h3>
            <Mark condition={layer().condition} />
            <span class="layer-name">{layer().name}</span>
          </h3>
          <p class="summary">{t(`details.summary.${layer().condition}`)}</p>
          <Show when={holdsLayers(layer())}>
            <p class="inside">
              {t(
                "layers.inside",
                layer().inside.blocks,
                layer().inside.improve,
                layer().inside.fine,
              )}
            </p>
          </Show>
          <Problems layer={layer()} />
          <Uses uses={layer().uses ?? []} />
          <div class="ask" role="group" aria-label={t("details.actions")}>
            <Show when={layer().reasons.length > 0}>
              <button type="button" onClick={() => fix(layer())}>
                {t("details.fix")}
              </button>
            </Show>
            <button type="button" onClick={ask}>
              {t("details.ask")}
            </button>
          </div>
        </article>
      )}
    </Show>
  );
}
