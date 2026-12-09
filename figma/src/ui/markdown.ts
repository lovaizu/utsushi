// How Claude Code's words, written in Markdown, turn into the HTML that the talk shows, as GitHub
// reads Markdown and as spot shows it: each node of the syntax tree into its HTML element by
// mdast-util-to-hast, and the whole sanitized by hast-util-sanitize, whose default schema is
// GitHub's, so that no script, no handler of an event, no frame, and no style reaches the page. Raw
// HTML in the words shows as text.
import { sanitize } from "hast-util-sanitize";
import { toHtml } from "hast-util-to-html";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { toHast } from "mdast-util-to-hast";
import { gfm } from "micromark-extension-gfm";

/** The HTML of the Markdown `text`, sanitized as GitHub does. */
export function htmlOf(text: string): string {
  const tree = fromMarkdown(text, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  return toHtml(sanitize(toHast(tree)));
}
