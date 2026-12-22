// Which values of the file are tokens, and how each goes: the category and the type of each token,
// its tier, its value in each width and theme, and the name by which a layer or another token
// refers to it; and the name of each other variable and style, which goes with its raw value.
import type { CapturedCollection, CapturedStyle, CapturedVariable } from "../../protocol";
import { aliasOf, boundInStyle, withoutBound, type Bound } from "./bound";
import { isJson } from "./capture";
import { suffixOf, type Mode } from "./modes";

/** The categories of tokens that docs/architecture.md's Concept model fixes. */
export type Category =
  | "Colors"
  | "Spacing"
  | "Sizes"
  | "Radii"
  | "Stroke widths"
  | "Opacity"
  | "Font family"
  | "Font weight"
  | "Font size"
  | "Line height"
  | "Letter spacing"
  | "Paragraph spacing"
  | "Text styles"
  | "Effect styles";

/** The name that the file gives a value: a token's, or a style's or a variable's that isn't one. */
export type Name = { token: string } | { style: string } | { variable: string };

/** A value that couldn't be read: the layer it belongs to, where it does, its kind, and why. */
export type Unread = { layer?: string; kind: string; why: string };

/**
 * A token: its name, its category, its type in the Design Tokens Format Module, and, for a variable,
 * its tier, its collection, and its scopes; its value, where it holds one in every width and theme,
 * or its value in each, by the name of the width or the theme; each value as Figma gives it, or a
 * reference to the token or the variable it stands for; and, for a style, the name of each value of
 * it that a variable gives, by the value's path.
 */
export type Token = {
  name: string;
  category: Category;
  type: string;
  tier?: "primitive" | "semantic";
  collection?: string;
  scopes?: string[];
  value?: unknown;
  values?: Record<string, unknown>;
  names?: Record<string, Name>;
};

// The type of each category's tokens, and Figma's types of the variables that define them.
const CATEGORIES: Record<Exclude<Category, "Text styles" | "Effect styles">, [string, string[]]> = {
  Colors: ["color", ["COLOR"]],
  Spacing: ["dimension", ["FLOAT"]],
  Sizes: ["dimension", ["FLOAT"]],
  Radii: ["dimension", ["FLOAT"]],
  "Stroke widths": ["dimension", ["FLOAT"]],
  Opacity: ["number", ["FLOAT"]],
  "Font family": ["fontFamily", ["STRING"]],
  "Font weight": ["fontWeight", ["FLOAT", "STRING"]],
  "Font size": ["dimension", ["FLOAT"]],
  "Line height": ["dimension", ["FLOAT"]],
  "Letter spacing": ["dimension", ["FLOAT"]],
  "Paragraph spacing": ["dimension", ["FLOAT"]],
};

type VariableCategory = keyof typeof CATEGORIES;

// The category of the values of each field that Figma binds a variable to.
const FIELDS: Record<string, VariableCategory> = {
  color: "Colors",
  fills: "Colors",
  strokes: "Colors",
  itemSpacing: "Spacing",
  counterAxisSpacing: "Spacing",
  paddingLeft: "Spacing",
  paddingRight: "Spacing",
  paddingTop: "Spacing",
  paddingBottom: "Spacing",
  width: "Sizes",
  height: "Sizes",
  minWidth: "Sizes",
  maxWidth: "Sizes",
  minHeight: "Sizes",
  maxHeight: "Sizes",
  topLeftRadius: "Radii",
  topRightRadius: "Radii",
  bottomLeftRadius: "Radii",
  bottomRightRadius: "Radii",
  strokeWeight: "Stroke widths",
  strokeTopWeight: "Stroke widths",
  strokeRightWeight: "Stroke widths",
  strokeBottomWeight: "Stroke widths",
  strokeLeftWeight: "Stroke widths",
  opacity: "Opacity",
  fontFamily: "Font family",
  fontWeight: "Font weight",
  fontStyle: "Font weight",
  fontSize: "Font size",
  lineHeight: "Line height",
  letterSpacing: "Letter spacing",
  paragraphSpacing: "Paragraph spacing",
};

