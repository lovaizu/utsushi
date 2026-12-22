// The unit tests of the protocol's readers of what the plugin UI and the mod send the server, and of
// the address that the Figma plugin's manifest lets the plugin reach.
import { expect, test } from "bun:test";
import { join } from "node:path";
import {
  ADDRESS,
  answerOf,
  captureAnswerOf,
  draftOf,
  readAskOf,
  stepAskOf,
  interimOf,
  commandOf,
  replyOf,
  WrongMessage,
} from "../../../plugins/utsushi/protocol";

const TOP = join(import.meta.dir, "..", "..", "..");

test("Given the Figma plugin's manifest, when Figma reads which addresses the plugin may reach, then it finds the address of the protocol", async () => {
  const manifest = await Bun.file(join(TOP, "figma", "manifest.json")).json();

  expect(manifest.networkAccess.devAllowedDomains).toEqual([ADDRESS]);
});

test("Given a draft of the designer's words, the file, and two layers, when the server reads it, then it gives them as they came", () => {
  const text = JSON.stringify({
    text: "Hello",
    file: "Landing page",
    layers: [
      { id: "1:23", name: "Hero" },
      { id: "4:56", name: "Button" },
    ],
  });

  expect(draftOf(text)).toEqual({
    text: "Hello",
    file: "Landing page",
    layers: [
      { id: "1:23", name: "Hero" },
      { id: "4:56", name: "Button" },
    ],
  });
});

test("Given a draft whose layers hold fields besides their id and name, when the server reads it, then it keeps the id and the name alone", () => {
  const text = JSON.stringify({
    text: "Hello",
    file: "Landing page",
    layers: [{ id: "1:23", name: "Hero", type: "FRAME" }],
  });

  expect(draftOf(text).layers).toEqual([{ id: "1:23", name: "Hero" }]);
});

test("Given a text that isn't JSON, when the server reads it as a draft, then it refuses, saying that a message must be JSON", () => {
  expect(() => draftOf("Hello")).toThrow(new WrongMessage("a message must be JSON"));
});

test("Given JSON that isn't an object, when the server reads it as a draft, then it refuses, saying that a message must be a JSON object", () => {
  expect(() => draftOf("[]")).toThrow(new WrongMessage("a message must be a JSON object"));
});

test("Given a draft whose words are spaces alone, when the server reads it, then it refuses, naming the words", () => {
  const text = JSON.stringify({ text: "  \n", file: "Landing page", layers: [] });

  expect(() => draftOf(text)).toThrow(
    new WrongMessage("a message's \"text\" must be the designer's words"),
  );
});

test("Given a draft without the file, when the server reads it, then it refuses, naming the file", () => {
  const text = JSON.stringify({ text: "Hello", layers: [] });

  expect(() => draftOf(text)).toThrow(
    new WrongMessage('a message\'s "file" must be the name of the Figma file'),
  );
});

test("Given a draft whose layers aren't a list, when the server reads it, then it refuses, naming the layers", () => {
  const text = JSON.stringify({ text: "Hello", file: "Landing page", layers: "Hero" });

  expect(() => draftOf(text)).toThrow(
    new WrongMessage(
      'a message\'s "layers" must be a list of the layers selected, each with its "id" and "name"',
    ),
  );
});

test("Given a draft with a layer without its name, when the server reads it, then it refuses, naming the layers", () => {
  const text = JSON.stringify({ text: "Hello", file: "Landing page", layers: [{ id: "1:23" }] });

  expect(() => draftOf(text)).toThrow(
    new WrongMessage(
      'a message\'s "layers" must be a list of the layers selected, each with its "id" and "name"',
    ),
  );
});

test("Given a first word of Claude Code on a message, when the server reads it, then it gives the id and the words", () => {
  expect(interimOf(JSON.stringify({ id: "m1", interim: "On it" }))).toEqual({
    id: "m1",
    interim: "On it",
  });
});

test("Given a first word without an id, when the server reads it, then it refuses, naming the id", () => {
  expect(() => interimOf(JSON.stringify({ interim: "On it" }))).toThrow(
    new WrongMessage("a first word's \"id\" must be a message's id"),
  );
});

test("Given a first word whose text isn't a string, when the server reads it, then it refuses, naming the words", () => {
  expect(() => interimOf(JSON.stringify({ id: "m1", interim: 5 }))).toThrow(
    new WrongMessage('a first word\'s "interim" must be its text'),
  );
});

test("Given a reply to a message, when the server reads it, then it gives the id and the reply", () => {
  expect(replyOf(JSON.stringify({ id: "m1", reply: "5" }))).toEqual({ id: "m1", reply: "5" });
});

