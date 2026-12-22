// Whether Utsushi's unit tests run every line and branch of its code, as `bun run coverage` asks:
// it runs the tests with the count of instrument.ts on, in a folder of its own that it removes as it
// ends, and counts each module of instrument.ts's COUNTED that no test loaded as one that no test
// runs. It prints the share of statements, branches, functions, and lines that ran across all of
// them, and each module short of 100% with its shares and the lines that didn't. It exits with the
// tests' own code where a test fails, and with 1 where any share is below 100%.
import { Glob } from "bun";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createCoverageMap, type CoverageMapData } from "istanbul-lib-coverage";
import { createInstrumenter } from "istanbul-lib-instrument";
import { createContext } from "istanbul-lib-report";
import { create } from "istanbul-reports";
import { COUNTED, parserPlugins, TOP } from "./instrument";

// Merges what each process counted in the folder, adds each module that no process loaded, prints
// the report, and gives the code to exit with.
function report(folder: string): number {
  const map = createCoverageMap({});
  for (const name of readdirSync(folder)) {
    map.merge(JSON.parse(readFileSync(join(folder, name), "utf8")) as CoverageMapData);
  }
  // A module that no process loaded holds every statement and branch unrun.
  for (const pattern of COUNTED) {
    for (const path of new Glob(pattern).scanSync({ cwd: TOP, absolute: true })) {
      if (path.endsWith(".d.ts") || map.files().includes(path)) continue;
      const instrumenter = createInstrumenter({
        esModules: true,
        parserPlugins: parserPlugins(path),
      });
      instrumenter.instrumentSync(readFileSync(path, "utf8"), path);
      map.addFileCoverage(instrumenter.lastFileCoverage());
    }
  }
  const context = createContext({ coverageMap: map, dir: folder, defaultSummarizer: "nested" });
  create("text", { skipFull: true }).execute(context);
  create("text-summary").execute(context);
  const summary = map.getCoverageSummary();
  const short = (["statements", "branches", "functions", "lines"] as const).filter(
    (metric) => summary[metric].pct < 100,
  );
  if (short.length === 0) return 0;
  console.error(
    `coverage: the unit tests leave ${short.join(", ")} of Utsushi's code unrun, as listed above; ` +
      `each needs the test of the case that calls for it, or no case does and it goes`,
  );
  return 1;
}

const folder = mkdtempSync(join(tmpdir(), "utsushi-coverage-"));
// The tests as package.json's test script runs them, with the flags that it gives bun test.
const tests = Bun.spawnSync([process.execPath, "run", "test"], {
  cwd: TOP,
  env: { ...process.env, UTSUSHI_COVERAGE: folder },
  stdio: ["inherit", "inherit", "inherit"],
});
const code = tests.exitCode === 0 ? report(folder) : (tests.exitCode ?? 1);
rmSync(folder, { recursive: true });
process.exit(code);
