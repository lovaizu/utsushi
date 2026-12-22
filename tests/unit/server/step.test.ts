// The unit tests of the order of an organizing step: the asks made of the plugin open in the file,
// the step kept or taken back by its frames' images, and each refusal of a step.
import { expect, test } from "bun:test";
import type { Change, ServerAsk } from "../../../plugins/utsushi/protocol";
import {
  Altering,
  Order,
  OutOfOrder,
  Unnamed,
  WrongChange,
} from "../../../plugins/utsushi/server/organize";
import { Plugins, Unanswered } from "../../../plugins/utsushi/server/plugins";
import { takeStep, Unstepped } from "../../../plugins/utsushi/server/step";
import { base64Of } from "./look/png";
import { openPlugin } from "./plugin";

const FILE = "Landing page";
const WHITE = { r: 1, g: 1, b: 1, a: 1 };
const HERO = { id: "1:1", name: "Hero", type: "FRAME", fills: [{ type: "SOLID", color: WHITE }] };
const CARD = { id: "1:2", name: "Card", type: "FRAME", fills: [{ type: "SOLID", color: WHITE }] };

// A capture of the frames `documents`, each at the top of its page, with no variable.
function capture(...documents: Array<Record<string, unknown>>) {
  return withVariables([], ...documents);
}

// A variable of the file, "surface/page", which holds white in the collection Semantic.
const PAGE = {
  id: "VariableID:3:2",
  name: "surface/page",
  resolvedType: "COLOR",
  variableCollectionId: "VariableCollectionId:3:0",
  scopes: ["FRAME_FILL"],
  valuesByMode: { "3:0": WHITE },
};

// A capture of the frames `documents`, each at the top of its page, each text of no vertical trim,
// no hanging punctuation or list, and Figma's default text wrap, with the variables `variables` in
// the collection Semantic.
function withVariables(variables: object[], ...documents: Array<Record<string, unknown>>) {
  return {
    capture: {
      file: FILE,
      page: { id: "0:1", name: "Home", frames: [] },
      layers: documents.map((document) => ({
        id: document.id,
        top: document.id,
        ...(document.type === "TEXT" && {
          leadingTrim: "NONE",
          hangingPunctuation: false,
          hangingList: false,
          textWrapStyle: "AUTO",
        }),
        json: { document },
      })),
      components: [],
      variables,
      collections: [
        {
          id: "VariableCollectionId:3:0",
          name: "Semantic",
          modes: [{ modeId: "3:0", name: "Mode 1" }],
        },
      ],
      styles: [],
      modes: "",
    },
  };
}

const COLLECTION = { change: "collection", ref: "colors", name: "Colors" };
const VARIABLE = {
  change: "variable",
  ref: "white",
  collection: "colors",
  name: "white",
  type: "COLOR",
  value: WHITE,
  scopes: [],
};
const BIND_HERO = { change: "bind", layer: "1:1", field: "fills/0", variable: "white" };
const BIND_CARD = { change: "bind", layer: "1:2", field: "fills/0", variable: "white" };
const STEP = {
  file: FILE,
  step: "variables" as const,
  changes: [COLLECTION, VARIABLE, BIND_HERO, BIND_CARD],
};
const MADE = { made: { colors: "VariableCollectionId:7:0", white: "VariableID:7:1" } };

const PNG = base64Of({ width: 1, height: 1, pixels: [[1, 2, 3, 255]] });
const OTHER = base64Of({ width: 1, height: 1, pixels: [[1, 2, 4, 255]] });

/**
 * What the plugin answers to each kind of ask of a step: the capture; the images of the frames, as
 * the next of `looks` gives them, each image of every frame asked; and the changes, as the next of
 * `changed` gives them; undefined leaving an ask unanswered.
 */
