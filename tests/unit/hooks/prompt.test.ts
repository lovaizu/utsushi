// The unit tests of how a message of the designer reads as a prompt, and how the mod finds it again
// in the text of a turn.
import { expect, test } from "bun:test";
import { idOfPrompt, promptOf } from "../../../plugins/utsushi/hooks/prompt";

const ID = "702abb15-c1e3-457d-be88-c773a1e0ecc7";

test("Given a message with layers selected, when it becomes a prompt, then the prompt names the id, the file, and each layer by its name and id, then gives the words", () => {
  const prompt = promptOf({
    id: ID,
    text: "Is this button's padding even?",
    file: "Landing page",
    layers: [
      { id: "1:23", name: "Hero" },
      { id: "4:56", name: 'The "Buy" button' },
    ],
  });

  expect(prompt).toBe(
    `[Utsushi ${ID}] The designer wrote this in the Utsushi plugin in Figma, in the file "Landing page", with the layers selected: "Hero" (1:23), "The \\"Buy\\" button" (4:56). Your reply that ends this turn shows to them in the plugin.\n\nIs this button's padding even?`,
  );
});

test("Given a message with no layer selected, when it becomes a prompt, then the prompt says that no layer was selected", () => {
  const prompt = promptOf({ id: ID, text: "Hello", file: "Landing page", layers: [] });

  expect(prompt).toBe(
    `[Utsushi ${ID}] The designer wrote this in the Utsushi plugin in Figma, in the file "Landing page", with no layer selected. Your reply that ends this turn shows to them in the plugin.\n\nHello`,
  );
});

test("Given the text of a turn that Claude Code started with a prompt of the plugin's, words of its own around it, when the mod reads it, then it finds the message's id", () => {
  const text = `The utsushi plugin sent a message:\n[Utsushi ${ID}] The designer wrote this.\n\nHello\n\nThis is how Claude Code surfaces a prompt a plugin submits between turns.`;

  expect(idOfPrompt(text)).toBe(ID);
});

test("Given the text of a turn of the designer's own prompt, when the mod reads it, then it finds no message's id", () => {
  expect(idOfPrompt("<command-name>/utsushi:up</command-name>")).toBeUndefined();
});
