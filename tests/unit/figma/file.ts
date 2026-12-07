// A Figma file as the plugin main reads it, a double of the part of Figma's Plugin API that
// figma/src/main/asks.ts reads and writes: the plugin's storage, the file's name, and the layers
// selected on the page shown.
import type { Figma } from "../../../figma/src/main/asks";

/** What a test's file holds: the key kept in the plugin's storage, its name, and the selection. */
export type File = { key?: string; name: string; selection: Array<{ id: string; name: string }> };

/** Gives the Plugin API of the file `file`, whose storage keeps what the plugin main sets in it. */
export function figmaOf(file: File): Figma & { storage: Map<string, unknown> } {
  const storage = new Map<string, unknown>(file.key === undefined ? [] : [["key", file.key]]);
  return {
    storage,
    clientStorage: {
      getAsync: async (key: string) => storage.get(key),
      setAsync: async (key: string, value: unknown) => void storage.set(key, value),
    },
    root: { name: file.name },
    currentPage: { selection: file.selection },
  } as unknown as Figma & { storage: Map<string, unknown> };
}
