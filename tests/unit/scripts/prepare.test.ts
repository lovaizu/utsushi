// The unit tests of what the mod readies in Utsushi's data folder: the key, made once, and the copy
// of the Figma plugin's build that the designer imports.
import { expect, test } from "bun:test";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { copyPlugin, keyOf, prepare, Unprepared } from "../../../plugins/utsushi/scripts/prepare";
import { newFolder } from "../folders";
import { envOf, PLUGIN } from "../processes";

const BUILD = join(PLUGIN, "figma");

// The files of the plugin that the designer imports from `folder`, by their names.
function imported(folder: string): Record<string, string> {
  return {
    "manifest.json": readFileSync(join(folder, "manifest.json"), "utf8"),
    "code.js": readFileSync(join(folder, "code.js"), "utf8"),
    "ui.html": readFileSync(join(folder, "ui.html"), "utf8"),
  };
}

test("Given a data folder with no key, when the mod readies it, then it makes a key of 22 characters of URL-safe Base64 and keeps it there", () => {
  const data = newFolder();

  const key = keyOf(data);

  expect(key).toMatch(/^[A-Za-z0-9_-]{22}$/);
  expect(readFileSync(join(data, "key"), "utf8")).toBe(`${key}\n`);
});

test("Given a data folder with no key, when the mod makes the key, then only the designer's user may read its file", () => {
  const data = newFolder();

  keyOf(data);

  expect(statSync(join(data, "key")).mode & 0o777).toBe(0o600);
});

test("Given a data folder with a key, when the mod readies it again, then it gives the same key", () => {
  const data = newFolder();
  writeFileSync(join(data, "key"), "AAAAAAAAAAAAAAAAAAAAAA\n");

  expect(keyOf(data)).toBe("AAAAAAAAAAAAAAAAAAAAAA");
});

test("Given a key file that holds no key, when the mod readies the folder, then it refuses, naming the file and what the designer does", () => {
  const data = newFolder();
  writeFileSync(join(data, "key"), "not a key\n");

  expect(() => prepare(data)).toThrow(
    new Unprepared(
      `${join(data, "key")} holds no key of Utsushi; delete it and run /utsushi:up again, which makes a new key that you paste into the plugin once`,
    ),
  );
});

test("Given Utsushi's build of the Figma plugin, when the mod copies it, then the data folder holds the manifest and the two files it names, as built", () => {
  const data = newFolder();

  const manifest = copyPlugin(data);

  expect(manifest).toBe(join(data, "figma", "manifest.json"));
  expect(imported(join(data, "figma"))).toEqual(imported(BUILD));
});

test("Given a copy of an earlier build in the data folder, when the mod copies the build, then the copy is the build's in its place", () => {
  const data = newFolder();
  mkdirSync(join(data, "figma"));
  writeFileSync(join(data, "figma", "code.js"), "an earlier build");

  copyPlugin(data);

  expect(readFileSync(join(data, "figma", "code.js"), "utf8")).toBe(
    readFileSync(join(BUILD, "code.js"), "utf8"),
  );
});

test("Given a data folder that isn't there yet, when the mod readies it, then it makes the folder and gives the key and the manifest's path", () => {
  const data = join(newFolder(), "data");

  const prepared = prepare(data);

  expect(prepared).toEqual({
    key: readFileSync(join(data, "key"), "utf8").trim(),
    manifest: join(data, "figma", "manifest.json"),
  });
  expect(existsSync(prepared.manifest)).toBe(true);
});

test("Given a relative path as the data folder, when the mod readies it, then it refuses, naming the path and what it takes", () => {
  expect(() => prepare("data")).toThrow(
    new Unprepared('the data folder must be an absolute path, not "data"'),
  );
});

test("Given no data folder, when the mod readies it, then it refuses, naming what it takes", () => {
  expect(() => prepare(undefined)).toThrow(
    new Unprepared('the data folder must be an absolute path, not ""'),
  );
});

test("Given a data folder, when the mod runs the script on it, then the script writes the key and the manifest's path as JSON", () => {
  const data = newFolder();

  const ran = Bun.spawnSync(["bun", join(PLUGIN, "scripts", "prepare.ts"), data], { env: envOf() });

  expect(JSON.parse(ran.stdout.toString())).toEqual({
    key: readFileSync(join(data, "key"), "utf8").trim(),
    manifest: join(data, "figma", "manifest.json"),
  });
});

test("Given a relative data folder, when the mod runs the script on it, then the script ends with 2, naming what it takes", () => {
  const ran = Bun.spawnSync(["bun", join(PLUGIN, "scripts", "prepare.ts"), "data"], {
    env: envOf(),
  });

  expect({ exitCode: ran.exitCode, stderr: ran.stderr.toString() }).toEqual({
    exitCode: 2,
    stderr: 'utsushi: the data folder must be an absolute path, not "data"\n',
  });
});

test("Given a data folder under a file, when the mod runs the script on it, then the script ends with 2, naming the path, the system's error, and what the designer does", () => {
  const above = join(newFolder(), "file");
  writeFileSync(above, "");
  const data = join(above, "data");

  const ran = Bun.spawnSync(["bun", join(PLUGIN, "scripts", "prepare.ts"), data], {
    env: envOf(),
  });

  expect({ exitCode: ran.exitCode, stderr: ran.stderr.toString() }).toEqual({
    exitCode: 2,
    stderr: `utsushi: can't ready the data folder ${data}, as ENOTDIR: not a directory, mkdir '${data}'; make ${data} a folder that your user may write in, and run /utsushi:up again\n`,
  });
});
