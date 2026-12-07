// The unit tests of the protocol's readers of what the plugin UI and the mod send the server, and of
// the address that the Figma plugin's manifest lets the plugin reach.
import { expect, test } from "bun:test";
import { join } from "node:path";
import { ADDRESS, draftOf, replyOf, WrongMessage } from "../../../plugins/utsushi/protocol";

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
