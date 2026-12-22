// What the server answers the probe with, which asks no key: a digest of the key, from which the
// mod, inside a Docker Sandbox (sbx), tells through the host whether the port published there
// reaches its own server, and a server that finds its port held tells the server of another
// session from another program, while the key itself goes nowhere. The mod's hooks/register.ts
// imports it too, so it uses only what both Bun and the mod have.

/** The path at which the server answers any request, whatever host it names, with proofOf(). */
export const PROBE_PATH = "/utsushi";

/** Gives the answer to the probe: the SHA-256 digest of `key` in lowercase hexadecimal. */
export async function proofOf(key: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
