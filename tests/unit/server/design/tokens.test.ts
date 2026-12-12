// The unit tests of which values go as tokens and how: each token's category, type, tier, and value
// in each width and theme, and the name by which a layer refers to each variable and style.
import { expect, test } from "bun:test";
import type { CapturedCollection, CapturedVariable } from "../../../../plugins/utsushi/protocol";
import { styleTokensOf, tokensOf } from "../../../../plugins/utsushi/server/design/tokens";

const alias = (id: string) => ({ type: "VARIABLE_ALIAS", id });
const WHITE = { r: 1, g: 1, b: 1, a: 1 };
const BLACK = { r: 0, g: 0, b: 0, a: 1 };

// A collection of one Figma mode, of the id "C" and the name "Primitives", unless `more` says other.
function collection(more: Partial<CapturedCollection> = {}): CapturedCollection {
  return { id: "C", name: "Primitives", modes: [{ modeId: "m", name: "Mode 1" }], ...more };
}

// A variable of the collection "C", with its value `value` in the mode "m", and `more` besides.
function variable(
  id: string,
  name: string,
  resolvedType: string,
  value: unknown,
  more: Partial<CapturedVariable> = {},
): CapturedVariable {
  return {
    id,
    name,
    resolvedType,
    variableCollectionId: "C",
    scopes: [],
    valuesByMode: { m: value },
    ...more,
  };
}

const bound = (id: string, field: string) => ({ path: field, field, id });

test("Given a color variable bound to the color of a fill, when the design reader takes the tokens, then it gives a primitive token of Colors, of the type color, with its value", () => {
  const white = variable("V:1", "white", "COLOR", WHITE, { scopes: ["FRAME_FILL"] });

  const { tokens, nameOf } = tokensOf([white], [collection()], [bound("V:1", "color")], []);

  expect(tokens).toEqual([
    {
      name: "white",
      category: "Colors",
      type: "color",
      tier: "primitive",
      collection: "Primitives",
      scopes: ["FRAME_FILL"],
      value: WHITE,
    },
  ]);
  expect(nameOf("V:1")).toEqual({ token: "white" });
});

test.each([
  ["fills", "COLOR", "Colors", "color"],
  ["strokes", "COLOR", "Colors", "color"],
  ["itemSpacing", "FLOAT", "Spacing", "dimension"],
  ["counterAxisSpacing", "FLOAT", "Spacing", "dimension"],
  ["paddingLeft", "FLOAT", "Spacing", "dimension"],
  ["paddingRight", "FLOAT", "Spacing", "dimension"],
  ["paddingTop", "FLOAT", "Spacing", "dimension"],
  ["paddingBottom", "FLOAT", "Spacing", "dimension"],
  ["width", "FLOAT", "Sizes", "dimension"],
  ["height", "FLOAT", "Sizes", "dimension"],
  ["minWidth", "FLOAT", "Sizes", "dimension"],
  ["maxWidth", "FLOAT", "Sizes", "dimension"],
  ["minHeight", "FLOAT", "Sizes", "dimension"],
  ["maxHeight", "FLOAT", "Sizes", "dimension"],
  ["topLeftRadius", "FLOAT", "Radii", "dimension"],
  ["topRightRadius", "FLOAT", "Radii", "dimension"],
  ["bottomLeftRadius", "FLOAT", "Radii", "dimension"],
  ["bottomRightRadius", "FLOAT", "Radii", "dimension"],
  ["strokeWeight", "FLOAT", "Stroke widths", "dimension"],
  ["strokeTopWeight", "FLOAT", "Stroke widths", "dimension"],
  ["strokeRightWeight", "FLOAT", "Stroke widths", "dimension"],
  ["strokeBottomWeight", "FLOAT", "Stroke widths", "dimension"],
  ["strokeLeftWeight", "FLOAT", "Stroke widths", "dimension"],
  ["opacity", "FLOAT", "Opacity", "number"],
  ["fontFamily", "STRING", "Font family", "fontFamily"],
  ["fontWeight", "FLOAT", "Font weight", "fontWeight"],
  ["fontStyle", "STRING", "Font weight", "fontWeight"],
  ["fontSize", "FLOAT", "Font size", "dimension"],
  ["lineHeight", "FLOAT", "Line height", "dimension"],
  ["letterSpacing", "FLOAT", "Letter spacing", "dimension"],
  ["paragraphSpacing", "FLOAT", "Paragraph spacing", "dimension"],
])(
  "Given a variable bound to the field %s, of Figma's type %s, when the design reader takes the tokens, then the token's category is %s, of the type %s",
  (field, resolvedType, category, type) => {
    const given = variable("V:1", "token", resolvedType, 1);

    const { tokens } = tokensOf([given], [collection()], [bound("V:1", field)], []);

    expect(tokens.map((token) => [token.category, token.type])).toEqual([[category, type]]);
  },
);

