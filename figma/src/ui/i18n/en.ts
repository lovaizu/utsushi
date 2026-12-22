// The words that the plugin UI shows in English, each under the part of the window that shows it,
// and the form that the words of every other language take. The words that a button sends to Claude
// Code are here too, as Claude Code answers in the language of the words it gets; those that the
// designer types, the server, or Claude Code say stay as they are.

/**
 * The words of the plugin UI in English. A word that names something, such as a count or a key, is
 * a function of it.
 */
const en = {
  lanes: {
    layers: "Layers",
    inspect: "The selected layer, and the file's variables, styles, and components",
    details: "Details",
    variables: "Variables",
    styles: "Styles",
    components: "Components",
    chat: "Chat",
    fold: "Fold the chat away",
    unfold: "Unfold the chat",
  },
  layers: {
    offline: "Connect to Claude Code in the chat to see the layers of the frame selected.",
    none: "Select a frame in Figma to see its layers.",
    reading: (frames: string) => `Reading ${frames}…`,
    failed: (said: string) => `The layers can't be shown: ${said}`,
    tree: "Layers of the frames selected",
    legend: "Conditions for building",
    problemsOnly: "Problems only",
    noProblems: "No layer has a problem.",
    uses: (name: string) => `Uses ${name}`,
    conditions: {
      blocks: "Blocks building",
      improve: "Can improve",
      fine: "Fine",
    },
    inside: (blocks: number, improve: number, fine: number) =>
      `Inside: ${blocks} blocking building, ${improve} that can improve, ${fine} fine`,
    rules: {
      "no-auto-layout": "Its layers are placed without Auto Layout",
      "unread-value": "Utsushi couldn't read a value of it",
      "raw-color": "A color is tied to no variable or style",
      "raw-spacing": "A gap or a padding is tied to no variable",
      "raw-radius": "A corner radius is tied to no variable",
      "no-text-style": "The text has no text style",
    },
  },
  details: {
    none: "Select a layer in the tree or in Figma to see why it has its mark and what it uses.",
    insideUse: (layer: string, use: string) =>
      `${layer} lies inside ${use}, a use of a component, whose layers the tree doesn't open. The mark of ${use} judges what the use changes in them. To see the mark of ${layer} itself, select the component that ${use} uses.`,
    summary: {
      blocks: "Claude Code can't build this layer as you drew it until it's mended.",
      improve:
        "Claude Code can build this layer, but the code would repeat values that your file doesn't name.",
      fine: "Claude Code can build this layer as you drew it.",
    },
    problems: "Problems",
    rules: {
      "no-auto-layout":
        "Without Auto Layout, Claude Code can't tell how its layers should move as the page gets wider or narrower. Select it in Figma and add Auto Layout with Shift+A.",
      "unread-value":
        "Claude Code would build it without that value, so it wouldn't look as you drew it. Ask about it to learn which value and why.",
      "raw-color":
        "The code would write the color itself in each place, so changing it later means finding each one. Tie it to a color variable or a color style.",
      "raw-spacing":
        "The code would write the length itself in each place. Tie it to a number variable for spacing.",
      "raw-radius":
        "The code would write the radius itself in each place. Tie it to a number variable for radii.",
      "no-text-style":
        "The code would write its font, size, and line height in each place. Give it a text style.",
    },
    uses: "Uses",
    usesNone: "It uses no variable, style, or component.",
    variant: (name: string, variant: string) => `${name} (${variant})`,
    actions: "Ask Claude Code about the layer",
    fix: "Ask Claude Code to fix it",
    ask: "Ask about it",
    // The words name the skill that leads organizing, as Claude Code finds a skill by its name, and
    // ask for what only the designer mends, as organizing keeps the look and Auto Layout changes it.
    sends: {
      fix: (name: string, problems: string[]) =>
        `Fix the layer "${name}" so that you can build it as I drew it, keeping its look:\n${problems.map((problem) => `- ${problem}`).join("\n")}\nWhere a value needs a name, organize it as the skill utsushi:organize leads. Where I must mend something in Figma myself, such as Auto Layout, tell me how.`,
    },
  },
  definitions: {
    notShown: "Shows once the tree shows the layers of a frame.",
    lists: {
      variables: "Every variable of the file.",
      styles:
        "Every text style and effect style of the file. Color styles and layout grid styles aren't listed.",
      components: "Each component that the frames shown use, and each used inside those.",
    },
    counts: (frames: string) =>
      `The counts cover only the frames shown in the tree: ${frames}. A layer counts where a change would reach it, even through another variable, a style, or a component. Select one to mark its layers in the tree.`,
    usedBy: (layer: string) => `Used by ${layer}`,
    empty: {
      variables: "The file holds no variable.",
      styles: "The file holds no text style or effect style.",
      components: "The frames shown use no component.",
    },
    styleTypes: { TEXT: "Text styles", EFFECT: "Effect styles" },
    layers: (count: number) => (count === 1 ? "1 layer" : `${count} layers`),
    unused: "Used by no layer in the frames shown",
    same: (names: string) => `Same value as ${names}`,
    inMode: (mode: string) => `${mode}: `,
    standsFor: (name: string) => `, from ${name}`,
    ofLibrary: "a value of a library, which Utsushi can't read",
    textStyle: (font: string, size: number, lineHeight: string, letterSpacing: string) =>
      `${font}, ${size} px, line height ${lineHeight}, letter spacing ${letterSpacing}`,
    autoHeight: "auto",
    effects: {
      DROP_SHADOW: "Drop shadow",
      INNER_SHADOW: "Inner shadow",
      LAYER_BLUR: "Layer blur",
      BACKGROUND_BLUR: "Background blur",
      NOISE: "Noise",
      TEXTURE: "Texture",
      GLASS: "Glass",
      SHADER: "Shader",
    },
    shadow: (name: string, x: number, y: number, blur: number, spread: number) =>
      `${name}, x ${x}, y ${y}, blur ${blur}, spread ${spread}, `,
    blur: (name: string, radius: number) => `${name} ${radius}`,
    noEffect: "No effect shown",
    variants: (names: string) => `Variants: ${names}`,
    notDrawn: "Figma couldn't draw it.",
  },
  header: {
    system: "System",
    light: "Light",
    dark: "Dark",
    scheme: (inUse: string, next: string) => `Scheme: ${inUse} (click for ${next})`,
    language: (inUse: string, next: string) => `Language: ${inUse} (click for ${next})`,
    languageCode: "EN",
    emptyTalk: "Empty the talk (Claude Code keeps its conversation)",
  },
  context: {
    unknown: "Context not yet known",
    used: "Context used",
    said: (tokens: string, percent: number, isFull: boolean) =>
      `${tokens} tokens, ${percent}% of the context window${isFull ? ", time to compact" : ""}`,
    hint: (said: string) => `Context used: ${said}`,
    menu: "Context used, compact or clear conversation",
    compact: "Compact conversation",
    compactDoes: "Summarizes the conversation so far to free up context.",
    compactWaits: "Compacts once Claude Code is idle",
    compacting: "Compacting",
    clear: "Clear conversation",
    clearDoes: "Starts a new conversation, and empties the talk in this plugin.",
    clearWaits: "Clears once Claude Code is idle",
    clearing: "Clearing",
  },
  talk: {
    working: "Claude Code got the message and works on it",
  },
  status: {
    connecting: "Connecting to Claude Code…",
    refused: "Utsushi's server refused the key that the plugin kept. ",
    askKey: "Paste the key that /utsushi:up gave in Claude Code.",
    wrongVersion: (said: string) =>
      `${said}. Import the plugin again in the Figma desktop app, from the manifest that /utsushi:up named, and open it again.`,
    lost: (said: string) =>
      `Utsushi's server stopped answering: ${said}. Run /utsushi:up in Claude Code in your project, then open this plugin again.`,
    ended: "the server ended the connection",
  },
  key: {
    label: "Key",
    placeholder: "Paste the key",
    button: "Connect",
  },
  message: {
    label: "Message to Claude Code",
    placeholder: "Message",
    button: "Send",
    or: " or ",
    toSend: "to send",
    forNewLine: "for a new line",
    unread: (why: string) => `Claude Code's keys can't be read, so the button sends: ${why}`,
    with: (names: string) => `With ${names}`,
    withNone: "With no layer: select one in Figma or in the layer tree to ask about it.",
  },
  actions: {
    label: "Ask Claude Code",
    refactor: "Refactor",
    implement: "Implement",
    // Refactor's words name the skill that leads it in every language, as Claude Code finds a skill
    // by its name.
    sends: {
      refactor:
        "Organize the selected frames into this file's variables, styles, and components with their look kept, as the skill utsushi:organize leads.",
      implement: "Write the selected layers as HTML and CSS.",
    },
    which: (action: string) =>
      `Which layers to ${action.toLowerCase()}? Pick one, or select them in Figma.`,
    cancel: "Cancel",
  },
  grip: "Drag to resize",
};

/** The form of the words of the plugin UI, which each language's message file takes. */
export type Messages = typeof en;

export default en;