function answers(
  looks: Array<string | null | { failed: string } | undefined>,
  changed: unknown[] = [MADE, { made: {} }],
  captured: unknown = capture(HERO, CARD),
) {
  return (ask: ServerAsk) => {
    if (ask.ask === "capture") return captured;
    if (ask.ask === "change") return changed.shift();
    const look = looks.shift();
    if (look === undefined || (typeof look === "object" && look !== null)) return look;
    return { layers: ask.layers.map((id) => ({ id, png: look })) };
  };
}

test("Given a plugin open in the file, when Claude Code takes a variables step that ties two frames, then the server captures them, draws them before, makes the changes, draws them again, and keeps the step, naming the frames and what it made", async () => {
  const plugins = new Plugins();
  const plugin = openPlugin(plugins, FILE, answers([PNG, PNG]));

  const told = await takeStep(plugins, new Order(), STEP);

  const id = expect.any(String);
  expect(plugin.asks).toEqual([
    { id, ask: "capture", layers: ["1:1", "1:2"] },
    { id, ask: "look", layers: ["1:1", "1:2"] },
    { id, ask: "change", changes: STEP.changes as Change[] },
    { id, ask: "look", layers: ["1:1", "1:2"] },
  ]);
  expect(told).toBe(
    [
      'The variables step is made and kept in the Figma file "Landing page", as one step of Figma\'s undo.',
      "The frames 1:1, 1:2 look the same before and after it, by every pixel.",
      "It made, by each ref: colors: VariableCollectionId:7:0, white: VariableID:7:1.",
    ].join("\n"),
  );
});

test("Given a variables step that makes a collection alone, when Claude Code takes it, then the server makes it with no capture and no image, and keeps it", async () => {
  const plugins = new Plugins();
  const plugin = openPlugin(
    plugins,
    FILE,
    answers([], [{ made: { colors: "VariableCollectionId:7:0" } }]),
  );

  const told = await takeStep(plugins, new Order(), {
    file: FILE,
    step: "variables",
    changes: [COLLECTION],
  });

  expect(plugin.asks.map(({ ask }) => ask)).toEqual(["change"]);
  expect(told).toBe(
    [
      'The variables step is made and kept in the Figma file "Landing page", as one step of Figma\'s undo.',
      "It touched no layer, so no image was compared.",
      "It made, by each ref: colors: VariableCollectionId:7:0.",
    ].join("\n"),
  );
});

test("Given a tie of a variable of the file by its name in the design read, when Claude Code takes the step, then the server asks the change with the variable's id", async () => {
  const plugins = new Plugins();
  const plugin = openPlugin(
    plugins,
    FILE,
    answers([PNG, PNG], [{ made: {} }], withVariables([PAGE], HERO)),
  );

  await takeStep(plugins, new Order(), {
    file: FILE,
    step: "variables",
    changes: [{ ...BIND_HERO, variable: "surface/page" }],
  });

  expect(plugin.asks[2]).toEqual({
    id: expect.any(String),
    ask: "change",
    changes: [{ ...BIND_HERO, variable: "VariableID:3:2" }] as Change[],
  });
});

test("Given a variables step that makes a token standing for a variable of the file by its name, and ties no layer, when Claude Code takes it, then the server captures the file with no layer, asks the change with the variable's id, and asks no image", async () => {
  const plugins = new Plugins();
  const card = { ...VARIABLE, ref: "card", name: "card", value: { alias: "surface/page" } };
  const plugin = openPlugin(
    plugins,
    FILE,
    answers([], [{ made: { card: "VariableID:7:2" } }], withVariables([PAGE])),
  );

  await takeStep(plugins, new Order(), {
    file: FILE,
    step: "variables",
    changes: [COLLECTION, card],
  });

  const id = expect.any(String);
  expect(plugin.asks).toEqual([
    { id, ask: "capture", layers: [] },
    {
      id,
      ask: "change",
      changes: [COLLECTION, { ...card, value: { alias: "VariableID:3:2" } }] as Change[],
    },
  ]);
});

