// The values that a text style or an effect style gives a layer, and those that a layer holds, in
// one form, so that the organizer tells whether giving a layer a style keeps its look.
import type { CapturedStyle, TextOfPluginApi } from "../../protocol";
import { isJson, type Json } from "../design/capture";

/**
 * The text values that a text style gives a layer, each length in pixels: its line height is AUTO
 * where Figma lays the text out by its font.
 */
export type TextGiven = {
  fontFamily: string;
  fontStyle: string;
  fontSize: number;
  lineHeight: number | "AUTO";
  letterSpacing: number;
  paragraphSpacing: number;
  paragraphIndent: number;
  textCase: string;
  textDecoration: string;
  leadingTrim: string;
  listSpacing: number;
  hangingPunctuation: boolean;
  hangingList: boolean;
  textWrapStyle: string;
};

/**
 * The text values that a text layer holds, each length in pixels: its line height as Figma laid it
 * out, and whether Figma lays it out by its font; and its font's weight, which a variable may give.
 */
export type TextHeld = Omit<TextGiven, "lineHeight"> & {
  lineHeight: { px: number; isAuto: boolean };
  fontWeight: number;
};

// The fields of Figma's export of a text's values that a text style gives.
const STYLED_FIELDS = [
  "fontFamily",
  "fontStyle",
  "fontWeight",
  "fontSize",
  "lineHeightPx",
  "lineHeightUnit",
  "lineHeightPercentFontSize",
  "letterSpacing",
  "paragraphSpacing",
  "paragraphIndent",
  "listSpacing",
  "textCase",
  "textDecoration",
];

// Whether a range of the text's characters holds a value of its own of a field that a text style
// gives, by the overrides of Figma's export.
function isMixed(document: Json): boolean {
  const table = isJson(document.styleOverrideTable) ? document.styleOverrideTable : {};
  return Object.values(table).some(
    (override) => isJson(override) && STYLED_FIELDS.some((field) => field in override),
  );
}

/**
 * Gives the text values that the layer `document`, as Figma's export holds it, of the values
 * `ofPluginApi`, as the capture gives them, holds; or why it holds none to keep. Figma's export
 * leaves out a value where it holds its default.
 */
export function heldTextIn(document: Json, ofPluginApi: TextOfPluginApi): TextHeld | string {
  const { leadingTrim, hangingPunctuation, hangingList, textWrapStyle } = ofPluginApi;
  if (document.type !== "TEXT") return "which isn't a text";
  if (isMixed(document) || leadingTrim === "MIXED" || textWrapStyle === "MIXED") {
    return "whose characters hold text values of their own";
  }
  const style = isJson(document.style) ? document.style : {};
  const { fontFamily, fontStyle, fontWeight, fontSize, lineHeightPx } = style;
  if (
    typeof fontFamily !== "string" ||
    typeof fontStyle !== "string" ||
    typeof fontWeight !== "number" ||
    typeof fontSize !== "number" ||
    typeof lineHeightPx !== "number" ||
    leadingTrim === undefined ||
    hangingPunctuation === undefined ||
    hangingList === undefined ||
    textWrapStyle === undefined
  ) {
    return "whose font, its size, its line height in pixels, its vertical trim, its hanging punctuation, its hanging list, or its text wrap the capture doesn't give";
  }
  return {
    fontFamily,
    fontStyle,
    fontSize,
    lineHeight: { px: lineHeightPx, isAuto: style.lineHeightUnit === "INTRINSIC_%" },
    letterSpacing: (style.letterSpacing as number | undefined) ?? 0,
    paragraphSpacing: (style.paragraphSpacing as number | undefined) ?? 0,
    paragraphIndent: (style.paragraphIndent as number | undefined) ?? 0,
    textCase: (style.textCase as string | undefined) ?? "ORIGINAL",
    textDecoration: (style.textDecoration as string | undefined) ?? "NONE",
    leadingTrim,
    listSpacing: (style.listSpacing as number | undefined) ?? 0,
    hangingPunctuation,
    hangingList,
    textWrapStyle,
    fontWeight,
  };
}

/** Gives the text values that a text style made of a text that holds `held` gives a layer. */
export function givenByText(held: TextHeld): TextGiven {
  const { fontWeight: _, lineHeight, ...given } = held;
  return { ...given, lineHeight: lineHeight.isAuto ? "AUTO" : lineHeight.px };
}

// A length of Figma's Plugin API.
type Length = { unit: string; value: number };

