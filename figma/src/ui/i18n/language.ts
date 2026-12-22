// Which language the plugin UI shows its words in: the one the designer picked, or else the
// browser's, English where that's neither English nor Japanese; and each word of the plugin UI in
// that language, by @solid-primitives/i18n, from the message file of each language, en.ts and ja.ts,
// as spot's page does.
import { flatten, translator } from "@solid-primitives/i18n";
import { createSignal } from "solid-js";
import type { Language } from "../../../../plugins/utsushi/protocol";
import en from "./en";
import ja from "./ja";

/** The languages in the order that the header's button turns through them. */
export const LANGUAGES: readonly Language[] = ["en", "ja"];

/** Each language named in itself, as a reader who doesn't read the plugin's language finds theirs. */
export const LANGUAGE_NAMES: Readonly<Record<Language, string>> = {
  en: "English",
  ja: "日本語",
};

const DICTIONARIES = { en: flatten(en), ja: flatten(ja) };

// The browser's first language, by its primary subtag, such as `ja` of `ja-JP`, or English where
// it's neither.
function browsersLanguage(): Language {
  return /^ja(-|$)/i.test(navigator.language) ? "ja" : "en";
}

const [picked, setPicked] = createSignal<Language | undefined>(undefined);

/** Gives the language in use, tracked: the one the designer picked, or else the browser's. */
export function language(): Language {
  return picked() ?? browsersLanguage();
}

// The document names its language, so that a screen reader reads it, and the browser sets its
// text, in that language's voice and faces.
function nameDocument(name: Language): void {
  document.documentElement.lang = name;
}
nameDocument(browsersLanguage());

/**
 * Shows the plugin UI in `name`, or in the browser's language where it's undefined, as before the
 * designer picks one. It keeps nothing: state/preferences.ts keeps what the designer picks.
 */
export function setLanguage(name: Language | undefined): void {
  setPicked(name);
  // From `name`, as the signal gives its value before the change until Solid flushes it.
  nameDocument(name ?? browsersLanguage());
}

/** Gives the language that the header's button turns to from `name`: the next of `LANGUAGES`. */
export function nextLanguage(name: Language): Language {
  return LANGUAGES[(LANGUAGES.indexOf(name) + 1) % LANGUAGES.length]!;
}

/**
 * Gives the word at `path` of the message files in the language in use, tracked, such as
 * `t("key.label")`, calling a word that names something with what follows `path`, such as
 * `t("status.lost", said)`. A path that no message file holds fails the type check.
 */
export const t = translator(() => DICTIONARIES[language()]);
