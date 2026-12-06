// What the Figma plugin's build holds and where it lies: the plugin main bundled into one script,
// the page that loads the plugin UI, and a copy of the manifest that names both, in
// plugins/utsushi/figma/, from where the designer imports the plugin, as `bun run build` makes it.
// The folder holds the build alone, so the build makes it anew each time, and CI fails where the
// committed folder differs from what the build makes.
import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const SOURCE = import.meta.dir;
const BUILD = join(SOURCE, "..", "plugins", "utsushi", "figma");

rmSync(BUILD, { recursive: true, force: true });
mkdirSync(BUILD, { recursive: true });
// Figma runs the plugin main as one classic script, with no module to import.
await Bun.build({
  entrypoints: [join(SOURCE, "src", "main", "index.ts")],
  outdir: BUILD,
  naming: "code.js",
  target: "browser",
  format: "iife",
});
copyFileSync(join(SOURCE, "src", "ui", "loader.html"), join(BUILD, "ui.html"));
copyFileSync(join(SOURCE, "manifest.json"), join(BUILD, "manifest.json"));
// TODO(rn@ccpm): the plugin UI built with Solid from src/ui/index.tsx into this folder, as the
// page that the server serves.
