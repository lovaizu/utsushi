// The unit tests of the plugin UI's words in each language, and of which language it starts in.
import "./browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { language, setLanguage, t } from "../../../../figma/src/ui/i18n/language";

// Gives the words that `say` gives in Japanese, and shows the browser's language again.
function inJapanese(say: () => string): string {
  setLanguage("ja");
  flush();
  const said = say();
  setLanguage(undefined);
  flush();
  return said;
}

test("Given a browser in Japanese, when the designer picks no language, then the plugin UI shows Japanese", () => {
  const was = Object.getOwnPropertyDescriptor(Navigator.prototype, "language")!;
  Object.defineProperty(navigator, "language", { value: "ja-JP", configurable: true });

  const shown = language();

  Object.defineProperty(navigator, "language", was);
  expect(shown).toBe("ja");
});

test("Given the plugin UI in Japanese, when it names the scheme, the language, and the context used, then it says them in Japanese", () => {
  expect(
    inJapanese(() =>
      [
        t("header.scheme", "ダーク", "システム"),
        t("header.language", "日本語", "English"),
        t("context.hint", t("context.said", "45K / 1M", 90, true)),
        t("context.said", "45K / 1M", 4, false),
      ].join("\n"),
    ),
  ).toBe(
    [
      "配色: ダーク（クリックでシステムに切り替え）",
      "言語: 日本語（クリックで English に切り替え）",
      "コンテキスト使用量: 45K / 1M トークン コンテキストウィンドウの 90%。そろそろ圧縮してください",
      "45K / 1M トークン コンテキストウィンドウの 4%",
    ].join("\n"),
  );
});

test("Given the plugin UI in Japanese, when it tells where it stands and asks which layers, then it says them in Japanese", () => {
  expect(
    inJapanese(() =>
      [
        t("status.wrongVersion", "utsushi: version 1"),
        t("status.lost", "Failed to fetch"),
        t("message.unread", "no keybindings.json"),
        t("actions.which", t("actions.refactor")),
      ].join("\n"),
    ),
  ).toBe(
    [
      "utsushi: version 1。Figma デスクトップアプリで /utsushi:up が示したマニフェストからプラグインを取り込み直し 開き直してください。",
      "Utsushi のサーバーが応答しなくなりました: Failed to fetch。プロジェクトの Claude Code で /utsushi:up を実行し このプラグインを開き直してください。",
      "Claude Code のキーを読めないため ボタンで送信します: no keybindings.json",
      "どのレイヤーを整理しますか？ 1つ選ぶか Figma で選択してください。",
    ].join("\n"),
  );
});
