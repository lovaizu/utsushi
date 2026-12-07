// Where the server keeps what it hands Claude Code: the work folder at the top of the project's
// repository, which tells Git to ignore all that it holds, and a folder in it for each read.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

/** The name of the work folder. */
export const WORK = ".utsushi";

/** A folder that the server can't make or write in, named with the system's error. */
export class Unkept extends Error {}

// The top of the Git repository that holds `folder`, or `folder` itself where none does, as a
// project may have no repository.
function topOf(folder: string): string {
  for (let at = folder; ; at = dirname(at)) {
    if (existsSync(join(at, ".git"))) return at;
    if (dirname(at) === at) return folder;
  }
}

function isSystemError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && typeof (error as NodeJS.ErrnoException).code === "string";
}

function kept<T>(work: string, act: () => T): T {
  try {
    return act();
  } catch (error) {
    /* istanbul ignore if -- node:fs throws the system's errors alone; any other is a fault of the code */
    if (!isSystemError(error)) throw error;
    throw new Unkept(`can't keep the read in ${work}, as ${error.message}`);
  }
}

/**
 * Makes a new folder for a read in the work folder of the project at `project`, and gives its path.
 * Makes the work folder where it isn't, at the top of the project's repository, or in the project's
 * folder where no repository holds it, with a .gitignore that has Git ignore all that it holds.
 * Throws Unkept, naming the work folder and the system's error, where the system refuses to make or
 * write a folder or a file.
 */
export function readFolderOf(project: string): string {
  const work = join(topOf(project), WORK);
  const folder = join(work, "reads", crypto.randomUUID());
  return kept(work, () => {
    mkdirSync(folder, { recursive: true });
    // Git ignores the folder and all that it holds, this file included.
    writeFileSync(join(work, ".gitignore"), "*\n");
    return folder;
  });
}

/**
 * Writes `data` at the path `name` in the folder of a read, `folder`, making the folders on the way,
 * and gives the file's path. Throws Unkept, naming the work folder and the system's error, where the
 * system refuses to write it.
 */
export function writeIn(folder: string, name: string, data: string | Uint8Array): string {
  const path = join(folder, name);
  return kept(dirname(dirname(folder)), () => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, data);
    return path;
  });
}
