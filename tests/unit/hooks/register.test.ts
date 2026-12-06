// The unit tests of the mod's registration, which Claude Code calls as it loads Utsushi's mod.
// TODO(rn@ccpm): a double of Claude Code's engine, from a record of what the real engine gave, once
// the mod registers a hook or a tool.
import { expect, test } from "bun:test";
import { register } from "../../../plugins/utsushi/hooks/register";

// An `on` that keeps each use the mod makes of it, by the name it reads, whatever shape the engine
// gives `on`.
function recordingOn(uses: string[]): never {
  const record = (name: string) => {
    uses.push(name);
    return () => {};
  };
  const on = new Proxy(() => {}, {
    get: (_target, name) => record(String(name)),
    apply: () => record("on"),
  });
  return on as never;
}

test("Given the mod before Utsushi has its tools, when Claude Code loads it, then it registers no hook and no tool", () => {
  const uses: string[] = [];

  register(recordingOn(uses), {});

  expect(uses).toEqual([]);
});