test("Given a variables step that makes a token in a collection of the file by its name, and ties no layer, when Claude Code takes it, then the server captures the file with no layer, asks the change with the collection's id, and asks no image", async () => {
  const plugins = new Plugins();
  const card = { ...VARIABLE, ref: "card", name: "card", collection: "Semantic" };
  const plugin = openPlugin(plugins, FILE, answers([], [{ made: { card: "VariableID:7:2" } }]));

  await takeStep(plugins, new Order(), { file: FILE, step: "variables", changes: [card] });

  const id = expect.any(String);
  expect(plugin.asks).toEqual([
    { id, ask: "capture", layers: [] },
    {
      id,
      ask: "change",
      changes: [{ ...card, collection: "VariableCollectionId:3:0" }] as Change[],
    },
  ]);
});

test("Given a tie of a name that no variable of the file takes, when Claude Code takes the step, then the server refuses it after the capture, naming the name, and asks no change", async () => {
  const plugins = new Plugins();
  const plugin = openPlugin(plugins, FILE, answers([], [], withVariables([PAGE], HERO)));

  await expect(
    takeStep(plugins, new Order(), {
      file: FILE,
      step: "variables",
      changes: [{ ...BIND_HERO, variable: "surface/card" }],
    }),
  ).rejects.toThrow(Unnamed);
  await Bun.sleep(0);
  expect(plugin.asks.map(({ ask }) => ask)).toEqual(["capture"]);
});

test("Given a styles step of no change, when Claude Code takes it, then the server asks the plugin nothing, keeps it, and refuses a variables step after it in the same turn", async () => {
  const plugins = new Plugins();
  const plugin = openPlugin(plugins, FILE, answers([]));
  const order = new Order();

  const told = await takeStep(plugins, order, { file: FILE, step: "styles", changes: [] });

  expect(plugin.asks).toEqual([]);
  expect(told).toBe(
    [
      'The styles step is made and kept in the Figma file "Landing page", as one step of Figma\'s undo.',
      "It touched no layer, so no image was compared.",
      "It made nothing.",
    ].join("\n"),
  );
  await expect(takeStep(plugins, order, STEP)).rejects.toThrow(OutOfOrder);
});

test("Given a turn that took a styles step, when Claude Code takes a variables step, then the server refuses it, naming the order, and asks the plugin nothing", async () => {
  const plugins = new Plugins();
  const plugin = openPlugin(plugins, FILE, answers([]));
  const order = new Order();
  order.take("styles");

  await expect(takeStep(plugins, order, STEP)).rejects.toThrow(
    new OutOfOrder(
      "a variables step can't come after the styles step of this turn, as the steps go variables, then styles, then components; take it in the designer's next request",
    ),
  );
  expect(plugin.asks).toEqual([]);
});

test("Given a change out of a variables step's form, when Claude Code takes the step, then the server refuses it and asks the plugin nothing", async () => {
  const plugins = new Plugins();
  const plugin = openPlugin(plugins, FILE, answers([]));

  await expect(
    takeStep(plugins, new Order(), { ...STEP, changes: [{ change: "style" }] }),
  ).rejects.toThrow(WrongChange);
  expect(plugin.asks).toEqual([]);
});

test("Given a tie that would change a frame's fill, when Claude Code takes the step, then the server refuses it after the capture, changes nothing, and lets the turn take a variables step again", async () => {
  const plugins = new Plugins();
  const blue = { ...HERO, fills: [{ type: "SOLID", color: { r: 0, g: 0, b: 1, a: 1 } }] };
  const plugin = openPlugin(plugins, FILE, answers([], [], capture(blue, CARD)));
  const order = new Order();

  await expect(takeStep(plugins, order, STEP)).rejects.toThrow(Altering);
  await Bun.sleep(0);
  expect(plugin.asks.map(({ ask }) => ask)).toEqual(["capture"]);
  expect(() => order.check("variables")).not.toThrow();
});

test("Given a frame that the file no longer holds, when Claude Code takes a step that ties it, then the server refuses, naming the layer", async () => {
  const plugins = new Plugins();
  openPlugin(plugins, FILE, answers([], [], { missing: ["1:2"] }));

  await expect(takeStep(plugins, new Order(), STEP)).rejects.toThrow(
    new Unstepped(
      'the Figma file "Landing page" holds no layer of the ids 1:2; nothing changed, so read the frames again and take the step with the layers they hold',
    ),
  );
});

