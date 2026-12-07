// The unit tests of the server's settings, as the mod gives them in the server's environment.
import { expect, test } from "bun:test";
import { settingsOf, WrongSetting } from "../../../plugins/utsushi/server/settings";

const KEY = "AAAAAAAAAAAAAAAAAAAAAA";

test("Given a key and an absolute socket path, when the server reads its settings, then it gives both", () => {
  expect(settingsOf({ UTSUSHI_KEY: KEY, UTSUSHI_SOCKET: "/data/abc.sock" })).toEqual({
    key: KEY,
    socket: "/data/abc.sock",
  });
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

  expect(settingsOf({ UTSUSHI_KEY: KEY, UTSUSHI_SOCKET: socket }).socket).toBe(socket);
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
