// Which of Utsushi's code the unit tests count lines and branches of, and how: each module of the
// mod, the server, the protocol, the script that the mod runs, and the Figma plugin's source,
// counted by Istanbul as Bun loads it, where UTSUSHI_COVERAGE names the folder that each process
// writes what it counted to; a Solid component is counted in its source, and then compiled as
// figma/solid.ts compiles it. Bun's own coverage counts lines and functions alone, and
// docs/architecture.md's Test strategy asks for every branch too.
import { plugin } from "bun";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInstrumenter } from "istanbul-lib-instrument";
import { compiled } from "../../figma/solid";

/** The top of the repository, from which each counted module is named. */
export const TOP = join(import.meta.dir, "..", "..");

/** The globs, from the repository's top, of the modules that the tests count. */
export const COUNTED = [
  "plugins/utsushi/{hooks,server,protocol,scripts}/**/*.{ts,tsx}",
  "figma/src/**/*.{ts,tsx}",
];

/**
 * Gives the settings of Istanbul's parser for the module at path, which it reads as TypeScript,
 * with JSX too where the module is a .tsx file. A .ts file goes without JSX, as JSX reads its
 * casts such as `<T>value` as elements.
 */
export function parserPlugins(path: string): string[] {
  const plugins = ["typescript", "importAttributes", "explicitResourceManagement"];
  return path.endsWith(".tsx") ? [...plugins, "jsx"] : plugins;
}

// A declaration file holds types alone, which run no line.
const COUNTED_PATH = new RegExp(
  `^${TOP.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/(?:plugins/utsushi/(?:hooks|server|protocol|scripts)|figma/src)/.+(?:(?<!\\.d)\\.ts|\\.tsx)$`,
);

// The variable that Istanbul's counters live in, on the global object.
const COUNTERS = "__coverage__";

/** Gives the counts of this process so far, by each module's absolute path. */
function counted(): Record<string, unknown> {
  return ((globalThis as Record<string, unknown>)[COUNTERS] ?? {}) as Record<string, unknown>;
}

/**
 * Counts each module of COUNTED that this process loads from now on, where UTSUSHI_COVERAGE names
 * a folder, and gives the function that writes what it counted there, as a file of its own; or
 * gives a function that does nothing, where UTSUSHI_COVERAGE is unset or empty.
 */
export function count(): () => void {
  const folder = process.env.UTSUSHI_COVERAGE;
  if (folder === undefined || folder === "") return () => {};
  const instrumenter = (path: string) =>
    createInstrumenter({
      esModules: true,
      coverageVariable: COUNTERS,
      // Each statement keeps its line, so that a failure's trace names the line in the source.
      generatorOpts: { retainLines: true },
      parserPlugins: parserPlugins(path),
    });
  plugin({
    name: "utsushi coverage",
    setup(build) {
      build.onLoad({ filter: COUNTED_PATH }, async ({ path }) => {
        const counting = instrumenter(path).instrumentSync(await Bun.file(path).text(), path);
        return {
          contents: path.endsWith(".tsx") ? compiled(counting, path) : counting,
          loader: "ts",
        };
      });
    },
  });
  return () => {
    mkdirSync(folder, { recursive: true });
    const file = join(folder, `${process.pid}-${crypto.randomUUID()}.json`);
    writeFileSync(file, JSON.stringify(counted()));
  };
}
