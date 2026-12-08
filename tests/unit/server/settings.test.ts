// The unit tests of the server's settings, as the mod gives them in the server's environment.
import { expect, test } from "bun:test";
import { homedir } from "node:os";
import { join } from "node:path";
import { portOf, settingsOf, WrongSetting } from "../../../plugins/utsushi/server/settings";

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

test("Given the address 0.0.0.0, as inside sbx, when the server reads its settings, then it takes it", () => {
  expect(settingsOf({ ...SET, UTSUSHI_ADDRESS: "0.0.0.0" }).address).toBe("0.0.0.0");
});

test("Given an address other than 127.0.0.1 and 0.0.0.0, when the server reads its settings, then it refuses, naming the address and what it takes", () => {
  expect(() => settingsOf({ ...SET, UTSUSHI_ADDRESS: "192.168.1.2" })).toThrow(
    new WrongSetting(
      'UTSUSHI_ADDRESS must be 127.0.0.1 outside a Docker Sandbox (sbx), or 0.0.0.0 inside one, not "192.168.1.2"',
    ),
  );
});

test("Given no address, when the server reads its settings, then it refuses, naming what the address takes", () => {
  expect(() => settingsOf({ ...SET, UTSUSHI_ADDRESS: undefined })).toThrow(
    new WrongSetting(
      'UTSUSHI_ADDRESS must be 127.0.0.1 outside a Docker Sandbox (sbx), or 0.0.0.0 inside one, not ""',
    ),
  );
});

test("Given no key, when the server reads its settings, then it refuses, naming the key and what it takes", () => {
  expect(() => settingsOf({ UTSUSHI_SOCKET: "/data/abc.sock" })).toThrow(
    new WrongSetting(
      'UTSUSHI_KEY must be 22 characters of URL-safe Base64 without padding, not ""',
    ),
  );
});

test("Given a key of 21 characters, when the server reads its settings, then it refuses, naming the key", () => {
  expect(() => settingsOf({ UTSUSHI_KEY: KEY.slice(1), UTSUSHI_SOCKET: "/data/abc.sock" })).toThrow(
    new WrongSetting(
      `UTSUSHI_KEY must be 22 characters of URL-safe Base64 without padding, not "${KEY.slice(1)}"`,
    ),
  );
});

test("Given a relative socket path, when the server reads its settings, then it refuses, naming the socket and what it takes", () => {
  expect(() => settingsOf({ UTSUSHI_KEY: KEY, UTSUSHI_SOCKET: "abc.sock" })).toThrow(
    new WrongSetting(
      'UTSUSHI_SOCKET must be an absolute path of at most 103 bytes, not "abc.sock"',
    ),
  );
});

test("Given a socket path of 103 bytes, when the server reads its settings, then it takes it", () => {
  const socket = `/${"a".repeat(97)}.sock`;

  expect(settingsOf({ ...SET, UTSUSHI_SOCKET: socket }).socket).toBe(socket);
});

test("Given a socket path of 104 bytes, when the server reads its settings, then it refuses, naming the socket", () => {
  const socket = `/${"a".repeat(98)}.sock`;

  expect(() => settingsOf({ UTSUSHI_KEY: KEY, UTSUSHI_SOCKET: socket })).toThrow(
    new WrongSetting(
      `UTSUSHI_SOCKET must be an absolute path of at most 103 bytes, not "${socket}"`,
    ),
  );
});

test("Given no socket path, when the server reads its settings, then it refuses, naming what the socket takes", () => {
  expect(() => settingsOf({ UTSUSHI_KEY: KEY })).toThrow(
    new WrongSetting('UTSUSHI_SOCKET must be an absolute path of at most 103 bytes, not ""'),
  );
});

test("Given a relative project folder, when the server reads its settings, then it refuses, naming the project and what it takes", () => {
  expect(() =>
    settingsOf({ UTSUSHI_KEY: KEY, UTSUSHI_SOCKET: "/data/abc.sock", UTSUSHI_PROJECT: "project" }),
  ).toThrow(
    new WrongSetting(
      'UTSUSHI_PROJECT must be the absolute path of the project\'s folder, not "project"',
    ),
  );
});

test("Given no project folder, when the server reads its settings, then it refuses, naming what the project takes", () => {
  expect(() => settingsOf({ UTSUSHI_KEY: KEY, UTSUSHI_SOCKET: "/data/abc.sock" })).toThrow(
    new WrongSetting('UTSUSHI_PROJECT must be the absolute path of the project\'s folder, not ""'),
  );
});

test("Given no port, as the mod starts the server, when the server reads its port, then it gives 7468, which the Figma plugin reaches", () => {
  expect(portOf({})).toBe(7468);
});

test("Given a port, as the tests start the server, when the server reads its port, then it gives that port", () => {
  expect(portOf({ UTSUSHI_PORT: "65535" })).toBe(65_535);
});

for (const written of ["0", "65536", "80a", "", "-1"]) {
  test(`Given the port "${written}", when the server reads its port, then it refuses, naming the port and what it takes`, () => {
    expect(() => portOf({ UTSUSHI_PORT: written })).toThrow(
      new WrongSetting(`UTSUSHI_PORT must be a port from 1 to 65535, not "${written}"`),
    );
  });
}