test("Given Figma failing to capture the layers, when Claude Code takes a step, then the server refuses, naming what Figma said", async () => {
  const plugins = new Plugins();
  openPlugin(plugins, FILE, answers([], [], { failed: "Error: boom" }));

  await expect(takeStep(plugins, new Order(), STEP)).rejects.toThrow(
    new Unstepped(
      'Figma failed to capture the layers that the step touches in the Figma file "Landing page", saying: Error: boom; nothing changed',
    ),
  );
});

test("Given Figma failing to draw the frames before the step, when Claude Code takes it, then the server refuses, naming what Figma said, and asks no change", async () => {
  const plugins = new Plugins();
  const plugin = openPlugin(plugins, FILE, answers([{ failed: "Error: no export" }]));

  await expect(takeStep(plugins, new Order(), STEP)).rejects.toThrow(
    new Unstepped(
      'Figma failed to draw the frames that the step touches in the Figma file "Landing page", saying: Error: no export; nothing changed',
    ),
  );
  await Bun.sleep(0);
  expect(plugin.asks.map(({ ask }) => ask)).toEqual(["capture", "look"]);
});

test("Given no plugin open in the file, when Claude Code takes a step, then the server refuses as the plugins do", async () => {
  await expect(takeStep(new Plugins(), new Order(), STEP)).rejects.toThrow(Unanswered);
});

test("Given Figma failing at a change, when Claude Code takes the step, then the server refuses, saying that Figma made none of the changes and naming what it said", async () => {
  const plugins = new Plugins();
  openPlugin(plugins, FILE, answers([PNG], [{ failed: "Error: no variable" }]));

  await expect(takeStep(plugins, new Order(), STEP)).rejects.toThrow(
    new Unstepped(
      'Figma failed to make the changes in the Figma file "Landing page", and made none of them, saying: Error: no variable; mend the change that Figma names, and take the step again',
    ),
  );
});

// Two texts of the same values, each at the top of its page.
const TEXT_VALUES = {
  fontFamily: "Inter",
  fontStyle: "Bold",
  fontWeight: 700,
  fontSize: 48,
  lineHeightPx: 58,
  lineHeightUnit: "PIXELS",
};
const TITLE = { id: "1:3", name: "Title", type: "TEXT", style: TEXT_VALUES };
const SUBTITLE = { id: "1:4", name: "Subtitle", type: "TEXT", style: TEXT_VALUES };
const STYLES_STEP = {
  file: FILE,
  step: "styles" as const,
  changes: [
    { change: "text-style", ref: "heading", name: "heading/1", layer: "1:3" },
    { change: "apply", layer: "1:4", style: "heading" },
  ],
};

test("Given a plugin open in the file, when Claude Code takes a styles step that makes a text style of a title and gives it to a subtitle, then the server captures both, draws them before, makes the changes, draws them again, and keeps the step, naming what it made", async () => {
  const plugins = new Plugins();
  const plugin = openPlugin(
    plugins,
    FILE,
    answers([PNG, PNG], [{ made: { heading: "S:9:1," } }], capture(TITLE, SUBTITLE)),
  );

  const told = await takeStep(plugins, new Order(), STYLES_STEP);

  const id = expect.any(String);
  expect(plugin.asks).toEqual([
    { id, ask: "capture", layers: ["1:3", "1:4"] },
    { id, ask: "look", layers: ["1:3", "1:4"] },
    {
      id,
      ask: "change",
      changes: [{ ...STYLES_STEP.changes[0], variables: {} }, STYLES_STEP.changes[1]] as Change[],
    },
    { id, ask: "look", layers: ["1:3", "1:4"] },
  ]);
  expect(told).toBe(
    [
      'The styles step is made and kept in the Figma file "Landing page", as one step of Figma\'s undo.',
      "The frames 1:3, 1:4 look the same before and after it, by every pixel.",
      "It made, by each ref: heading: S:9:1,.",
    ].join("\n"),
  );
});