test("Given a reply without an id, when the server reads it, then it refuses, naming the id", () => {
  expect(() => replyOf(JSON.stringify({ reply: "5" }))).toThrow(
    new WrongMessage("a reply's \"id\" must be a message's id"),
  );
});

test("Given a reply whose text isn't a string, when the server reads it, then it refuses, naming the reply", () => {
  expect(() => replyOf(JSON.stringify({ id: "m1", reply: 5 }))).toThrow(
    new WrongMessage('a reply\'s "reply" must be its text'),
  );
});

test("Given an answer of the plugin to an ask, when the server reads it, then it gives the id and the answer as it came", () => {
  expect(answerOf(JSON.stringify({ id: "a1", answer: { missing: ["1:9"] } }))).toEqual({
    id: "a1",
    answer: { missing: ["1:9"] },
  });
});

test("Given an answer whose id isn't a string, when the server reads it, then it refuses, naming the id", () => {
  expect(() => answerOf(JSON.stringify({ id: 1, answer: {} }))).toThrow(
    new WrongMessage("an answer's \"id\" must be an ask's id"),
  );
});

test("Given an answer without the plugin's answer, when the server reads it, then it refuses, naming the answer", () => {
  expect(() => answerOf(JSON.stringify({ id: "a1" }))).toThrow(
    new WrongMessage('an answer must hold the plugin\'s "answer"'),
  );
});

test("Given a read of a file and two layers, when the server reads it, then it gives them as they came", () => {
  expect(readAskOf(JSON.stringify({ file: "Landing page", layers: ["1:1", "1:2"] }))).toEqual({
    file: "Landing page",
    layers: ["1:1", "1:2"],
  });
});

test("Given a read without a file, when the server reads it, then it refuses, naming the file", () => {
  expect(() => readAskOf(JSON.stringify({ layers: [] }))).toThrow(
    new WrongMessage('a read\'s "file" must be the name of the Figma file'),
  );
});

test("Given a read whose layers hold a number, when the server reads it, then it refuses, naming the layers", () => {
  expect(() => readAskOf(JSON.stringify({ file: "Landing page", layers: [1] }))).toThrow(
    new WrongMessage('a read\'s "layers" must be a list of the ids of layers'),
  );
});

test("Given the designer's command to compact, when the server reads it, then it gives the command", () => {
  expect(commandOf(JSON.stringify({ command: "compact" }))).toBe("compact");
});

test("Given a command that Claude Code isn't given from the plugin, when the server reads it, then it refuses, naming the commands", () => {
  expect(() => commandOf(JSON.stringify({ command: "resume" }))).toThrow(
    new WrongMessage('a command\'s "command" must be one of compact, clear'),
  );
});

test("Given a step of variables with a change, when the server reads it, then it gives the file, the kind, and the change as it came", () => {
  const change = { change: "collection", ref: "colors", name: "Colors" };

  expect(
    stepAskOf(JSON.stringify({ file: "Landing page", step: "variables", changes: [change] })),
  ).toEqual({ file: "Landing page", step: "variables", changes: [change] });
});

test("Given a step without a file, when the server reads it, then it refuses, naming the file", () => {
  expect(() => stepAskOf(JSON.stringify({ step: "variables", changes: [] }))).toThrow(
    new WrongMessage('a step\'s "file" must be the name of the Figma file'),
  );
});

test("Given a step of a kind that isn't one of the steps, when the server reads it, then it refuses, naming the kinds", () => {
  expect(() =>
    stepAskOf(JSON.stringify({ file: "Landing page", step: "colors", changes: [] })),
  ).toThrow(new WrongMessage('a step\'s "step" must be one of variables, styles, components'));
});

test("Given a step whose changes aren't a list, when the server reads it, then it refuses, naming the changes", () => {
  expect(() =>
    stepAskOf(JSON.stringify({ file: "Landing page", step: "variables", changes: {} })),
  ).toThrow(new WrongMessage('a step\'s "changes" must be a list of its changes'));
});

// The plugin main's capture of a frame that uses a component, in a file with a variable, its
// collection, a text style, and an effect style.
const CAPTURE = {
  file: "Landing page",
  page: { id: "0:1", name: "Home", frames: [{ id: "1:1", name: "Hero" }] },
  layers: [{ id: "1:1", top: "1:1", json: { document: { id: "1:1", name: "Hero" } } }],
  components: [{ document: { id: "3:1", name: "Button" } }],
  variables: [
    {
      id: "VariableID:1:1",
      name: "surface/page",
      resolvedType: "COLOR",
      variableCollectionId: "VariableCollectionId:1:0",
      scopes: ["ALL_SCOPES"],
      valuesByMode: { "1:0": { r: 1, g: 1, b: 1, a: 1 } },
    },
  ],
  collections: [
    { id: "VariableCollectionId:1:0", name: "Colors", modes: [{ modeId: "1:0", name: "Mode 1" }] },
  ],
  styles: [
    { id: "S:1,", key: "1", name: "Heading", type: "TEXT", values: {}, boundVariables: {} },
    { id: "S:2,", key: "2", name: "Shadow", type: "EFFECT", values: {}, boundVariables: {} },
  ],
  modes: "",
};