test("Given a string variable bound to a text's characters, when the design reader takes the tokens, then it gives no token, and names the variable by its own name", () => {
  const label = variable("V:1", "copy/cta", "STRING", "Start");

  const { tokens, nameOf } = tokensOf([label], [collection()], [bound("V:1", "characters")], []);

  expect(tokens).toEqual([]);
  expect(nameOf("V:1")).toEqual({ variable: "copy/cta" });
});

test("Given a string variable bound to a font size, when the design reader takes the tokens, then it gives no token, as no category takes a string there", () => {
  const size = variable("V:1", "size", "STRING", "16");

  const { tokens, nameOf } = tokensOf([size], [collection()], [bound("V:1", "fontSize")], []);

  expect(tokens).toEqual([]);
  expect(nameOf("V:1")).toEqual({ variable: "size" });
});

test("Given a number variable bound to a gap and a radius, with the scope of gaps alone, when the design reader takes the tokens, then the token is of Spacing", () => {
  const four = variable("V:1", "four", "FLOAT", 4, { scopes: ["GAP"] });

  const { tokens } = tokensOf(
    [four],
    [collection()],
    [bound("V:1", "itemSpacing"), bound("V:1", "topLeftRadius")],
    [],
  );

  expect(tokens.map((token) => token.category)).toEqual(["Spacing"]);
});

test("Given a number variable bound to a gap and a radius, with every scope, when the design reader takes the tokens, then it gives no token, and names why among what it couldn't read", () => {
  const four = variable("V:1", "four", "FLOAT", 4, { scopes: ["ALL_SCOPES"] });

  const { tokens, nameOf, unread } = tokensOf(
    [four],
    [collection()],
    [bound("V:1", "itemSpacing"), bound("V:1", "topLeftRadius")],
    [],
  );

  expect(tokens).toEqual([]);
  expect(nameOf("V:1")).toEqual({ variable: "four" });
  expect(unread).toEqual([
    {
      kind: "token",
      why: "the variable \"four\" gives values of Spacing, Radii, and its scopes don't tell which of them it's for, so it goes as a raw value with its name",
    },
  ]);
});

test("Given a semantic variable bound to a fill that stands for a primitive one, when the design reader takes the tokens, then the semantic token refers to the primitive, which takes its category", () => {
  const white = variable("V:2", "white", "COLOR", WHITE);
  const page = variable("V:1", "surface/page", "COLOR", alias("V:2"));

  const { tokens } = tokensOf([white, page], [collection()], [bound("V:1", "color")], []);

  expect(tokens).toEqual([
    {
      name: "surface/page",
      category: "Colors",
      type: "color",
      tier: "semantic",
      collection: "Primitives",
      scopes: [],
      value: { token: "white" },
    },
    {
      name: "white",
      category: "Colors",
      type: "color",
      tier: "primitive",
      collection: "Primitives",
      scopes: [],
      value: WHITE,
    },
  ]);
});

