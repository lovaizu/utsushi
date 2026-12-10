// The unit tests of the plugin setup, which puts the Figma plugin's build in a folder that a Docker
// Sandbox (sbx) shares with the host. Each test runs the script as Claude Code's Bash does inside
// sbx, with the sandbox's mounts written in a file of the test's. The script runs only inside sbx,
// which is Linux, so Windows runs none of them.
import { describe, expect, test } from "bun:test";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { newFolder } from "../folders";
import { PLUGIN } from "../processes";

const BUILD = join(PLUGIN, "figma");

// A line of mountinfo for a mount of the host's folder `root` on `point`, as sbx mounts a folder
// that it shares, with `options` as the mount's options; a space goes as \040, as mountinfo writes
// it.
function mount(root: string, point: string, options = "rw,nosuid,nodev,relatime"): string {
  const escaped = (path: string) => path.replaceAll(" ", "\\040");
  return `88 76 0:33 ${escaped(root)} ${escaped(point)} ${options} - virtiofs host rw`;
}

// Writes the sandbox's mounts: the system's root and the folders of `lines`, and gives the file.
function mountinfo(...lines: string[]): string {
  const file = join(newFolder(), "mountinfo");
  writeFileSync(
    file,
    [
      "76 1 0:30 / / rw,relatime - overlay overlay rw",
      "85 76 0:32 /resolv.conf /etc/resolv.conf ro,relatime - virtiofs bind-10 rw",
      ...lines,
      "",
    ].join("\n"),
  );
  return file;
}

// Runs the script with `args` in the folder `cwd`, inside a sandbox of the mounts in `mounts`, and
// gives its exit code and what it wrote.
function ran(
  mounts: string,
  cwd: string,
  ...args: string[]
): { exitCode: number; stdout: string; stderr: string } {
  const done = Bun.spawnSync(["bash", join(PLUGIN, "scripts", "setup.sh"), ...args], {
    cwd,
    env: { ...process.env, UTSUSHI_MOUNTINFO: mounts },
  });
  return {
    exitCode: done.exitCode,
    stdout: done.stdout.toString(),
    stderr: done.stderr.toString(),
  };
}

// The files in `folder`, by their names, each with what it holds.
function filesOf(folder: string): Record<string, string> {
  return Object.fromEntries(
    readdirSync(folder).map((name) => [name, readFileSync(join(folder, name), "utf8")]),
  );
}

const MARKED = "This folder holds the Utsushi plugin, which /utsushi:up puts here.\n";

