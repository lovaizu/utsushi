// The unit tests of how the file keeps its widths and themes, how a name tells its width or theme,
// and which facts about them the design read lists as lacking.
import { expect, test } from "bun:test";
import {
  modeLacksOf,
  modesOf,
  suffixOf,
  WrongModes,
} from "../../../../plugins/utsushi/server/design/modes";

const DESKTOP = { kind: "width", name: "Desktop", suffix: " / Desktop", start: 1024 } as const;
const MOBILE = { kind: "width", name: "Mobile", suffix: " / Mobile", start: 0 } as const;
const DARK = { kind: "theme", name: "Dark", suffix: "-dark" } as const;

const WRONG_FORM =
  'the widths and themes that the file keeps must be { "form": 1, "modes": [...] }, each mode with its "kind" of width or theme, "name", "suffix", and, for a width, the "start" in pixels where it\'s known';

test("Given a file that keeps nothing, when the design reader reads its modes, then it gives none", () => {
  expect(modesOf("")).toEqual([]);
});

test("Given a file that keeps a width and a theme, when the design reader reads its modes, then it gives both as kept", () => {
  expect(modesOf(JSON.stringify({ form: 1, modes: [DESKTOP, DARK] }))).toEqual([DESKTOP, DARK]);
});

test("Given a width kept without where it starts, when the design reader reads its modes, then it gives the width without a start", () => {
  const kept = { kind: "width", name: "Mobile", suffix: " / Mobile" } as const;

  expect(modesOf(JSON.stringify({ form: 1, modes: [kept] }))).toEqual([kept]);
});

test("Given a width kept with a field that the form doesn't name, when the design reader reads its modes, then it leaves the field out", () => {
  expect(modesOf(JSON.stringify({ form: 1, modes: [{ ...MOBILE, note: "phones" }] }))).toEqual([
    MOBILE,
  ]);
});

test("Given kept modes that aren't JSON, when the design reader reads them, then it refuses, naming the form", () => {
  expect(() => modesOf("widths")).toThrow(new WrongModes(WRONG_FORM));
});

test("Given kept modes of another form's number, when the design reader reads them, then it refuses, naming the form", () => {
  expect(() => modesOf(JSON.stringify({ form: 2, modes: [DESKTOP] }))).toThrow(
    new WrongModes(WRONG_FORM),
  );
});

test("Given a theme kept with a start, when the design reader reads the modes, then it refuses, naming the form", () => {
  expect(() => modesOf(JSON.stringify({ form: 1, modes: [{ ...DARK, start: 0 }] }))).toThrow(
    new WrongModes(WRONG_FORM),
  );
});

test("Given a width that starts below 0, when the design reader reads the modes, then it refuses, naming the form", () => {
  expect(() => modesOf(JSON.stringify({ form: 1, modes: [{ ...MOBILE, start: -1 }] }))).toThrow(
    new WrongModes(WRONG_FORM),
  );
});

test("Given a mode with an empty suffix, when the design reader reads the modes, then it refuses, naming the form", () => {
  expect(() => modesOf(JSON.stringify({ form: 1, modes: [{ ...DARK, suffix: "" }] }))).toThrow(
    new WrongModes(WRONG_FORM),
  );
});

test("Given a mode that isn't an object, when the design reader reads the modes, then it refuses, naming the form", () => {
  expect(() => modesOf(JSON.stringify({ form: 1, modes: ["Desktop"] }))).toThrow(
    new WrongModes(WRONG_FORM),
  );
});

test("Given a mode of a kind other than width or theme, when the design reader reads the modes, then it refuses, naming the form", () => {
  expect(() =>
    modesOf(JSON.stringify({ form: 1, modes: [{ kind: "density", name: "A", suffix: "-a" }] })),
  ).toThrow(new WrongModes(WRONG_FORM));
});

test("Given two modes of one name, when the design reader reads the modes, then it refuses, naming the name", () => {
  expect(() =>
    modesOf(JSON.stringify({ form: 1, modes: [DARK, { ...DARK, suffix: "-night" }] })),
  ).toThrow(new WrongModes('the widths and themes that the file keeps name "Dark" twice'));
});

test("Given a name that ends with a width's suffix, when the design reader takes its mode, then it gives the width and the name without the suffix", () => {
  expect(suffixOf("Hero / Mobile", [DESKTOP, MOBILE])).toEqual({ mode: MOBILE, base: "Hero" });
});

test("Given a name that ends with no suffix, when the design reader takes its mode, then it gives none", () => {
  expect(suffixOf("Hero", [DESKTOP, MOBILE])).toBeUndefined();
});

test("Given a name that is a suffix alone, when the design reader takes its mode, then it gives none", () => {
  expect(suffixOf("-dark", [DARK])).toBeUndefined();
});

test("Given a name that ends with two suffixes, one inside the other, when the design reader takes its mode, then it gives the longer", () => {
  const darker = { kind: "theme", name: "Darker", suffix: "er-dark" } as const;

  expect(suffixOf("color/bg-darker-dark", [DARK, darker])).toEqual({
    mode: darker,
    base: "color/bg-dark",
  });
});

test("Given a name that ends with a theme's suffix, when the design reader takes its width, then it gives none", () => {
  expect(suffixOf("Hero-dark", [DESKTOP, DARK], "width")).toBeUndefined();
});

test("Given a file that keeps no mode, when the design reader lists what the file lacks of them, then it lists the widths and themes themselves", () => {
  expect(modeLacksOf([])).toEqual([
    "the widths and themes of the design, the end of a name of a frame or a variable that marks each, and where each width starts",
  ]);
});

test("Given a width kept without where it starts and one with it, when the design reader lists what the file lacks, then it lists where the first starts", () => {
  const tablet = { kind: "width", name: "Tablet", suffix: " / Tablet" } as const;

  expect(modeLacksOf([DESKTOP, tablet, DARK])).toEqual([
    'where the width "Tablet" starts, in pixels',
  ]);
});