// The values of a text style, as Figma's Plugin API gives them.
type StyleValues = Omit<TextGiven, "fontFamily" | "fontStyle" | "lineHeight" | "letterSpacing"> & {
  fontName: { family: string; style: string };
  lineHeight: Length;
  letterSpacing: Length;
};

// The length `length` in pixels, for a text of the size `fontSize`.
function pixelsOf({ unit, value }: Length, fontSize: number): number {
  return unit === "PERCENT" ? (value * fontSize) / 100 : value;
}

/** Gives the text values that the text style `style` of the file gives a layer. */
export function givenByStyle(style: CapturedStyle): TextGiven {
  const { fontName, fontSize, lineHeight, letterSpacing, ...rest } =
    style.values as unknown as StyleValues;
  return {
    fontFamily: fontName.family,
    fontStyle: fontName.style,
    fontSize,
    lineHeight: lineHeight.unit === "AUTO" ? "AUTO" : pixelsOf(lineHeight, fontSize),
    letterSpacing: pixelsOf(letterSpacing, fontSize),
    paragraphSpacing: rest.paragraphSpacing,
    paragraphIndent: rest.paragraphIndent,
    textCase: rest.textCase,
    textDecoration: rest.textDecoration,
    leadingTrim: rest.leadingTrim,
    listSpacing: rest.listSpacing,
    hangingPunctuation: rest.hangingPunctuation,
    hangingList: rest.hangingList,
    textWrapStyle: rest.textWrapStyle,
  };
}

/**
 * Whether two lengths of a text are the same. Figma's export gives a length that it works out,
 * such as a line height in percent, in pixels that it rounds, so the same length differs there by
 * less than a thousandth of a pixel.
 */
export function isSameLength(a: number, b: number): boolean {
  return Math.abs(a - b) < 0.001;
}

function isSameGiven(held: TextHeld, given: TextGiven, field: keyof TextGiven): boolean {
  if (field === "lineHeight") {
    const { lineHeight } = given;
    if (lineHeight === "AUTO") return held.lineHeight.isAuto;
    return isSameLength(held.lineHeight.px, lineHeight);
  }
  const [a, b] = [held[field], given[field]];
  return typeof a === "number" ? isSameLength(a, b as number) : a === b;
}

// The value of `field` that `values` hold, as JSON writes it.
function textOfField(values: TextHeld | TextGiven, field: keyof TextGiven): string {
  const value = values[field];
  return JSON.stringify(isJson(value) ? value.px : value);
}

/**
 * Gives the first field of the text values whose value that a text that holds `held` holds `given`
 * would change, with both values as JSON writes them, the line height in pixels; or undefined where
 * it keeps each.
 */
export function changedText(
  held: TextHeld,
  given: TextGiven,
): { field: string; held: string; given: string } | undefined {
  const fields = Object.keys(given) as Array<keyof TextGiven>;
  const field = fields.find((each) => !isSameGiven(held, given, each));
  if (field === undefined) return undefined;
  return { field, held: textOfField(held, field), given: textOfField(given, field) };
}

// The effect `effect`, of Figma's export or of its Plugin API, with each value that either leaves
// out where it holds its default, and each number as Figma keeps it, in 32 bits.
function effectOf(effect: Json): Json {
  const numbers = (value: unknown): unknown => {
    if (typeof value === "number") return Math.fround(value);
    if (!isJson(value)) return value;
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, numbers(item)]));
  };
  return numbers({
    type: effect.type,
    visible: effect.visible ?? true,
    color: effect.color,
    offset: effect.offset,
    radius: effect.radius,
    spread: effect.spread ?? 0,
    blendMode: effect.blendMode ?? "NORMAL",
    showShadowBehindNode: effect.showShadowBehindNode ?? false,
  }) as Json;
}

/**
 * Gives the effects of `holder`, a layer as Figma's export holds it or an effect style's values, in
 * one form, as JSON writes them, none where it holds none.
 */
export function effectsIn(holder: Json): string {
  const effects = Array.isArray(holder.effects) ? holder.effects.filter(isJson) : [];
  return JSON.stringify(effects.map(effectOf));
}

/** Gives whether each of the effects of `holder`, as effectsIn() reads it, is a shadow. */
export function isShadows(holder: Json): boolean {
  const effects = Array.isArray(holder.effects) ? holder.effects : [];
  return (
    effects.length > 0 &&
    effects.every(
      (effect) =>
        isJson(effect) && (effect.type === "DROP_SHADOW" || effect.type === "INNER_SHADOW"),
    )
  );
}