test.each([
  ["ALL_FILLS", "COLOR", "Colors"],
  ["FRAME_FILL", "COLOR", "Colors"],
  ["SHAPE_FILL", "COLOR", "Colors"],
  ["TEXT_FILL", "COLOR", "Colors"],
  ["STROKE_COLOR", "COLOR", "Colors"],
  ["EFFECT_COLOR", "COLOR", "Colors"],
  ["GAP", "FLOAT", "Spacing"],
  ["WIDTH_HEIGHT", "FLOAT", "Sizes"],
  ["CORNER_RADIUS", "FLOAT", "Radii"],
  ["STROKE_FLOAT", "FLOAT", "Stroke widths"],
  ["OPACITY", "FLOAT", "Opacity"],
  ["FONT_FAMILY", "STRING", "Font family"],
  ["FONT_WEIGHT", "FLOAT", "Font weight"],
  ["FONT_STYLE", "STRING", "Font weight"],
  ["FONT_SIZE", "FLOAT", "Font size"],
  ["LINE_HEIGHT", "FLOAT", "Line height"],
  ["LETTER_SPACING", "FLOAT", "Letter spacing"],
  ["PARAGRAPH_SPACING", "FLOAT", "Paragraph spacing"],
])(
  "Given a variable of the scope %s alone, of Figma's type %s, that only a raw variable stands for, when the design reader takes the tokens, then it takes the category %s from its scope",
  (scope, resolvedType, category) => {
    const given = variable("V:2", "token", resolvedType, 1, { scopes: [scope] });
    const raw = variable("V:1", "raw", resolvedType, alias("V:2"));

    const { tokens, nameOf } = tokensOf(
      [given, raw],
      [collection()],
      [bound("V:1", "paragraphIndent")],
      [],
    );

    expect(nameOf("V:1")).toEqual({ variable: "raw" });
    expect(tokens.map((token) => [token.name, token.category])).toEqual([["token", category]]);
  },
);

test("Given a variable that only a raw variable stands for, with every scope, when the design reader takes the tokens, then it names it as a raw variable", () => {
  const four = variable("V:2", "four", "FLOAT", 4, { scopes: ["ALL_SCOPES"] });
  const indent = variable("V:1", "indent", "FLOAT", alias("V:2"));

  const { tokens, nameOf } = tokensOf(
    [four, indent],
    [collection()],
    [bound("V:1", "paragraphIndent")],
    [],
  );

  expect(tokens).toEqual([]);
  expect(nameOf("V:2")).toEqual({ variable: "four" });
});

test("Given a collection of two Figma modes that the file keeps as themes, when the design reader takes the tokens, then each token gives its value in each theme by its name", () => {
  const themes = collection({
    modes: [
      { modeId: "l", name: "Light" },
      { modeId: "d", name: "Dark" },
    ],
  });
  const page = variable("V:1", "surface/page", "COLOR", WHITE, {
    valuesByMode: { l: WHITE, d: BLACK },
  });
  const modes = [
    { kind: "theme", name: "Light", suffix: "-light" },
    { kind: "theme", name: "Dark", suffix: "-dark" },
  ] as const;

  const { tokens, lacks } = tokensOf([page], [themes], [bound("V:1", "color")], [...modes]);

  expect(tokens.map((token) => token.values)).toEqual([{ Light: WHITE, Dark: BLACK }]);
  expect(lacks).toEqual([]);
});

