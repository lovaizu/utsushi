// The unit tests of the server's settings, as the mod gives them in the server's environment.
import { expect, test } from "bun:test";
import { homedir } from "node:os";
import { join } from "node:path";
import { portOf, settingsOf } from "../../../plugins/utsushi/server/settings";

const KEY = "AAAAAAAAAAAAAAAAAAAAAA";

const PROJECT = "/work/project";

const SET = {
  UTSUSHI_KEY: KEY,
  UTSUSHI_SOCKET: "/data/abc.sock",
  UTSUSHI_PROJECT: PROJECT,
  UTSUSHI_ADDRESS: "127.0.0.1",
};

test("Given a key, an absolute socket path, an absolute project folder, and the loopback address, when the server reads its settings, then it gives all four, and the path of Claude Code's keybindings file in the home folder", () => {
  expect(settingsOf(SET)).toEqual({
    key: KEY,
    socket: "/data/abc.sock",
    project: PROJECT,
    address: "127.0.0.1",
    keybindings: join(homedir(), ".claude", "keybindings.json"),
  });
});

test("Given no port, as the mod starts the server, when the server reads its port, then it gives 7468, which the Figma plugin reaches", () => {
  expect(portOf({})).toBe(7468);
});

test("Given a port, as the tests start the server, when the server reads its port, then it gives that port", () => {
  expect(portOf({ UTSUSHI_PORT: "65535" })).toBe(65_535);
});
