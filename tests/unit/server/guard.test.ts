// The unit tests of which requests the server lets in: by the host they name, the key they carry,
// and, for a connection, the plugin main's version of the protocol. The refusals for a host and for
// a key are the security tests' own, in tests/security/server.test.ts.
import { expect, test } from "bun:test";
import { refusalOf } from "../../../plugins/utsushi/server/guard";

const KEY = "AAAAAAAAAAAAAAAAAAAAAA";

// A request to the server at `path`, naming `headers`.
function request(path: string, headers: Record<string, string>): Request {
  return new Request(`http://127.0.0.1:7468${path}`, { headers });
}

// The status and the text of a refusal.
async function seen(refusal: Response | undefined): Promise<{ status: number; text: string }> {
  return { status: refusal!.status, text: await refusal!.text() };
}

test("Given a request for the plugin UI's page without a key, when the server checks it, then it lets it in", () => {
  expect(refusalOf(request("/", { Host: "localhost:7468" }), KEY)).toBeUndefined();
});

test("Given a connection with the key and the server's version, when the server checks it, then it lets it in", () => {
  const headers = { Host: "localhost:7468", "X-Utsushi-Key": KEY, "X-Utsushi-Version": "10" };

  expect(refusalOf(request("/api/events", headers), KEY)).toBeUndefined();
});

test("Given a connection of a plugin main of another version, when the server checks it, then it refuses it with 409, naming both versions", async () => {
  const headers = { Host: "localhost:7468", "X-Utsushi-Key": KEY, "X-Utsushi-Version": "1" };

  expect(await seen(refusalOf(request("/api/events", headers), KEY))).toEqual({
    status: 409,
    text: "utsushi: the plugin speaks version 1 of Utsushi's protocol, and the server speaks version 10",
  });
});

test("Given a connection that names no version, when the server checks it, then it refuses it with 409, saying so", async () => {
  const headers = { Host: "localhost:7468", "X-Utsushi-Key": KEY };

  expect(await seen(refusalOf(request("/api/events", headers), KEY))).toEqual({
    status: 409,
    text: "utsushi: the plugin names no version of Utsushi's protocol, and the server speaks version 10",
  });
});

test("Given a connection of another version without the key, when the server checks it, then it refuses it for the version", async () => {
  const headers = { Host: "localhost:7468", "X-Utsushi-Version": "1" };

  expect(await seen(refusalOf(request("/api/events", headers), KEY))).toEqual({
    status: 409,
    text: "utsushi: the plugin speaks version 1 of Utsushi's protocol, and the server speaks version 10",
  });
});