test("Given two tokens of a collection of two Figma modes that the file doesn't keep, when the design reader takes the tokens, then it lists once for each mode which width or theme it stands for", () => {
  const themes = collection({
    name: "Theme",
    modes: [
      { modeId: "l", name: "Light" },
      { modeId: "d", name: "Dark" },
    ],
  });
  const page = variable("V:1", "page", "COLOR", WHITE, { valuesByMode: { l: WHITE, d: BLACK } });
  const text = variable("V:2", "text", "COLOR", BLACK, { valuesByMode: { l: BLACK, d: WHITE } });

  const { lacks } = tokensOf(
    [page, text],
    [themes],
    [bound("V:1", "color"), bound("V:2", "color")],
    [],
  );

  expect(lacks).toEqual([
    'which width or theme the mode "Light" of the collection "Theme" stands for',
    'which width or theme the mode "Dark" of the collection "Theme" stands for',
  ]);
});

test("Given two variables whose names end with the suffixes of two themes, when the design reader takes the tokens, then it gives one token under the name without them, with its value in each theme", () => {
  const light = variable("V:1", "surface/page-light", "COLOR", WHITE);
  const dark = variable("V:2", "surface/page-dark", "COLOR", BLACK);
  const modes = [
    { kind: "theme", name: "Light", suffix: "-light" },
    { kind: "theme", name: "Dark", suffix: "-dark" },
  ] as const;

  const { tokens, nameOf } = tokensOf(
    [light, dark],
    [collection()],
    [bound("V:1", "color"), bound("V:2", "color")],
    [...modes],
  );

  expect(tokens).toEqual([
    {
      name: "surface/page",
      category: "Colors",
      type: "color",
      tier: "primitive",
      collection: "Primitives",
      scopes: [],
      values: { Dark: BLACK, Light: WHITE },
    },
  ]);
  expect([nameOf("V:1"), nameOf("V:2")]).toEqual([
    { token: "surface/page" },
    { token: "surface/page" },
  ]);
});

test("Given two collections whose names end with the suffixes of two widths, when the design reader takes the tokens, then a token of both gives its value in each width, in the collection without the suffix", () => {
  const desktop = collection({ id: "D", name: "Spacing / Desktop" });
  const mobile = collection({ id: "M", name: "Spacing / Mobile" });
  const wide = variable("V:1", "inset", "FLOAT", 32, { variableCollectionId: "D" });
  const narrow = variable("V:2", "inset", "FLOAT", 16, { variableCollectionId: "M" });
  const modes = [
    { kind: "width", name: "Desktop", suffix: " / Desktop", start: 1024 },
    { kind: "width", name: "Mobile", suffix: " / Mobile", start: 0 },
  ] as const;

  const { tokens } = tokensOf(
    [wide, narrow],
    [desktop, mobile],
    [bound("V:1", "paddingLeft"), bound("V:2", "paddingLeft")],
    [...modes],
  );

  expect(tokens.map(({ name, collection, values }) => ({ name, collection, values }))).toEqual([
    { name: "inset", collection: "Spacing", values: { Desktop: 32, Mobile: 16 } },
  ]);
});

test("Given a variable that marks no theme beside one of the same name that marks a theme, when the design reader takes the tokens, then the token goes without the first's value, and names why", () => {
  const plain = variable("V:1", "surface/page", "COLOR", WHITE);
  const dark = variable("V:2", "surface/page-dark", "COLOR", BLACK);
  const modes = [{ kind: "theme", name: "Dark", suffix: "-dark" }] as const;

  const { tokens, unread } = tokensOf(
    [plain, dark],
    [collection()],
    [bound("V:1", "color"), bound("V:2", "color")],
    [...modes],
  );

  expect(tokens.map((token) => token.values)).toEqual([{ Dark: BLACK }]);
  expect(unread).toEqual([
    {
      kind: "token",
      why: 'the variable "surface/page" marks no width or theme, while another variable gives the token "surface/page" its value in one, so its value is left out',
    },
  ]);
});

test("Given a token that stands for a variable that the capture doesn't hold, when the design reader takes the tokens, then the token's value is null, and it names why", () => {
  const page = variable("V:1", "surface/page", "COLOR", alias("V:9"));

  const { tokens, unread } = tokensOf([page], [collection()], [bound("V:1", "color")], []);

  expect(tokens.map((token) => token.value)).toEqual([null]);
  expect(unread).toEqual([
    {
      kind: "token",
      why: 'the token "surface/page" stands for a variable that the file doesn\'t hold, such as one of a library, so that value of it is null',
    },
  ]);
});

