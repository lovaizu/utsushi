// How a test runs Utsushi's code as a process of its own, as the mod runs the server or a script:
// with Bun, and with the count of what it runs where the tests count it, as
// tests/coverage/process.ts says.
import { setDefaultTimeout } from "bun:test";
import { join } from "node:path";

// A process of Utsushi's code starts in a tenth of a second on a quiet machine, counted or not, and
// may take seconds on a machine busy with other checks, past the 5 seconds that bun test gives a
// case by default; a process that hangs still runs past a minute.
setDefaultTimeout(60_000);

/** The folder of what Claude Code installs, from which the tests run the server and the script. */
export const PLUGIN = join(import.meta.dir, "..", "..", "plugins", "utsushi");

const COUNT = join(import.meta.dir, "..", "coverage", "process.ts");

/**
 * Gives the environment of a process of Utsushi's code: this one's, with `more`, and with what has
 * the process count the lines and branches it runs where UTSUSHI_COVERAGE names a folder.
 */
export function envOf(more: Record<string, string> = {}): Record<string, string> {
  const env: Record<string, string> = { ...(process.env as Record<string, string>), ...more };
  if (process.env.UTSUSHI_COVERAGE) env.BUN_OPTIONS = `--preload ${COUNT}`;
  return env;
}

/** Gives a port that nothing listens on now. */
export function freePort(): number {
  const probe = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: () => new Response() });
  const port = probe.port as number;
  probe.stop(true);
  return port;
}
