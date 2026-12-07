// The unit tests of where the server keeps what it hands Claude Code: the work folder at the top of
// the project's repository, which Git ignores, and the folder of each read in it.
import { expect, test } from "bun:test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { readFolderOf, Unkept, writeIn } from "../../../plugins/utsushi/server/work";
import { newFolder } from "../folders";

test("Given a project in a folder of a Git repository, when the server makes a read's folder, then it lies in the work folder at the top of the repository", () => {
  const repository = newFolder();
  mkdirSync(join(repository, ".git"));
  const project = join(repository, "site");
  mkdirSync(project);

  const folder = readFolderOf(project);

  expect(dirname(folder)).toBe(join(repository, ".utsushi", "reads"));
});

test("Given a project in no Git repository, when the server makes a read's folder, then it lies in the work folder in the project's folder", () => {
  const project = newFolder();

  expect(dirname(readFolderOf(project))).toBe(join(project, ".utsushi", "reads"));
});

test("Given a project, when the server makes a read's folder, then the work folder tells Git to ignore all that it holds", () => {
  const project = newFolder();

  readFolderOf(project);

  expect(readFileSync(join(project, ".utsushi", ".gitignore"), "utf8")).toBe("*\n");
});

test("Given two reads, when the server makes a folder for each, then the folders differ", () => {
  const project = newFolder();

  expect(readFolderOf(project)).not.toBe(readFolderOf(project));
});

test("Given a file where the work folder goes, when the server makes a read's folder, then it refuses, naming the work folder and the system's error", () => {
  const project = newFolder();
  writeFileSync(join(project, ".utsushi"), "");

  expect(() => readFolderOf(project)).toThrow(Unkept);
  expect(() => readFolderOf(project)).toThrow(
    expect.objectContaining({
      message: expect.stringMatching(
        new RegExp(`^can't keep the read in ${join(project, ".utsushi")}, as ENOTDIR`),
      ),
    }),
  );
});

test("Given a read's folder, when the server writes a file at a path in a folder of it, then it makes the folder and gives the file's path", () => {
  const folder = readFolderOf(newFolder());

  const path = writeIn(folder, "images/1-4.svg", "<svg/>");

  expect(path).toBe(join(folder, "images", "1-4.svg"));
  expect(readFileSync(path, "utf8")).toBe("<svg/>");
});

test("Given a file where a folder of a read goes, when the server writes in it, then it refuses, naming the work folder and the system's error", () => {
  const project = newFolder();
  const folder = readFolderOf(project);
  writeFileSync(join(folder, "images"), "");

  expect(() => writeIn(folder, "images/1-4.svg", "<svg/>")).toThrow(
    expect.objectContaining({
      message: expect.stringMatching(
        new RegExp(`^can't keep the read in ${join(project, ".utsushi")}, as EEXIST`),
      ),
    }),
  );
});