test("Given fonts that Figma lacks, when Claude Code takes a styles step that needs them, then the server refuses, naming each font and what to do", async () => {
  const plugins = new Plugins();
  openPlugin(
    plugins,
    FILE,
    answers([PNG], [{ fontsMissing: ["Inter Bold", "Inter Regular"] }], capture(TITLE, SUBTITLE)),
  );

  await expect(takeStep(plugins, new Order(), STYLES_STEP)).rejects.toThrow(
    new Unstepped(
      'Figma lacks the fonts "Inter Bold", "Inter Regular", which the changes need, so it made none of them in the Figma file "Landing page"; tell the designer to install each font and take the step again, or take the step without the changes of the texts and the text styles of those fonts',
    ),
  );
});

test("Given a frame whose image differs after the step, when Claude Code takes it, then the server has the plugin take the step back, and refuses, naming the frame", async () => {
  const plugins = new Plugins();
  let looks = 0;
  const plugin = openPlugin(plugins, FILE, (ask) => {
    if (ask.ask !== "look") return answers([])(ask);
    looks++;
    return {
      layers: [
        { id: "1:1", png: PNG },
        { id: "1:2", png: looks === 1 ? PNG : OTHER },
      ],
    };
  });

  await expect(takeStep(plugins, new Order(), STEP)).rejects.toThrow(
    new Unstepped(
      'the variables step was taken back in the Figma file "Landing page", as the frames 1:2 looked otherwise after it; read the frames that looked otherwise again, and take the step again without the change that altered their look',
    ),
  );
  await Bun.sleep(0);
  expect(plugin.asks.at(-1)).toEqual({
    id: expect.any(String),
    ask: "change",
    changes: [
      { change: "set", layer: "1:2", field: "fills/0", value: WHITE },
      { change: "set", layer: "1:1", field: "fills/0", value: WHITE },
      { change: "remove", id: "VariableID:7:1" },
      { change: "remove", id: "VariableCollectionId:7:0" },
    ],
  });
});

test("Given frames whose images after the step can't be compared, when Claude Code takes it, then the server takes the step back, saying that they couldn't be compared, not that a change altered their look", async () => {
  const plugins = new Plugins();
  openPlugin(plugins, FILE, answers([PNG, null]));

  await expect(takeStep(plugins, new Order(), STEP)).rejects.toThrow(
    new Unstepped(
      'the variables step was taken back in the Figma file "Landing page", as the frames 1:1, 1:2 couldn\'t be compared, as Figma gave no image of them before or after it that the look check reads; no change is known to alter their look, so take the step again as it was',
    ),
  );
});

test("Given one frame whose image differs after the step and one that can't be compared, when Claude Code takes it, then the server takes the step back, naming each frame with its own reason", async () => {
  const plugins = new Plugins();
  let looks = 0;
  openPlugin(plugins, FILE, (ask) => {
    if (ask.ask !== "look") return answers([])(ask);
    looks++;
    return {
      layers: [
        { id: "1:1", png: looks === 1 ? PNG : OTHER },
        { id: "1:2", png: looks === 1 ? PNG : null },
      ],
    };
  });

  await expect(takeStep(plugins, new Order(), STEP)).rejects.toThrow(
    new Unstepped(
      'the variables step was taken back in the Figma file "Landing page", as the frames 1:1 looked otherwise after it, and the frames 1:2 couldn\'t be compared, as Figma gave no image of them before or after it that the look check reads; read the frames that looked otherwise again, and take the step again without the change that altered their look',
    ),
  );
});

