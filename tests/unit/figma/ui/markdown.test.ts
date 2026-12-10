// The unit tests of how Claude Code's words, in Markdown, turn into the HTML that the talk shows.
import "./browser";
import { expect, test } from "bun:test";
import { htmlOf } from "../../../../figma/src/ui/markdown";

test("Given words with bold and a numbered list, when the talk shows them, then they show as bold and as a list", () => {
  expect(htmlOf("**Variables**\n\n1. White\n2. Gray")).toBe(
    "<p><strong>Variables</strong></p>\n<ol>\n<li>White</li>\n<li>Gray</li>\n</ol>",
  );
});

test("Given words with a table, when the talk shows them, then they show as a table, as GitHub reads Markdown", () => {
  expect(htmlOf("| a |\n| - |\n| 1 |")).toContain("<table>");
});

test("Given words with raw HTML and a link to script, when the talk shows them, then the HTML shows as no element and the link goes nowhere", () => {
  const html = htmlOf('<img src=x onerror="alert(1)">\n\n[go](javascript:alert(1))');

  expect(html).not.toContain("<img");
  expect(html).not.toContain("javascript:");
});
