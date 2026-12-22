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
  layers: {
    offline: "チャットで Claude Code につなぐと 選択したフレームのレイヤーが見えます",
    none: "Figma でフレームを選択すると そのレイヤーが見えます",
    reading: (frames) => `${frames} を読んでいます…`,
    failed: (said) => `レイヤーを表示できません: ${said}`,
    tree: "選択したフレームのレイヤー",
    legend: "実装できる状態",
    problemsOnly: "問題のあるレイヤーだけ",
    noProblems: "問題のあるレイヤーはありません",
    uses: (name) => `${name} を使っている`,
    conditions: {
      blocks: "実装を妨げる",
      improve: "改善できる",
      fine: "問題なし",
    },
    inside: (blocks, improve, fine) =>
      `内側: 実装を妨げる ${blocks}・改善できる ${improve}・問題なし ${fine}`,
    rules: {
      "no-auto-layout": "Auto Layout なしでレイヤーを並べている",
      "unread-value": "Utsushi が読めない値がある",
      "raw-color": "色が変数にもスタイルにも結び付いていない",
      "raw-spacing": "間隔か余白が変数に結び付いていない",
      "raw-radius": "角の丸みが変数に結び付いていない",
      "no-text-style": "テキストスタイルがない",
    },
  },
  details: {
    none: "ツリーか Figma でレイヤーを選択すると その印の理由と使っているものが見えます",
    insideUse: (layer: string, use: string) =>
      `${layer} はコンポーネントを使った ${use} の内側にあり ツリーはその内側を開きません。${use} の印は この使い方で変えた値を判定します。${layer} 自体の印は ${use} が使うコンポーネントを選択すると見えます`,
    summary: {
      blocks: "直すまで Claude Code はこのレイヤーを描いたとおりに実装できません。",
      improve:
        "Claude Code はこのレイヤーを実装できますが ファイルが名前を付けていない値をコードが繰り返します。",
      fine: "Claude Code はこのレイヤーを描いたとおりに実装できます。",
    },
    problems: "問題",
    rules: {
      "no-auto-layout":
        "Auto Layout がないと ページの幅が変わるときにレイヤーをどう動かすか Claude Code にはわかりません。Figma で選択し Shift+A で Auto Layout を追加してください。",
      "unread-value":
        "Claude Code はその値なしで実装するため 描いたとおりの見た目になりません。どの値がなぜ読めないかは 質問すると答えます。",
      "raw-color":
        "コードが色そのものを各所に書くため 後で変えるときに一つずつ探すことになります。色の変数か色のスタイルに結び付けてください。",
      "raw-spacing": "コードが長さそのものを各所に書きます。間隔の数値の変数に結び付けてください。",
      "raw-radius":
        "コードが角の丸みそのものを各所に書きます。角丸の数値の変数に結び付けてください。",
      "no-text-style":
        "コードがフォント・サイズ・行の高さを各所に書きます。テキストスタイルを付けてください。",
    },
    uses: "使っているもの",
    usesNone: "変数・スタイル・コンポーネントを使っていません",
    variant: (name, variant) => `${name}（${variant}）`,
    actions: "このレイヤーについて Claude Code に頼む",
    fix: "Claude Code に直してもらう",
    ask: "このレイヤーについて質問",
    sends: {
      fix: (name, problems) =>
        `レイヤー「${name}」を 見た目を保ったまま描いたとおりに実装できるよう直してください:\n${problems.map((problem) => `- ${problem}`).join("\n")}\n値に名前が必要なら スキル utsushi:organize に沿って整理してください。Auto Layout のように 私が Figma で直すものは 直し方を教えてください。`,
    },
  },
  definitions: {
    notShown: "ツリーにフレームのレイヤーが出ると ここに見えます",
    lists: {
      variables: "ファイルのすべての変数です。",
      styles:
        "ファイルのすべてのテキストスタイルとエフェクトスタイルです。色とレイアウトグリッドのスタイルは出しません。",
      components: "表示中のフレームが使うコンポーネントと その内側で使うコンポーネントです。",
    },
    counts: (frames) =>
      `数えるのは ツリーに表示中のフレームだけです: ${frames}。ほかの変数・スタイル・コンポーネントを通す場合も含め 変更が届くレイヤーを数えます。選択すると そのレイヤーにツリーで印が付きます。`,
    usedBy: (layer) => `${layer} が使っている`,
    empty: {
      variables: "ファイルに変数はありません",
      styles: "ファイルにテキストスタイルもエフェクトスタイルもありません",
      components: "表示中のフレームはコンポーネントを使っていません",
    },
    styleTypes: { TEXT: "テキストスタイル", EFFECT: "エフェクトスタイル" },
    layers: (count) => `${count} レイヤー`,
    unused: "表示中のフレームのどのレイヤーも使っていない",
    same: (names) => `${names} と同じ値`,
    inMode: (mode) => `${mode}: `,
    standsFor: (name) => `（${name} の値）`,
    ofLibrary: "ライブラリの値（Utsushi は読めません）",
    textStyle: (font, size, lineHeight, letterSpacing) =>
      `${font}・${size} px・行の高さ ${lineHeight}・文字間隔 ${letterSpacing}`,
    autoHeight: "自動",
    effects: {
      DROP_SHADOW: "ドロップシャドウ",
      INNER_SHADOW: "インナーシャドウ",
      LAYER_BLUR: "レイヤーブラー",
      BACKGROUND_BLUR: "背景のブラー",
      NOISE: "ノイズ",
      TEXTURE: "テクスチャ",
      GLASS: "ガラス",
      SHADER: "シェーダー",
    },
    shadow: (name, x, y, blur, spread) =>
      `${name}・x ${x}・y ${y}・ぼかし ${blur}・広がり ${spread}・`,
    blur: (name, radius) => `${name} ${radius}`,
    noEffect: "見えるエフェクトなし",
    variants: (names) => `バリアント: ${names}`,
    notDrawn: "Figma が描けませんでした",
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
    with: (names) => `対象: ${names}`,
    withNone: "対象のレイヤーなし: Figma かレイヤーツリーで選択すると そのレイヤーについて聞けます",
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
