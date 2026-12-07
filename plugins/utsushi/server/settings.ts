// What the server is started with, read from the environment that the mod gives it.
import { isAbsolute } from "node:path";

// The longest path a Unix socket takes on macOS, whose limit is the lowest.
const SOCKET_BYTES = 103;

/** The server's settings, each read and checked. */
export type Settings = {
  /** The key that lets the plugin in: 22 characters of URL-safe Base64, as scripts/prepare.ts makes it. */
  key: string;
  /** The absolute path, of at most 103 bytes, of the Unix socket that the mod reaches the server on. */
  socket: string;
};

/** A setting that the server can't start with, named with what it takes. */
export class WrongSetting extends Error {}

/**
 * Gives the settings of UTSUSHI_KEY and UTSUSHI_SOCKET in `env`. Throws WrongSetting, naming the
 * variable and what it takes, where one is missing or wrong.
 */
export function settingsOf(env: Record<string, string | undefined>): Settings {
  const key = env.UTSUSHI_KEY ?? "";
  if (!/^[A-Za-z0-9_-]{22}$/.test(key)) {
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
  return { key, socket };
}
