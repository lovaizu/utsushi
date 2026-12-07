// The folders that a test makes for itself, in the system's temporary folder under a name that
// starts with Utsushi's, and removes once it ends.
import { afterEach } from "bun:test";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const made: string[] = [];
afterEach(() => {
  for (const folder of made.splice(0)) rmSync(folder, { recursive: true, force: true });
});

/** Gives a new, empty folder, by its real path, which goes once the test ends. */
export function newFolder(): string {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "utsushi-test-")));
  made.push(folder);
  return folder;
}
