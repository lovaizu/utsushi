// What the server is started with, read from the environment that the mod gives it.
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";
import { KEY_FORM, PORT } from "../protocol";

// The longest path a Unix socket takes on macOS, whose limit is the lowest.
const SOCKET_BYTES = 103;

/** The loopback address, which the plugin's side listens on outside a Docker Sandbox (sbx). */
export const LOOPBACK = "127.0.0.1";

// The addresses that the server listens on: the loopback address outside sbx, and every address of
// the sandbox inside one, which a port published to the host reaches. Also in hooks/register.ts,
// which can't import this module, as the mod runs without Node.
const ADDRESSES = [LOOPBACK, "0.0.0.0"] as const;

/** The server's settings, each read and checked. */
export type Settings = {
  /** The key that lets the plugin in, of protocol's KEY_FORM. */
  key: string;
  /** The absolute path, of at most 103 bytes, of the Unix socket that the mod reaches the server on. */
  socket: string;
  /** The absolute path of the folder of the designer's project, where the session runs. */
  project: string;
  /** The address that the plugin's side listens on: 127.0.0.1 outside sbx, and 0.0.0.0 inside. */
  address: (typeof ADDRESSES)[number];
  /** The absolute path of the keybindings file of the designer's Claude Code. */
  keybindings: string;
};

/** A setting that the server can't start with, named with what it takes. */
export class WrongSetting extends Error {}

/**
 * Gives the settings of UTSUSHI_KEY, UTSUSHI_SOCKET, UTSUSHI_PROJECT, and UTSUSHI_ADDRESS in `env`,
 * and the path of Claude Code's keybindings file in the home folder. Throws WrongSetting, naming the variable and what it takes, where one is missing or wrong.
 */
export function settingsOf(env: Record<string, string | undefined>): Settings {
  const key = env.UTSUSHI_KEY ?? "";
  if (!KEY_FORM.test(key)) {
    throw new WrongSetting(
      `UTSUSHI_KEY must be 22 characters of URL-safe Base64 without padding, not "${key}"`,
    );
  }
  const socket = env.UTSUSHI_SOCKET ?? "";
  if (!isAbsolute(socket) || Buffer.byteLength(socket) > SOCKET_BYTES) {
    throw new WrongSetting(
      `UTSUSHI_SOCKET must be an absolute path of at most ${SOCKET_BYTES} bytes, not "${socket}"`,
    );
  }
  const project = env.UTSUSHI_PROJECT ?? "";
  if (!isAbsolute(project)) {
    throw new WrongSetting(
      `UTSUSHI_PROJECT must be the absolute path of the project's folder, not "${project}"`,
    );
  }
  const address = ADDRESSES.find((each) => each === env.UTSUSHI_ADDRESS);
  if (address === undefined) {
    throw new WrongSetting(
      `UTSUSHI_ADDRESS must be 127.0.0.1 outside a Docker Sandbox (sbx), or 0.0.0.0 inside one, not "${env.UTSUSHI_ADDRESS ?? ""}"`,
    );
  }
  // Claude Code reads its keybindings from the folder of its settings in the user's home.
  const keybindings = join(homedir(), ".claude", "keybindings.json");
  return { key, socket, project, address, keybindings };
}

/**
 * Gives the port of UTSUSHI_PORT in `env`, on which the plugin's side listens: PORT, which the
 * Figma plugin reaches, where it's unset, as the mod leaves it, or another for the tests, which run
 * beside the server of a session. Throws WrongSetting, naming what it takes, where it isn't a port.
 */
export function portOf(env: Record<string, string | undefined>): number {
  const written = env.UTSUSHI_PORT;
  if (written === undefined) return PORT;
  const port = Number(written);
  if (!/^\d+$/.test(written) || port < 1 || port > 65_535) {
    throw new WrongSetting(`UTSUSHI_PORT must be a port from 1 to 65535, not "${written}"`);
  }
  return port;
}
