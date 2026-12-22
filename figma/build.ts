// What the Figma plugin's build holds and where it lies, in plugins/utsushi/figma/, as `bun run
// build` makes it: the plugin main bundled into one script, ui.html with the script of loader.ts in
// it, and a copy of the manifest that names both, from where the designer imports the plugin; and,
// in page/, the plugin UI that the server serves, with the licenses of the packages that its bundle
// copies in. The folder holds the build alone, so the build makes it anew each time, and CI fails
// where the committed folder differs from what the build makes.
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SOLID } from "./solid";

const SOURCE = import.meta.dir;
const TOP = join(SOURCE, "..");
const BUILD = join(TOP, "plugins", "utsushi", "figma");
const PAGE = join(BUILD, "page");
// Where loader.html takes the script of loader.ts.
const LOADER_SLOT = "/* loader.ts */";
// The folder of the package that holds a bundled module, its scope and name in the path.
const PACKAGE_FOLDER = /^node_modules\/((?:@[^/]+\/)?[^/]+)\//;

// Bundles the script at `entry`, from the source's folder, into one file, as Figma runs the plugin
// main and ui.html's script: a classic script, with no module to import. Gives its text.
async function script(entry: string): Promise<string> {
  const built = await Bun.build({
    entrypoints: [join(SOURCE, entry)],
    target: "browser",
    format: "iife",
  });
  return built.outputs[0]!.text();
}

// The licenses of the packages whose modules `inputs` names, each a section with the package's name
// and version, and its license file, in the order of the packages' names. Throws where a package's
// folder holds no license file.
function licensesOf(inputs: string[]): string {
  const names = new Set(inputs.flatMap((input) => PACKAGE_FOLDER.exec(input)?.[1] ?? []));
  const sections = [...names].toSorted().map((name) => {
    const folder = join(TOP, "node_modules", name);
    const { version } = JSON.parse(readFileSync(join(folder, "package.json"), "utf8"));
    // Packages name the file LICENSE or license, and Linux's file systems tell the two apart.
    const file = readdirSync(folder).find((entry) => entry.toLowerCase() === "license");
    if (file === undefined) throw new Error(`${folder} holds no license file`);
    return `## ${name}@${version}\n\n${readFileSync(join(folder, file), "utf8").trim()}\n`;
  });
  return `# Licenses\n\nThe plugin UI's index.js holds code of these packages.\n\n${sections.join("\n")}`;
}

rmSync(BUILD, { recursive: true, force: true });
mkdirSync(PAGE, { recursive: true });
writeFileSync(join(BUILD, "code.js"), await script("src/main/index.ts"));
const loader = readFileSync(join(SOURCE, "src", "ui", "loader.html"), "utf8");
writeFileSync(
  join(BUILD, "ui.html"),
  loader.replace(LOADER_SLOT, await script("src/ui/loader.ts")),
);
copyFileSync(join(SOURCE, "manifest.json"), join(BUILD, "manifest.json"));
// The plugin UI runs in Figma's plugin window, a browser, with Solid's builds for production.
const page = await Bun.build({
  entrypoints: [join(SOURCE, "src", "ui", "index.tsx")],
  outdir: PAGE,
  naming: "index.js",
  target: "browser",
  plugins: [SOLID],
  define: { "process.env.NODE_ENV": '"production"' },
  metafile: true,
});
copyFileSync(join(SOURCE, "src", "ui", "page.html"), join(PAGE, "index.html"));
writeFileSync(join(PAGE, "LICENSES.md"), licensesOf(Object.keys(page.metafile!.inputs)));
