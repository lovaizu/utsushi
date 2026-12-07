// The security tests of the server, as the architecture's Security testing asks: the server refuses
// each request without the key, other than a request for the plugin UI's page, and each request
// that names a host or a port other than its own; and only the designer's user reaches the mod's
// socket. Each case asks a server that the test started, on a free port, as a page or a program on
// the machine would.
import { expect, test } from "bun:test";
import { statSync } from "node:fs";
import { join } from "node:path";
import { serve } from "../../plugins/utsushi/server/serve";
import { newFolder } from "../unit/folders";

const KEY = "AAAAAAAAAAAAAAAAAAAAAA";
const OTHER_KEY = "BBBBBBBBBBBBBBBBBBBBBB";
const DRAFT = JSON.stringify({ text: "Hello", file: "Landing page", layers: [] });

// The requests of the plugin's API, each as the plugin UI sends it but for the key.
const API: Array<{ name: string; path: string; init: RequestInit }> = [
  {
    name: "the stream of events",
    path: "/api/events",
    init: { headers: { "X-Utsushi-Version": "1" } },
  },
  { name: "a message", path: "/api/messages", init: { method: "POST", body: DRAFT } },
  { name: "a path of the API that it doesn't serve", path: "/api/other", init: {} },
];

// Starts a server on a free port, and gives how a request reaches it: naming the plugin's host,
// with `headers` besides.
function started() {
  const socket = join(newFolder(), "abc.sock");
  const port = serve({ key: KEY, socket }, 0);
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

for (const { name, path, init } of API) {
  test(`Given the server, when a request for ${name} carries no key, then it refuses it with 401`, async () => {
    const { ask } = started();

    const response = await ask(path, init);

    expect({ status: response.status, text: await response.text() }).toEqual({
      status: 401,
      text: "utsushi: refused a request without this server's key",
    });
  });

  test(`Given the server, when a request for ${name} carries another key, then it refuses it with 401`, async () => {
    const { ask } = started();

    const response = await ask(path, init, { "X-Utsushi-Key": OTHER_KEY });

    expect({ status: response.status, text: await response.text() }).toEqual({
      status: 401,
      text: "utsushi: refused a request without this server's key",
    });
  });
}

for (const host of ["evil.example", "evil.example:7468", "localhost:7469", "127.0.0.1:7468"]) {
  test(`Given the server, when a request with the key names the host ${host}, then it refuses it with 403`, async () => {
    const { ask } = started();

    const response = await ask(
      "/api/events",
      {},
      { Host: host, "X-Utsushi-Key": KEY, "X-Utsushi-Version": "1" },
    );

    expect({ status: response.status, text: await response.text() }).toEqual({
      status: 403,
      text: `utsushi: refused the host ${host}; the plugin reaches http://localhost:7468`,
    });
  });
}

test("Given the server, when a request for the plugin UI's page names another host, then it refuses it with 403", async () => {
  const { ask } = started();

  const response = await ask("/", {}, { Host: "evil.example" });

  expect({ status: response.status, text: await response.text() }).toEqual({
    status: 403,
    text: "utsushi: refused the host evil.example; the plugin reaches http://localhost:7468",
  });
});

test("Given the server, when another user of the machine looks at the mod's socket, then only the designer's user may open it", () => {
  const { socket } = started();

  expect(statSync(socket).mode & 0o777).toBe(0o600);
});
