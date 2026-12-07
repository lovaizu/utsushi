// How the plugin UI's Solid components become code that Bun runs: each .tsx file compiled by Solid's
// own compiler for the DOM, which keeps the TypeScript for Bun to strip, as figma/build.ts bundles
// them and as the unit tests load them.
import type { BunPlugin } from "bun";
import { transform } from "@solidjs/compiler";

/** Gives `source`, the text of the .tsx file at `path`, compiled by Solid for the DOM. */
export function compiled(source: string, path: string): string {
  return transform(source, { filename: path, generate: "dom" }).code;
}

/** The Bun plugin that loads each .tsx file compiled by Solid, as TypeScript with no JSX left. */
export const SOLID: BunPlugin = {
  name: "solid",
  setup(build) {
    build.onLoad({ filter: /\.tsx$/ }, async ({ path }) => ({
      contents: compiled(await Bun.file(path).text(), path),
      loader: "ts",
    }));
  },
};