test("Given Figma failing to take back a step whose frame differs, when Claude Code takes it, then the server says that the step stands unchecked and names Figma's undo", async () => {
  const plugins = new Plugins();
  openPlugin(plugins, FILE, answers([PNG, OTHER], [MADE, { failed: "Error: gone" }]));

  await expect(takeStep(plugins, new Order(), STEP)).rejects.toThrow(
    new Unstepped(
      `the step's changes stand in the Figma file "Landing page", but no check judged their look, as the frames 1:1, 1:2 looked otherwise after it, and taking the step back failed: Figma failed to make the changes in the Figma file "Landing page", and made none of them, saying: Error: gone; mend the change that Figma names, and take the step again; tell the designer that Figma's undo takes the step back, as one step, and ask them to keep the plugin open in that file`,
    ),
  );
});

test("Given a plugin that stops answering as the step's changes are asked, when Claude Code takes it, then the server says that the changes may stand unchecked, names Figma's undo, and the turn has taken the step's kind", async () => {
  const plugins = new Plugins(20);
  openPlugin(plugins, FILE, answers([PNG], [undefined]));
  const order = new Order();

  await expect(takeStep(plugins, order, STEP)).rejects.toThrow(
    /^the step's changes stand in the Figma file "Landing page", but no check judged their look, as the plugin didn't answer whether it made them: the Utsushi plugin .* didn't answer within 0.02 seconds.*; tell the designer that Figma's undo takes the step back/,
  );
  await Bun.sleep(40);
  expect(() => order.check("variables")).not.toThrow();
});

test("Given a plugin that stops answering after the step's changes, when Claude Code takes it, then the server says that the step stands unchecked and names Figma's undo", async () => {
  const plugins = new Plugins(20);
  openPlugin(plugins, FILE, answers([PNG, undefined]));

  await expect(takeStep(plugins, new Order(), STEP)).rejects.toThrow(
    /^the step's changes stand in the Figma file "Landing page", but no check judged their look, as the plugin didn't draw its frames after it: .*; tell the designer that Figma's undo takes the step back/,
  );
});

test("Given Figma failing to draw the frames after the step, when Claude Code takes it, then the server says that the step stands unchecked, naming what Figma said", async () => {
  const plugins = new Plugins();
  openPlugin(plugins, FILE, answers([PNG, { failed: "Error: no export" }]));

  await expect(takeStep(plugins, new Order(), STEP)).rejects.toThrow(
    /as Figma failed to draw its frames after it, saying: Error: no export; tell the designer/,
  );
});

test("Given a plugin that stops answering as a step that differs is taken back, when Claude Code takes it, then the server says that the step stands unchecked", async () => {
  const plugins = new Plugins(20);
  openPlugin(plugins, FILE, answers([PNG, OTHER], [MADE, undefined]));

  await expect(takeStep(plugins, new Order(), STEP)).rejects.toThrow(
    /and taking the step back failed: the Utsushi plugin .* didn't answer within 0.02 seconds/,
  );
});

// A button of the id `id` inside the frame 1:1, as Figma's export holds it.
function button(id: string) {
  return { id, name: "Button", type: "FRAME", fills: [{ type: "SOLID", color: WHITE }] };
}

// A capture of the buttons 1:2 and 1:3 inside the frame 1:1, and of the file's component 4:2 of
// the same values.
const BUTTONS = {
  capture: {
    ...capture().capture,
    layers: [button("1:2"), button("1:3"), { ...button("4:2"), type: "COMPONENT" }].map(
      (document) => ({
        id: document.id,
        top: document.id === "4:2" ? "4:1" : "1:1",
        json: { document },
      }),
    ),
  },
};

const COMPONENTS_STEP = {
  file: FILE,
  step: "components" as const,
  changes: [
    { change: "component", ref: "button", name: "Button", layer: "1:2" },
    { change: "instance", ref: "use/1", layer: "1:2", component: "button" },
    { change: "instance", ref: "use/2", layer: "1:3", component: "4:2" },
  ],
};
const COMPONENTS_MADE = { made: { button: "K:1", "use/1": "I:2", "use/2": "I:3" } };

