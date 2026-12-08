(() => {
  // plugins/utsushi/protocol/index.ts
  var VERSION = 4;
  var PORT = 7468;
  var ADDRESS = `http://localhost:${PORT}`;

  // figma/src/main/capture.ts
  var MODES_KEY = "modes";
  function placeOf(node) {
    let top = node;
    while (top.parent !== null && top.parent.type !== "PAGE")
      top = top.parent;
    return { page: top.parent, top };
  }
  function instancesIn(node) {
    const inside = "findAllWithCriteria" in node ? node.findAllWithCriteria({ types: ["INSTANCE"] }) : [];
    return node.type === "INSTANCE" ? [node, ...inside] : inside;
  }
  async function componentsOf(nodes) {
    const found = new Map;
    const left = [...nodes];
    for (let node = left.pop();node !== undefined; node = left.pop()) {
      for (const instance of instancesIn(node)) {
        const main = await instance.getMainComponentAsync();
        if (main === null)
          continue;
        const component = main.parent?.type === "COMPONENT_SET" ? main.parent : main;
        if (found.has(component.id))
          continue;
        found.set(component.id, component);
        left.push(component);
      }
    }
    return [...found.values()];
  }
  function variableOf(variable) {
    const { id, name, resolvedType, variableCollectionId, scopes, valuesByMode } = variable;
    return { id, name, resolvedType, variableCollectionId, scopes: [...scopes], valuesByMode };
  }
  function textStyleOf(style) {
    const { fontName, fontSize, lineHeight, letterSpacing, paragraphSpacing, paragraphIndent } = style;
    const { textCase, textDecoration, leadingTrim } = style;
    return {
      key: style.key,
      name: style.name,
      type: "TEXT",
      values: {
        fontName,
        fontSize,
        lineHeight,
        letterSpacing,
        paragraphSpacing,
        paragraphIndent,
        textCase,
        textDecoration,
        leadingTrim
      },
      boundVariables: { ...style.boundVariables }
    };
  }
  function effectStyleOf(style) {
    return {
      key: style.key,
      name: style.name,
      type: "EFFECT",
      values: { effects: style.effects },
      boundVariables: { ...style.boundVariables }
    };
  }
  function jsonOf(node) {
    return node.exportAsync({ format: "JSON_REST_V1" });
  }
  async function captureOf(figma2, ids) {
    const found = await Promise.all(ids.map((id) => figma2.getNodeByIdAsync(id)));
    const missing = ids.filter((_, at) => {
      const node = found[at];
      return node === null || node === undefined || node.type === "PAGE" || node.type === "DOCUMENT";
    });
    if (missing.length > 0)
      return { missing };
    const nodes = ids.length === 0 ? [...figma2.currentPage.selection] : found;
    const page = nodes.length === 0 ? figma2.currentPage : placeOf(nodes[0]).page;
    await page.loadAsync();
    const [variables, collections, textStyles, effectStyles] = await Promise.all([
      figma2.variables.getLocalVariablesAsync(),
      figma2.variables.getLocalVariableCollectionsAsync(),
      figma2.getLocalTextStylesAsync(),
      figma2.getLocalEffectStylesAsync()
    ]);
    const capture = {
      file: figma2.root.name,
      page: {
        id: page.id,
        name: page.name,
        frames: page.children.map(({ id, name }) => ({ id, name }))
      },
      layers: await Promise.all(nodes.map(async (node) => ({
        id: node.id,
        top: placeOf(node).top.id,
        json: await jsonOf(node)
      }))),
      components: await Promise.all((await componentsOf(nodes)).map(jsonOf)),
      variables: variables.map(variableOf),
      collections: collections.map(({ id, name, modes }) => ({
        id,
        name,
        modes: modes.map(({ modeId, name }) => ({ modeId, name }))
      })),
      styles: [...textStyles.map(textStyleOf), ...effectStyles.map(effectStyleOf)],
      modes: figma2.root.getPluginData(MODES_KEY)
    };
    return { capture };
  }

  // figma/src/main/draw.ts
  async function svgOf(figma2, id) {
    const node = await figma2.getNodeByIdAsync(id);
    if (node === null || !("exportAsync" in node))
      return null;
    return node.exportAsync({ format: "SVG_STRING" });
  }
  async function pictureOf(figma2, hash) {
    const image = figma2.getImageByHash(hash);
    return image === null ? null : figma2.base64Encode(await image.getBytesAsync());
  }
  async function drawnOf(figma2, layers, pictures) {
    return {
      layers: await Promise.all(layers.map(async (id) => ({ id, svg: await svgOf(figma2, id) }))),
      pictures: await Promise.all(pictures.map(async (hash) => ({ hash, data: await pictureOf(figma2, hash) })))
    };
  }

  // figma/src/main/asks.ts
  var KEY_STORAGE = "key";
  var SIZE_STORAGE = "size";
  var WINDOW = { width: 420, height: 640 };
  var LEAST = { width: 300, height: 400 };
  var MOST = { width: 1200, height: 1600 };
  function sizeOf(width, height) {
    const within = (value, least, most) => Math.min(most, Math.max(least, Math.round(value)));
    return {
      width: within(width, LEAST.width, MOST.width),
      height: within(height, LEAST.height, MOST.height)
    };
  }
  async function windowOf(figma2) {
    const kept = await figma2.clientStorage.getAsync(SIZE_STORAGE);
    const { width, height } = kept ?? {};
    return isLength(width) && isLength(height) ? sizeOf(width, height) : WINDOW;
  }
  function isLength(value) {
    return typeof value === "number" && Number.isFinite(value);
  }
  function isIds(value) {
    return Array.isArray(value) && value.every((each) => typeof each === "string");
  }
  function askOf(message, origin) {
    if (origin !== ADDRESS || typeof message !== "object" || message === null)
      return;
    const { id, ask, key, layers, pictures, width, height } = message;
    if (typeof id !== "number")
      return;
    if (ask === "hello" || ask === "selection")
      return { id, ask };
    if (ask === "keep-key" && typeof key === "string")
      return { id, ask, key };
    if (ask === "resize" && isLength(width) && isLength(height))
      return { id, ask, width, height };
    if (ask === "select" && isIds(layers))
      return { id, ask, layers };
    if (ask === "capture" && isIds(layers))
      return { id, ask, layers };
    if (ask === "images" && isIds(layers) && isIds(pictures))
      return { id, ask, layers, pictures };
    return;
  }
  function madeOf(figma2, ask) {
    return ask.ask === "capture" ? captureOf(figma2, ask.layers) : drawnOf(figma2, ask.layers, ask.pictures);
  }
  async function answerOf(figma2, ask) {
    if (ask.ask === "capture" || ask.ask === "images") {
      try {
        return { id: ask.id, answer: await madeOf(figma2, ask) };
      } catch (error) {
        return { id: ask.id, answer: { failed: String(error) } };
      }
    }
    if (ask.ask === "hello") {
      const kept = await figma2.clientStorage.getAsync(KEY_STORAGE);
      const key = typeof kept === "string" ? kept : null;
      return { id: ask.id, answer: { version: VERSION, key, file: figma2.root.name } };
    }
    if (ask.ask === "selection") {
      const layerOf = ({ id, name }) => ({ id, name });
      const layers = figma2.currentPage.selection.map(layerOf);
      const frames = figma2.currentPage.children.map(layerOf);
      return { id: ask.id, answer: { file: figma2.root.name, layers, frames } };
    }
    if (ask.ask === "select") {
      const page = figma2.currentPage;
      page.selection = page.children.filter((layer) => ask.layers.includes(layer.id));
      return { id: ask.id, answer: {} };
    }
    if (ask.ask === "resize") {
      const { width, height } = sizeOf(ask.width, ask.height);
      figma2.ui.resize(width, height);
      await figma2.clientStorage.setAsync(SIZE_STORAGE, { width, height });
      return { id: ask.id, answer: {} };
    }
    await figma2.clientStorage.setAsync(KEY_STORAGE, ask.key);
    return { id: ask.id, answer: {} };
  }

  // figma/src/main/index.ts
  windowOf(figma).then((size) => figma.showUI(__html__, { ...size, title: "Utsushi" }));
  figma.ui.onmessage = async (message, { origin }) => {
    const ask = askOf(message, origin);
    if (ask === undefined)
      return;
    figma.ui.postMessage(await answerOf(figma, ask), { origin: ADDRESS });
  };
})();