test("Given the plugin main's capture of a frame, when the server reads it, then it gives it as it came", () => {
  const answer = { capture: CAPTURE };

  expect(captureAnswerOf(JSON.stringify(answer)) as unknown).toEqual(answer);
});

test.each([
  ["file", "the name of the Figma file"],
  ["page", '{ "id": <id>, "name": <name>, "frames": [{ "id": <id>, "name": <name> }, ...] }'],
  ["layers", '[{ "id": <id>, "top": <id>, "json": { "document": {...}, ... } }, ...]'],
  ["components", '[{ "document": {...}, ... }, ...]'],
  [
    "variables",
    '[{ "id": <id>, "name": <name>, "resolvedType": <type>, "variableCollectionId": <id>, "scopes": [<scope>, ...], "valuesByMode": {...} }, ...]',
  ],
  [
    "collections",
    '[{ "id": <id>, "name": <name>, "modes": [{ "modeId": <id>, "name": <name> }, ...] }, ...]',
  ],
  [
    "styles",
    '[{ "id": <id>, "key": <key>, "name": <name>, "type": "TEXT" or "EFFECT", "values": {...}, "boundVariables": {...} }, ...]',
  ],
  ["modes", "the widths and themes that the file keeps, as text"],
])(
  "Given a capture that lacks its %s, when the server reads it, then it refuses, naming the part and its form",
  (part, form) => {
    const capture: Record<string, unknown> = { ...CAPTURE };
    delete capture[part];

    expect(() => captureAnswerOf(JSON.stringify({ capture }))).toThrow(
      new WrongMessage(`a capture's "${part}" must be ${form}`),
    );
  },
);

test("Given a capture whose layer lacks its export, when the server reads it, then it refuses, naming the layers' form", () => {
  const capture = { ...CAPTURE, layers: [{ id: "1:1", top: "1:1" }] };

  expect(() => captureAnswerOf(JSON.stringify({ capture }))).toThrow(
    new WrongMessage(
      'a capture\'s "layers" must be [{ "id": <id>, "top": <id>, "json": { "document": {...}, ... } }, ...]',
    ),
  );
});

test("Given a capture whose style is of a type that's neither a text's nor an effect's, when the server reads it, then it refuses, naming the styles' form", () => {
  const capture = { ...CAPTURE, styles: [{ ...CAPTURE.styles[0], type: "PAINT" }] };

  expect(() => captureAnswerOf(JSON.stringify({ capture }))).toThrow(
    new WrongMessage(
      'a capture\'s "styles" must be [{ "id": <id>, "key": <key>, "name": <name>, "type": "TEXT" or "EFFECT", "values": {...}, "boundVariables": {...} }, ...]',
    ),
  );
});

test("Given the plugin main's answer that a frame is missing, when the server reads it as a capture, then it gives the ids as they came", () => {
  expect(captureAnswerOf('{"missing":["1:1"]}')).toEqual({ missing: ["1:1"] });
});

test("Given the plugin main's answer that Figma failed, when the server reads it as a capture, then it gives what Figma said", () => {
  expect(captureAnswerOf('{"failed":"Error: export failed"}')).toEqual({
    failed: "Error: export failed",
  });
});

const NOT_A_CAPTURE =
  'a capture must be the plugin main\'s answer to an ask "capture": { "capture": { "layers": [...], ... } }, { "missing": [<id>, ...] }, or { "failed": <what Figma said> }';

test("Given a capture that isn't an object, when the server reads it, then it refuses, naming what a capture takes", () => {
  expect(() => captureAnswerOf('{"capture":[]}')).toThrow(new WrongMessage(NOT_A_CAPTURE));
});

test("Given missing layers that aren't ids, when the server reads them as a capture, then it refuses, naming what a capture takes", () => {
  expect(() => captureAnswerOf('{"missing":[1]}')).toThrow(new WrongMessage(NOT_A_CAPTURE));
});

test("Given a capture that isn't JSON, when the server reads it, then it refuses, saying that a capture must be JSON", () => {
  expect(() => captureAnswerOf("capture")).toThrow(new WrongMessage("a capture must be JSON"));
});
