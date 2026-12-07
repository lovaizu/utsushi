// What the mod readies in Utsushi's data folder before each start of the server: the key, made at
// the first start and kept, and a copy of the Figma plugin's build in a place that no update of
// Utsushi moves, so that the designer imports the plugin once. The mod runs it as
// `bun scripts/prepare.ts <data folder>`; it writes `{ "key": <key>, "manifest": <path> }` as JSON
// to its standard output. Where it can't, it writes why to its standard error and exits with 2.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";

// The Figma plugin's build, as figma/build.ts writes it inside what Claude Code installs.
const BUILD = join(import.meta.dir, "..", "figma");
// The files of the build that the designer imports: the manifest and the two files it names.
const IMPORTED = ["manifest.json", "code.js", "ui.html"];
// A key as server/settings.ts takes it.
const KEY = /^[A-Za-z0-9_-]{22}$/;

/** A data folder or a key file that the mod can't prepare, named with what to do. */
export class Unprepared extends Error {}

// An error of the system on a file or a folder, such as ENOTDIR, which names the path and the call.
function isSystemError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && typeof (error as NodeJS.ErrnoException).code === "string";
}

// 128 random bits in URL-safe Base64 without padding, 22 characters.
function newKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Buffer.from(bytes).toString("base64url");
}

/**
 * Gives the key kept in `data`/key, or, where no such file is, makes a key, keeps it there, which
 * only the designer's user may read, and gives it. Throws Unprepared, naming the file and what to do,
 * where the file holds no key.
 */
export function keyOf(data: string): string {
  const file = join(data, "key");
  if (!existsSync(file)) {
    const key = newKey();
    // A umask takes bits off a new file's mode alone, so the file is the user's alone from the start.
    writeFileSync(file, `${key}\n`, { mode: 0o600 });
    return key;
  }
  const kept = readFileSync(file, "utf8").trim();
  if (!KEY.test(kept)) {
    throw new Unprepared(
      `${file} holds no key of Utsushi; delete it and run /utsushi:up again, which makes a new key that you paste into the plugin once`,
    );
  }
  return kept;
}

/**
 * Copies the Figma plugin's manifest and the files it names from Utsushi's build into `data`/figma,
 * in place of what was there, and gives the path of the copied manifest.
 */
export function copyPlugin(data: string): string {
  const copy = join(data, "figma");
  mkdirSync(copy, { recursive: true });
  for (const name of IMPORTED) copyFileSync(join(BUILD, name), join(copy, name));
  return join(copy, "manifest.json");
}

/**
 * Readies the data folder `data`, which it makes where it isn't, and gives the key and the path of
 * the manifest. Throws Unprepared, naming what it takes, where `data` isn't an absolute path; naming
 * the system's error, with its path, where the system refuses to make or write a file or a folder in
 * `data`, such as where `data` lies under a file; and as keyOf says.
 */
export function prepare(data: string | undefined): { key: string; manifest: string } {
  if (data === undefined || !isAbsolute(data)) {
    throw new Unprepared(`the data folder must be an absolute path, not "${data ?? ""}"`);
  }
  try {
    mkdirSync(data, { recursive: true });
    return { key: keyOf(data), manifest: copyPlugin(data) };
  } catch (error) {
    if (!isSystemError(error)) throw error;
    throw new Unprepared(
      `can't ready the data folder ${data}, as ${error.message}; make ${data} a folder that your user may write in, and run /utsushi:up again`,
    );
  }
}

if (import.meta.main) {
  try {
    console.log(JSON.stringify(prepare(process.argv[2])));
  } catch (error) {
    /* istanbul ignore if -- prepare() refuses with Unprepared alone; any other error is a fault of the code, which stops with its trace */
    if (!(error instanceof Unprepared)) throw error;
    console.error(`utsushi: ${error.message}`);
    process.exit(2);
  }
}
