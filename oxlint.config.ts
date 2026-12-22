// What Oxlint holds the repository's TypeScript and JavaScript to: no import cycle, and no function
// harder to follow than one reading allows.
import { defineConfig } from "oxlint";

export default defineConfig({
  plugins: ["typescript", "import"],
  jsPlugins: ["eslint-plugin-sonarjs"],
  rules: {
    "import/no-cycle": "error",
    // The limit of cognitive complexity that docs/architecture.md's Test strategy sets.
    "sonarjs/cognitive-complexity": ["error", 15],
  },
});
