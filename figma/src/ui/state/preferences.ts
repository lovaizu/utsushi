// What the designer prefers of the plugin UI's look, its scheme, System, Light, or Dark, and its
// language, English or Japanese, as the plugin main keeps it in Figma's storage for the plugin: the
// system's scheme and the browser's language until the designer picks their own. Figma's window
// gives the plugin UI's page no storage of its own, so the plugin main keeps them, as it keeps the
// key.
import { createColorScheme } from "@ui-sdk/core";
import { usePreference } from "@ui-sdk/solid/preferences";
import type { Language, Preferences, Scheme } from "../../../../plugins/utsushi/protocol";
import { ask } from "../api/plugin";
import { language, nextLanguage, setLanguage } from "../i18n/language";

// The schemes in the order that the header's button turns through them.
const SCHEMES: readonly Scheme[] = ["system", "light", "dark"];

// The preferences as the plugin main is to keep them, which each change starts from.
let current: Preferences = {};

/**
 * The plugin UI's color scheme, as UI SDK's color scheme keeps it: once given to `Preferences`, it
 * puts `data-color-scheme` on `<html>`, by which page.html picks each color's light or dark value.
 */
export const scheme = createColorScheme({ global: true });

function prefer(change: Preferences): void {
  current = { ...current, ...change };
  void ask("keep-preferences", { preferences: current });
}

/**
 * Takes `kept`, the preferences that the plugin main kept, and shows the scheme and the language
 * that the designer picked, where they did.
 */
export function restorePreferences(kept: Preferences): void {
  current = kept;
  if (kept.scheme !== undefined) scheme.set(kept.scheme, { reason: "restore" });
  setLanguage(kept.language);
}

/** Gives the scheme that the header's button turns to from `name`: Light, Dark, then System. */
export function nextScheme(name: Scheme): Scheme {
  return SCHEMES[(SCHEMES.indexOf(name) + 1) % SCHEMES.length]!;
}

/**
 * Gives the scheme in use, the system's until the designer picks another, and the function that
 * turns the plugin UI to the next one, as `nextScheme()` gives it, kept by the plugin main.
 */
export function useScheme(): [inUse: () => Scheme, turn: () => void] {
  const state = usePreference(scheme);
  const inUse = () => state().value;
  return [
    inUse,
    () => {
      const next = nextScheme(inUse());
      scheme.set(next);
      prefer({ scheme: next });
    },
  ];
}

/**
 * Gives the language in use, the browser's until the designer picks another, and the function that
 * turns the plugin UI to the next one, as `nextLanguage()` of i18n/language.ts gives it, kept by the
 * plugin main.
 */
export function useLanguage(): [inUse: () => Language, turn: () => void] {
  return [
    language,
    () => {
      const next = nextLanguage(language());
      setLanguage(next);
      prefer({ language: next });
    },
  ];
}
