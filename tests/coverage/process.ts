// What Bun loads before the script or the server that a unit test runs as a process of its own, by
// BUN_OPTIONS, which the test gives it: the count of the lines and branches that the process runs,
// written as it exits, where UTSUSHI_COVERAGE names a folder, as instrument.ts says. A test ends the
// server by the signal SIGTERM, which ends a process of Bun without its exit, so the process exits
// on it, with the code that the signal gives.
import { count } from "./instrument";

process.on("exit", count());
process.on("SIGTERM", () => process.exit(143));
