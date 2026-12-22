// How the plugin UI's icons look: Lucide's, drawn in lines of the text's color on a grid of 24,
// shown 16px square, and hidden from screen readers, as the control that holds one names it; as
// spot's page draws them. Each is Lucide's own drawing, the shapes that its framework-free package
// gives, so the bundle carries only the icons shown.
import type { JSX } from "@solidjs/web";
import { dynamic } from "@solidjs/web";
import { For } from "solid-js";
import {
  Eraser as EraserNode,
  Globe as GlobeNode,
  Monitor,
  Moon as MoonNode,
  PanelRightClose,
  PanelRightOpen,
  Sun as SunNode,
} from "lucide";

// A drawing of Lucide's: each shape, by its SVG tag, with its attributes.
type Drawing = [tag: string, attributes: Record<string, string | number | undefined>][];

// The icon of `drawing`.
function Icon(props: { drawing: Drawing }): JSX.Element {
  return (
    <svg
      class="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <For each={props.drawing}>
        {(shape) => {
          const Shape = dynamic(() => shape[0]);
          return <Shape {...shape[1]} />;
        }}
      </For>
    </svg>
  );
}

/** A sun: a disc and its rays. */
export const Sun = () => <Icon drawing={SunNode} />;

/** A crescent moon. */
export const Moon = () => <Icon drawing={MoonNode} />;

/** A screen on its stand, as the plugin UI follows the system. */
export const Screen = () => <Icon drawing={Monitor} />;

/** A globe, as the plugin UI speaks one language of the world's. */
export const Globe = () => <Icon drawing={GlobeNode} />;

/** An eraser, as its button wipes the talk off the plugin UI. */
export const Eraser = () => <Icon drawing={EraserNode} />;

/** A panel at the right closing, as its button folds the chat lane away. */
export const Fold = () => <Icon drawing={PanelRightClose} />;

/** A panel at the right opening, as its button unfolds the chat lane. */
export const Unfold = () => <Icon drawing={PanelRightOpen} />;
