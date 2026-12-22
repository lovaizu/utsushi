// The unit tests of what the mod readies in Utsushi's data folder: the key, made once, and the copy
// of the Figma plugin's build that the designer imports. Each test runs the script as the mod does.
import { expect, test } from "bun:test";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { newFolder } from "../folders";
import { envOf, PLUGIN } from "../processes";

const BUILD = join(PLUGIN, "figma");

// Runs the script on `args` as the mod does, and gives its exit code and what it wrote.
function ran(...args: string[]): { exitCode: number; stdout: string; stderr: string } {
  const done = Bun.spawnSync(["bun", join(PLUGIN, "scripts", "prepare.ts"), ...args], {
    env: envOf(),
  });
  return {
    exitCode: done.exitCode,
    stdout: done.stdout.toString(),
    stderr: done.stderr.toString(),
  };
}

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

  const { key } = JSON.parse(ran(data).stdout) as { key: string };

  expect(key).toMatch(/^[A-Za-z0-9_-]{22}$/);
  expect(readFileSync(join(data, "key"), "utf8")).toBe(`${key}\n`);
});

// Windows has no POSIX modes of a file, so the mode is checked only where the system has them.
test.skipIf(process.platform === "win32")(
  "Given a data folder with no key, when the mod makes the key, then only the designer's user may read its file",
  () => {
    const data = newFolder();

    ran(data);

    expect(statSync(join(data, "key")).mode & 0o777).toBe(0o600);
  },
);

test("Given a data folder with a key, when the mod readies it again, then it gives the same key", () => {
  const data = newFolder();
  writeFileSync(join(data, "key"), "AAAAAAAAAAAAAAAAAAAAAA\n");

  const { key } = JSON.parse(ran(data).stdout) as { key: string };

  expect(key).toBe("AAAAAAAAAAAAAAAAAAAAAA");
});

test("Given a key file that holds no key, when the mod readies the folder, then the script ends with 2, naming the file and what the designer does", () => {
  const data = newFolder();
  writeFileSync(join(data, "key"), "not a key\n");

  const { exitCode, stderr } = ran(data);

  expect({ exitCode, stderr }).toEqual({
    exitCode: 2,
    stderr: `utsushi: ${join(data, "key")} holds no key of Utsushi; delete it and run /utsushi:up again, which makes a new key that you paste into the plugin once\n`,
  });
});

test("Given Utsushi's build of the Figma plugin, when the mod readies the data folder, then the folder holds the manifest and the two files it names, as built", () => {
  const data = newFolder();

  ran(data);

  expect(imported(join(data, "figma"))).toEqual(imported(BUILD));
});

test("Given a copy of an earlier build in the data folder, when the mod readies the folder, then the copy is the build's in its place", () => {
  const data = newFolder();
  mkdirSync(join(data, "figma"));
  writeFileSync(join(data, "figma", "code.js"), "an earlier build");

  ran(data);

  expect(readFileSync(join(data, "figma", "code.js"), "utf8")).toBe(
    readFileSync(join(BUILD, "code.js"), "utf8"),
  );
});

test("Given a data folder that isn't there yet, when the mod runs the script on it, then it makes the folder and writes the key and the manifest's path as JSON", () => {
  const data = join(newFolder(), "data");

  const { exitCode, stdout } = ran(data);

  expect({ exitCode, prepared: JSON.parse(stdout) as unknown }).toEqual({
    exitCode: 0,
    prepared: {
      key: readFileSync(join(data, "key"), "utf8").trim(),
      manifest: join(data, "figma", "manifest.json"),
    },
  });
  expect(existsSync(join(data, "figma", "manifest.json"))).toBe(true);
});

test("Given a relative data folder, when the mod runs the script on it, then the script ends with 2, naming what it takes", () => {
  const { exitCode, stderr } = ran("data");

  expect({ exitCode, stderr }).toEqual({
    exitCode: 2,
    stderr: 'utsushi: the data folder must be an absolute path, not "data"\n',
  });
});

test("Given no data folder, when the mod runs the script, then the script ends with 2, naming what it takes", () => {
  const { exitCode, stderr } = ran();

  expect({ exitCode, stderr }).toEqual({
    exitCode: 2,
    stderr: 'utsushi: the data folder must be an absolute path, not ""\n',
  });
});

test("Given a data folder under a file, when the mod runs the script on it, then the script ends with 2, naming the path, the system's error, and what the designer does", () => {
  const above = join(newFolder(), "file");
  writeFileSync(above, "");
  const data = join(above, "data");

  const { exitCode, stderr } = ran(data);

  expect({ exitCode, stderr }).toEqual({
    exitCode: 2,
    stderr: `utsushi: can't ready the data folder ${data}, as ENOTDIR: not a directory, mkdir '${data}'; make ${data} a folder that your user may write in, and run /utsushi:up again\n`,
  });
});
