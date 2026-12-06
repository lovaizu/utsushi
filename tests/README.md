# Tests

The tests serve one decision: whether every behavior of Utsushi's code still holds, so that a
change can go out. Every case passes, and the cases run every line and branch of the mod, the
server, the protocol, and the Figma plugin's source.

## Set up

Utsushi's code and its checks run on [Bun](https://bun.sh), at the version of
`.config/mise/config.toml`, which [mise](https://mise.jdx.dev) installs from
`.config/mise/mise.lock`. The checks' tools come from `bun.lock`. Set both up from the top of the
repository:

```console
mise install
bun install --frozen-lockfile
```

## Run the checks

Run each check from the top of the repository. The workflow
[Tests](../.github/workflows/tests.yml) runs them all on each push.

| Command | What it checks |
|---|---|
| `bun run lint` | No import cycle, and a cognitive complexity of 15 at most for each function, by Oxlint and `oxlint.config.ts`. |
| `bun run format` | The format of the TypeScript and JavaScript, by oxfmt and `.oxfmtrc.json`. |
| `bun run types` | The types of the code that runs on Bun, of the plugin main against Figma's Plugin API, and of the plugin UI, by the projects of `tsconfig.json`. |
| `bun run test` | Every unit test in [unit/](unit/), each named by its Given, When, and Then. |
| `bun run coverage` | The unit tests, and that they run every statement, branch, function, and line of the code that [coverage/instrument.ts](coverage/instrument.ts) counts. |
| `bun run conformance` | Claude Code's check of the Claude Code plugin and the marketplace, and of the types of the mod. |

`bun run coverage` counts with Istanbul as Bun loads each module, as Bun's own coverage counts no
branch. It prints each module short of 100%, with the lines that no case ran, and exits with 1.

The designer imports the Figma plugin from `plugins/utsushi/figma/`, as it ships, and builds
nothing. So the repository keeps the build in that folder: after each change of `figma/`, build
the plugin and commit the folder:

```console
bun run build
```

The workflow Tests fails where the folder differs from what the build makes.

<!-- TODO(rn@ccpm): the folders of the tests that this work's later tasks add: security/ for the
server's refusals, contract/ for the recorded steps of Claude Code's mod engine and Figma's Plugin
API with their doubles, and fixtures/ for the captures and design reads that the tests share. -->
