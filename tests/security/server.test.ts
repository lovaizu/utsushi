// The security tests of the server, as the architecture's Security testing asks: the server refuses
// each request without the key, other than a request for the plugin UI's page, among them a
// plugin's answer that would put values into a read, and each request that names a host or a port
// other than its own; the mod's check of the port published from a Docker Sandbox (sbx) gets only
// a digest of the key; and only the designer's user reaches the mod's socket. Each case asks a
// server that the test started, on a free port, as a page or a program on the machine would.
import { expect, test } from "bun:test";
import { statSync } from "node:fs";
import { join } from "node:path";
import { serve } from "../../plugins/utsushi/server/serve";
import { newFolder } from "../unit/folders";

const KEY = "AAAAAAAAAAAAAAAAAAAAAA";
const OTHER_KEY = "BBBBBBBBBBBBBBBBBBBBBB";
const DRAFT = JSON.stringify({ text: "Hello", file: "Landing page", layers: [] });

// Starts a server on a free port, and gives how a request reaches it: naming the plugin's host,
// with `headers` besides.
function started() {
  const socket = join(newFolder(), "abc.sock");
  const port = serve(
    {
      key: KEY,
      socket,
      project: newFolder(),
      address: "127.0.0.1",
      keybindings: join(newFolder(), "keybindings.json"),
    },
    0,
  );
  const ask = (path: string, init: RequestInit = {}, headers: Record<string, string> = {}) =>
    fetch(`http://127.0.0.1:${port}${path}`, {
      ...init,
      headers: {
        Host: "localhost:7468",
        ...(init.headers as Record<string, string>),
        ...headers,
      },
    });
  return { ask, socket };
}

test("Given the server, when a request of the API carries no key, then it refuses it with 401", async () => {
  const { ask } = started();

  const response = await ask("/api/messages", { method: "POST", body: DRAFT });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 401,
    text: "utsushi: refused a request without this server's key",
  });
});

test("Given the server, when a request of the API carries another key, then it refuses it with 401", async () => {
  const { ask } = started();

  const response = await ask(
    "/api/messages",
    { method: "POST", body: DRAFT },
    { "X-Utsushi-Key": OTHER_KEY },
  );

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 401,
    text: "utsushi: refused a request without this server's key",
  });
});

test("Given the server, when a request with the key names another host, then it refuses it with 403, naming the host and the address the plugin reaches", async () => {
  const { ask } = started();

  const response = await ask(
    "/api/events",
    {},
    { Host: "evil.example:7468", "X-Utsushi-Key": KEY, "X-Utsushi-Version": "10" },
  );

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 403,
    text: "utsushi: refused the host evil.example:7468; the plugin reaches http://localhost:7468",
  });
});

test("Given the server, when a request without the key asks the probe of the mod's check through the host of sbx, naming the host's name, then it gets the SHA-256 digest of the key alone", async () => {
  const { ask } = started();

  const response = await ask("/utsushi", {}, { Host: "host.docker.internal:7468" });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 200,
    text: new Bun.CryptoHasher("sha256").update(KEY).digest("hex"),
  });
});

test("Given the server, when a page without the key posts an answer to an ask, then it refuses it with 401", async () => {
  const { ask } = started();

  const response = await ask("/api/answers", {
    method: "POST",
    body: JSON.stringify({ id: "a1", answer: { capture: {} } }),
  });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 401,
    text: "utsushi: refused a request without this server's key",
  });
});

// Windows has no POSIX modes of a file, so the mode is checked only where the system has them.
test.skipIf(process.platform === "win32")(
  "Given the server, when another user of the machine looks at the mod's socket, then only the designer's user may open it",
  () => {
    const { socket } = started();

    expect(statSync(socket).mode & 0o777).toBe(0o600);
  },
);
