// Which requests of the plugin the server lets in: only those that name the server's own host and
// port, and, for the API, those that carry the key, and, for a connection, those of the plugin main
// that speaks the server's version of the protocol.
import { timingSafeEqual } from "node:crypto";
import { KEY_HEADER, PORT, VERSION, VERSION_HEADER } from "../protocol";

/** The host and port that each request names, as the plugin reaches the server. */
export const HOST = `localhost:${PORT}`;

/** The path of the stream of events, by which the plugin UI connects. */
export const EVENTS_PATH = "/api/events";

// The time a refusal takes tells nothing of how much of the key a guess got right.
function sameInConstantTime(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Gives the refusal of a request that the server must not answer, or undefined for one it may.
 * It refuses, with 403, a Host other than HOST; with 409, a connection at EVENTS_PATH whose header
 * X-Utsushi-Version isn't the server's version of the protocol, naming both; and, with 401, a
 * request under /api/ without `key` in the header X-Utsushi-Key. A request for any other path, such
 * as the plugin UI's page, needs no key.
 */
export function refusalOf(request: Request, key: string): Response | undefined {
  const host = request.headers.get("Host");
  if (host !== HOST) {
    return new Response(`utsushi: refused the host ${host}; the plugin reaches http://${HOST}`, {
      status: 403,
    });
  }
  const { pathname } = new URL(request.url);
  const version = request.headers.get(VERSION_HEADER);
  if (pathname === EVENTS_PATH && version !== String(VERSION)) {
    const spoken = version === null ? "names no version" : `speaks version ${version}`;
    return new Response(
      `utsushi: the plugin ${spoken} of Utsushi's protocol, and the server speaks version ${VERSION}`,
      { status: 409 },
    );
  }
  if (
    pathname.startsWith("/api/") &&
    !sameInConstantTime(request.headers.get(KEY_HEADER) ?? "", key)
  ) {
    return new Response("utsushi: refused a request without this server's key", { status: 401 });
  }
  return undefined;
}
