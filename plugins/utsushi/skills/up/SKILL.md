---
name: up
description: Starts Utsushi for this session, and gives the key and the place to import the Figma plugin from.
disable-model-invocation: true
allowed-tools: mcp__utsushi__start
---

<!-- TODO(rn@ccpm): the tool `mcp__utsushi__start`, which Utsushi's mod gives the session, so
that the steps below work. -->

The designer wants to talk with this session from inside the Figma plugin of Utsushi.

Call `mcp__utsushi__start`, and answer the designer in the language of your conversation with
them, saying all that its result says, in its order, as the designer acts on each part of it. Give
the key and the path of the plugin's manifest exactly as they stand, each on a line of its own, as
the designer pastes the one into the plugin and imports the other in the Figma desktop app. Where
the tool refuses the call, tell the designer all that its refusal says in the same language, and
keep each name and value that it quotes as it stands.
