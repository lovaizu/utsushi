// The unit tests of the server as the mod starts it: a process of its own on the port that the
// plugin reaches, 7468, which no other program on the machine may hold while they run.
import { afterEach, expect, test } from "bun:test";
import type { Subprocess } from "bun";
import { join } from "node:path";
import { newFolder } from "../folders";
import { envOf, PLUGIN } from "../processes";

const KEY = "AAAAAAAAAAAAAAAAAAAAAA";

// The servers and the stand-ins that a test started, which end with it however it ends, and free
// the port before the next test starts.
const started: Array<Subprocess | { stop: (now: boolean) => void }> = [];
afterEach(async () => {
  for (const each of started.splice(0)) {
    if ("kill" in each) {
      each.kill();
      await each.exited;
    } else each.stop(true);
  }
});

// Starts the server with `settings` as the mod does, and gives the process.
function spawnServer(settings: Record<string, string>) {
  const server = Bun.spawn(["bun", join(PLUGIN, "server", "index.ts")], {
    env: envOf(settings),
    stdout: "pipe",
    stderr: "pipe",
  });
  started.push(server);
  return server;
}

// The settings that the mod starts the server with, its socket in a folder of the test's.
function settings(): Record<string, string> {
  return {
    UTSUSHI_KEY: KEY,
    UTSUSHI_SOCKET: join(newFolder(), "abc.sock"),
    UTSUSHI_PROJECT: newFolder(),
    UTSUSHI_ADDRESS: "127.0.0.1",
  };
}

// Gives what the server printed first, once it printed a line.
async function firstLine(server: Subprocess<"ignore", "pipe", "pipe">): Promise<string> {
  const reader = server.stdout.getReader();
  const { value } = await reader.read();
  reader.releaseLock();
  return new TextDecoder().decode(value);
}

// Gives how the server ended where it ends without serving: its exit code and what it wrote.
async function ended(server: Subprocess<"ignore", "pipe", "pipe">) {
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(server.stdout).text(),
    new Response(server.stderr).text(),
    server.exited,
  ]);
  return { exitCode, stdout, stderr };
}

test("Given the port free, when the mod starts the server, then it prints ready and serves the plugin at 127.0.0.1:7468", async () => {
  const server = spawnServer(settings());

  const printed = await firstLine(server);
  const probed = await fetch("http://127.0.0.1:7468/utsushi");

  expect(printed).toBe("ready\n");
  expect(await probed.text()).toBe(new Bun.CryptoHasher("sha256").update(KEY).digest("hex"));
});

test("Given a key that isn't one, when the mod starts the server, then it ends with 2, naming the key", async () => {
  const server = spawnServer({ ...settings(), UTSUSHI_KEY: "key" });

  expect(await ended(server)).toEqual({
    exitCode: 2,
    stdout: "",
    stderr:
      'utsushi: UTSUSHI_KEY must be 22 characters of URL-safe Base64 without padding, not "key"\n',
  });
});

test("Given the server of another session on the port, when the mod starts the server, then it ends with 2, naming that another session's server holds the port", async () => {
  const first = spawnServer(settings());
  await firstLine(first);

  const server = spawnServer(settings());

  expect(await ended(server)).toEqual({
    exitCode: 2,
    stdout: "",
    stderr:
      "utsushi: the Utsushi server of another Claude Code session holds port 7468; end that session, or talk to Claude Code from it\n",
  });
});

test("Given the Utsushi server of another key on the port, when the mod starts the server, then it ends with 2, naming that another program holds the port", async () => {
  const first = spawnServer({ ...settings(), UTSUSHI_KEY: "BBBBBBBBBBBBBBBBBBBBBB" });
  await firstLine(first);

  const server = spawnServer(settings());

  expect((await ended(server)).stderr).toBe(
    "utsushi: another program holds port 7468 of 127.0.0.1, which the Figma plugin reaches Utsushi at; end that program, and run /utsushi:up again\n",
  );
});

test("Given another program that answers HTTP on the port, when the mod starts the server, then it ends with 2, naming that another program holds the port", async () => {
  started.push(
    Bun.serve({ hostname: "127.0.0.1", port: 7468, fetch: () => new Response("other") }),
  );

  const server = spawnServer(settings());

  expect(await ended(server)).toEqual({
    exitCode: 2,
    stdout: "",
    stderr:
      "utsushi: another program holds port 7468 of 127.0.0.1, which the Figma plugin reaches Utsushi at; end that program, and run /utsushi:up again\n",
  });
});

test("Given another program that answers no HTTP on the port, when the mod starts the server, then it ends with 2, naming that another program holds the port", async () => {
  const other = Bun.listen({
    hostname: "127.0.0.1",
    port: 7468,
    socket: { data: (socket) => void socket.end(), open: () => {} },
  });
  started.push({ stop: () => other.stop(true) });

  const server = spawnServer(settings());

  expect((await ended(server)).stderr).toBe(
    "utsushi: another program holds port 7468 of 127.0.0.1, which the Figma plugin reaches Utsushi at; end that program, and run /utsushi:up again\n",
  );
});

test("Given a socket path in a folder that isn't there, when the mod starts the server, then it ends with 1, naming the path and the system's error", async () => {
  const socket = join(newFolder(), "gone", "abc.sock");

  const server = spawnServer({ ...settings(), UTSUSHI_SOCKET: socket });
  const { exitCode, stderr } = await ended(server);

  expect(exitCode).toBe(1);
  expect(stderr).toContain(`ENOENT: no such file or directory, listen '${socket}'`);
});
