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