/** The category of the values of each scope of Figma's variables, by the scope's name. */
export const SCOPES: Record<string, VariableCategory> = {
  ALL_FILLS: "Colors",
  FRAME_FILL: "Colors",
  SHAPE_FILL: "Colors",
  TEXT_FILL: "Colors",
  STROKE_COLOR: "Colors",
  EFFECT_COLOR: "Colors",
  GAP: "Spacing",
  WIDTH_HEIGHT: "Sizes",
  CORNER_RADIUS: "Radii",
  STROKE_FLOAT: "Stroke widths",
  OPACITY: "Opacity",
  FONT_FAMILY: "Font family",
  FONT_WEIGHT: "Font weight",
  FONT_STYLE: "Font weight",
  FONT_SIZE: "Font size",
  LINE_HEIGHT: "Line height",
  LETTER_SPACING: "Letter spacing",
  PARAGRAPH_SPACING: "Paragraph spacing",
};

/**
 * Orders two things by their names, by the code points of each, so that the order is the same on
 * every machine, whatever its language.
 */
export function byName(a: { name: string }, b: { name: string }): number {
  if (a.name === b.name) return 0;
  return a.name < b.name ? -1 : 1;
}

/** The id of each variable that `variable` stands for in any Figma mode. */
export function aliasesIn(variable: CapturedVariable): string[] {
  return Object.values(variable.valuesByMode).flatMap((value) => aliasOf(value) ?? []);
}

/** What tokensOf() gives. */
export type Tokens = {
  /** The tokens of the variables that the values use, by name. */
  tokens: Token[];
  /** The name of the variable of each id, or undefined where the capture holds no such variable. */
  nameOf: (id: string) => Name | undefined;
  /** The facts about the variables' modes that the file doesn't hold. */
  lacks: string[];
  /** The variables that couldn't be read as tokens, with why. */
  unread: Unread[];
};

// The variables used, each bound variable and each that one of them stands for in turn.
function usedOf(byId: Map<string, CapturedVariable>, bound: Iterable<string>): CapturedVariable[] {
  const used = new Map<string, CapturedVariable>();
  const left = [...bound];
  for (let id = left.pop(); id !== undefined; id = left.pop()) {
    const variable = byId.get(id);
    if (variable === undefined || used.has(id)) continue;
    used.set(id, variable);
    left.push(...aliasesIn(variable));
  }
  // The sort keeps the order in which the bindings name variables of one name.
  return [...used.values()].toSorted(byName);
}

/**
 * The category of each variable used: from the fields it's bound to, or else from those of the
 * variables that stand for it, each narrowed to the categories that its type defines, and, where
 * that leaves several, to those of its scopes; or else from its scopes alone, where they give one.
 * Null where none or several are left.
 */
function categoriesOf(
  used: CapturedVariable[],
  fields: Map<string, Set<string>>,
  unread: Unread[],
): Map<string, VariableCategory | null> {
  const byId = new Map(used.map((variable) => [variable.id, variable]));
  const standing = new Map<string, string[]>();
  for (const variable of used) {
    for (const id of aliasesIn(variable))
      standing.set(id, [...(standing.get(id) ?? []), variable.id]);
  }
  const found = new Map<string, VariableCategory | null>();
  const narrowed = (variable: CapturedVariable, from: Set<VariableCategory>) => {
    const fitting = [...from].filter((category) =>
      CATEGORIES[category][1].includes(variable.resolvedType),
    );
    const scoped = fitting.filter((category) =>
      variable.scopes.some((scope) => SCOPES[scope] === category),
    );
    const left = fitting.length > 1 ? scoped : fitting;
    if (left.length === 1) return left[0]!;
    if (fitting.length > 1) {
      unread.push({
        kind: "token",
        why: `the variable "${variable.name}" gives values of ${fitting.join(", ")}, and its scopes don't tell which of them it's for, so it goes as a raw value with its name`,
      });
    }
    return null;
  };
  const categoryOf = (variable: CapturedVariable, seen: Set<string>): VariableCategory | null => {
    if (found.has(variable.id)) return found.get(variable.id)!;
    const bound = [...(fields.get(variable.id) ?? [])].flatMap((field) => FIELDS[field] ?? []);
    let category: VariableCategory | null = null;
    if (bound.length > 0) category = narrowed(variable, new Set(bound));
    else {
      const standers = (standing.get(variable.id) ?? []).filter((id) => !seen.has(id));
      const fromScopes = new Set(variable.scopes.flatMap((scope) => SCOPES[scope] ?? []));
      const fromStanders = standers.flatMap(
        (id) => categoryOf(byId.get(id)!, new Set([...seen, variable.id])) ?? [],
      );
      if (fromStanders.length > 0) category = narrowed(variable, new Set(fromStanders));
      else if (fromScopes.size === 1) category = narrowed(variable, fromScopes);
    }
    found.set(variable.id, category);
    return category;
  };
  for (const variable of used) categoryOf(variable, new Set());
  return found;
}

