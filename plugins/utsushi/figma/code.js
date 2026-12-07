(() => {
  // plugins/utsushi/protocol/index.ts
  var VERSION = 1;
  var PORT = 7468;
  var ADDRESS = `http://localhost:${PORT}`;

  // figma/src/main/asks.ts
  var KEY_STORAGE = "key";
  function askOf(message, origin) {
    if (origin !== ADDRESS || typeof message !== "object" || message === null)
      return;
    const { id, ask, key } = message;
    if (typeof id !== "number")
      return;
    if (ask === "hello" || ask === "selection")
      return { id, ask };
    if (ask === "keep-key" && typeof key === "string")
      return { id, ask, key };
    return;
  }
  async function answerOf(figma2, ask) {
    if (ask.ask === "hello") {
      const kept = await figma2.clientStorage.getAsync(KEY_STORAGE);
      const key = typeof kept === "string" ? kept : null;
      return { id: ask.id, answer: { version: VERSION, key, file: figma2.root.name } };
    }
    if (ask.ask === "selection") {
      const layers = figma2.currentPage.selection.map(({ id, name }) => ({ id, name }));
      return { id: ask.id, answer: { file: figma2.root.name, layers } };
    }
    await figma2.clientStorage.setAsync(KEY_STORAGE, ask.key);
    return { id: ask.id, answer: {} };
  }

  // figma/src/main/index.ts
  var WINDOW = { width: 360, height: 560 };
  figma.showUI(__html__, { ...WINDOW, title: "Utsushi" });
  figma.ui.onmessage = async (message, { origin }) => {
    const ask = askOf(message, origin);
    if (ask === undefined)
      return;
    figma.ui.postMessage(await answerOf(figma, ask), { origin: ADDRESS });
  };
})();
