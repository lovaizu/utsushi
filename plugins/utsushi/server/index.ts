// The one meeting point of the Claude Code session and the Figma plugin: on which port it listens,
// and what its start says where it can't. Run it with Bun, as the mod does, with the settings that
// settings.ts reads from the environment; it prints `ready` once it listens, and runs until Claude
// Code ends it with the session that spawned it.
import { PORT } from "../protocol";
import { LOOPBACK, PROBE_ANSWER, PROBE_PATH, serve } from "./serve";
import { settingsOf, WrongSetting, type Settings } from "./settings";

function fail(message: string): never {
  console.error(`utsushi: ${message}`);
  process.exit(2);
}

// What holds PORT where the server can't take it: the server of another session, which answers its
// probe, or another program.
async function holderOf(): Promise<string> {
  try {
    const probed = await fetch(`http://${LOOPBACK}:${PORT}${PROBE_PATH}`);
    if ((await probed.text()) === PROBE_ANSWER) {
      return `the Utsushi server of another Claude Code session holds port ${PORT}; end that session, or talk to Claude Code from it`;
    }
  } catch {
    // A program that answers no HTTP holds the port all the same.
  }
  return `another program holds port ${PORT} of ${LOOPBACK}, which the Figma plugin reaches Utsushi at; end that program, and run /utsushi:up again`;
}

let settings: Settings;
try {
  settings = settingsOf(process.env);
} catch (error) {
  /* istanbul ignore if -- settingsOf() throws WrongSetting alone */
  if (!(error instanceof WrongSetting)) throw error;
  fail(error.message);
}
try {
  serve(settings, PORT);
} catch (error) {
  if ((error as { code?: string }).code !== "EADDRINUSE") throw error;
  fail(await holderOf());
}
console.log("ready");