/** A variable used, as a member of the token that it gives its value to in one mode, or in all. */
type Member = { variable: CapturedVariable; token: string; collection: string; mode?: string };

// Where the variable's name or its collection's name ends with the suffix of a mode, the name of the
// token, the name of its collection, and the mode, the suffix left off.
function memberOf(
  variable: CapturedVariable,
  collection: CapturedCollection,
  modes: Mode[],
): Member {
  const own = suffixOf(variable.name, modes);
  if (own !== undefined) {
    return { variable, token: own.base, collection: collection.name, mode: own.mode.name };
  }
  const ofCollection = suffixOf(collection.name, modes);
  if (ofCollection !== undefined) {
    return {
      variable,
      token: variable.name,
      collection: ofCollection.base,
      mode: ofCollection.mode.name,
    };
  }
  return { variable, token: variable.name, collection: collection.name };
}

// The variable as a member of its token: under its own name where its collection has several Figma
// modes, which give its values in each width and theme, or else as memberOf() gives it.
function memberIn(
  variable: CapturedVariable,
  collection: CapturedCollection,
  modes: Mode[],
): Member {
  return collection.modes.length > 1
    ? { variable, token: variable.name, collection: collection.name }
    : memberOf(variable, collection, modes);
}

/**
 * Gives the name of the token that the variable `variable` of `collection` gives its value to, as
 * the design read names it, where it goes as a token.
 */
export function tokenNameOf(
  variable: CapturedVariable,
  collection: CapturedCollection,
  modes: Mode[],
): string {
  return memberIn(variable, collection, modes).token;
}

// Which width or theme each Figma mode of `collections` stands for, where the file keeps none of
// its name, once for each mode of each collection, in the order of the collections and their modes.
function modeLacksIn(collections: CapturedCollection[], modes: Mode[]): string[] {
  const kept = new Set(modes.map(({ name }) => name));
  return [...new Set(collections)]
    .filter((collection) => collection.modes.length > 1)
    .flatMap((collection) =>
      [...new Set(collection.modes.map(({ name }) => name))]
        .filter((mode) => !kept.has(mode))
        .map(
          (mode) =>
            `which width or theme the mode "${mode}" of the collection "${collection.name}" stands for`,
        ),
    );
}

/**
 * Gives the tokens of the variables that the fields `bound` bind, and of each that those stand for
 * in turn, as Tokens says, from the variables and collections of the capture, and the file's modes.
 * A variable takes its category from the fields of `bound`, as categoriesOf says, and goes as a
 * token where it takes one, under its name with the suffix of a mode left off; it takes its value
 * in each width and theme from the Figma mode of the same name, where its collection has several,
 * or else from the suffix of its name or its collection's name.
 */