test("Given a plugin open in the file, when Claude Code takes a components step that makes a component and puts uses of it and of one of the file in place of two buttons, then the server captures the buttons and the file's component, leaves Figma's undo open while it judges the step, and closes it as it removes the buttons", async () => {
  const plugins = new Plugins();
  const plugin = openPlugin(
    plugins,
    FILE,
    answers([PNG, PNG], [COMPONENTS_MADE, { made: {} }], BUTTONS),
  );

  const told = await takeStep(plugins, new Order(), COMPONENTS_STEP);

  const id = expect.any(String);
  expect(plugin.asks).toEqual([
    { id, ask: "capture", layers: ["1:2", "1:3", "4:2"] },
    { id, ask: "look", layers: ["1:1"] },
    { id, ask: "change", changes: COMPONENTS_STEP.changes as Change[], undo: "open" },
    { id, ask: "look", layers: ["1:1"] },
    {
      id,
      ask: "change",
      changes: [
        { change: "remove", id: "1:2" },
        { change: "remove", id: "1:3" },
      ],
      undo: "close",
    },
  ]);
  expect(told).toBe(
    [
      'The components step is made and kept in the Figma file "Landing page", as one step of Figma\'s undo.',
      "The frames 1:1 look the same before and after it, by every pixel.",
      "It made, by each ref: button: K:1, use/1: I:2, use/2: I:3.",
    ].join("\n"),
  );
});

test("Given a components step whose frame looks otherwise after it, when Claude Code takes it, then the server takes it back as the last part of its step of Figma's undo, and removes no button", async () => {
  const plugins = new Plugins();
  const plugin = openPlugin(
    plugins,
    FILE,
    answers([PNG, OTHER], [COMPONENTS_MADE, { made: {} }], BUTTONS),
  );

  await expect(takeStep(plugins, new Order(), COMPONENTS_STEP)).rejects.toThrow(
    new Unstepped(
      'the components step was taken back in the Figma file "Landing page", as the frames 1:1 looked otherwise after it; read the frames that looked otherwise again, and take the step again without the change that altered their look',
    ),
  );
  await Bun.sleep(0);
  expect(plugin.asks.at(-1)).toEqual({
    id: expect.any(String),
    ask: "change",
    changes: [
      { change: "remove", id: "I:3" },
      { change: "set", layer: "1:3", field: "visible", value: true },
      { change: "remove", id: "I:2" },
      { change: "set", layer: "1:2", field: "visible", value: true },
      { change: "remove", id: "K:1" },
    ],
    undo: "close",
  });
});

test("Given Figma failing to remove the buttons of a kept components step, when Claude Code takes it, then the server says that the step is kept and that the buttons stay hidden, naming each", async () => {
  const plugins = new Plugins();
  openPlugin(
    plugins,
    FILE,
    answers([PNG, PNG], [COMPONENTS_MADE, { failed: "Error: locked" }], BUTTONS),
  );

  await expect(takeStep(plugins, new Order(), COMPONENTS_STEP)).rejects.toThrow(
    new Unstepped(
      `the components step is kept in the Figma file "Landing page", as its frames look the same before and after it, but the layers 1:2, 1:3, in whose place it put uses of components, stay there hidden, as removing them failed: Figma said: Error: locked; don't take the step again, and tell the designer that they may delete those hidden layers`,
    ),
  );
});

test("Given a plugin that stops answering as the buttons of a kept components step are removed, when Claude Code takes it, then the server says that the buttons stay hidden, naming why", async () => {
  const plugins = new Plugins(20);
  openPlugin(plugins, FILE, answers([PNG, PNG], [COMPONENTS_MADE, undefined], BUTTONS));

  await expect(takeStep(plugins, new Order(), COMPONENTS_STEP)).rejects.toThrow(
    new Unstepped(
      'the components step is kept in the Figma file "Landing page", as its frames look the same before and after it, but the layers 1:2, 1:3, in whose place it put uses of components, stay there hidden, as removing them failed: the Utsushi plugin in the Figma file "Landing page" didn\'t answer within 0.02 seconds; ask the designer to keep the plugin open in that file, and try again; don\'t take the step again, and tell the designer that they may delete those hidden layers',
    ),
  );
});
