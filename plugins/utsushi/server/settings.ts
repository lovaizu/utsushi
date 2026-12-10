// What the server is started with, read from the environment that the mod gives it.
import { homedir } from "node:os";
import { join } from "node:path";
import { PORT } from "../protocol";

/** The loopback address, which the plugin's side listens on outside a Docker Sandbox (sbx). */
export const LOOPBACK = "127.0.0.1";

/** The server's settings, as the mod gives them. */
export type Settings = {
  /** The key that lets the plugin in, of protocol's KEY_FORM. */
  key: string;
  /** The absolute path of the Unix socket that the mod reaches the server on. */
  socket: string;
  /** The absolute path of the folder of the designer's project, where the session runs. */
  project: string;
  /** The address that the plugin's side listens on: 127.0.0.1 outside sbx, and 0.0.0.0 inside. */
  address: string;
  /** The absolute path of the keybindings file of the designer's Claude Code. */
  keybindings: string;
};

/**
 * Gives the settings of UTSUSHI_KEY, UTSUSHI_SOCKET, UTSUSHI_PROJECT, and UTSUSHI_ADDRESS in `env`,
 * as the mod sets them, and the path of Claude Code's keybindings file in the home folder.
 */
export function settingsOf(env: Record<string, string | undefined>): Settings {
  return {
    key: env.UTSUSHI_KEY!,
    socket: env.UTSUSHI_SOCKET!,
    project: env.UTSUSHI_PROJECT!,
    address: env.UTSUSHI_ADDRESS!,
    // Claude Code reads its keybindings from the folder of its settings in the user's home.
    keybindings: join(homedir(), ".claude", "keybindings.json"),
  };
}

/**
 * Gives the port of UTSUSHI_PORT in `env`, on which the plugin's side listens: PORT, which the
 * Figma plugin reaches, where it's unset, as the mod leaves it, or another for the tests, which run
 * beside the server of a session.
 */
export function portOf(env: Record<string, string | undefined>): number {
  return env.UTSUSHI_PORT === undefined ? PORT : Number(env.UTSUSHI_PORT);
}