describe.skipIf(process.platform === "win32")("the plugin setup", () => {
  test("Given two shared folders, when /utsushi:up asks the folder to propose, then it gives utsushi in the first", () => {
    const [first, second] = [newFolder(), newFolder()];

    const done = ran(mountinfo(mount(first, first), mount(second, second)), newFolder(), "propose");

    expect(done).toEqual({ exitCode: 0, stdout: `${first}/utsushi\n`, stderr: "" });
  });

  test("Given a shared folder whose path holds a space, when /utsushi:up asks the folder to propose, then it gives utsushi in it by its path", () => {
    const shared = join(newFolder(), "my work");
    mkdirSync(shared);

    const done = ran(mountinfo(mount(shared, shared)), shared, "propose");

    expect(done).toEqual({ exitCode: 0, stdout: `${shared}/utsushi\n`, stderr: "" });
  });

  test("Given a folder named utsushi in the shared folder that the setup didn't make, such as a clone of Utsushi, when /utsushi:up asks the folder to propose, then it gives utsushi-figma", () => {
    const shared = newFolder();
    mkdirSync(join(shared, "utsushi"));

    const done = ran(mountinfo(mount(shared, shared)), shared, "propose");

    expect(done).toEqual({ exitCode: 0, stdout: `${shared}/utsushi-figma\n`, stderr: "" });
  });

  test("Given the folder utsushi that the setup made, when /utsushi:up asks the folder to propose again, then it gives utsushi", () => {
    const shared = newFolder();
    const mounts = mountinfo(mount(shared, shared));
    ran(mounts, shared, "put", join(shared, "utsushi"));

    const done = ran(mounts, shared, "propose");

    expect(done).toEqual({ exitCode: 0, stdout: `${shared}/utsushi\n`, stderr: "" });
  });

  test("Given mounts that share no folder under the same path, or none that can be written, when /utsushi:up asks the folder to propose, then it refuses with 2, naming what to do", () => {
    const [elsewhere, readOnly] = [newFolder(), newFolder()];
    const mounts = mountinfo(
      mount("/Users/someone/skills", elsewhere),
      mount(readOnly, readOnly, "ro,nosuid"),
    );

    const done = ran(mounts, newFolder(), "propose");

    expect(done).toEqual({
      exitCode: 2,
      stdout: "",
      stderr:
        "utsushi: this sandbox shares no folder with the host under the same path, which the Figma desktop app on the host imports the plugin from; create the sandbox with a folder of the host as its workspace, and run /utsushi:up again\n",
    });
  });

  test("Given a folder in a shared folder, when the designer says yes, then the setup puts the manifest, code.js, and ui.html of the build there, with its mark, and gives the manifest's path", () => {
    const shared = newFolder();
    const folder = join(shared, "utsushi");

    const done = ran(mountinfo(mount(shared, shared)), newFolder(), "put", folder);

    expect(done).toEqual({ exitCode: 0, stdout: `${folder}/manifest.json\n`, stderr: "" });
    expect(filesOf(folder)).toEqual({
      "manifest.json": readFileSync(join(BUILD, "manifest.json"), "utf8"),
      "code.js": readFileSync(join(BUILD, "code.js"), "utf8"),
      "ui.html": readFileSync(join(BUILD, "ui.html"), "utf8"),
      ".utsushi-setup": MARKED,
    });
  });

  test("Given a folder that the setup made, when the designer says yes again, then the setup puts the build there in place of what was there", () => {
    const shared = newFolder();
    const folder = join(shared, "utsushi");
    mkdirSync(folder);
    writeFileSync(join(folder, "code.js"), "old");
    writeFileSync(join(folder, ".utsushi-setup"), MARKED);

    ran(mountinfo(mount(shared, shared)), newFolder(), "put", folder);

    expect(readFileSync(join(folder, "code.js"), "utf8")).toBe(
      readFileSync(join(BUILD, "code.js"), "utf8"),
    );
  });

  test("Given a folder of the designer's own in a shared folder, when the designer names it, then the setup refuses with 2, naming why, and leaves the folder as it was", () => {
    const shared = newFolder();
    const folder = join(shared, "project");
    mkdirSync(folder);
    writeFileSync(join(folder, "manifest.json"), "the designer's own");

    const done = ran(mountinfo(mount(shared, shared)), shared, "put", folder);

    expect(done).toEqual({
      exitCode: 2,
      stdout: "",
      stderr: `utsushi: ${folder} exists and isn't a folder that /utsushi:up made, so Utsushi won't write into it, as it may be a folder of your own; name a folder that doesn't exist yet, or one that /utsushi:up made\n`,
    });
    expect(filesOf(folder)).toEqual({ "manifest.json": "the designer's own" });
  });

  test("Given a file in a shared folder, when the designer names it, then the setup refuses with 2, naming why, and leaves the file as it was", () => {
    const shared = newFolder();
    const file = join(shared, "notes");
    writeFileSync(file, "the designer's own");

    const done = ran(mountinfo(mount(shared, shared)), shared, "put", file);

    expect(done).toEqual({
      exitCode: 2,
      stdout: "",
      stderr: `utsushi: ${file} exists and isn't a folder that /utsushi:up made, so Utsushi won't write into it, as it may be a folder of your own; name a folder that doesn't exist yet, or one that /utsushi:up made\n`,
    });
    expect(readFileSync(file, "utf8")).toBe("the designer's own");
  });

  test("Given a folder outside every shared folder, when the designer names it, then the setup refuses with 2, naming the shared folders to choose from, and puts nothing", () => {
    const [first, second] = [newFolder(), newFolder()];
    const outside = join(newFolder(), "utsushi");

    const done = ran(mountinfo(mount(first, first), mount(second, second)), first, "put", outside);

    expect(done).toEqual({
      exitCode: 2,
      stdout: "",
      stderr: `utsushi: ${outside} lies outside every folder that this sandbox shares with the host, so the Figma desktop app on the host can't import the plugin from it; name a folder inside one of these: ${first}, ${second}\n`,
    });
    expect(existsSync(outside)).toBe(false);
  });

  test("Given a shared folder itself, when the designer names it, then the setup refuses with 2, as the plugin goes in a folder inside it", () => {
    const shared = newFolder();

    const done = ran(mountinfo(mount(shared, shared)), shared, "put", shared);

    expect(done.exitCode).toBe(2);
    expect(done.stderr).toBe(
      `utsushi: ${shared} lies outside every folder that this sandbox shares with the host, so the Figma desktop app on the host can't import the plugin from it; name a folder inside one of these: ${shared}\n`,
    );
  });

  test("Given a folder in a shared folder through a link to a folder outside it, when the designer names it, then the setup refuses with 2 and puts nothing", () => {
    const [shared, outside] = [newFolder(), newFolder()];
    symlinkSync(outside, join(shared, "link"));

    const done = ran(
      mountinfo(mount(shared, shared)),
      shared,
      "put",
      join(shared, "link", "utsushi"),
    );

    expect(done.exitCode).toBe(2);
    expect(readdirSync(outside)).toEqual([]);
  });

  test("Given a relative folder, when the designer names it, then the setup refuses with 2, naming what it takes", () => {
    const shared = newFolder();

    const done = ran(mountinfo(mount(shared, shared)), shared, "put", "utsushi");

    expect(done).toEqual({
      exitCode: 2,
      stdout: "",
      stderr:
        'utsushi: the plugin\'s folder must be an absolute path without . or .. in it, not "utsushi"\n',
    });
  });

  test("Given a folder whose path holds .., when the designer names it, then the setup refuses with 2, naming what it takes", () => {
    const shared = newFolder();
    const named = `${shared}/../utsushi`;

    const done = ran(mountinfo(mount(shared, shared)), shared, "put", named);

    expect(done).toEqual({
      exitCode: 2,
      stdout: "",
      stderr: `utsushi: the plugin's folder must be an absolute path without . or .. in it, not "${named}"\n`,
    });
  });

  test("Given no command, when the setup runs, then it refuses with 2, naming what it takes", () => {
    const shared = newFolder();

    const done = ran(mountinfo(mount(shared, shared)), shared);

    expect(done).toEqual({
      exitCode: 2,
      stdout: "",
      stderr:
        'utsushi: setup.sh takes propose, or put and the folder to put the plugin in, not ""\n',
    });
  });
});
