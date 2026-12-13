(() => {
  // plugins/utsushi/protocol/index.ts
  var VERSION = 10;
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
    const { listSpacing, hangingPunctuation, hangingList, textWrapStyle } = style;
    return {
      id: style.id,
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
        leadingTrim,
        listSpacing,
        hangingPunctuation,
        hangingList,
        textWrapStyle
      },
      boundVariables: { ...style.boundVariables }
    };
  }
  function effectStyleOf(style) {
    return {
      id: style.id,
      key: style.key,
      name: style.name,
      type: "EFFECT",
      values: { effects: style.effects },
      boundVariables: { ...style.boundVariables }
    };
  }
  function ofPluginApi(node) {
    if (node.type !== "TEXT")
      return {};
    const { leadingTrim, hangingPunctuation, hangingList, textWrapStyle } = node;
    const unmixed = (value) => typeof value === "symbol" ? "MIXED" : value;
    return {
      leadingTrim: unmixed(leadingTrim),
      hangingPunctuation,
      hangingList,
      textWrapStyle: unmixed(textWrapStyle)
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
        ...ofPluginApi(node),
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

  // figma/src/main/change.ts
  var PAINT_FIELD = /^(fills|strokes)\/(\d+)$/;
  async function variableOf2(figma2, made, name) {
    const variable = await figma2.variables.getVariableByIdAsync(made.get(name) ?? name);
    if (variable === null)
      throw new Error(`no variable is made or held under "${name}"`);
    return variable;
  }
  async function layerIfAny(figma2, id) {
    const node = await figma2.getNodeByIdAsync(id);
    return node === null || node.type === "PAGE" || node.type === "DOCUMENT" ? null : node;
  }
  async function layerOf(figma2, id) {
    const node = await layerIfAny(figma2, id);
    if (node === null)
      throw new Error(`the file holds no layer of the id ${id}`);
    return node;
  }
  function repaint(layer, field, write) {
    const [, list, at] = PAINT_FIELD.exec(field);
    const painted = layer;
    const key = list;
    const before = painted[key];
    const paints = [...before];
    paints[Number(at)] = write(paints[Number(at)]);
    painted[key] = paints;
    return () => void (painted[key] = before);
  }
  async function renumber(figma2, layer, field, write) {
    const node = layer;
    const key = field;
    const value = node[field];
    const tied = node.boundVariables[field];
    const variable = tied === undefined ? null : await figma2.variables.getVariableByIdAsync(tied.id);
    write(node);
    return () => {
      node.setBoundVariable(key, null);
      node[field] = value;
      if (variable !== null)
        node.setBoundVariable(key, variable);
    };
  }
  async function bind(figma2, made, change) {
    const layer = await layerOf(figma2, change.layer);
    const variable = await variableOf2(figma2, made, change.variable);
    if (PAINT_FIELD.test(change.field)) {
      return repaint(layer, change.field, (paint) => figma2.variables.setBoundVariableForPaint(paint, "color", variable));
    }
    return renumber(figma2, layer, change.field, (node) => node.setBoundVariable(change.field, variable));
  }
  async function set(figma2, change) {
    const layer = await layerOf(figma2, change.layer);
    if (PAINT_FIELD.test(change.field)) {
      const { r, g, b, a } = change.value;
      return repaint(layer, change.field, (paint) => ({
        ...figma2.variables.setBoundVariableForPaint(paint, "color", null),
        color: { r, g, b },
        opacity: a
      }));
    }
    return renumber(figma2, layer, change.field, (node) => {
      node.setBoundVariable(change.field, null);
      node[change.field] = change.value;
    });
  }
  async function makeVariable(figma2, made, change) {
    const collectionId = made.get(change.collection) ?? change.collection;
    const collection = await figma2.variables.getVariableCollectionByIdAsync(collectionId);
    if (collection === null) {
      throw new Error(`no collection is made or held under "${change.collection}"`);
    }
    const variable = figma2.variables.createVariable(change.name, collection, change.type);
    const { value } = change;
    const given = typeof value === "object" && "alias" in value ? figma2.variables.createVariableAlias(await variableOf2(figma2, made, value.alias)) : value;
    for (const { modeId } of collection.modes)
      variable.setValueForMode(modeId, given);
    variable.scopes = change.scopes;
    made.set(change.ref, variable.id);
    return () => variable.remove();
  }
  function filled(style, fill) {
    try {
      fill();
    } catch (error) {
      style.remove();
      throw error;
    }
    return () => style.remove();
  }
  async function makeTextStyle(figma2, made, change) {
    const text = await layerOf(figma2, change.layer);
    const tied = await Promise.all(Object.entries(change.variables).map(async ([field, name]) => [field, await variableOf2(figma2, made, name)]));
    const style = figma2.createTextStyle();
    made.set(change.ref, style.id);
    return filled(style, () => {
      style.name = change.name;
      style.fontName = text.fontName;
      style.fontSize = text.fontSize;
      style.lineHeight = text.lineHeight;
      style.letterSpacing = text.letterSpacing;
      style.paragraphSpacing = text.paragraphSpacing;
      style.paragraphIndent = text.paragraphIndent;
      style.textCase = text.textCase;
      style.textDecoration = text.textDecoration;
      style.leadingTrim = text.leadingTrim;
      style.listSpacing = text.listSpacing;
      style.hangingPunctuation = text.hangingPunctuation;
      style.hangingList = text.hangingList;
      style.textWrapStyle = text.textWrapStyle;
      for (const [field, variable] of tied) {
        style.setBoundVariable(field, variable);
      }
    });
  }
  async function makeEffectStyle(figma2, made, change) {
    const layer = await layerOf(figma2, change.layer);
    const style = figma2.createEffectStyle();
    made.set(change.ref, style.id);
    return filled(style, () => {
      style.name = change.name;
      style.effects = layer.effects;
    });
  }
  async function restyle(layer, type, id) {
    if (type === "TEXT") {
      const text = layer;
      const before = text.textStyleId;
      await text.setTextStyleIdAsync(id);
      return () => text.setTextStyleIdAsync(before);
    }
    const node = layer;
    const before = node.effectStyleId;
    await node.setEffectStyleIdAsync(id);
    return () => node.setEffectStyleIdAsync(before);
  }
  async function styleOf(figma2, made, name) {
    const style = await figma2.getStyleByIdAsync(made.get(name) ?? name);
    if (style === null)
      throw new Error(`no style is made or held under "${name}"`);
    return style;
  }
  async function apply(figma2, made, change) {
    const layer = await layerOf(figma2, change.layer);
    const style = await styleOf(figma2, made, change.style);
    return restyle(layer, style.type === "TEXT" ? "TEXT" : "EFFECT", style.id);
  }
  var BESIDE = 100;
  function placeOf2(layer) {
    let top = layer;
    while (top.parent !== null && top.parent.type !== "PAGE")
      top = top.parent;
    return { page: top.parent, top };
  }
  async function makeComponent(figma2, made, change) {
    const layer = await layerOf(figma2, change.layer);
    const { page, top } = placeOf2(layer);
    const right = Math.max(...page.children.map((each) => each.x + each.width));
    const copy = layer.clone();
    page.appendChild(copy);
    copy.x = right + BESIDE;
    copy.y = top.y;
    const component = figma2.createComponentFromNode(copy);
    component.name = change.name;
    made.set(change.ref, component.id);
    return () => {
      if (!component.removed)
        component.remove();
    };
  }
  async function componentOf(figma2, made, name) {
    const node = await figma2.getNodeByIdAsync(made.get(name) ?? name);
    if (node?.type !== "COMPONENT")
      throw new Error(`no component is made or held under "${name}"`);
    return node;
  }
  async function makeVariants(figma2, made, change) {
    const components = await Promise.all(change.components.map((name) => componentOf(figma2, made, name)));
    if ("set" in change) {
      const held = await figma2.getNodeByIdAsync(change.set);
      if (held?.type !== "COMPONENT_SET") {
        throw new Error(`the file holds no component set of the id ${change.set}`);
      }
      for (const component of components)
        held.appendChild(component);
      return () => {
        return;
      };
    }
    const set = figma2.combineAsVariants(components, placeOf2(components[0]).page);
    set.name = change.name;
    made.set(change.ref, set.id);
    return () => set.remove();
  }
  function placed(used, layer, parent) {
    const isAutoLayout = "layoutMode" in parent && parent.layoutMode !== "NONE";
    used.name = layer.name;
    if (isAutoLayout)
      used.layoutPositioning = layer.layoutPositioning;
    used.rotation = layer.rotation;
    if (!isAutoLayout || layer.layoutPositioning === "ABSOLUTE") {
      used.x = layer.x;
      used.y = layer.y;
    }
    used.resize(layer.width, layer.height);
    used.layoutSizingHorizontal = layer.layoutSizingHorizontal;
    used.layoutSizingVertical = layer.layoutSizingVertical;
    used.constraints = layer.constraints;
    used.visible = layer.visible;
  }
  function retyped(layer, used) {
    if (layer.type === "TEXT" && used.type === "TEXT") {
      if (used.characters !== layer.characters)
        used.characters = layer.characters;
      return;
    }
    if (!("children" in layer) || !("children" in used))
      return;
    layer.children.forEach((child, at) => retyped(child, used.children[at]));
  }
  async function makeInstance(figma2, made, change) {
    const layer = await layerOf(figma2, change.layer);
    const component = await componentOf(figma2, made, change.component);
    const parent = layer.parent;
    const used = component.createInstance();
    parent.insertChild(parent.children.findIndex((child) => child.id === layer.id), used);
    const shows = layer.visible;
    try {
      placed(used, layer, parent);
      retyped(layer, used);
    } catch (error) {
      used.remove();
      throw error;
    }
    layer.visible = false;
    made.set(change.ref, used.id);
    return () => {
      used.remove();
      layer.visible = shows;
    };
  }
  async function remove(figma2, id) {
    const found = await figma2.variables.getVariableByIdAsync(id) ?? await figma2.variables.getVariableCollectionByIdAsync(id) ?? await figma2.getStyleByIdAsync(id) ?? await layerIfAny(figma2, id);
    if (found === null) {
      throw new Error(`the file holds no variable, collection, style, or layer of the id ${id}`);
    }
    found.remove();
    return () => {
      return;
    };
  }
  async function make(figma2, made, change) {
    if (change.change === "collection") {
      const collection = figma2.variables.createVariableCollection(change.name);
      made.set(change.ref, collection.id);
      return () => collection.remove();
    }
    if (change.change === "variable")
      return makeVariable(figma2, made, change);
    if (change.change === "bind")
      return bind(figma2, made, change);
    if (change.change === "set")
      return set(figma2, change);
    if (change.change === "text-style")
      return makeTextStyle(figma2, made, change);
    if (change.change === "effect-style")
      return makeEffectStyle(figma2, made, change);
    if (change.change === "apply")
      return apply(figma2, made, change);
    if (change.change === "detach")
      return restyle(await layerOf(figma2, change.layer), change.type, "");
    if (change.change === "component")
      return makeComponent(figma2, made, change);
    if (change.change === "variants")
      return makeVariants(figma2, made, change);
    if (change.change === "instance")
      return makeInstance(figma2, made, change);
    return remove(figma2, change.id);
  }
  async function textOf(figma2, id) {
    const node = await figma2.getNodeByIdAsync(id);
    return node?.type === "TEXT" ? node : undefined;
  }
  async function needsOf(figma2, change, madeText) {
    if (change.change === "text-style")
      return { text: change.layer };
    if (change.change === "detach")
      return change.type === "TEXT" ? { text: change.layer } : {};
    if (change.change !== "apply")
      return {};
    if (madeText.has(change.style))
      return madeText.get(change.style) ? { text: change.layer } : {};
    const style = await figma2.getStyleByIdAsync(change.style);
    if (style?.type !== "TEXT")
      return {};
    return { text: change.layer, font: style.fontName };
  }
  function fontsIn(text) {
    if (text.characters.length === 0)
      return [text.fontName];
    return text.getRangeAllFontNames(0, text.characters.length);
  }
  async function textsIn(figma2, id) {
    const node = await figma2.getNodeByIdAsync(id);
    if (node?.type === "TEXT")
      return [node];
    return node !== null && "findAllWithCriteria" in node ? node.findAllWithCriteria({ types: ["TEXT"] }) : [];
  }
  async function fontsOf(figma2, changes) {
    const fonts = [];
    const madeText = new Map;
    for (const change of changes) {
      if (change.change === "instance") {
        fonts.push(...(await textsIn(figma2, change.layer)).flatMap(fontsIn));
        continue;
      }
      if (change.change === "text-style" || change.change === "effect-style") {
        madeText.set(change.ref, change.change === "text-style");
      }
      const { text, font } = await needsOf(figma2, change, madeText);
      if (font !== undefined)
        fonts.push(font);
      const node = text === undefined ? undefined : await textOf(figma2, text);
      if (node !== undefined)
        fonts.push(...fontsIn(node));
    }
    return fonts;
  }
  function fontNameOf({ family, style }) {
    return `${family} ${style}`;
  }
  async function fontsMissingIn(figma2, fonts) {
    if (fonts.length === 0)
      return [];
    const needed = new Map(fonts.map((font) => [fontNameOf(font), font]));
    const available = new Set((await figma2.listAvailableFontsAsync()).map(({ fontName }) => fontNameOf(fontName)));
    const missing = [...needed.keys()].filter((name) => !available.has(name));
    if (missing.length === 0) {
      await Promise.all([...needed.values()].map((font) => figma2.loadFontAsync(font)));
    }
    return missing;
  }
  async function changedOf(figma2, changes, undo) {
    const fontsMissing = await fontsMissingIn(figma2, await fontsOf(figma2, changes));
    if (fontsMissing.length > 0)
      return { fontsMissing };
    const made = new Map;
    const undos = [];
    if (undo !== "close")
      figma2.commitUndo();
    try {
      for (const change of changes)
        undos.push(await make(figma2, made, change));
    } catch (error) {
      for (const each of undos.reverse())
        await each();
      throw error;
    }
    if (undo !== "open")
      figma2.commitUndo();
    return { made: Object.fromEntries(made) };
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
  async function pngOf(figma2, id) {
    const node = await figma2.getNodeByIdAsync(id);
    if (node === null || !("exportAsync" in node))
      return null;
    return figma2.base64Encode(await node.exportAsync({ format: "PNG" }));
  }
  async function looksOf(figma2, layers) {
    return {
      layers: await Promise.all(layers.map(async (id) => ({ id, png: await pngOf(figma2, id) })))
    };
  }

  // figma/src/main/asks.ts
  var KEY_STORAGE = "key";
  var PREFERENCES_STORAGE = "preferences";
  var WINDOW = { width: 420, height: 640 };
  function askOf(message, origin) {
    return origin === ADDRESS ? message : undefined;
  }
  function isFileAsk(ask) {
    return ["capture", "images", "look", "change"].includes(ask.ask);
  }
  function madeOf(figma2, ask) {
    if (ask.ask === "capture")
      return captureOf(figma2, ask.layers);
    if (ask.ask === "images")
      return drawnOf(figma2, ask.layers, ask.pictures);
    if (ask.ask === "look")
      return looksOf(figma2, ask.layers);
    return changedOf(figma2, ask.changes, ask.undo);
  }
  function layerOf2({ id, name }) {
    return { id, name };
  }
  function isOn(page, node) {
    let at = node.parent;
    while (at !== null && at.type !== "PAGE")
      at = at.parent;
    return at?.id === page.id;
  }
  var editing = new WeakMap;
  function editsOf(figma2) {
    const watching = editing.get(figma2) ?? { pages: new Set, edits: 0 };
    editing.set(figma2, watching);
    const page = figma2.currentPage;
    if (!watching.pages.has(page.id)) {
      watching.pages.add(page.id);
      page.on("nodechange", () => {
        watching.edits += 1;
      });
    }
    return watching.edits;
  }
  async function select(figma2, ids) {
    const page = figma2.currentPage;
    const found = await Promise.all(ids.map((id) => figma2.getNodeByIdAsync(id)));
    page.selection = found.filter((node) => node !== null && isOn(page, node));
  }
  async function answerOf(figma2, ask) {
    if (isFileAsk(ask)) {
      try {
        return { id: ask.id, answer: await madeOf(figma2, ask) };
      } catch (error) {
        return { id: ask.id, answer: { failed: String(error) } };
      }
    }
    if (ask.ask === "hello") {
      const kept = await figma2.clientStorage.getAsync(KEY_STORAGE);
      const key = typeof kept === "string" ? kept : null;
      const preferences = await figma2.clientStorage.getAsync(PREFERENCES_STORAGE) ?? {};
      return { id: ask.id, answer: { version: VERSION, key, file: figma2.root.name, preferences } };
    }
    if (ask.ask === "selection") {
      const { selection, children } = figma2.currentPage;
      const layers = selection.map(layerOf2);
      const frames = children.map(layerOf2);
      const tops = new Map(selection.map((layer) => placeOf(layer).top).map((top) => [top.id, top]));
      const answer = {
        file: figma2.root.name,
        layers,
        frames,
        tops: [...tops.values()].map(layerOf2),
        edits: editsOf(figma2)
      };
      return { id: ask.id, answer };
    }
    if (ask.ask === "select") {
      await select(figma2, ask.layers);
      return { id: ask.id, answer: {} };
    }
    if (ask.ask === "resize") {
      figma2.ui.resize(ask.width, ask.height);
      return { id: ask.id, answer: {} };
    }
    if (ask.ask === "keep-preferences") {
      await figma2.clientStorage.setAsync(PREFERENCES_STORAGE, ask.preferences);
      return { id: ask.id, answer: {} };
    }
    await figma2.clientStorage.setAsync(KEY_STORAGE, ask.key);
    return { id: ask.id, answer: {} };
  }

  // figma/src/main/index.ts
  figma.showUI(__html__, { ...WINDOW, title: "Utsushi" });
  figma.ui.onmessage = async (message, { origin }) => {
    const ask = askOf(message, origin);
    if (ask === undefined)
      return;
    figma.ui.postMessage(await answerOf(figma, ask), { origin: ADDRESS });
  };
})();