test("Given a binding of a variable that the capture doesn't hold, when the design reader takes the tokens, then it gives no token and no name of it", () => {
  const { tokens, nameOf } = tokensOf([], [collection()], [bound("V:9", "color")], []);

  expect(tokens).toEqual([]);
  expect(nameOf("V:9")).toBeUndefined();
});

test("Given tokens whose names differ in case, when the design reader takes the tokens, then it orders them by the code points of their names", () => {
  const lower = variable("V:1", "alpha", "FLOAT", 1);
  const upper = variable("V:2", "Beta", "FLOAT", 2);

  const { tokens } = tokensOf(
    [lower, upper],
    [collection()],
    [bound("V:1", "itemSpacing"), bound("V:2", "itemSpacing")],
    [],
  );

  expect(tokens.map((token) => token.name)).toEqual(["Beta", "alpha"]);
});

test("Given a text style with its font size bound to a token, when the design reader takes the styles' tokens, then it gives a token of Text styles, of the type typography, with its values and the token's name", () => {
  const style = {
    id: "S:s1,",
    key: "s1",
    name: "Heading/1",
    type: "TEXT" as const,
    values: { fontName: { family: "Inter", style: "Bold" }, fontSize: 48 },
    boundVariables: { fontSize: alias("V:1") },
  };

  const { tokens, nameOf } = styleTokensOf([style], (id) =>
    id === "V:1" ? { token: "font/size/xl" } : undefined,
  );

  expect(tokens).toEqual([
    {
      name: "Heading/1",
      category: "Text styles",
      type: "typography",
      value: { fontName: { family: "Inter", style: "Bold" }, fontSize: 48 },
      names: { fontSize: { token: "font/size/xl" } },
    },
  ]);
  expect(nameOf("s1")).toEqual({ token: "Heading/1" });
});

test("Given an effect style of shadows alone, when the design reader takes the styles' tokens, then it gives a token of Effect styles, of the type shadow", () => {
  const effects = [
    { type: "DROP_SHADOW", radius: 4 },
    { type: "INNER_SHADOW", radius: 2 },
  ];
  const style = {
    id: "S:s2,",
    key: "s2",
    name: "Shadow/sm",
    type: "EFFECT" as const,
    values: { effects },
  };

  const { tokens } = styleTokensOf([{ ...style, boundVariables: {} }], () => undefined);

  expect(tokens).toEqual([
    { name: "Shadow/sm", category: "Effect styles", type: "shadow", value: { effects } },
  ]);
});

test("Given an effect style with a blur, when the design reader takes the styles' tokens, then it gives no token, and names the style as a style", () => {
  const effects = [{ type: "DROP_SHADOW" }, { type: "LAYER_BLUR" }];
  const style = {
    id: "S:s3,",
    key: "s3",
    name: "Glass",
    type: "EFFECT" as const,
    values: { effects },
  };

  const { tokens, nameOf } = styleTokensOf([{ ...style, boundVariables: {} }], () => undefined);

  expect(tokens).toEqual([]);
  expect(nameOf("s3")).toEqual({ style: "Glass" });
});

test("Given a text style with a value bound to a variable that the capture doesn't hold, when the design reader takes the styles' tokens, then the token names no variable for it", () => {
  const style = {
    id: "S:s1,",
    key: "s1",
    name: "Body",
    type: "TEXT" as const,
    values: { fontSize: 16 },
    boundVariables: { fontSize: alias("V:9") },
  };

  const { tokens } = styleTokensOf([style], () => undefined);

  expect(tokens).toEqual([
    { name: "Body", category: "Text styles", type: "typography", value: { fontSize: 16 } },
  ]);
});