export function tokensOf(
  variables: CapturedVariable[],
  collections: CapturedCollection[],
  bound: Bound[],
  modes: Mode[],
): Tokens {
  const byId = new Map(variables.map((variable) => [variable.id, variable]));
  const collectionOf = new Map(collections.map((collection) => [collection.id, collection]));
  const fields = new Map<string, Set<string>>();
  for (const { id, field } of bound) fields.set(id, (fields.get(id) ?? new Set()).add(field));
  const used = usedOf(byId, fields.keys());
  const unread: Unread[] = [];
  const categories = categoriesOf(used, fields, unread);
  const members = new Map<string, Member[]>();
  const names = new Map<string, Name>();
  for (const variable of used) {
    const collection = collectionOf.get(variable.variableCollectionId)!;
    if (categories.get(variable.id) === null) {
      names.set(variable.id, { variable: variable.name });
      continue;
    }
    const member = memberIn(variable, collection, modes);
    names.set(variable.id, { token: member.token });
    members.set(member.token, [...(members.get(member.token) ?? []), member]);
  }
  const valueOf = (value: unknown, token: string) => {
    const id = aliasOf(value);
    if (id === undefined) return value;
    const name = names.get(id);
    if (name !== undefined) return name;
    unread.push({
      kind: "token",
      why: `the token "${token}" stands for a variable that the file doesn't hold, such as one of a library, so that value of it is null`,
    });
    return null;
  };
  const tokens = [...members.entries()].map(([name, group]): Token => {
    const [first] = group as [Member];
    const { variable } = first;
    const collection = collectionOf.get(variable.variableCollectionId)!;
    const category = categories.get(variable.id)!;
    const token: Token = {
      name,
      category,
      type: CATEGORIES[category][0],
      tier: group.some((member) => aliasesIn(member.variable).length > 0)
        ? "semantic"
        : "primitive",
      collection: first.collection,
      scopes: variable.scopes,
    };
    if (collection.modes.length > 1) {
      token.values = Object.fromEntries(
        collection.modes.map(({ modeId, name: mode }) => [
          mode,
          valueOf(variable.valuesByMode[modeId], name),
        ]),
      );
      return token;
    }
    const valueIn = (member: Member) => {
      const own = collectionOf.get(member.variable.variableCollectionId)!;
      return valueOf(member.variable.valuesByMode[own.modes[0]!.modeId], name);
    };
    if (first.mode === undefined && group.length === 1) {
      token.value = valueIn(first);
      return token;
    }
    token.values = {};
    for (const member of group) {
      if (member.mode === undefined) {
        unread.push({
          kind: "token",
          why: `the variable "${member.variable.name}" marks no width or theme, while another variable gives the token "${name}" its value in one, so its value is left out`,
        });
      } else token.values[member.mode] = valueIn(member);
    }
    return token;
  });
  const ofTokens = [...members.values()].map(([first]) =>
    collectionOf.get(first!.variable.variableCollectionId)!,
  );
  return { tokens, nameOf: (id) => names.get(id), lacks: modeLacksIn(ofTokens, modes), unread };
}

/** What styleTokensOf() gives. */
export type StyleTokens = {
  /** The tokens of the text styles and of the effect styles of shadows alone, by name. */
  tokens: Token[];
  /** The name of the style of each key, as a token or a style that goes with its raw values. */
  nameOf: (key: string) => Name;
};

/**
 * Gives a token of each text style of `styles`, of the type typography, and of each effect style
 * whose effects are all shadows, of the type shadow, with Figma's values of the style, each
 * variable bound to them named as `nameOf` names it; each other style goes with its raw values
 * under its name.
 */
export function styleTokensOf(
  styles: CapturedStyle[],
  nameOf: (id: string) => Name | undefined,
): StyleTokens {
  const names = new Map<string, Name>();
  const tokens: Token[] = [];
  for (const style of styles) {
    const effects = style.values.effects;
    const isShadows =
      Array.isArray(effects) &&
      effects.every(
        (effect) =>
          isJson(effect) && (effect.type === "DROP_SHADOW" || effect.type === "INNER_SHADOW"),
      );
    if (style.type === "EFFECT" && !isShadows) {
      names.set(style.key, { style: style.name });
      continue;
    }
    names.set(style.key, { token: style.name });
    const valueNames = Object.fromEntries(
      boundInStyle(style).flatMap(({ path, id }) => {
        const name = nameOf(id);
        return name === undefined ? [] : [[path, name]];
      }),
    );
    tokens.push({
      name: style.name,
      category: style.type === "TEXT" ? "Text styles" : "Effect styles",
      type: style.type === "TEXT" ? "typography" : "shadow",
      value: withoutBound(style.values),
      ...(Object.keys(valueNames).length > 0 ? { names: valueNames } : {}),
    });
  }
  return { tokens, nameOf: (key) => names.get(key)! };
}
