---
name: up
description: Starts Utsushi for this session, and gives the key and the place to import the Figma plugin from.
disable-model-invocation: true
allowed-tools:
  - mcp__utsushi__start
  - Bash(bash ${CLAUDE_PLUGIN_ROOT}/scripts/setup.sh propose)
  - Bash(bash ${CLAUDE_PLUGIN_ROOT}/scripts/setup.sh put *)
---

The designer wants to talk with this session from inside the Figma plugin of Utsushi.

Call `mcp__utsushi__start`, and answer the designer in the language of your conversation with
them, saying all that its result says, in its order, as the designer acts on each part of it. Give
the key, the path of the plugin's manifest, and the `sbx port publish` command exactly as they
stand, each on a line of its own, as the designer pastes the key into the plugin, imports the
manifest in the Figma desktop app, and runs the command on the host as written. Where the tool
refuses the call, tell the designer all that its refusal says in the same language, and keep each
name and value that it quotes as it stands.

Where the result names a plugin setup, the session runs inside a Docker Sandbox (sbx), and the
Figma desktop app on the host imports the plugin from a folder that sbx shares with the host:

1. Before you answer, run the plugin setup with `propose`, as `bash <plugin setup> propose`. It
   writes the folder to propose.
2. In your answer, after the key and any command, propose that folder, and ask the designer
   whether the plugin goes there, or in another folder that they name.
3. Once the designer says yes, or names a folder, run `bash <plugin setup> put <folder>`, with
   that folder as it stands. It writes the path of the manifest that it put there. Give that path
   on a line of its own, and tell the designer to open the plugin as the result says, importing it
   from that manifest the first time.
4. Where the plugin setup refuses, tell the designer all that its refusal says, and ask for a
   folder among those that it names, which goes as in step 3.

Put the plugin nowhere that the designer didn't agree to.
