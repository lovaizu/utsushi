// The unit tests of what a fork of the session is asked of a message of the designer, and which of
// its replies goes to the plugin as what Claude Code says at once.
import { expect, test } from "bun:test";
import { interimAsk, interimText } from "../../../plugins/utsushi/hooks/interim";
import { resultOf } from "../../contract/claude-code/engine";

test("Given a message of two lines with a blank between and a layer selected, when the mod asks a fork of it, then the ask names the file and the layer, quotes each line, and asks for a word of what Claude Code does", () => {
  const ask = interimAsk({
    id: "702abb15-c1e3-457d-be88-c773a1e0ecc7",
    text: "Check Hero.\n\nThanks",
    file: "Landing page",
    layers: [{ id: "1:23", name: "Hero" }],
  });

  expect(ask).toBe(
    [
      'This message came in from the designer in the Utsushi plugin in Figma, in the file "Landing page", with the layers selected: "Hero" (1:23). It goes to you as a turn of its own, once any turn under way ends:',
      "> Check Hero.\n>\n> Thanks",
      "You have no tools here. Answer the designer straight away, without thinking it over, in one or two short sentences of plain text in the language of the message, speaking as yourself in the first person: say what you'll do for the message, and, where you're busy with a turn now, that you'll get to it once that's done. Don't answer the message itself.",
    ].join("\n\n"),
  );
});

test("Given a fork that answered, when the mod reads its text, then it gives the text without spaces at either end", () => {
  const answered = resultOf("model.fork, answered");

  expect(interimText({ ...answered, text: `  ${answered.text}\n` })).toBe(answered.text);
});

test("Given a fork that answered with spaces alone, when the mod reads its text, then it gives none", () => {
  expect(interimText({ ...resultOf("model.fork, answered"), text: " \n" })).toBeUndefined();
});

test("Given a session with nothing to fork, when the mod reads the fork's text, then it gives none", () => {
  expect(interimText(resultOf("model.fork, nothing to fork"))).toBeUndefined();
});
