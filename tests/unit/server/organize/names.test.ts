// The unit tests of which variable a step's change names: a ref of the step, or a variable of the
// file by its id or by its name as the design read gives it.
import { expect, test } from "bun:test";
import type { CapturedVariable, Change } from "../../../../plugins/utsushi/protocol";
import type { Captured } from "../../../../plugins/utsushi/server/design/capture";
import { namesFileVariable, Unnamed, withIds } from "../../../../plugins/utsushi/server/organize";

const WHITE = { r: 1, g: 1, b: 1, a: 1 };

// A variable of the file of the id `id` and the name `name`, in the collection `collection`.
function held(id: string, name: string, collection: string): CapturedVariable {
  return {
    id,
    name,
    resolvedType: "COLOR",
    variableCollectionId: collection,
    scopes: [],
    valuesByMode: { [`${collection}:mode`]: WHITE },
  };
}

// A capture of no layer, with the file's variables `variables`, in the collections Light and Dark of
// one Figma mode each, and the widths and themes `modes` that the file keeps.
function captured(variables: CapturedVariable[], modes = ""): Captured {
  return {
    file: "Landing page",
    page: { id: "0:1", name: "Home", frames: [] },
    layers: [],
    components: [],
    variables,
    collections: ["Light", "Dark"].map((name) => ({
      id: name,
      name,
      modes: [{ modeId: `${name}:mode`, name: "Mode 1" }],
    })),
    styles: [],
    modes,
  };
}

const PAGE = held("VariableID:3:2", "surface/page", "Light");

function bind(variable: string): Change {
  return { change: "bind", layer: "1:1", field: "fills/0", variable };
}

// A variable that the step makes, of the ref `ref`, standing for the variable `alias`.
function standing(ref: string, alias: string): Change {
  const value = { alias };
  return {
    change: "variable",
    ref,
    collection: "Light",
    name: ref,
    type: "COLOR",
    value,
    scopes: [],
  };
}

const MOBILE = JSON.stringify({
  form: 1,
  modes: [{ kind: "width", name: "Mobile", suffix: "-mobile" }],
});

test("Given a tie of a variable of the file by its name, when the organizer names the variables of the changes by their ids, then it gives the tie of the variable's id", () => {
  expect(withIds([bind("surface/page")], captured([PAGE]))).toEqual([bind("VariableID:3:2")]);
});

test("Given a variable of the step that stands for a variable of the file by its name, when the organizer names the variables by their ids, then it gives the variable standing for that id", () => {
  expect(withIds([standing("card", "surface/page")], captured([PAGE]))).toEqual([
    standing("card", "VariableID:3:2"),
  ]);
});

test("Given a variable of the file whose name ends with a width's suffix, when the organizer names a tie of it by the token's name, as the design read gives it, then it gives the variable's id", () => {
  const space = held("VariableID:3:5", "space/m-mobile", "Light");

  expect(withIds([bind("space/m")], captured([space], MOBILE))).toEqual([bind("VariableID:3:5")]);
});

test("Given a tie of a variable of the file by its id, when the organizer names the variables by their ids, then it gives the tie as it was", () => {
  expect(withIds([bind("VariableID:3:2")], captured([PAGE]))).toEqual([bind("VariableID:3:2")]);
});

test("Given a variable of the step whose ref is the name of a variable of the file, when the organizer names a tie of that ref, then it gives the tie of the step's own variable", () => {
  const changes = [standing("surface/page", "VariableID:3:2"), bind("surface/page")];

  expect(withIds(changes, captured([PAGE]))).toEqual(changes);
});

test("Given a tie of a name that no variable takes, when the organizer names the variables by their ids, then it refuses, naming the change and the name", () => {
  expect(() => withIds([bind("surface/card")], captured([PAGE]))).toThrow(
    new Unnamed(
      'change 1 names the variable "surface/card", which no change of this step makes under that ref, and which the file holds under no such name or id; name a variable as the design read names it, or make it in this step',
    ),
  );
});

test("Given two variables of the file that take one name, when the organizer names a tie of that name, then it refuses, naming each variable by its id and its collection", () => {
  const dark = held("VariableID:4:2", "surface/page", "Dark");

  expect(() => withIds([bind("surface/page")], captured([PAGE, dark]))).toThrow(
    new Unnamed(
      'change 1 names the variable "surface/page", a name that 2 variables of the file take: VariableID:3:2, "surface/page" in the collection "Light"; VariableID:4:2, "surface/page" in the collection "Dark"; name the one it means by its id',
    ),
  );
});

test("Given widths and themes that the file keeps out of their form, when the organizer names a tie by a name with a width's suffix left off, then it refuses, as the design read leaves no suffix off", () => {
  const space = held("VariableID:3:5", "space/m-mobile", "Light");

  expect(() => withIds([bind("space/m")], captured([space], "not JSON"))).toThrow(Unnamed);
});

test("Given changes that make a variable of a color and tie it, when the organizer asks whether they name a variable of the file, then it answers no", () => {
  const card: Change = {
    change: "variable",
    ref: "card",
    collection: "Light",
    name: "card",
    type: "COLOR",
    value: WHITE,
    scopes: [],
  };

  expect(namesFileVariable([card, bind("card")])).toBe(false);
});

test("Given a variable of the step that stands for a variable of the file, when the organizer asks whether the changes name a variable of the file, then it answers yes", () => {
  expect(namesFileVariable([standing("card", "surface/page")])).toBe(true);
});
