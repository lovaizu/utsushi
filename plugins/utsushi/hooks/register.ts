// Utsushi in the Claude Code session: which tools Claude Code gets to start the server and reach
// the Figma file, and the order in which the designer's words reach the session, one turn at a time.
import type { Register } from "claude-code";

/**
 * Gives the session Utsushi's tools, and carries the designer's words in and the replies out.
 * Registers nothing yet.
 */
// TODO(rn@ccpm): the tool mcp__utsushi__start, which /utsushi:up calls: it copies the Figma
// plugin's build to Utsushi's data folder, makes the key once, starts server/index.ts on Bun with
// the key and a Unix socket, and gives the key and where the manifest lies, or the server's refusal.
// TODO(rn@ccpm): the pull of the designer's messages from the server, each submitted as a prompt in
// a turn of its own, and the reply that ends the turn posted back to the server.
// TODO(rn@ccpm): the stop of the server as the session that started it ends.
// TODO(rn@ccpm): the read tool, which asks the server for a design read of the layers of a file.
export const register: Register = () => {};
