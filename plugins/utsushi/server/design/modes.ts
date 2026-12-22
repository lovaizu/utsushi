// How the file keeps its widths and themes, and how a name tells its width or theme: the form of the
// plugin data that holds them, the end of a name that marks each, and the facts about them that the
// file doesn't hold.

/**
 * A width or a theme of the design, as the file keeps it: its kind, its name, which a Figma mode of
 * the same name stands for, the end of a name that marks it, and, for a width, the width in pixels
 * at which it starts, where the designer gave it.
 */
export type Mode = { kind: "width" | "theme"; name: string; suffix: string; start?: number };

/**
 * The form of the plugin data that keeps the modes, `{ "form": 1, "modes": [<Mode>, ...] }`, whose
 * number grows with each change of the form, so that a later Utsushi reads what an earlier one kept.
 */
export const MODES_FORM = 1;

/** Kept modes that don't take MODES_FORM's form, named with what the form takes. */
export class WrongModes extends Error {}

function isMode(value: unknown): value is Mode {
  if (typeof value !== "object" || value === null) return false;
  const { kind, name, suffix, start } = value as Record<string, unknown>;
  if (typeof name !== "string" || name === "" || typeof suffix !== "string" || suffix === "") {
    return false;
  }
  if (kind === "theme") return start === undefined;
  return kind === "width" && (start === undefined || (typeof start === "number" && start >= 0));
}

/**
 * Gives the modes that the plugin data `kept` holds, none where it's empty, as in a file that keeps
 * none. Throws WrongModes, naming the form, where it isn't JSON of MODES_FORM's form, or where two
 * modes share a name.
 */
export function modesOf(kept: string): Mode[] {
  if (kept === "") return [];
  let value: unknown;
  try {
    value = JSON.parse(kept);
  } catch {
    value = undefined;
  }
  const { form, modes } = (value ?? {}) as Record<string, unknown>;
  if (form !== MODES_FORM || !Array.isArray(modes) || !modes.every(isMode)) {
    throw new WrongModes(
      `the widths and themes that the file keeps must be { "form": ${MODES_FORM}, "modes": [...] }, each mode with its "kind" of width or theme, "name", "suffix", and, for a width, the "start" in pixels where it's known`,
    );
  }
  const names = modes.map(({ name }) => name);
  const twice = names.find((name, at) => names.indexOf(name) !== at);
  if (twice !== undefined) {
    throw new WrongModes(`the widths and themes that the file keeps name "${twice}" twice`);
  }
  return modes.map(({ kind, name, suffix, start }) =>
    start === undefined ? { kind, name, suffix } : { kind, name, suffix, start },
  );
}

/**
 * Gives the mode of `kind`, or of either kind where `kind` is undefined, whose suffix ends `name`,
 * the longest where several do, and the name without it; or undefined where none does, or where the
 * suffix is the whole name.
 */
export function suffixOf(
  name: string,
  modes: Mode[],
  kind?: Mode["kind"],
): { mode: Mode; base: string } | undefined {
  const ending = modes
    .filter((mode) => (kind === undefined || mode.kind === kind) && name.endsWith(mode.suffix))
    .filter((mode) => mode.suffix.length < name.length)
    .toSorted((a, b) => b.suffix.length - a.suffix.length)[0];
  return ending === undefined
    ? undefined
    : { mode: ending, base: name.slice(0, -ending.suffix.length) };
}

/**
 * Gives the facts about the modes that the code needs and the file doesn't hold: the widths and
 * themes themselves, where the file keeps none, and where each width starts, where it isn't kept.
 */
export function modeLacksOf(modes: Mode[]): string[] {
  if (modes.length === 0) {
    return [
      "the widths and themes of the design, the end of a name of a frame or a variable that marks each, and where each width starts",
    ];
  }
  return modes
    .filter((mode) => mode.kind === "width" && mode.start === undefined)
    .map((mode) => `where the width "${mode.name}" starts, in pixels`);
}
