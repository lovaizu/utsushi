// The words that the plugin UI shows in Japanese, in the form of en.ts. Japanese spaces Latin words,
// such as Claude Code, from its own, and writes no 読点, as Utsushi's Japanese does.
import type { Messages } from "./en";

/** The words of the plugin UI in Japanese. */
const ja: Messages = {
  lanes: {
    layers: "レイヤー",
    inspect: "選択したレイヤーと ファイルの変数・スタイル・コンポーネント",
    details: "詳細",
    variables: "変数",
    styles: "スタイル",
    components: "コンポーネント",
    chat: "チャット",
    fold: "チャットを畳む",
    unfold: "チャットを開く",
  },
  header: {
    system: "システム",
    light: "ライト",
    dark: "ダーク",
    scheme: (inUse, next) => `配色: ${inUse}（クリックで${next}に切り替え）`,
    language: (inUse, next) => `言語: ${inUse}（クリックで ${next} に切り替え）`,
    languageCode: "JP",
    emptyTalk: "トークを空にする（Claude Code の会話は残ります）",
  },
  context: {
    unknown: "コンテキスト使用量はまだ不明",
    used: "コンテキスト使用量",
    said: (tokens, percent, isFull) =>
      `${tokens} トークン コンテキストウィンドウの ${percent}%${isFull ? "。そろそろ圧縮してください" : ""}`,
    hint: (said) => `コンテキスト使用量: ${said}`,
    menu: "コンテキスト使用量 会話の圧縮・クリア",
    compact: "会話を圧縮",
    compactDoes: "ここまでの会話を要約して コンテキストを空けます。",
    compactWaits: "Claude Code が空いたら圧縮します",
    compacting: "圧縮中",
    clear: "会話をクリア",
    clearDoes: "新しい会話を始めて このプラグインのトークを空にします。",
    clearWaits: "Claude Code が空いたらクリアします",
    clearing: "クリア中",
  },
  talk: {
    working: "Claude Code がメッセージを受け取り 取り組んでいます",
  },
  status: {
    connecting: "Claude Code に接続中…",
    refused: "Utsushi のサーバーが プラグインの覚えていたキーを拒否しました。",
    askKey: "Claude Code で /utsushi:up が出したキーを貼り付けてください。",
    wrongVersion: (said) =>
      `${said}。Figma デスクトップアプリで /utsushi:up が示したマニフェストからプラグインを取り込み直し 開き直してください。`,
    lost: (said) =>
      `Utsushi のサーバーが応答しなくなりました: ${said}。プロジェクトの Claude Code で /utsushi:up を実行し このプラグインを開き直してください。`,
    ended: "サーバーが接続を切りました",
  },
  key: {
    label: "キー",
    placeholder: "キーを貼り付け",
    button: "接続",
  },
  message: {
    label: "Claude Code へのメッセージ",
    placeholder: "メッセージ",
    button: "送信",
    or: " または ",
    toSend: "で送信",
    forNewLine: "で改行",
    unread: (why) => `Claude Code のキーを読めないため ボタンで送信します: ${why}`,
  },
  actions: {
    label: "Claude Code に頼む",
    refactor: "整理",
    implement: "実装",
    sends: {
      refactor:
        "選択したフレームを見た目を保ったままこのファイルの変数・スタイル・コンポーネントに整理してください。スキル utsushi:organize に沿って進めてください。",
      implement: "選択したレイヤーを HTML と CSS で書いてください。",
    },
    which: (action) => `どのレイヤーを${action}しますか？ 1つ選ぶか Figma で選択してください。`,
    cancel: "キャンセル",
  },
  grip: "ドラッグしてサイズを変更",
};

export default ja;
